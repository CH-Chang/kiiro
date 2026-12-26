import { DomainError, type AccountSecurity, type AgentGrants, type NonceGuard, type User } from '@kiiro/core';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { isoBase64URL, isoUint8Array } from '@simplewebauthn/server/helpers';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { androidOrigin } from './android-app.js';
import type { Session } from './auth.js';
import { createSealer } from './sealing.js';
import type { Tokens } from './tokens.js';
import { createRandomCode, findTotpStep } from './totp.js';

const audiences = { signIn: 'kiiro-second-factor', totp: 'kiiro-totp-setup', passkey: 'kiiro-passkey-setup' };
const requestLifetime = 300;
const setupLifetime = 900;
const freshSignIn = 600_000;
const recoveryCodeCount = 8;
const maxPasskeys = 10;

const token = z.string().max(4096);
const code = z.string().max(40);
const credential = z.looseObject({ id: z.string().max(1024) });
const codeSchema = z.object({ code });
const passkeyIdSchema = z.object({ id: z.string().max(1024) });
const totpSchema = z.object({ setup: token, code });
const passkeySchema = z.object({ setup: token, name: z.string().trim().min(1).max(50), response: credential });
const passkeyAnswerSchema = z.object({ token, passkey: credential });
const answerSchema = z.union([z.object({ token, code }), passkeyAnswerSchema]);
const disableSchema = z.union([codeSchema, passkeyAnswerSchema]);

const totpClaims = z.object({ sub: z.string(), secret: z.string() });
const passkeyClaims = z.object({ sub: z.string(), challenge: z.string() });
const signInClaims = z.object({ sub: z.string(), bearer: z.boolean(), challenge: z.string().optional() });

const expired = new DomainError('invalid', '操作逾時,請重新開始');

export interface AccountSecurityOptions {
  security: AccountSecurity;
  grants: AgentGrants;
  tokens: Tokens;
  secret: string;
  claimNonce: NonceGuard;
  originOf: (c: Context) => string;
  getUser: (userId: string) => Promise<User>;
  authenticate: (c: Context) => Promise<{ session: Session; input: unknown } | Response>;
}

export function createAccountSecurity({ security, grants, tokens, secret, claimNonce, originOf, getUser, authenticate }: AccountSecurityOptions) {
  const { seal, unseal } = createSealer(secret, 'totp-secret');
  const rpIdOf = (c: Context) => new URL(originOf(c)).hostname;
  const passkeyOrigins = (c: Context) => [originOf(c), androidOrigin];
  const passkeysHere = async (c: Context, userId: string) =>
    (await security.passkeys(userId)).filter((passkey) => passkey.rpId === rpIdOf(c));

  const hashCode = async (userId: string, value: string) =>
    isoBase64URL.fromBuffer(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${userId}:${value}`))));

  const claimChallenge = async (challenge: string) => {
    if (!(await claimNonce(`passkey:${challenge}`, Date.now() + setupLifetime * 1000))) throw expired;
  };

  async function requireCode(userId: string, input: string) {
    const sealed = await security.totpSecret(userId);
    if (!sealed) throw new DomainError('conflict', '尚未開啟兩步驟驗證');
    if (!(await security.beginAttempt(userId, Date.now()))) throw new DomainError('conflict', '錯誤次數太多,請 15 分鐘後再試');
    const value = input.replace(/[\s-]/g, '').toUpperCase();
    if (/^\d{6}$/.test(value)) {
      const step = await findTotpStep(await unseal(sealed), value);
      if (step === null || !(await security.claimTotpStep(userId, step))) {
        throw new DomainError('invalid', '驗證碼不正確或已經用過,請輸入下一組');
      }
    } else if (!(await security.claimRecoveryCode(userId, await hashCode(userId, value)))) {
      throw new DomainError('invalid', '備用碼不正確或已經用過');
    }
    await security.resetAttempts(userId);
  }

  async function issueRecoveryCodes(userId: string) {
    const codes = Array.from({ length: recoveryCodeCount }, () => createRandomCode(10));
    await security.replaceRecoveryCodes(userId, await Promise.all(codes.map((value) => hashCode(userId, value))));
    return codes.map((value) => value.match(/.{4}/g)!.join('-'));
  }

  async function verifyPasskey(c: Context, userId: string, challenge: string, response: AuthenticationResponseJSON) {
    const passkey = (await passkeysHere(c, userId)).find(({ id }) => id === response.id);
    if (!passkey) return false;
    const { verified, authenticationInfo } = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: passkeyOrigins(c),
      expectedRPID: passkey.rpId,
      requireUserVerification: false,
      credential: { id: passkey.id, publicKey: isoBase64URL.toBuffer(passkey.publicKey), counter: passkey.counter },
    }).catch(() => ({ verified: false, authenticationInfo: undefined }));
    if (!verified || !authenticationInfo) return false;
    await claimChallenge(challenge);
    await security.updateCounter(passkey.id, authenticationInfo.newCounter);
    return true;
  }

  async function challenge(c: Context, userId: string, bearer: boolean, usesPasskeys: boolean) {
    if (!(await security.totpSecret(userId))) return null;
    const passkeys = usesPasskeys ? await passkeysHere(c, userId) : [];
    const passkey = passkeys.length
      ? await generateAuthenticationOptions({
          rpID: rpIdOf(c),
          allowCredentials: passkeys.map(({ id }) => ({ id })),
          userVerification: 'preferred',
        })
      : null;
    return { token: await tokens.sign(audiences.signIn, { sub: userId, bearer, challenge: passkey?.challenge }, requestLifetime), passkey };
  }

  async function answer(c: Context, input: unknown) {
    const { data } = answerSchema.safeParse(input);
    const claims = await tokens.open(audiences.signIn, data?.token, signInClaims);
    if (!data || !claims) throw expired;
    const { sub: userId, bearer, challenge: expected } = claims;
    if ('code' in data) await requireCode(userId, data.code);
    else if (!expected || !(await verifyPasskey(c, userId, expected, data.passkey as unknown as AuthenticationResponseJSON))) {
      throw new DomainError('invalid', 'Passkey 驗證失敗,請重試或改用驗證碼');
    }
    return { userId, bearer };
  }

  const routes = new Hono();
  const handle = <T,>(path: string, schema: z.ZodType<T>, work: (c: Context, userId: string, input: T, session: Session) => Promise<unknown>) =>
    routes.post(`/security/${path}`, async (c) => {
      const request = await authenticate(c);
      if (request instanceof Response) return request;
      const input = schema.safeParse(request.input);
      if (!input.success) return c.json({ message: '輸入資料格式不正確' }, 400);
      return c.json((await work(c, request.session.subject, input.data, request.session)) ?? null);
    });

  handle('status', z.unknown(), async (_, userId) => {
    const [enabled, recoveryCodes, passkeys] = await Promise.all([
      security.totpSecret(userId).then(Boolean),
      security.countRecoveryCodes(userId),
      security.passkeys(userId),
    ]);
    return {
      enabled,
      recoveryCodes,
      passkeys: passkeys.map(({ id, name, rpId, createdAt }) => ({ id, name, rpId, createdAt })),
      canAddPasskey: enabled && passkeys.length < maxPasskeys,
    };
  });

  handle('sign-out-everywhere', z.unknown(), async (_, userId) => {
    await security.signOutEverywhere(userId, Date.now());
    await grants.revokeAll(userId);
  });

  handle('totp/begin', z.unknown(), async (_, userId, __, { issuedAt }) => {
    if (issuedAt < Date.now() - freshSignIn) throw new DomainError('forbidden', '為了安全,請先登出再重新登入,並在 10 分鐘內開啟');
    const value = createRandomCode(20);
    const { email } = await getUser(userId);
    const query = new URLSearchParams({ secret: value, issuer: 'KIIRO' });
    return {
      secret: value,
      uri: `otpauth://totp/KIIRO:${encodeURIComponent(email)}?${query}`,
      setup: await tokens.sign(audiences.totp, { sub: userId, secret: value }, setupLifetime),
    };
  });

  handle('totp/enable', totpSchema, async (_, userId, input) => {
    const setup = await tokens.open(audiences.totp, input.setup, totpClaims);
    if (setup?.sub !== userId) throw expired;
    const step = await findTotpStep(setup.secret, input.code.replace(/\s/g, ''));
    if (step === null) throw new DomainError('invalid', '驗證碼不正確,請確認手機時間後再試');
    if (!(await security.enableTotp(userId, await seal(setup.secret), step))) throw new DomainError('conflict', '已經開啟兩步驟驗證');
    return { recoveryCodes: await issueRecoveryCodes(userId) };
  });

  handle('challenge', z.unknown(), (c, userId) => challenge(c, userId, false, true));

  handle('totp/disable', disableSchema, async (c, userId, input) => {
    if ('code' in input) await requireCode(userId, input.code);
    else if ((await answer(c, input)).userId !== userId) throw expired;
    await security.disableTotp(userId);
  });

  handle('recovery-codes', codeSchema, async (_, userId, input) => {
    await requireCode(userId, input.code);
    return { recoveryCodes: await issueRecoveryCodes(userId) };
  });

  handle('passkeys/begin', codeSchema, async (c, userId, input) => {
    await requireCode(userId, input.code);
    const [user, passkeys] = await Promise.all([getUser(userId), passkeysHere(c, userId)]);
    if (passkeys.length >= maxPasskeys) throw new DomainError('conflict', `最多只能新增 ${maxPasskeys} 個 Passkey`);
    const options = await generateRegistrationOptions({
      rpName: 'KIIRO',
      rpID: rpIdOf(c),
      userID: isoUint8Array.fromUTF8String(userId),
      userName: user.email,
      userDisplayName: user.name,
      excludeCredentials: passkeys.map(({ id }) => ({ id })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
    });
    return { options, setup: await tokens.sign(audiences.passkey, { sub: userId, challenge: options.challenge }, requestLifetime) };
  });

  handle('passkeys/finish', passkeySchema, async (c, userId, input) => {
    const setup = await tokens.open(audiences.passkey, input.setup, passkeyClaims);
    if (setup?.sub !== userId || !(await security.totpSecret(userId))) throw expired;
    const { registrationInfo } = await verifyRegistrationResponse({
      response: input.response as unknown as RegistrationResponseJSON,
      expectedChallenge: setup.challenge,
      expectedOrigin: passkeyOrigins(c),
      expectedRPID: rpIdOf(c),
      requireUserVerification: false,
    }).catch(() => ({ registrationInfo: undefined }));
    if (!registrationInfo) throw new DomainError('invalid', '無法新增 Passkey,請重試');
    await claimChallenge(setup.challenge);
    const { id, publicKey, counter } = registrationInfo.credential;
    await security.addPasskey({
      id,
      userId,
      rpId: rpIdOf(c),
      publicKey: isoBase64URL.fromBuffer(publicKey),
      counter,
      name: input.name,
      createdAt: Date.now(),
    });
  });

  handle('passkeys/remove', passkeyIdSchema, (_, userId, input) => security.removePasskey(userId, input.id));

  return { routes, challenge, answer, signedOutAt: security.signedOutAt };
}

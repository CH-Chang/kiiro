import { createLocalGateway, createUsecases } from '@kiiro/core';
import {
  createGoogleRequest,
  createSheetsStore,
  createSpreadsheet,
  findSpreadsheet,
  prepareSpreadsheet,
  type GetAccessToken,
} from '@kiiro/storage/google-sheets';

interface DriveUser {
  user: { displayName: string; emailAddress?: string; photoLink?: string; permissionId: string };
}

export async function openDrive(getAccessToken: GetAccessToken) {
  const request = createGoogleRequest(getAccessToken);
  const [{ user: account }, existing] = await Promise.all([
    request<DriveUser>('https://www.googleapis.com/drive/v3/about?fields=user'),
    findSpreadsheet(request),
  ]);
  const spreadsheetId = existing ?? (await createSpreadsheet(request));
  if (existing) await prepareSpreadsheet(request, existing);

  const usecases = createUsecases({
    store: createSheetsStore(request, spreadsheetId, 30_000),
    createId: () => crypto.randomUUID(),
    createInviteCode: () => crypto.randomUUID(),
    now: () => new Date(),
  });
  const user = await usecases.users.signIn({
    subject: account.permissionId,
    email: account.emailAddress ?? '',
    emailVerified: true,
    name: account.displayName,
    photoUrl: account.photoLink ?? null,
  });
  return { user, gateway: createLocalGateway(usecases, user.id) };
}

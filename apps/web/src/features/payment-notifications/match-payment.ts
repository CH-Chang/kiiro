import type { PaymentMatch, PaymentPatterns } from '../../platform/native-plugins.js';

const maxTextLength = 600;

const compile = (label: string, pattern: string) => {
  try {
    return new RegExp(pattern);
  } catch {
    throw new Error(`${label}正則格式不正確`);
  }
};

export const compilePatterns = (patterns: PaymentPatterns) => ({
  include: compile('條件', patterns.includePattern),
  exclude: patterns.excludePattern ? compile('排除', patterns.excludePattern) : null,
  amount: compile('金額', patterns.amountPattern),
  item: patterns.itemPattern ? compile('項目', patterns.itemPattern) : null,
});

const capture = (match: RegExpExecArray | null | undefined) =>
  match ? (match.slice(1).find((group) => group !== undefined) ?? match[0]).trim() : '';

export function matchPayment(patterns: PaymentPatterns, notification: string): PaymentMatch {
  const { include, exclude, amount, item } = compilePatterns(patterns);
  const text = notification.slice(0, maxTextLength);
  if (!include.test(text)) return { status: 'not-included' };
  if (exclude?.test(text)) return { status: 'excluded' };
  const value = Number(capture(amount.exec(text)).replaceAll(',', ''));
  if (!(value > 0)) return { status: 'no-amount' };
  return { status: 'matched', amount: value, item: capture(item?.exec(text)) };
}

export const digitAt = (amount: string, place: number) => Math.floor((Number(amount) || 0) / 10 ** place) % 10;

export function replaceDigit(amount: string, place: number, digit: number) {
  const whole = Math.floor(Number(amount) || 0);
  const next = whole + (digit - digitAt(amount, place)) * 10 ** place;
  return next ? String(next) : '';
}

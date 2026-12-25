export type Crop = [left: number, top: number, width: number, height: number];

export const cardRatio = 1.586;
const ratioTolerance = 0.07;
const blankShare = 0.985;
const whiteness = 236;
const opaque = 215;

export const isCardShaped = (width: number, height: number) =>
  Math.abs(Math.max(width, height) / Math.min(width, height) / cardRatio - 1) <= ratioTolerance;

export function findCrop(pixels: ArrayLike<number>, width: number, height: number): Crop | null {
  const isBlank = (x: number, y: number) => {
    const at = (y * width + x) * 4;
    return pixels[at + 3] < opaque || Math.min(pixels[at], pixels[at + 1], pixels[at + 2]) >= whiteness;
  };
  const isBlankLine = (length: number, blankAt: (index: number) => boolean) => {
    let blank = 0;
    for (let index = 0; index < length; index++) if (blankAt(index)) blank++;
    return blank >= length * blankShare;
  };
  const isBlankRow = (y: number) => isBlankLine(width, (x) => isBlank(x, y));
  const isBlankColumn = (x: number) => isBlankLine(height, (y) => isBlank(x, y));

  let [left, top, right, bottom] = [0, 0, width, height];
  while (top < bottom && isBlankRow(top)) top++;
  while (bottom > top && isBlankRow(bottom - 1)) bottom--;
  while (left < right && isBlankColumn(left)) left++;
  while (right > left && isBlankColumn(right - 1)) right--;

  const isTrimmed = right - left < width || bottom - top < height;
  return isTrimmed && isCardShaped(right - left, bottom - top) ? [left, top, right - left, bottom - top] : null;
}

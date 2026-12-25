import { cardRatio, findCrop, type Crop } from './card-crop.js';

const longSide = 480;
const shortSide = Math.round(longSide / cardRatio);
const maxLength = 45_000;

function draw(source: CanvasImageSource, [left, top, sourceWidth, sourceHeight]: Crop, width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const [w, h] = [width / scale, height / scale];
  context.drawImage(source, left + (sourceWidth - w) / 2, top + (sourceHeight - h) / 2, w, h, 0, 0, width, height);
  return { canvas, context };
}

export async function readCardImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('無法讀取這張圖片');
  });
  const shrink = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const [width, height] = [bitmap.width, bitmap.height].map((side) => Math.max(1, Math.round(side * shrink)));
  const { canvas: scaled, context } = draw(bitmap, [0, 0, bitmap.width, bitmap.height], width, height);
  bitmap.close();
  const crop = findCrop(context.getImageData(0, 0, width, height).data, width, height) ?? [0, 0, width, height];
  const { canvas } = crop[2] < crop[3] ? draw(scaled, crop, shortSide, longSide) : draw(scaled, crop, longSide, shortSide);
  for (const quality of [0.8, 0.6, 0.4, 0.2]) {
    const url = canvas.toDataURL('image/webp', quality);
    if (url.length <= maxLength) return url;
  }
  throw new Error('圖片內容太複雜,請換一張');
}

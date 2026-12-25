const width = 480;
const height = Math.round(width / 1.586);
const maxLength = 45_000;

export async function readCardImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('無法讀取這張圖片');
  });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const scale = Math.max(width / bitmap.width, height / bitmap.height);
  const [w, h] = [bitmap.width * scale, bitmap.height * scale];
  canvas.getContext('2d')!.drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h);
  bitmap.close();
  for (const quality of [0.8, 0.6, 0.4, 0.2]) {
    const url = canvas.toDataURL('image/webp', quality);
    if (url.length <= maxLength) return url;
  }
  throw new Error('圖片內容太複雜,請換一張');
}

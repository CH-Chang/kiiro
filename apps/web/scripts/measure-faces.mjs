import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { findCrop } from '../src/features/cards/card-crop.ts';

const source = new URL('../catalog-source/', import.meta.url);
const origin = 'https://tw-card-catalog.gnehs.net';
const pending = JSON.parse(readFileSync(new URL('cards-expanded.json', source), 'utf8')).filter(({ faceUrl }) => faceUrl);
const faces = {};
const round = (value) => Math.round(value * 10_000) / 10_000;

async function measure({ id, faceUrl }) {
  const response = await fetch(origin + faceUrl, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const image = sharp(Buffer.from(await response.arrayBuffer())).ensureAlpha().raw();
  const { data, info } = await image.toBuffer({ resolveWithObject: true });
  const [left, top, width, height] = findCrop(data, info.width, info.height) ?? [0, 0, info.width, info.height];
  const crop = [left / info.width, top / info.height, width / info.width, height / info.height].map(round);
  faces[id] = { ratio: round(width / height), ...(width * height < info.width * info.height && { crop }) };
}

async function work() {
  for (let card = pending.pop(); card; card = pending.pop()) {
    await measure(card).catch((error) => console.warn(card.id, error.message));
  }
}

await Promise.all(Array.from({ length: 8 }, work));
const lines = Object.keys(faces).sort().map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(faces[id])}`);
writeFileSync(new URL('faces.json', source), `{\n${lines.join(',\n')}\n}\n`);

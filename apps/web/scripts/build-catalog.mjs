import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(`catalog-source/${name}.json`, root), 'utf8'));
const origin = 'https://tw-card-catalog.gnehs.net';

const faces = read('faces');

const catalog = {
  banks: read('banks').map(({ code, shortName, name }) => ({ code, name: shortName || name })),
  cards: read('cards-expanded').map(({ id, bank, name, faceUrl, isActive, status }) => ({
    id,
    bankCode: bank.code,
    name: name.trim(),
    imageUrl: faceUrl ? origin + faceUrl : null,
    face: faces[id],
    discontinued: !isActive || status !== 'active',
  })),
};

mkdirSync(new URL('public/catalog/', root), { recursive: true });
writeFileSync(new URL('public/catalog/catalog.json', root), JSON.stringify(catalog));

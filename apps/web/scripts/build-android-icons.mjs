import { mkdir, readFile, writeFile } from 'node:fs/promises';

const source = new URL('../src/shared/ui/icons.ts', import.meta.url);
const icons = new URL('.', import.meta.resolve('lucide-react/icons/pencil'));
const target = new URL('../android/design/src/main/res/drawable/', import.meta.url);

const number = (value) => Number(value ?? 0);

const roundedRect = ({ x, y, width, height, rx, ry }) => {
  const [left, top, w, h] = [x, y, width, height].map(number);
  const r = number(rx ?? ry);
  const corner = (dx, dy) => (r ? `a${r},${r} 0 0 1 ${dx},${dy}` : '');
  return `M${left + r},${top}h${w - 2 * r}${corner(r, r)}v${h - 2 * r}${corner(-r, r)}h${2 * r - w}${corner(-r, -r)}v${2 * r - h}${corner(r, -r)}z`;
};

const shapes = {
  path: ({ d }) => d,
  circle: ({ cx, cy, r }) => `M${number(cx) - number(r)},${cy}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`,
  rect: roundedRect,
  line: ({ x1, y1, x2, y2 }) => `M${x1},${y1}L${x2},${y2}`,
  polyline: ({ points }) => `M${points.trim().replaceAll(/\s+/g, 'L')}`,
};

const toVector = (node) => `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
${node
  .map(
    ([shape, attributes]) => `    <path
        android:pathData="${shapes[shape](attributes)}"
        android:strokeColor="#000"
        android:strokeLineCap="round"
        android:strokeLineJoin="round"
        android:strokeWidth="2" />`,
  )
  .join('\n')}
</vector>
`;

async function readNode(file) {
  const text = await readFile(new URL(file, icons), 'utf8');
  const alias = /export \{ default \} from '\.\/([^']+)'/.exec(text)?.[1];
  return alias ? readNode(alias) : (await import(new URL(file, icons))).__iconData.node;
}

const names = [...(await readFile(source, 'utf8')).matchAll(/icons\/([a-z\d-]+)'/g)].map(([, name]) => name);
await mkdir(target, { recursive: true });
for (const name of names) {
  await writeFile(new URL(`icon_${name.replaceAll('-', '_')}.xml`, target), toVector(await readNode(`${name}.mjs`)));
}

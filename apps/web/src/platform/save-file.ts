import { isNative } from './native-plugins.js';

async function shareFile(name: string, content: string) {
  const [{ Directory, Encoding, Filesystem }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);
  const path = name.replace(/[\\/:*?"<>|]/g, '_');
  const { uri } = await Filesystem.writeFile({
    path,
    data: content,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  await Share.share({ title: name, files: [uri] });
}

function downloadFile(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

export const saveCsv = async (name: string, csv: string) => (isNative ? shareFile : downloadFile)(name, `\uFEFF${csv}`);

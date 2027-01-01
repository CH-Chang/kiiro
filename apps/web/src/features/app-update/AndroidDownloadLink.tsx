import { isNative } from '../../platform/native-plugins.js';
import { Download } from '../../shared/ui/icons.js';

const releasePage = 'https://github.com/CH-Chang/kiiro/releases/latest';

export function AndroidDownloadLink({ className = 'inline-flex min-h-11 items-center gap-2 text-sm underline' }: { className?: string }) {
  if (isNative) return null;
  return (
    <a href={releasePage} target="_blank" rel="noreferrer" className={className}>
      <Download size={16} aria-hidden />
      下載 Android App
    </a>
  );
}

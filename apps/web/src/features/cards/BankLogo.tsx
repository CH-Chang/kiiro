import { useState } from 'react';

export function BankLogo({ code, className = 'size-5' }: { code: string; className?: string }) {
  const [loadedCode, setLoadedCode] = useState<string | null>(null);
  const [failedCode, setFailedCode] = useState<string | null>(null);
  if (!code || failedCode === code) return null;
  const loading = loadedCode !== code;
  return (
    <span className={`block shrink-0 overflow-hidden rounded ${loading ? 'skeleton' : ''} ${className}`}>
      <img
        src={`${import.meta.env.BASE_URL}bank-logos/${code}.jpg`}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={() => setLoadedCode(code)}
        onError={() => setFailedCode(code)}
        className={`size-full bg-white object-contain transition-opacity duration-300 ${loading ? 'opacity-0' : ''}`}
      />
    </span>
  );
}

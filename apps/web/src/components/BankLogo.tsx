import React, { useState } from 'react';
import type { Bank } from '../services/api';

interface BankLogoProps {
  bank?: Bank | null;
  bankName?: string;
  bankCode?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
}

export const BankLogo: React.FC<BankLogoProps> = ({
  bank,
  bankName,
  bankCode,
  className = '',
  size = 'md',
  showName = false,
}) => {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  const code = bank?.code || bankCode || '';
  const name = bank?.shortName || bank?.name || bankName || '銀行';
  const initialUrl =
    bank?.logoUrl ||
    (code ? `/bank-logos/${code}.jpg` : null) ||
    (code ? `https://raw.githubusercontent.com/eyzim/BankinTaiwan/master/assets/images/bankLogo/${code}.jpg` : null);

  const currentSrc = imgSrc || initialUrl;

  // 尺寸規範
  const sizeClasses = {
    sm: 'h-5 max-w-[80px]',
    md: 'h-6 max-w-[110px]',
    lg: 'h-8 max-w-[140px]',
  };

  const badgeSizeClasses = {
    sm: 'w-5 h-5 text-[10px]',
    md: 'w-6 h-6 text-xs',
    lg: 'w-8 h-8 text-sm',
  };

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      {currentSrc && !loadError ? (
        <div className="bg-white/95 dark:bg-white/90 p-0.5 rounded px-1 flex items-center justify-center shadow-xs border border-white/20">
          <img
            src={currentSrc}
            alt={name}
            onError={() => {
              if (currentSrc && !currentSrc.includes('/bank-logos/') && code) {
                setImgSrc(`/bank-logos/${code}.jpg`);
              } else if (code && !currentSrc?.includes('githubusercontent')) {
                setImgSrc(`https://raw.githubusercontent.com/eyzim/BankinTaiwan/master/assets/images/bankLogo/${code}.jpg`);
              } else {
                setLoadError(true);
              }
            }}
            className={`${sizeClasses[size]} object-contain`}
            loading="lazy"
          />
        </div>
      ) : (
        <div
          className={`${badgeSizeClasses[size]} rounded-md font-bold flex items-center justify-center bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 border border-stone-300 dark:border-stone-600 shadow-xs shrink-0`}
        >
          {name.slice(0, 2)}
        </div>
      )}
      {showName && (
        <span className="text-xs font-medium text-stone-700 dark:text-stone-300 truncate">
          {name}
        </span>
      )}
    </div>
  );
};

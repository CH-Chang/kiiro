import React, { useState, useEffect } from 'react';
import { MaterialSpinner } from './MaterialSpinner.js';

export interface CardImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  spinnerSize?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  hoverScale?: boolean;
}

export const CardImage: React.FC<CardImageProps> = ({
  src,
  alt,
  className = '',
  imgClassName = '',
  spinnerSize = 'md',
  hoverScale = true,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!src) {
      setIsLoading(false);
      setHasError(false);
      return;
    }
    setIsLoading(true);
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return null;
  }

  return (
    <>
      {isLoading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs transition-opacity duration-300">
          <MaterialSpinner size={spinnerSize} />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setIsLoading(false);
          setHasError(true);
        }}
        className={`absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none transition-all duration-300 ${
          isLoading ? 'opacity-0 scale-98' : 'opacity-100 scale-100'
        } ${hoverScale ? 'group-hover:scale-105' : ''} ${imgClassName} ${className}`}
      />
    </>
  );
};

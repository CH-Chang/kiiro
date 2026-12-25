import { useCatalogImage } from '../../shared/queries.js';
import { useState, type CSSProperties, type PointerEvent } from 'react';

function tilt({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) {
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  currentTarget.dataset.active = '';
  currentTarget.style.setProperty('--tilt-x', String(((clientX - left) / width) * 2 - 1));
  currentTarget.style.setProperty('--tilt-y', String(((clientY - top) / height) * 2 - 1));
}

function settle({ currentTarget }: PointerEvent<HTMLElement>) {
  delete currentTarget.dataset.active;
  currentTarget.style.setProperty('--tilt-x', '0');
  currentTarget.style.setProperty('--tilt-y', '0');
}

const hueOf = (text: string) => [...text].reduce((hash, character) => (hash * 31 + character.codePointAt(0)!) % 360, 7);

interface CardFaceProps {
  bankName: string;
  name: string;
  imageUrl: string | null;
  catalogId?: string | null;
  lastFour?: string;
  thumbnail?: boolean;
}

export function CardFace({ bankName, name, imageUrl: ownImage, catalogId, lastFour, thumbnail }: CardFaceProps) {
  const catalogImage = useCatalogImage(ownImage ? null : catalogId);
  const imageUrl = ownImage ?? catalogImage;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const showImage = imageUrl && failedUrl !== imageUrl;
  const loaded = showImage && loadedUrl === imageUrl;
  return (
    <div
      onPointerMove={tilt}
      onPointerLeave={settle}
      onPointerCancel={settle}
      className={`tilt relative aspect-[1.586] overflow-hidden ${thumbnail ? 'rounded' : 'rounded-[10px]'} bg-[#1b1b1d] text-[#f6f5f1] ${showImage && !loaded ? 'card-loading' : ''}`}
    >
      <div
        className={`card-print flex size-full flex-col justify-between p-[8%] transition-opacity duration-500 ${loaded ? 'opacity-0' : ''}`}
        style={{ '--hue': hueOf(bankName + name) } as CSSProperties}
      >
        {!thumbnail && (
          <>
            <span className="truncate text-sm">{bankName}</span>
            <span className="card-chip" />
            <span className="line-clamp-2 font-bold">{name}</span>
          </>
        )}
      </div>
      {showImage && (
        <img
          src={imageUrl}
          alt=""
          draggable={false}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoadedUrl(imageUrl)}
          onError={() => setFailedUrl(imageUrl)}
          className={`absolute inset-0 size-full object-contain transition-opacity duration-500 ${loaded ? '' : 'opacity-0'}`}
        />
      )}
      {lastFour && (
        <span className="absolute bottom-2 right-2 rounded bg-black/75 px-2 py-0.5 text-sm text-white">•••• {lastFour}</span>
      )}
    </div>
  );
}

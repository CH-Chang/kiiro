import { useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { useCatalogCard } from '../../shared/queries.js';
import { cardRatio, isCardShaped, type Crop } from './card-crop.js';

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

const percent = (value: number) => `${value * 100}%`;

function frameOf(ratio: number): CSSProperties {
  if (!isCardShaped(ratio, 1)) return { width: '100%', height: '100%' };
  return ratio < 1
    ? { height: '100%', aspectRatio: 1 / cardRatio, borderRadius: '6.35% / 4%' }
    : { width: '100%', aspectRatio: cardRatio, borderRadius: '4% / 6.35%' };
}

const cropStyle = ([left, top, width, height]: Crop): CSSProperties => ({
  left: percent(-left / width),
  top: percent(-top / height),
  width: percent(1 / width),
  height: percent(1 / height),
});

interface CardFaceProps {
  bankName: string;
  name: string;
  imageUrl: string | null;
  catalogId?: string | null;
  lastFour?: string;
  thumbnail?: boolean;
  children?: ReactNode;
}

export function CardFace({ bankName, name, imageUrl: ownImage, catalogId, lastFour, thumbnail, children }: CardFaceProps) {
  const listed = useCatalogCard(catalogId);
  const imageUrl = ownImage ?? listed?.imageUrl ?? null;
  const face = listed?.imageUrl === imageUrl ? listed?.face : undefined;
  const [naturalRatio, setNaturalRatio] = useState(cardRatio);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const showImage = imageUrl && failedUrl !== imageUrl;
  const loaded = showImage && loadedUrl === imageUrl;
  const ratio = showImage ? (face?.ratio ?? (loaded ? naturalRatio : cardRatio)) : cardRatio;
  const isLoose = !isCardShaped(ratio, 1);
  return (
    <div className="grid aspect-[1.586] place-items-center">
      <div
        onPointerMove={tilt}
        onPointerLeave={settle}
        onPointerCancel={settle}
        style={frameOf(ratio)}
        className={`tilt relative overflow-hidden text-[#f6f5f1] ${isLoose ? 'tilt-loose' : ''} ${loaded ? '' : 'bg-[#1b1b1d]'} ${showImage && !loaded ? 'card-loading' : ''}`}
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
            onLoad={({ currentTarget }) => {
              setNaturalRatio(currentTarget.naturalWidth / currentTarget.naturalHeight);
              setLoadedUrl(imageUrl);
            }}
            style={face?.crop && cropStyle(face.crop)}
            onError={() => setFailedUrl(imageUrl)}
            className={`absolute inset-0 size-full max-w-none ${isLoose ? 'object-contain' : 'object-fill'} transition-opacity duration-500 ${loaded ? '' : 'opacity-0'}`}
          />
        )}
        {lastFour && (
          <span className="absolute bottom-2 right-2 rounded bg-black/75 px-2 py-0.5 text-sm text-white">•••• {lastFour}</span>
        )}
        {children}
      </div>
    </div>
  );
}

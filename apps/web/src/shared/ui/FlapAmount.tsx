import type { CSSProperties } from 'react';
import { formatAmount } from '../format.js';

export function FlapAmount({ value }: { value: number }) {
  const text = formatAmount(value);
  return (
    <span role="img" aria-label={text} className="inline-flex font-figure">
      {[...text].map((character, index) => (
        <span
          key={`${text.length - index}${character}`}
          className={/\d/.test(character) ? 'flap' : ''}
          style={{ '--index': index } as CSSProperties}
        >
          {character}
        </span>
      ))}
    </span>
  );
}

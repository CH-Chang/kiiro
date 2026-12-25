import { formatAmount } from '../format.js';
import { prefersReducedMotion } from '../motion.js';

const strokes = 18;
const pageTransition = 420;

export async function celebrate(reward: number) {
  const layer = document.createElement('div');
  layer.className = 'pointer-events-none fixed inset-0 z-50 grid place-items-center';
  const message = document.createElement('p');
  message.setAttribute('role', 'status');
  message.className = 'rounded-xl bg-marker px-6 py-3 text-3xl font-bold text-black shadow-2xl [grid-area:1/1]';
  message.textContent = `省下 $${formatAmount(reward)}`;
  layer.append(message);
  document.body.append(layer);

  if (!prefersReducedMotion()) {
    for (let index = 0; index < strokes; index += 1) {
      const angle = (index / strokes) * 360 + Math.random() * 14;
      const distance = 130 + Math.random() * 150;
      const stroke = document.createElement('span');
      stroke.className = `h-2 w-14 rounded-sm [grid-area:1/1] ${index % 3 ? 'bg-marker' : 'bg-ink'}`;
      layer.prepend(stroke);
      stroke.animate(
        [
          { transform: `rotate(${angle}deg) translateX(20px) scaleX(0)`, opacity: 1 },
          { transform: `rotate(${angle}deg) translateX(${distance}px) scaleX(1)`, opacity: 1, offset: 0.45 },
          { transform: `rotate(${angle}deg) translateX(${distance * 1.35}px) scaleX(0)`, opacity: 0 },
        ],
        { duration: 1000, delay: pageTransition, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' },
      );
    }
  }
  await message.animate(
    [
      { transform: 'scale(0.4) rotate(-8deg)', opacity: 0 },
      { transform: 'scale(1.08) rotate(-3deg)', opacity: 1, offset: 0.18 },
      { transform: 'scale(1) rotate(-3deg)', opacity: 1, offset: 0.8 },
      { transform: 'scale(1) rotate(-3deg) translateY(-24px)', opacity: 0 },
    ],
    { duration: 1700, delay: pageTransition, easing: 'ease-out', fill: 'both' },
  ).finished;
  layer.remove();
}

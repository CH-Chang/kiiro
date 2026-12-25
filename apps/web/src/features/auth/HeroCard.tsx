import { useEffect, useRef } from 'react';

export function HeroCard() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    let unmount: (() => void) | undefined;
    import('./hero-scene.js')
      .then(({ mountHeroScene }) => {
        if (active) unmount = mountHeroScene(ref.current!);
      })
      .catch(console.error);
    return () => {
      active = false;
      unmount?.();
    };
  }, []);

  return <div ref={ref} aria-hidden className="relative h-64 cursor-pointer sm:h-80 md:h-[36rem] [&>canvas]:absolute [&>canvas]:inset-0 [&>canvas]:animate-[fade_900ms]" />;
}

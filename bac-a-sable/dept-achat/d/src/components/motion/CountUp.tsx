import gsap from 'gsap';
import { useEffect, useState } from 'react';
import { animationsEnabled } from './motionPrefs';

interface CountUpProps {
  value: number;
  format: (n: number) => string;
  duration?: number;
}

/** Compteur GSAP : de 0 à la valeur réelle. Affiche directement la valeur si les animations sont coupées. */
export function CountUp({ value, format, duration = 1.5 }: CountUpProps) {
  const enabled = animationsEnabled();
  const [display, setDisplay] = useState(enabled ? 0 : value);

  useEffect(() => {
    if (!animationsEnabled()) {
      setDisplay(value);
      return undefined;
    }
    const state = { v: 0 };
    const tween = gsap.to(state, {
      v: value,
      duration,
      ease: 'power3.out',
      onUpdate: () => setDisplay(state.v),
      onComplete: () => setDisplay(value),
    });
    return () => {
      tween.kill();
    };
  }, [value, duration]);

  return <span>{format(display)}</span>;
}

import { useLayoutEffect, useRef } from 'react';
import { animationsEnabled } from '../motion/motionPrefs';
import { gsap } from '../motion/vie';

/**
 * Visuel organique du bandeau d'accueil (esprit V18) : une corolle de pétales en aplats lavande.
 * Décoratif (aria-hidden). Il s'ouvre une fois à l'arrivée, puis tourne d'un cran à chaque
 * changement de période (pas de boucle) : le décor accuse réception du geste.
 */
export function VisuelOrganique({ cle }: { cle: string | number }) {
  const ref = useRef<SVGGElement | null>(null);
  const premier = useRef(true);
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g || !animationsEnabled()) return;
    const petales = g.querySelectorAll('[data-petale]');
    if (premier.current) {
      premier.current = false;
      gsap.fromTo(petales, { scale: 0.86, rotate: -18, transformOrigin: '50% 100%' }, { scale: 1, rotate: 0, duration: 1.1, ease: 'power3.out', stagger: 0.03 });
      return;
    }
    gsap.fromTo(g, { rotate: 0, transformOrigin: '50% 50%' }, { rotate: 30, duration: 0.9, ease: 'power3.inOut', clearProps: 'transform' });
  }, [cle]);
  const couleurs = ['#cbbdff', '#b9a6ff', '#a68ffb', '#d8ccff', '#9f86f7', '#c2b2ff', '#e1d8ff', '#ad97fb'];
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 240 240" className="h-full w-full">
      <g ref={ref}>
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 30} 120 120)`}>
            <path
              data-petale
              d="M120 120 C 96 92, 98 46, 120 22 C 142 46, 144 92, 120 120 Z"
              fill={couleurs[i % couleurs.length]}
              opacity={0.92}
            />
          </g>
        ))}
        <circle cx="120" cy="120" r="16" fill="#f4f1ff" />
        <circle cx="120" cy="120" r="7" fill="#8f78f5" />
      </g>
    </svg>
  );
}

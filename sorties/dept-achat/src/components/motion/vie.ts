import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useLayoutEffect, type DependencyList, type RefObject } from 'react';
import { animationsEnabled } from './motionPrefs';

gsap.registerPlugin(ScrollTrigger, Flip, SplitText);
// Exposé pour les outils de l'atelier (attente de la fin des animations avant une capture).
if (typeof window !== 'undefined') (window as unknown as { gsap: typeof gsap }).gsap = gsap;

export { gsap, Flip, ScrollTrigger, SplitText };

export const EASE = 'power3.out';

/**
 * Entrée chorégraphiée d'un écran, une seule fois par montage :
 * titre [data-titre] découpé en mots (SplitText, masque), puis [data-entree] en décalé.
 * Le contenu part d'un état VISIBLE (opacité 0,35, décalage court) : sans JavaScript, tout est lisible.
 * Les blocs [data-revele] plus bas glissent en place à leur arrivée au défilement (ScrollTrigger, une fois),
 * sans baisse d'opacité.
 */
export function useVieEcran(ref: RefObject<HTMLElement | null>, deps: DependencyList = []) {
  useLayoutEffect(() => {
    const racine = ref.current;
    if (!racine || !animationsEnabled()) return undefined;
    const mm = gsap.matchMedia();
    mm.add(
      { normal: '(prefers-reduced-motion: no-preference)', mobile: '(max-width: 767px)' },
      (ctx) => {
        const { normal, mobile } = ctx.conditions as { normal: boolean; mobile: boolean };
        if (!normal) return;
        const amplitude = mobile ? 10 : 16;
        const tl = gsap.timeline({ defaults: { ease: EASE } });
        const titre = racine.querySelector<HTMLElement>('[data-titre]');
        if (titre) {
          const split = SplitText.create(titre, { type: 'words', mask: 'words' });
          tl.from(split.words, { yPercent: 100, duration: 0.6, stagger: 0.05 }, 0);
        }
        const blocs = gsap.utils.toArray<HTMLElement>(racine.querySelectorAll('[data-entree]'));
        if (blocs.length) {
          tl.from(blocs, { y: amplitude, opacity: 0.35, duration: 0.55, stagger: 0.06, clearProps: 'transform,opacity' }, 0.12);
        }
        // Dévoilements au défilement : posés dans une tâche à part, après la première image, pour ne
        // pas allonger la tâche du rendu initial (les blocs concernés sont sous la ligne de flottaison).
        const differe = window.setTimeout(() => {
          ctx.add(() => {
            gsap.utils.toArray<HTMLElement>(racine.querySelectorAll('[data-revele]')).forEach((el) => {
              // Déplacement seul, sans baisse d'opacité : un bloc pas encore atteint reste lisible et
              // contrasté (un audit ou un lecteur qui ne défile pas le voit à pleine opacité).
              gsap.from(el, {
                y: amplitude * 1.5,
                duration: 0.7,
                ease: EASE,
                clearProps: 'transform,opacity',
                scrollTrigger: { trigger: el, start: 'top 88%', once: true },
              });
            });
            gsap.utils.toArray<HTMLElement>(racine.querySelectorAll('[data-barre]')).forEach((el, i) => {
              gsap.from(el, {
                scaleX: 0,
                duration: 0.8,
                delay: (i % 6) * 0.05,
                ease: EASE,
                scrollTrigger: { trigger: el, start: 'top 92%', once: true },
              });
            });
          });
        }, 0);
        return () => window.clearTimeout(differe);
      },
      racine,
    );
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

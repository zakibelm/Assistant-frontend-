import { useLayoutEffect, useRef } from 'react';
import { animationsEnabled } from '../motion/motionPrefs';
import { gsap } from '../motion/vie';
import { formatCurrencyFrCA } from '../../services/financeClient';

interface JaugeProps {
  budgetCents: number;
  realiseCents: number;
  engageCents: number;
  currency: string;
  monthsWindow: 3 | 6 | 12;
  demo: boolean;
}

const POURCENT = new Intl.NumberFormat('fr-CA', { style: 'percent', maximumFractionDigits: 1 });

/**
 * Animation signature : l'enveloppe budgétaire en une barre. Le réalisé se remplit, l'engagé
 * s'empile derrière, le disponible se lit en creux. Les segments sont des calques pleine largeur
 * réduits par scaleX (transform seulement) ; les montants exacts sont écrits dès le départ.
 * Au changement de période, les segments glissent de leurs anciennes proportions aux nouvelles.
 */
export function Jauge({ budgetCents, realiseCents, engageCents, currency, monthsWindow, demo }: JaugeProps) {
  const realiseRef = useRef<HTMLDivElement | null>(null);
  const engageRef = useRef<HTMLDivElement | null>(null);
  const legendeRef = useRef<HTMLDListElement | null>(null);
  const precedent = useRef<{ r: number; e: number } | null>(null);

  const base = Math.max(budgetCents, realiseCents + engageCents, 1);
  const r = Math.min(1, realiseCents / base);
  const e = Math.min(1, (realiseCents + engageCents) / base);
  const disponibleCents = budgetCents - realiseCents - engageCents;
  const depassement = disponibleCents < 0;
  const part = (c: number) => (budgetCents > 0 ? POURCENT.format(c / budgetCents) : '—');
  const money = (c: number) => formatCurrencyFrCA(c, currency);

  useLayoutEffect(() => {
    const segR = realiseRef.current;
    const segE = engageRef.current;
    if (!segR || !segE) return;
    const avant = precedent.current;
    precedent.current = { r, e };
    if (!animationsEnabled()) return;
    if (!avant) {
      // Arrivée sur le tableau de bord, une fois : le réalisé se remplit, puis l'engagé s'empile.
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.fromTo(segR, { scaleX: 0 }, { scaleX: r, duration: 0.9 }, 0.2)
        .fromTo(segE, { scaleX: 0 }, { scaleX: e, duration: 0.9 }, 0.38);
      return;
    }
    if (avant.r === r && avant.e === e) return;
    // Changement de période : les segments glissent vers leurs nouvelles proportions.
    gsap.fromTo(segR, { scaleX: avant.r }, { scaleX: r, duration: 0.6, ease: 'power3.inOut' });
    gsap.fromTo(segE, { scaleX: avant.e }, { scaleX: e, duration: 0.6, ease: 'power3.inOut', delay: 0.04 });
    const valeurs = legendeRef.current?.querySelectorAll('[data-valeur]');
    if (valeurs?.length) gsap.fromTo(valeurs, { y: 6, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.3, stagger: 0.04, ease: 'power2.out', clearProps: 'transform,opacity' });
  }, [r, e]);

  const description = `Réalisé ${money(realiseCents)} (${part(realiseCents)}), engagé ${money(engageCents)} (${part(engageCents)}), ${
    depassement ? `dépassement ${money(-disponibleCents)}` : `disponible ${money(disponibleCents)} (${part(disponibleCents)})`
  } sur un budget de ${money(budgetCents)}.`;

  return (
    <section
      aria-labelledby="titre-jauge"
      data-preuve
      className="carte p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="titre-jauge" className="font-display text-base font-semibold text-[var(--color-encre)]">
            Enveloppe budgétaire
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--color-encre-2)]">
            Dotations, économies et avoirs sur {monthsWindow} mois
          </p>
        </div>
        {demo && <span className="pastille-demo">Démo</span>}
      </div>

      <p className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className={`chiffres font-display text-[30px] font-bold leading-none sm:text-[40px] ${depassement ? 'text-[var(--color-negatif)]' : 'text-[var(--color-positif)]'}`}>
          {money(Math.abs(disponibleCents))}
        </span>
        <span className="text-[15px] text-[var(--color-encre-2)]">
          {depassement ? 'de dépassement' : 'disponibles'} sur <span className="chiffres font-semibold text-[var(--color-encre)]">{money(budgetCents)}</span>
        </span>
      </p>

      <div role="img" aria-label={description} className="jauge-piste mt-5 h-6 sm:h-7">
        <div ref={engageRef} className="jauge-segment bg-[var(--color-cyan)]" style={{ transform: `scaleX(${e})` }} />
        <div ref={realiseRef} className="jauge-segment bg-[var(--color-accent)]" style={{ transform: `scaleX(${r})` }} />
      </div>

      <dl ref={legendeRef} className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 min-[460px]:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--color-accent)]" />
          <div>
            <dt className="text-[13px] font-semibold text-[var(--color-encre)]">Réalisé</dt>
            <dd data-valeur className="chiffres text-[15px] text-[var(--color-encre)]">
              {money(realiseCents)} <span className="text-[13px] text-[var(--color-encre-2)]">· {part(realiseCents)}</span>
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--color-cyan)]" />
          <div>
            <dt className="text-[13px] font-semibold text-[var(--color-encre)]">Engagé non réalisé</dt>
            <dd data-valeur className="chiffres text-[15px] text-[var(--color-encre)]">
              {money(engageCents)} <span className="text-[13px] text-[var(--color-encre-2)]">· {part(engageCents)}</span>
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[var(--color-positif)] bg-[var(--color-positif-doux)]" />
          <div>
            <dt className="text-[13px] font-semibold text-[var(--color-encre)]">{depassement ? 'Dépassement' : 'Disponible'}</dt>
            <dd data-valeur className={`chiffres text-[15px] ${depassement ? 'text-[var(--color-negatif)]' : 'text-[var(--color-positif)]'}`}>
              {money(Math.abs(disponibleCents))} <span className="text-[13px] text-[var(--color-encre-2)]">· {part(Math.abs(disponibleCents))}</span>
            </dd>
          </div>
        </div>
      </dl>
    </section>
  );
}

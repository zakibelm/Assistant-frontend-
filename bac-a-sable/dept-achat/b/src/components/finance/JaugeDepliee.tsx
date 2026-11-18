import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { animationsEnabled } from '../motion/motionPrefs';
import { EASE, Flip, gsap } from '../motion/vie';
import { formatCurrencyFrCA } from '../../services/financeClient';
import type { FinancialTransactionRecord } from '../../types/finance';

type Segment = 'realise' | 'engage' | 'dotations';

interface JaugeDeplieeProps {
  budgetCents: number;
  transactions: FinancialTransactionRecord[];
  currency: string;
  demo: boolean;
}

const POURCENT = new Intl.NumberFormat('fr-CA', { style: 'percent', maximumFractionDigits: 1 });
const STATUTS: Record<FinancialTransactionRecord['status'], string> = {
  posted: 'Comptabilisée',
  approved: 'Approuvée',
  pending: 'En attente',
};

const appartient = (s: Segment, t: FinancialTransactionRecord) =>
  s === 'dotations' ? t.kind === 'revenue' : t.kind === 'expense' && (s === 'realise' ? t.status === 'posted' : t.status !== 'posted');

/**
 * Animation signature de B : toucher un segment de la jauge range sous elle les écritures qui le
 * composent (Flip : elles remontent en tête, les autres s'effacent à moitié), avec leur somme,
 * égale au montant du segment. Aucune donnée n'est filtrée ni recalculée : c'est une mise en évidence
 * des lignes du journal renvoyé par l'API.
 */
export function JaugeDepliee({ budgetCents, transactions, currency, demo }: JaugeDeplieeProps) {
  const [actif, setActif] = useState<Segment>('realise');
  const listeRef = useRef<HTMLOListElement | null>(null);
  const etat = useRef<Flip.FlipState | null>(null);
  const realiseRef = useRef<HTMLDivElement | null>(null);
  const engageRef = useRef<HTMLDivElement | null>(null);
  const money = (c: number) => formatCurrencyFrCA(c, currency);

  const sommes = useMemo(() => {
    const somme = (s: Segment) => transactions.filter((t) => appartient(s, t)).reduce((a, t) => a + t.amountCents, 0);
    return { realise: somme('realise'), engage: somme('engage'), dotations: somme('dotations') };
  }, [transactions]);
  const disponible = budgetCents - sommes.realise - sommes.engage;
  const base = Math.max(budgetCents, sommes.realise + sommes.engage, 1);
  const r = Math.min(1, sommes.realise / base);
  const e = Math.min(1, (sommes.realise + sommes.engage) / base);
  const part = (c: number) => (budgetCents > 0 ? POURCENT.format(c / budgetCents) : '—');

  // Lignes du segment actif en tête, dans l'ordre du journal ; les autres ensuite.
  const lignes = useMemo(() => {
    const dedans = transactions.filter((t) => appartient(actif, t));
    const dehors = transactions.filter((t) => !appartient(actif, t));
    return [...dedans, ...dehors].map((t) => ({ t, dedans: appartient(actif, t) }));
  }, [transactions, actif]);
  const nbDedans = lignes.filter((l) => l.dedans).length;

  // Arrivée : la jauge se remplit une fois ; au changement de période, elle glisse.
  const precedent = useRef<{ r: number; e: number } | null>(null);
  useLayoutEffect(() => {
    const avant = precedent.current;
    precedent.current = { r, e };
    if (!animationsEnabled() || !realiseRef.current || !engageRef.current) return;
    if (!avant) {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.fromTo(realiseRef.current, { scaleX: 0 }, { scaleX: r, duration: 0.9 }, 0.2)
        .fromTo(engageRef.current, { scaleX: 0 }, { scaleX: e, duration: 0.9 }, 0.38);
    } else if (avant.r !== r || avant.e !== e) {
      gsap.fromTo(realiseRef.current, { scaleX: avant.r }, { scaleX: r, duration: 0.6, ease: 'power3.inOut' });
      gsap.fromTo(engageRef.current, { scaleX: avant.e }, { scaleX: e, duration: 0.6, ease: 'power3.inOut' });
    }
  }, [r, e]);

  // Rangement des écritures (Flip) à chaque changement de segment.
  useLayoutEffect(() => {
    const liste = listeRef.current;
    if (liste && etat.current && animationsEnabled()) {
      Flip.from(etat.current, {
        targets: liste.querySelectorAll('[data-flip-id]'),
        duration: 0.5,
        ease: EASE,
        stagger: 0.015,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.3 }),
      });
      const somme = liste.parentElement?.querySelector('[data-somme]');
      if (somme) gsap.fromTo(somme, { y: 6, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out', clearProps: 'transform,opacity' });
    }
    etat.current = liste ? Flip.getState(liste.querySelectorAll('[data-flip-id]')) : null;
  }, [lignes]);

  const SEGMENTS: Array<{ id: Segment; titre: string; montant: number; detail: string; pastille: string }> = [
    { id: 'realise', titre: 'Réalisé', montant: sommes.realise, detail: `${part(sommes.realise)} du budget`, pastille: 'bg-[var(--color-accent)]' },
    { id: 'engage', titre: 'Engagé non réalisé', montant: sommes.engage, detail: `${part(sommes.engage)} du budget`, pastille: 'bg-[var(--color-cyan)]' },
    { id: 'dotations', titre: disponible < 0 ? 'Dépassement' : 'Disponible', montant: Math.abs(disponible), detail: `sur ${money(budgetCents)} de dotations`, pastille: 'border-2 border-[var(--color-positif)] bg-[var(--color-positif-doux)]' },
  ];
  const libelleSomme =
    actif === 'dotations'
      ? `${nbDedans} dotation${nbDedans > 1 ? 's' : ''} · ${money(sommes.dotations)} = budget de la période`
      : `${nbDedans} écriture${nbDedans > 1 ? 's' : ''} · ${money(actif === 'realise' ? sommes.realise : sommes.engage)} = montant du segment`;

  return (
    <section aria-labelledby="titre-releve" data-preuve className="space-y-4">
      <div className="carte p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="titre-releve" className="font-display text-base font-semibold text-[var(--color-encre)]">
            D’où vient chaque montant
          </h2>
          {demo && <span className="pastille-demo">Démo</span>}
        </div>
        <p className="mt-0.5 text-[13px] text-[var(--color-encre-2)]">Touchez un segment : ses écritures se rangent dessous.</p>

        <div className="jauge-piste mt-4 h-4" aria-hidden="true">
          <div ref={engageRef} className="jauge-segment bg-[var(--color-cyan)]" style={{ transform: `scaleX(${e})` }} />
          <div ref={realiseRef} className="jauge-segment bg-[var(--color-accent)]" style={{ transform: `scaleX(${r})` }} />
        </div>

        <div data-demo role="group" aria-label="Segments de l’enveloppe budgétaire" className="mt-4 grid grid-cols-1 gap-2 min-[520px]:grid-cols-3">
          {SEGMENTS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={actif === s.id}
              onClick={() => setActif(s.id)}
              className={`pressable anneau cible flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left min-[520px]:items-start min-[520px]:py-3 ${
                actif === s.id
                  ? 'border-[var(--color-accent)] bg-[var(--color-lavande)] shadow-[inset_0_0_0_1px_var(--color-accent)]'
                  : 'border-[var(--color-filet)] bg-[var(--color-surface)] hover:border-[var(--color-accent)]/40'
              }`}
            >
              <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full min-[520px]:mt-1.5 ${s.pastille}`} />
              <span className="flex min-w-0 flex-1 items-baseline justify-between gap-2 min-[520px]:block">
                <span className="block text-[13px] font-semibold text-[var(--color-encre)]">{s.titre}</span>
                <span className={`chiffres block font-display text-lg font-bold leading-tight ${s.id === 'dotations' ? (disponible < 0 ? 'text-[var(--color-negatif)]' : 'text-[var(--color-positif)]') : 'text-[var(--color-encre)]'}`}>
                  {money(s.montant)}
                </span>
                <span className="hidden text-xs text-[var(--color-encre-2)] min-[520px]:block">{s.detail}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="carte p-4 sm:p-5">
        <p data-somme aria-live="polite" className="chiffres flex items-center gap-2 text-[13px] font-semibold text-[var(--color-encre)]">
          <span aria-hidden="true" className="h-4 w-1 rounded-full bg-[var(--color-accent)]" />
          {libelleSomme}
        </p>
        <ol ref={listeRef} className="mt-3 divide-y divide-[var(--color-filet)]" aria-label="Écritures de la période, celles du segment choisi en tête">
          {lignes.map(({ t, dedans }, i) => [
            i === nbDedans && (
              <li key="separateur" data-flip-id="separateur" className="pt-4 pb-1 text-xs font-semibold text-[var(--color-encre-2)]">
                Autres écritures de la période
              </li>
            ),
            <li
              key={t.id}
              data-flip-id={t.id}
              className={`flex items-center justify-between gap-3 py-2.5 ${dedans ? '-mx-2 rounded-lg bg-[var(--color-lavande)]/60 px-2 shadow-[inset_3px_0_0_var(--color-accent)]' : ''}`}
            >
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold text-[var(--color-encre)]">
                  {dedans && <span className="sr-only">Dans le segment : </span>}
                  {t.label}
                </span>
                <span className="block truncate text-xs text-[var(--color-encre-2)]">
                  {t.counterparty} · <span className="chiffres">{t.occurredOn}</span> · {STATUTS[t.status]}
                </span>
              </span>
              <span className={`chiffres shrink-0 text-[13px] font-semibold ${t.kind === 'revenue' ? 'text-[var(--color-positif)]' : 'text-[var(--color-negatif)]'}`}>
                {t.kind === 'revenue' ? '+' : '−'}
                {money(t.amountCents)}
              </span>
            </li>,
          ])}
        </ol>
      </div>
    </section>
  );
}

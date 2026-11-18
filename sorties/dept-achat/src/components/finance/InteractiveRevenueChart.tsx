import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { animationsEnabled } from '../motion/motionPrefs';
import { chargerScrollTrigger, gsap } from '../motion/vie';
import { formatCompactCurrencyFrCA, formatCurrencyFrCA } from '../../services/financeClient';
import type { MonthlySeriesPoint } from '../../types/finance';

interface InteractiveRevenueChartProps {
  series: MonthlySeriesPoint[];
  currency: string;
  demo?: boolean;
}

type ChartMode = 'bars' | 'area';

const COULEURS = {
  dotations: '#0d9488',
  depenses: '#5b3fe8',
  solde: '#0891b2',
};

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const midX = (prev.x + curr.x) / 2;
    path += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  return path;
}

/**
 * Graduations rondes en dollars (les montants arrivent en cents) : pas de 1, 2 ou 5 × 10ⁿ $,
 * le plus petit qui couvre le maximum en 4 intervalles au plus (3 au moins), soit 4 ou 5 graduations.
 */
export function graduations(maxCents: number): { pasCents: number; intervalles: number } {
  const maxDollars = Math.max(1, maxCents / 100);
  let puissance = 10 ** Math.floor(Math.log10(maxDollars / 4));
  for (;;) {
    for (const m of [1, 2, 5]) {
      const pas = m * puissance;
      const n = Math.ceil(maxDollars / pas);
      if (n <= 4) return { pasCents: pas * 100, intervalles: Math.max(3, n) };
    }
    puissance *= 10;
  }
}

/** Dotations, dépenses et solde disponible par mois. La largeur suit son conteneur (lisible en mobile). */
export function InteractiveRevenueChart({ series, currency, demo = false }: InteractiveRevenueChartProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('bars');
  const [activeIndex, setActiveIndex] = useState<number>(Math.max(0, series.length - 1));
  const [largeur, setLargeur] = useState(760);
  const conteneurRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dejaVu = useRef(false);

  useLayoutEffect(() => {
    const el = conteneurRef.current;
    if (!el) return undefined;
    const mesurer = () => setLargeur(Math.max(280, Math.round(el.clientWidth)));
    mesurer();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Les barres montent et la courbe se trace quand le graphique arrive à l'écran (une fois),
  // puis à chaque changement de mode ou de données. Barres jamais à zéro : on part de 15 %.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !animationsEnabled()) return undefined;
    let ctx: gsap.Context | null = null;
    let annule = false;
    const animer = () => {
      ctx = gsap.context(() => {
        const tl = gsap.timeline({
          paused: !dejaVu.current,
          scrollTrigger: dejaVu.current ? undefined : { trigger: svg, start: 'top 90%', once: true, onEnter: () => { dejaVu.current = true; } },
        });
        tl.fromTo('[data-bar]', { scaleY: 0.15, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.8, ease: 'power3.out', stagger: 0.04 }, 0);
        // Longueur normalisée (pathLength = 1) : le tracé reste juste quand la largeur change
        // (ResizeObserver, volets), et les tirets sont retirés une fois la courbe dessinée.
        gsap.utils.toArray<SVGPathElement>('[data-draw]').forEach((path) => {
          tl.fromTo(
            path,
            { strokeDasharray: 1, strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' },
            0.15,
          );
        });
        tl.fromTo('[data-fade]', { opacity: 0.2 }, { opacity: 1, duration: 0.5, stagger: 0.03 }, 0.5);
        if (dejaVu.current) tl.play();
      }, svg);
    };
    if (dejaVu.current) {
      // Changement de mode ou de données : le graphique est déjà vu, il se redessine tout de suite.
      animer();
    } else {
      // Première arrivée : ScrollTrigger est chargé à la demande. S'il arrive alors que le graphique
      // est déjà dans la fenêtre, le graphique est affiché tel quel (pas d'effacement puis de rejeu).
      chargerScrollTrigger().then(() => {
        if (annule) return;
        if (svg.getBoundingClientRect().top < window.innerHeight * 0.9) {
          dejaVu.current = true;
          return;
        }
        animer();
      });
    }
    return () => {
      annule = true;
      ctx?.revert();
    };
  }, [chartMode, series]);

  const safeIndex = Math.min(activeIndex, Math.max(0, series.length - 1));
  const activePoint = series[safeIndex] ?? null;
  const compact = largeur < 560;

  const geometry = useMemo(() => {
    const width = largeur;
    const height = compact ? 220 : 270;
    const padLeft = compact ? 54 : 64;
    const padRight = 12;
    const padTop = 16;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const allValues = series.flatMap((p) => [p.revenueCents, p.expenseCents, Math.max(0, p.cumulativeBalanceCents)]);
    const maxVal = Math.max(100_000, ...allValues);
    const { pasCents, intervalles } = graduations(maxVal);
    const niceMax = pasCents * intervalles;
    const stepX = series.length > 0 ? plotW / series.length : plotW;
    const yScale = (cents: number) => padTop + plotH - (Math.max(0, cents) / niceMax) * plotH;
    const points = series.map((point, idx) => ({
      ...point,
      cx: padLeft + stepX * idx + stepX / 2,
      revY: yScale(point.revenueCents),
      expY: yScale(point.expenseCents),
      balY: yScale(point.cumulativeBalanceCents),
      barW: Math.min(20, Math.max(5, stepX * 0.26)),
    }));
    const ticks = Array.from({ length: intervalles + 1 }, (_, i) => ({
      valueCents: pasCents * i,
      y: padTop + plotH - (i / intervalles) * plotH,
    }));
    const revLine = buildSmoothPath(points.map((p) => ({ x: p.cx, y: p.revY })));
    const expLine = buildSmoothPath(points.map((p) => ({ x: p.cx, y: p.expY })));
    const balLine = buildSmoothPath(points.map((p) => ({ x: p.cx, y: p.balY })));
    const revArea = points.length > 0 ? `${revLine} L ${points[points.length - 1].cx} ${padTop + plotH} L ${points[0].cx} ${padTop + plotH} Z` : '';
    // Étiquettes de mois : une sur deux quand la place manque.
    const pasEtiquette = stepX < 50 ? 2 : 1;
    return { width, height, padLeft, padRight, padTop, padBottom, plotH, stepX, points, ticks, revLine, expLine, balLine, revArea, pasEtiquette };
  }, [series, largeur, compact]);

  const bouton = (actif: boolean) =>
    `pressable anneau cible min-h-8 rounded-full px-3 font-semibold ${actif ? 'bg-[var(--color-accent)] text-white' : 'text-[var(--color-encre-2)] hover:text-[var(--color-encre)]'}`;

  return (
    <section aria-label="Graphique des dotations et dépenses" className="carte flex flex-col p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--color-encre)]">
              Dotations, dépenses et solde disponible
            </h2>
            {demo && <span className="pastille-demo">Démo</span>}
          </div>
          <p className="mt-0.5 text-[13px] text-[var(--color-encre-2)]">
            Touchez ou survolez un mois pour lire ses montants.
          </p>
        </div>
        <div role="group" aria-label="Type de graphique" className="inline-flex rounded-full border border-[var(--color-filet)] bg-[var(--color-surface)] p-1 text-[13px]">
          <button type="button" aria-pressed={chartMode === 'bars'} onClick={() => setChartMode('bars')} className={bouton(chartMode === 'bars')}>
            Flux &amp; solde
          </button>
          <button type="button" aria-pressed={chartMode === 'area'} onClick={() => setChartMode('area')} className={bouton(chartMode === 'area')}>
            Courbes comparées
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-[var(--color-fond)] px-3.5 py-2.5 text-[13px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-encre)]">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ background: COULEURS.dotations }} />
            Dotations
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-encre)]">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ background: COULEURS.depenses }} />
            Dépenses
          </span>
          {chartMode === 'bars' && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-encre)]">
              <span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ background: COULEURS.solde }} />
              Solde disponible
            </span>
          )}
        </div>
        {activePoint && (
          <p aria-live="polite" className="chiffres flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <span className="font-semibold text-[var(--color-encre)]">{activePoint.monthLabel}</span>
            <span className="text-[var(--color-positif)]">+{formatCurrencyFrCA(activePoint.revenueCents, currency)}</span>
            <span className="text-[var(--color-accent-fort)]">−{formatCurrencyFrCA(activePoint.expenseCents, currency)}</span>
            <span className={activePoint.cumulativeBalanceCents >= 0 ? 'font-semibold text-[var(--color-cyan-texte)]' : 'font-semibold text-[var(--color-negatif)]'}>
              Solde : {formatCurrencyFrCA(activePoint.cumulativeBalanceCents, currency)}
            </span>
          </p>
        )}
      </div>

      <div ref={conteneurRef} className="mt-3 w-full">
        <svg
          ref={svgRef}
          width={geometry.width}
          height={geometry.height}
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
          className="block max-w-full select-none"
          role="group"
          aria-label="Dotations, dépenses et solde disponible par mois"
        >
          {geometry.ticks.map((tick) => (
            <g key={tick.valueCents} aria-hidden="true">
              <line x1={geometry.padLeft} x2={geometry.width - geometry.padRight} y1={tick.y} y2={tick.y} stroke="rgba(23, 21, 46, 0.1)" strokeDasharray="3 5" />
              <text x={geometry.padLeft - 8} y={tick.y + 4} textAnchor="end" className="chiffres fill-[var(--color-encre-2)] text-[12px]">
                {formatCompactCurrencyFrCA(tick.valueCents, currency)}
              </text>
            </g>
          ))}

          {geometry.points[safeIndex] && (
            <rect
              aria-hidden="true"
              x={geometry.points[safeIndex].cx - geometry.stepX / 2 + 2}
              y={geometry.padTop}
              width={Math.max(12, geometry.stepX - 4)}
              height={geometry.plotH}
              rx={8}
              fill="rgba(91, 63, 232, 0.07)"
            />
          )}

          {chartMode === 'bars' ? (
            <g aria-hidden="true">
              {geometry.points.map((point, idx) => {
                const baseY = geometry.padTop + geometry.plotH;
                const opacite = idx === safeIndex ? 1 : 0.78;
                return (
                  <g key={point.monthKey}>
                    <rect data-bar style={{ transformBox: 'fill-box' }} x={point.cx - point.barW - 1.5} y={point.revenueCents > 0 ? point.revY : baseY - 2} width={point.barW} height={point.revenueCents > 0 ? Math.max(2, baseY - point.revY) : 2} rx={4} fill={COULEURS.dotations} opacity={opacite} />
                    <rect data-bar style={{ transformBox: 'fill-box' }} x={point.cx + 1.5} y={point.expenseCents > 0 ? point.expY : baseY - 2} width={point.barW} height={point.expenseCents > 0 ? Math.max(2, baseY - point.expY) : 2} rx={4} fill={COULEURS.depenses} opacity={opacite} />
                  </g>
                );
              })}
              <path data-draw pathLength={1} d={geometry.balLine} fill="none" stroke={COULEURS.solde} strokeWidth={2.5} strokeLinecap="round" />
              {geometry.points.map((point, idx) => (
                <circle data-fade key={`bal-${point.monthKey}`} cx={point.cx} cy={point.balY} r={idx === safeIndex ? 5 : 3.2} fill={idx === safeIndex ? COULEURS.solde : '#ffffff'} stroke={COULEURS.solde} strokeWidth={2} />
              ))}
            </g>
          ) : (
            <g aria-hidden="true">
              <path data-fade d={geometry.revArea} fill="rgba(13, 148, 136, 0.12)" />
              <path data-draw pathLength={1} d={geometry.revLine} fill="none" stroke={COULEURS.dotations} strokeWidth={2.5} strokeLinecap="round" />
              <path data-fade d={geometry.expLine} fill="none" stroke={COULEURS.depenses} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="6 4" />
              {geometry.points.map((point, idx) => (
                <g data-fade key={`dot-${point.monthKey}`}>
                  <circle cx={point.cx} cy={point.revY} r={idx === safeIndex ? 5 : 3.2} fill={COULEURS.dotations} stroke="#ffffff" strokeWidth={1.8} />
                  <circle cx={point.cx} cy={point.expY} r={idx === safeIndex ? 5 : 3.2} fill={COULEURS.depenses} stroke="#ffffff" strokeWidth={1.8} />
                </g>
              ))}
            </g>
          )}

          {geometry.points.map((point, idx) => (
            <g key={`hit-${point.monthKey}`}>
              {(idx % geometry.pasEtiquette === 0 || idx === safeIndex) && (
                <text aria-hidden="true" x={point.cx} y={geometry.height - 10} textAnchor="middle" className={`text-[12px] ${idx === safeIndex ? 'fill-[var(--color-encre)] font-semibold' : 'fill-[var(--color-encre-2)]'}`}>
                  {point.monthLabel}
                </text>
              )}
              <rect
                x={point.cx - geometry.stepX / 2}
                y={geometry.padTop}
                width={geometry.stepX}
                height={geometry.plotH + 26}
                fill="transparent"
                className="cursor-pointer focus:outline-none focus-visible:stroke-[var(--color-accent)] focus-visible:stroke-2"
                tabIndex={0}
                role="button"
                aria-pressed={idx === safeIndex}
                aria-label={`${point.monthLabel} : dotations ${formatCurrencyFrCA(point.revenueCents, currency)}, dépenses ${formatCurrencyFrCA(point.expenseCents, currency)}, solde ${formatCurrencyFrCA(point.cumulativeBalanceCents, currency)}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveIndex(idx);
                  }
                }}
              />
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}

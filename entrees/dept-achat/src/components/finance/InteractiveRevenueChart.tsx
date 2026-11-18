import gsap from 'gsap';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { animationsEnabled } from '../motion/motionPrefs';
import { formatCompactCurrencyFrCA, formatCurrencyFrCA } from '../../services/financeClient';
import type { MonthlySeriesPoint } from '../../types/finance';

interface InteractiveRevenueChartProps {
  series: MonthlySeriesPoint[];
  currency: string;
}

type ChartMode = 'bars' | 'area';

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

export function InteractiveRevenueChart({
  series,
  currency,
}: InteractiveRevenueChartProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('bars');
  const [activeIndex, setActiveIndex] = useState<number>(
    Math.max(0, series.length - 1),
  );
  const gradientId = useId();
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !animationsEnabled()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-bar]',
        { scaleY: 0, transformOrigin: '50% 100%' },
        { scaleY: 1, duration: 1, ease: 'power3.out', stagger: 0.06 },
      );
      gsap.utils.toArray<SVGPathElement>('[data-draw]').forEach((path) => {
        const length = path.getTotalLength();
        gsap.fromTo(
          path,
          { strokeDasharray: length, strokeDashoffset: length },
          { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', delay: 0.3 },
        );
      });
      gsap.fromTo(
        '[data-fade]',
        { opacity: 0 },
        { opacity: 1, duration: 0.7, delay: 1, stagger: 0.05 },
      );
    }, svg);
    return () => ctx.revert();
  }, [chartMode, series]);

  const safeIndex = Math.min(activeIndex, Math.max(0, series.length - 1));
  const activePoint = series[safeIndex] ?? null;

  const geometry = useMemo(() => {
    const width = 760;
    const height = 270;
    const padLeft = 64;
    const padRight = 24;
    const padTop = 22;
    const padBottom = 38;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const allValues = series.flatMap((p) => [
      p.revenueCents,
      p.expenseCents,
      Math.max(0, p.cumulativeBalanceCents),
    ]);
    const maxVal = Math.max(100_000, ...allValues);
    const niceMax = Math.ceil(maxVal / 100_000) * 100_000;

    const stepX = series.length > 0 ? plotW / series.length : plotW;
    const yScale = (cents: number) =>
      padTop + plotH - (Math.max(0, cents) / niceMax) * plotH;

    const points = series.map((point, idx) => {
      const cx = padLeft + stepX * idx + stepX / 2;
      return {
        ...point,
        cx,
        revY: yScale(point.revenueCents),
        expY: yScale(point.expenseCents),
        balY: yScale(point.cumulativeBalanceCents),
        barW: Math.min(22, Math.max(10, stepX * 0.24)),
      };
    });

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      valueCents: Math.round(niceMax * ratio),
      y: padTop + plotH - ratio * plotH,
    }));

    const revLine = buildSmoothPath(points.map((p) => ({ x: p.cx, y: p.revY })));
    const expLine = buildSmoothPath(points.map((p) => ({ x: p.cx, y: p.expY })));
    const balLine = buildSmoothPath(points.map((p) => ({ x: p.cx, y: p.balY })));

    const revArea =
      points.length > 0
        ? `${revLine} L ${points[points.length - 1].cx} ${padTop + plotH} L ${points[0].cx} ${padTop + plotH} Z`
        : '';

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotH,
      stepX,
      points,
      ticks,
      revLine,
      expLine,
      balLine,
      revArea,
    };
  }, [series]);

  return (
    <section
      aria-label="Graphique interactif revenus et dépenses"
      className="v35-glass flex flex-col rounded-2xl border border-indigo-950/10 p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Revenus, Dépenses &amp; Équilibre cumulé
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Survolez ou sélectionnez une période mensuelle pour inspecter les flux détaillés.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-indigo-950/10 bg-white/80 p-1 text-xs">
          <button
            type="button"
            onClick={() => setChartMode('bars')}
            className={`rounded-lg px-2.5 py-1 font-medium ${
              chartMode === 'bars'
                ? 'bg-[var(--color-accent-strong)] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Flux &amp; Solde
          </button>
          <button
            type="button"
            onClick={() => setChartMode('area')}
            className={`rounded-lg px-2.5 py-1 font-medium ${
              chartMode === 'area'
                ? 'bg-[var(--color-accent-strong)] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Courbes comparées
          </button>
        </div>
      </div>

      {/* Legend + Active Hover Summary */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-950/10 bg-white/75 px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
            Revenus / Budgets
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
            Dépenses
          </span>
          {chartMode === 'bars' && (
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span className="h-0.5 w-4 rounded-full bg-emerald-600" />
              Équilibre cumulé
            </span>
          )}
        </div>

        {activePoint && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
            <span className="font-semibold text-slate-900 uppercase">
              {activePoint.monthLabel}
            </span>
            <span className="text-indigo-700">
              +{formatCurrencyFrCA(activePoint.revenueCents, currency)}
            </span>
            <span className="text-rose-700">
              −{formatCurrencyFrCA(activePoint.expenseCents, currency)}
            </span>
            <span
              className={
                activePoint.cumulativeBalanceCents >= 0
                  ? 'font-semibold text-emerald-700'
                  : 'font-semibold text-rose-700'
              }
            >
              Solde : {formatCurrencyFrCA(activePoint.cumulativeBalanceCents, currency)}
            </span>
          </div>
        )}
      </div>

      {/* Responsive Interactive SVG Chart */}
      <div className="mt-3 w-full overflow-x-auto">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
          className="h-64 w-full min-w-[520px] select-none"
          role="img"
          aria-label="Graphique interactif des revenus, dépenses et solde cumulé"
        >
          <defs>
            <linearGradient id={`${gradientId}-rev`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id={`${gradientId}-bar-rev`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="100%" stopColor="#312e81" />
            </linearGradient>
            <linearGradient id={`${gradientId}-bar-exp`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#e11d48" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {geometry.ticks.map((tick) => (
            <g key={tick.valueCents}>
              <line
                x1={geometry.padLeft}
                x2={geometry.width - geometry.padRight}
                y1={tick.y}
                y2={tick.y}
                stroke="rgba(30, 27, 75, 0.08)"
                strokeDasharray="4 4"
              />
              <text
                x={geometry.padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {formatCompactCurrencyFrCA(tick.valueCents, currency)}
              </text>
            </g>
          ))}

          {/* Active Month Highlight Band */}
          {geometry.points[safeIndex] && (
            <rect
              x={geometry.points[safeIndex].cx - geometry.stepX / 2 + 4}
              y={geometry.padTop}
              width={Math.max(16, geometry.stepX - 8)}
              height={geometry.plotH}
              rx={10}
              fill="rgba(79, 70, 229, 0.06)"
            />
          )}

          {chartMode === 'bars' ? (
            <>
              {geometry.points.map((point, idx) => {
                const baseY = geometry.padTop + geometry.plotH;
                const revH = Math.max(2, baseY - point.revY);
                const expH = Math.max(2, baseY - point.expY);
                const isSelected = idx === safeIndex;

                return (
                  <g key={point.monthKey}>
                    <rect
                      data-bar
                      style={{ transformBox: 'fill-box' }}
                      x={point.cx - point.barW - 2}
                      y={point.revenueCents > 0 ? point.revY : baseY - 2}
                      width={point.barW}
                      height={point.revenueCents > 0 ? revH : 2}
                      rx={5}
                      fill={`url(#${gradientId}-bar-rev)`}
                      opacity={isSelected ? 1 : 0.82}
                    />
                    <rect
                      data-bar
                      style={{ transformBox: 'fill-box' }}
                      x={point.cx + 2}
                      y={point.expenseCents > 0 ? point.expY : baseY - 2}
                      width={point.barW}
                      height={point.expenseCents > 0 ? expH : 2}
                      rx={5}
                      fill={`url(#${gradientId}-bar-exp)`}
                      opacity={isSelected ? 1 : 0.82}
                    />
                  </g>
                );
              })}

              {/* Cumulative Balance Trend Line */}
              <path
                data-draw
                d={geometry.balLine}
                fill="none"
                stroke="#059669"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              {geometry.points.map((point, idx) => (
                <circle
                  data-fade
                  key={`bal-${point.monthKey}`}
                  cx={point.cx}
                  cy={point.balY}
                  r={idx === safeIndex ? 5 : 3.2}
                  fill={idx === safeIndex ? '#059669' : '#ffffff'}
                  stroke="#059669"
                  strokeWidth={2}
                />
              ))}
            </>
          ) : (
            <>
              <path data-fade d={geometry.revArea} fill={`url(#${gradientId}-rev)`} />
              <path
                data-draw
                d={geometry.revLine}
                fill="none"
                stroke="#4f46e5"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              <path
                data-fade
                d={geometry.expLine}
                fill="none"
                stroke="#e11d48"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeDasharray="6 4"
              />
              {geometry.points.map((point, idx) => (
                <g data-fade key={`dot-${point.monthKey}`}>
                  <circle
                    cx={point.cx}
                    cy={point.revY}
                    r={idx === safeIndex ? 5 : 3.2}
                    fill="#4f46e5"
                    stroke="#ffffff"
                    strokeWidth={1.8}
                  />
                  <circle
                    cx={point.cx}
                    cy={point.expY}
                    r={idx === safeIndex ? 5 : 3.2}
                    fill="#e11d48"
                    stroke="#ffffff"
                    strokeWidth={1.8}
                  />
                </g>
              ))}
            </>
          )}

          {/* Month Labels + Interactive Hit Targets */}
          {geometry.points.map((point, idx) => (
            <g key={`hit-${point.monthKey}`}>
              <text
                x={point.cx}
                y={geometry.height - 12}
                textAnchor="middle"
                className={`text-[11px] font-medium ${
                  idx === safeIndex ? 'fill-indigo-900 font-semibold' : 'fill-slate-500'
                }`}
              >
                {point.monthLabel}
              </text>
              <rect
                x={point.cx - geometry.stepX / 2}
                y={geometry.padTop}
                width={geometry.stepX}
                height={geometry.plotH + 28}
                fill="transparent"
                className="cursor-pointer"
                tabIndex={0}
                role="button"
                aria-label={`Inspecter ${point.monthLabel}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
              />
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}

import { motion } from 'motion/react';

interface SparklineProps {
  values: number[];
  stroke?: string;
  fill?: string;
}

/** Mini-courbe qui se dessine à l'entrée. Décorative : les valeurs exactes sont données en texte à côté. */
export function Sparkline({
  values,
  stroke = 'var(--color-accent)',
  fill = 'rgba(116, 97, 237, 0.14)',
}: SparklineProps) {
  const width = 96;
  const height = 36;
  if (values.length < 2) {
    return null;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const stepX = width / (values.length - 1);
  const points = values.map((v, i) => {
    const x = i * stepX;
    const y = height - 3 - ((v - min) / span) * (height - 8);
    return [x, y] as const;
  });
  const line = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `0,${height} ${line} ${width},${height}`;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${width} ${height}`}
      className="h-9 w-24 shrink-0"
    >
      <motion.polygon
        points={area}
        fill={fill}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.6 }}
      />
      <motion.polyline
        points={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.3, delay: 0.3, ease: 'easeOut' }}
      />
    </svg>
  );
}

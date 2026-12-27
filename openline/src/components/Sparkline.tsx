export function Sparkline({ points }: { points: number[] }) {
  const min = Math.min(...points);
  const span = Math.max(...points) - min || 1;
  const line = points
    .map((p, i) => `${(i / (points.length - 1)) * 96 + 2},${30 - ((p - min) / span) * 26}`)
    .join(' ');
  return (
    <svg className="spark" viewBox="0 0 100 34" aria-hidden="true">
      <polyline points={line} />
    </svg>
  );
}

import type { Topic } from '../upcoming';

const paths = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  star: 'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z',
  list: 'M5 5h14v15H5zM9 3v4M15 3v4M9 12h6M9 16h4',
  wallet: 'M4 7h14v12H4zM4 7l10-3v3M15 13h.01',
  chart: 'M4 20h16M7 16v-4M12 16V6M17 16v-7',
  check: 'M5 4h14v16H5zM8.500 12l2.500 2.500 4.500-5',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4.500 4.500',
  inflation: 'M4 4h8l8 8-8 8-8-8zM8.500 8.500v.01',
  fed: 'M4 9l8-5 8 5zM6 12v5M10 12v5M14 12v5M18 12v5M4 20h16',
  jobs: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  growth: 'M4 17l6-6 4 4 6-8M15 7h5v5',
  stocks: 'M7 4v4M7 15v5M5 8h4v7H5zM17 4v3M17 13v7M15 7h4v6h-4z',
  crypto: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8l4 4-4 4-4-4z',
  energy: 'M12 4c4 5 6 7.500 6 10.500a6 6 0 01-12 0C6 11.500 8 9 12 4z',
  politics: 'M6 21V4M6 5h12l-3 4 3 4H6',
  tech: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
  weather: 'M7 18a4 4 0 01-.500-8 6 6 0 0111.500 1.500A3.300 3.300 0 0117.500 18z',
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

const hues: Record<Topic, number> = {
  inflation: 18,
  fed: 215,
  jobs: 265,
  growth: 160,
  stocks: 190,
  crypto: 38,
  energy: 5,
  politics: 330,
  tech: 240,
  weather: 200,
};

export const TopicIcon = ({ topic }: { topic: Topic }) => (
  <span className="topic-icon" style={{ '--hue': hues[topic] } as React.CSSProperties}>
    <Icon name={topic} />
  </span>
);

/** 축 없이 흐름만 보여 주는 작은 선. 정확한 수치는 옆에 글자로 적습니다. */
export function Spark({ values }: { values: number[] }) {
  const low = Math.min(...values);
  const span = Math.max(...values) - low || 1;
  const d = values
    .map(
      (v, i) =>
        `${i ? 'L' : 'M'}${((i / (values.length - 1)) * 100).toFixed(2)} ${(38 - ((v - low) / span) * 36).toFixed(2)}`,
    )
    .join('');
  return (
    <svg className="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      <path className="wash" d={`${d}L100 40L0 40Z`} />
      <path d={d} />
    </svg>
  );
}

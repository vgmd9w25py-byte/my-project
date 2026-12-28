import { useState } from 'react';
import { t } from '../i18n';
import type { Row } from '../market';

const W = 640;
const H = 220;
const PAD = { left: 8, right: 60, top: 14, bottom: 28 };

/**
 * 앞의 세 결과가 한 달, 한 주, 하루, 1시간 전과 지금 얼마였는지. 자료가 이 다섯 시점뿐이라 점을 찍어 밝힙니다.
 */
export function PriceChart({ rows, now }: { rows: Row[]; now: (number | null)[] }) {
  const [at, setAt] = useState<number | null>(null);
  const labels = [
    t('1 month ago', '한 달 전'),
    t('1 week ago', '한 주 전'),
    t('1 day ago', '하루 전'),
    t('1 hour ago', '1시간 전'),
    t('Now', '지금'),
  ];
  // 경기는 승패만 그립니다. 선수 기록 같은 다른 질문과 한 그래프에 섞지 않습니다.
  const lines = rows
    .slice(0, rows[0]?.s ? 1 : 3)
    .map((row, i) => ({ row, values: [...(row.h ?? []), now[i] ?? null] }))
    .filter((l) => l.values.length === 5 && l.values.filter((v) => v !== null).length > 1);
  if (!lines.length) return null;

  // 시장이 생기기 전이라 값이 없는 앞 시점은 뺍니다.
  const from = Math.min(...lines.map((l) => l.values.findIndex((v) => v !== null)));
  const all = lines.flatMap((l) => l.values.filter((v): v is number => v !== null));
  const step = Math.max(...all) - Math.min(...all) > 40 ? 20 : 10;
  const low = Math.max(0, Math.floor((Math.min(...all) - 2) / step) * step);
  const high = Math.min(100, Math.max(low + step, Math.ceil((Math.max(...all) + 2) / step) * step));
  const x = (i: number) => PAD.left + ((i - from) / (4 - from)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + ((high - v) / (high - low)) * (H - PAD.top - PAD.bottom);
  const ticks = Array.from(
    { length: Math.round((high - low) / step) + 1 },
    (_, i) => low + i * step,
  );
  const name = (row: Row) => row.n || t('Yes', '예');
  const focus = at ?? 4;

  return (
    <figure className="price-chart">
      <figcaption>
        {lines.map(({ row, values }, i) => (
          <span key={row.q[0]} className={`series s${i + 1}`}>
            {name(row)} <b>{values[focus] === null ? '–' : `${Math.round(values[focus]!)}%`}</b>
          </span>
        ))}
        <small>{labels[focus]}</small>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={t('Chance over time', '확률이 바뀐 흐름')}
        onPointerLeave={() => setAt(null)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - box.left) / box.width) * W;
          const i = Math.round(from + ((px - PAD.left) / (W - PAD.left - PAD.right)) * (4 - from));
          setAt(Math.max(from, Math.min(4, i)));
        }}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line className="grid" x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} />
            <text x={W - PAD.right + 8} y={y(v) + 5}>
              {v}%
            </text>
          </g>
        ))}
        {labels.map(
          (label, i) =>
            i >= from && (
              <text
                key={label}
                x={x(i)}
                y={H - 6}
                textAnchor={i === from ? 'start' : i === 4 ? 'end' : 'middle'}
              >
                {label}
              </text>
            ),
        )}
        {at !== null && (
          <line className="cross" x1={x(at)} x2={x(at)} y1={PAD.top} y2={H - PAD.bottom} />
        )}
        {lines.map(({ row, values }, i) => {
          const points = values.flatMap((v, j) => (v === null ? [] : [[x(j), y(v)]]));
          return (
            <g key={row.q[0]} className={`s${i + 1}`}>
              <polyline points={points.map((p) => p.join()).join(' ')} />
              {points.map(([cx, cy]) => (
                <circle key={cx} cx={cx} cy={cy} r="5" />
              ))}
            </g>
          );
        })}
      </svg>
      <table className="hidden">
        <thead>
          <tr>
            <th />
            {labels.map((l) => (
              <th key={l}>{l}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map(({ row, values }) => (
            <tr key={row.q[0]}>
              <th>{name(row)}</th>
              {values.map((v, i) => (
                <td key={i}>{v === null ? '–' : `${Math.round(v * 10) / 10}%`}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

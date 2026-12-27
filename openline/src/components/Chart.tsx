import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { pct, seriesName } from '../check';
import { band as bandAt } from '../desk';
import { date, t } from '../i18n';
import { actuals, monthIndex, nowcast, nowcastMonth, nowcasts, type Series } from '../stats';

type Range = 'daily' | '1y' | '3y' | '5y';
const MONTHS: Record<Exclude<Range, 'daily'>, number> = { '1y': 12, '3y': 36, '5y': 60 };
const HEIGHT = 260;
const PAD = { top: 18, right: 46, bottom: 28, left: 4 };

interface Dot {
  /** 가로 위치. 빠진 달은 간격으로 남습니다. */
  at: number;
  label: string;
  value: number;
  estimate: boolean;
}

function dots(series: Series, range: Range): Dot[] {
  if (range === 'daily')
    return nowcasts(series).map(({ day, value }, at) => ({
      at,
      label: date(`${nowcastMonth.slice(0, 4)}-${day.replace('/', '-')}`),
      value,
      estimate: true,
    }));
  return [
    ...actuals(series)
      .slice(-MONTHS[range])
      .map(({ month, value }) => ({
        at: monthIndex(month),
        label: date(month, true),
        value,
        estimate: false,
      })),
    {
      at: monthIndex(nowcastMonth),
      label: date(nowcastMonth, true),
      value: nowcast(series),
      estimate: true,
    },
  ];
}

function ticks(low: number, high: number) {
  const step = [0.1, 0.2, 0.5, 1, 2].find((s) => (high - low) / s <= 5) ?? 5;
  const first = Math.ceil(low / step - 1e-9);
  const last = Math.floor(high / step + 1e-9);
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
}

export function Chart({
  series,
  line,
  band = false,
}: {
  series: Series;
  line: number | null;
  /** 발표치의 80% 범위를 그릴지 */ band?: boolean;
}) {
  const [range, setRange] = useState<Range>('3y');
  const [hover, setHover] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const points = dots(series, range);
  const end = points.length - 1;
  const daily = range === 'daily';
  const bands = points.map((p, i) =>
    !band || !p.estimate ? null : bandAt(series, daily ? i : undefined, p.value),
  );
  const values = [
    ...points.map((p) => p.value),
    ...bands.flatMap((b) => (b ? [b.low, b.high] : [])),
    ...(line === null ? [] : [line]),
  ];
  const room = (Math.max(...values) - Math.min(...values)) * 0.12 || 0.1;
  const low = Math.min(...values) - room;
  const high = Math.max(...values) + room;
  const first = points[0].at;
  const span = points[points.length - 1].at - first;
  const x = (i: number) =>
    PAD.left + 6 + ((points[i].at - first) / span) * (width - PAD.left - PAD.right - 12);
  const y = (value: number) =>
    PAD.top + ((high - value) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom);
  const path = (from: number, to: number) =>
    points
      .slice(from, to)
      .map((p, i) => `${i ? 'L' : 'M'}${x(from + i).toFixed(1)} ${y(p.value).toFixed(1)}`)
      .join('');

  const shown = points[hover ?? end];
  const shownBand = bands[hover ?? end];
  // 월별 차트에서는 마지막 공식 수치에서 벌어지는 모양이 됩니다.
  const edges = bands.flatMap((b, i) =>
    b
      ? [{ i, ...b }]
      : band && i === end - 1
        ? [{ i, low: points[i].value, high: points[i].value }]
        : [],
  );
  const area = [...edges.map((e) => [e.i, e.high]), ...edges.reverse().map((e) => [e.i, e.low])]
    .map(([i, value]) => `${x(i).toFixed(1)},${y(value).toFixed(1)}`)
    .join(' ');
  const move = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left;
    const share = (event.clientX - left - PAD.left - 6) / (width - PAD.left - PAD.right - 12);
    const at = first + share * span;
    setHover(
      points.reduce(
        (best, p, i) => (Math.abs(p.at - at) < Math.abs(points[best].at - at) ? i : best),
        0,
      ),
    );
  };
  const labels = width < 480 ? [0, end] : [0, Math.round(end / 3), Math.round((end * 2) / 3), end];
  const ranges: [Range, string][] = [
    ['daily', t('Daily estimate', '일별 추정')],
    ['1y', t('1Y', '1년')],
    ['3y', t('3Y', '3년')],
    ['5y', t('5Y', '5년')],
  ];

  return (
    <section className="chart">
      <h2>{seriesName(series)}</h2>
      <p className="reading">
        <strong>{pct(shown.value, shown.estimate ? 2 : 1)}</strong>
        <span>
          {shown.label} · {shown.estimate ? t('estimate', '추정치') : t('official', '공식 발표')}
          {shownBand &&
            t(
              `, 80% range ${pct(shownBand.low)}–${pct(shownBand.high)}`,
              `, 80% 범위 ${pct(shownBand.low)}–${pct(shownBand.high)}`,
            )}
        </span>
      </p>
      <div ref={box} className="plot">
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={t(
              'Chart of past figures. The same numbers are in the table below.',
              '과거 수치 차트. 같은 숫자가 아래 표에 있어요.',
            )}
            onPointerMove={move}
            onPointerDown={move}
            onPointerLeave={() => setHover(null)}
          >
            {ticks(low, high).map((tick) => (
              <g key={tick}>
                <line className="grid" x1={0} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} />
                {(line === null || Math.abs(y(tick) - y(line)) > 14) && (
                  <text x={width} y={y(tick) + 4} textAnchor="end">
                    {pct(tick)}
                  </text>
                )}
              </g>
            ))}
            {line !== null && (
              <>
                <line
                  className="threshold"
                  x1={0}
                  x2={width - PAD.right}
                  y1={y(line)}
                  y2={y(line)}
                />
                <text className="strong" x={width} y={y(line) + 4} textAnchor="end">
                  {pct(line)}
                </text>
              </>
            )}
            {area && <polygon className="band" points={area} />}
            <path className="line" d={path(0, daily ? end + 1 : end)} />
            {!daily && <path className="line estimate" d={path(end - 1, end + 1)} />}
            <circle className="end" cx={x(end)} cy={y(points[end].value)} r={5} />
            {hover !== null && (
              <>
                <line
                  className="cross"
                  x1={x(hover)}
                  x2={x(hover)}
                  y1={PAD.top}
                  y2={HEIGHT - PAD.bottom}
                />
                <circle className="end" cx={x(hover)} cy={y(shown.value)} r={5} />
              </>
            )}
            {labels.map((i) => (
              <text
                key={i}
                x={x(i)}
                y={HEIGHT - 6}
                textAnchor={i === 0 ? 'start' : i === end ? 'end' : 'middle'}
              >
                {points[i].label}
              </text>
            ))}
          </svg>
        )}
      </div>
      <div className="ranges" role="group" aria-label={t('Chart range', '차트 기간')}>
        {ranges.map(([id, label]) => (
          <button key={id} aria-pressed={range === id} onClick={() => setRange(id)}>
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}

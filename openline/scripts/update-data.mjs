// 클리블랜드 연은의 공개 파일에서 물가 실제값과 날짜별 추정치를 받아 src/data/inflation.json에 저장합니다.
// 사용법: npm run data            (파일 경로를 주면 내려받지 않고 그 파일을 읽습니다)
import { readFile, writeFile } from 'node:fs/promises';

const URL_ =
  'https://www.clevelandfed.org/-/media/files/webcharts/inflationnowcasting/nowcast_year.json?sc_lang=en';
const MONTHS = 60;
const FIELDS = { cpi: 'CPI Inflation', core: 'Core CPI Inflation', corePce: 'Core PCE Inflation' };

const local = process.argv[2];
let raw;
if (local) raw = await readFile(local, 'utf8');
else {
  const response = await fetch(URL_);
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  raw = await response.text();
}

const round = (value) => Math.round(value * 1e4) / 1e4;
const charts = JSON.parse(raw).slice(-MONTHS);
const months = charts.map(({ chart, categories, dataset }) => {
  const [year, month] = chart.subcaption.split('-');
  const values = (name) =>
    (dataset.find((series) => series.seriesname === name)?.data ?? [])
      .map((point) => point.value)
      .filter((value) => value !== undefined && value !== '')
      .map((value) => round(Number(value)));
  const row = { month: `${year}-${month.padStart(2, '0')}`, actual: {}, nowcast: {} };
  for (const [key, name] of Object.entries(FIELDS)) {
    row.actual[key] = values(`Actual ${name}`).at(-1) ?? null;
    row.nowcast[key] = values(name);
  }
  row.days = categories[0].category.filter((c) => !c.vline).map((c) => c.label);
  return row;
});

const last = months.at(-1);
if (!last.nowcast.cpi.length || months.filter((m) => m.actual.cpi !== null).length < 36)
  throw new Error('Unexpected file contents; nothing was saved');
const asOf = charts.at(-1).chart._comment.slice(0, 10);
for (const month of months) if (month !== last) delete month.days;
await writeFile(
  new URL('../src/data/inflation.json', import.meta.url),
  JSON.stringify({ asOf, months }) + '\n',
);
console.log(`Saved ${months.length} months, as of ${asOf}`);

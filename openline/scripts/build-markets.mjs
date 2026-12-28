// 받은 원자료를 화면이 읽는 형식으로 바꿉니다. 끝난 이벤트와 살 수 있는 호가가 한 번도 없던 이벤트만 뺍니다.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { ended } from '../src/ended.ts';

export const SHARDS = 64;
const OUT = new URL('../public/markets/', import.meta.url);

/** 이벤트 주소. 자료를 다시 받아도 같은 이벤트는 같은 주소를 씁니다. */
export function hash(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return (h >>> 0).toString(36).padStart(7, '0');
}
export const shardOf = (id) => parseInt(id.slice(-4), 36) % SHARDS;

function sector(topics, title) {
  const has = (re) => topics.some((x) => re.test(x ?? ''));
  if (has(/^(sports|games|esports)$/i)) return 'sports';
  if (has(/^(crypto|crypto prices|bitcoin)$/i)) return 'crypto';
  if (has(/^(climate and weather|weather|daily temperature)$/i)) return 'weather';
  if (
    /\b(cpi|inflation|fed|fomc|gdp|unemployment|payrolls|jobs|recession|interest rate|bps)\b/i.test(
      title,
    ) ||
    has(/^(economics|economy|fed rates)$/i)
  )
    return 'economy';
  if (has(/^(financials|finance|companies|commodities|stocks|business)$/i)) return 'finance';
  if (has(/^(elections|politics|trump|global elections)$/i)) return 'politics';
  if (has(/^(tech|ai|science and technology|science)$/i)) return 'tech';
  if (has(/^(entertainment|culture|pop culture|mentions|movies|music|social|awards)$/i))
    return 'culture';
  return 'world';
}

/** 시장 하나의 가격: [번호, 예 단가, 아니오 단가, 수수료율, 지수] */
const quote = (m) => [m.id, m.yes, m.no, m.fee, m.exp];

/** 지금 살 수 있는 쪽이 하나라도 있는지. 거래가 아직 없어도 호가가 있으면 살 수 있습니다. */
const offered = (m) => m.yes !== null || m.no !== null;
const active = (e) =>
  e.markets.length <= 12 ? e.markets : e.markets.filter((m) => m.volume > 0 || offered(m));

/** 시장 하나의 결과가 사실상 나왔는지: 양쪽 단가의 가운데가 99% 이상이거나 1% 이하 */
const settled = ([, yes, no]) => {
  if (yes === null && no === null) return true;
  const middle = yes === null ? 100 - no : no === null ? yes : (yes + 100 - no) / 2;
  return middle >= 99 || middle <= 1;
};

/** 이미 정해져 살 수 있는 쪽이 없거나 한쪽만 남은 결과 */
const finished = ([, yes, no]) => (yes === null || no === null) && settled([0, yes, no]);

/** 시각이 지났고 결과도 사실상 나와 확정만 기다리는 이벤트. 경기는 승패부터 봅니다. */
function over(e, now) {
  if (e.e && Date.parse(e.e) > now) return false;
  const winner = e.rows.filter((r) => r.main);
  return (winner.length ? winner : e.rows).every((r) => settled(r.q));
}

export function unify(raw) {
  const now = Date.parse(raw.at);
  const usable = raw.p.filter((e) => e.markets.some((m) => m.volume > 0 || offered(m)));
  const all = usable.map((p) => {
    const rows = active(p).map((m) => ({
      n: m.type === 'moneyline' && m.sides ? m.sides[0] : m.name || m.question,
      ...(m.sides && { s: m.sides }),
      q: quote(m),
      h: m.past,
      main: m.type === 'moneyline',
    }));
    // 예/아니오 질문 하나뿐이고 따로 붙은 이름이 없으면 비워 두고 화면에서 '예'로 씁니다.
    if (rows.length === 1 && !rows[0].s) rows[0].n = active(p)[0].name || '';
    // 경기의 승패, 아직 정해지지 않은 결과, 그다음 가능성이 높은 순
    rows.sort(
      (a, b) =>
        Number(b.main) - Number(a.main) ||
        Number(finished(a.q)) - Number(finished(b.q)) ||
        (b.q[1] ?? 0) - (a.q[1] ?? 0),
    );
    return {
      id: hash(`p:${p.id}`),
      t: p.title,
      c: sector(p.topics, p.title),
      e: p.ends,
      d: p.markets.reduce((sum, m) => sum + m.day, 0),
      rows,
      r: p.rules,
    };
  });
  // 끝난 이벤트는 거래소가 아직 닫지 않았어도 뺍니다.
  const events = all
    .filter((e) => !ended(e.e, e.c, true, now) && !over(e, now))
    .map((e) => ({
      ...e,
      // 과거 가격은 그래프에 그리는 앞의 세 결과에만 둡니다.
      rows: e.rows.map(({ main, h, ...r }, i) => (h && i < 3 ? { ...r, h } : r)),
    }));
  // 앞의 결과가 사실상 정해진 이벤트는 목록 뒤로 보냅니다.
  const done = (e) => Number(e.rows.slice(0, 2).every((r) => settled(r.q)));
  events.sort((a, b) => done(a) - done(b) || b.d - a.d);
  if (new Set(events.map((e) => e.id)).size !== events.length)
    throw new Error('Two events share an id');
  return { at: raw.at, listed: raw.p.length, hidden: all.length - events.length, events };
}

/** 목록 한 줄: [번호, 제목, 섹터, 끝나는 때, 24시간 거래(달러), 결과 수, 앞의 두 결과(끝은 시장 번호)] */
export const summary = (e) => [
  e.id,
  e.t,
  e.c,
  e.e,
  e.d,
  e.rows.length,
  e.rows.slice(0, 2).map((r) => [r.n, r.s ?? 0, r.q[1], r.q[2], r.q[0]]),
];

export async function build(raw) {
  const all = unify(raw);
  await mkdir(OUT, { recursive: true });
  const { events, ...head } = all;
  // 다 쓴 뒤 이름을 바꿔, 읽는 쪽이 쓰다 만 파일을 보지 않게 합니다.
  const save = async (name, data) => {
    await writeFile(new URL(`${name}.tmp`, OUT), JSON.stringify(data));
    await rename(new URL(`${name}.tmp`, OUT), new URL(name, OUT));
  };
  const shards = Array.from({ length: SHARDS }, () => ({}));
  for (const e of events) shards[shardOf(e.id)][e.id] = { ...e, r: e.r.slice(0, 1500) };
  await Promise.all(shards.map((s, i) => save(`${i}.json`, s)));
  await save('index.json', { ...head, events: events.map(summary) });
  console.log(
    `${head.listed} open events -> ${events.length} shown, ${head.hidden} ended and hidden, as of ${raw.at}`,
  );
}

// 저장해 둔 원자료로 다시 만들기: node scripts/build-markets.mjs raw.json
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await build(JSON.parse(await readFile(process.argv[2], 'utf8')));

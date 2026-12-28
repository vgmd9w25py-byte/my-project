// 받은 원자료를 화면이 읽는 형식으로 바꿉니다. 같은 이벤트는 하나로 묶고 두 시장의 가격을 나란히 둡니다.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { match, outcomeKey } from './match-markets.mjs';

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

/** 시장 하나의 가격: [번호, 뒤집힘, 예 단가, 아니오 단가, 수수료율, 지수, 예 물량, 아니오 물량] */
const quote = (m, fee, inv = false) =>
  inv
    ? [m.id, 1, m.no, m.yes, m.fee ?? fee, m.exp ?? 1, m.noSize ?? null, m.yesSize ?? null]
    : [m.id, 0, m.yes, m.no, m.fee ?? fee, m.exp ?? 1, m.yesSize ?? null, m.noSize ?? null];

const active = (e) => {
  const some = e.markets.filter((m) => m.volume > 0);
  return e.markets.length <= 12 ? e.markets : some;
};

export function unify(raw) {
  const { kept } = match(raw.k, raw.p);
  const pairOfK = new Map(kept.map((x) => [x.k.id, x]));
  const pairedP = new Set(kept.map((x) => x.p.id));
  const events = [];
  const add = (k, p, links = []) => {
    const rows = [];
    const pm = new Map((p?.markets ?? []).map((m) => [m.id, m]));
    const usedP = new Set();
    const link = new Map(links.map(([a, b, inv]) => [a, [b, inv]]));
    for (const m of k ? active(k) : []) {
      const other = link.get(m.id);
      const pq = other && pm.get(other[0]);
      if (pq) usedP.add(pq.id);
      rows.push({
        n: m.name || m.question,
        k: quote(m, k.fee),
        ...(pq && { p: quote(pq, 0, other[1]) }),
        d: m.day * 0.5 + (pq?.day ?? 0),
        v: m.volume + (pq?.volume ?? 0),
      });
    }
    for (const m of p ? active(p) : [])
      if (!usedP.has(m.id))
        rows.push({
          n: m.sides
            ? m.type === 'moneyline'
              ? m.sides[0]
              : m.name || m.question
            : m.name || m.question,
          ...(m.sides && { s: m.sides }),
          p: quote(m, 0),
          d: m.day,
          v: m.volume,
        });
    // 이름이 하나뿐인 예/아니오 질문은 이름을 비워 두고 화면에서 '예'로 씁니다.
    if (
      rows.length === 1 &&
      !rows[0].s &&
      (rows[0].n === (k ?? p).title || !k || outcomeKey(rows[0].n) === outcomeKey(k.title))
    )
      rows[0].n = '';
    // 양쪽에 있는 결과, 거래가 많은 결과, 가능성이 높은 결과 순
    const chance = (r) => (r.k ?? r.p)[2] ?? 0;
    rows.sort((a, b) => Number(!!(b.k && b.p)) - Number(!!(a.k && a.p)) || chance(b) - chance(a));
    const dayK = (k?.markets ?? []).reduce((s, m) => s + m.day, 0);
    const dayP = (p?.markets ?? []).reduce((s, m) => s + m.day, 0);
    const id = hash(k ? `k:${k.id}` : `p:${p.id}`);
    // 경기는 폴리마켓이 시작 시각을 주므로 그것을 씁니다.
    events.push({
      id,
      t:
        k && k.sub && !k.title.toLowerCase().includes(k.sub.toLowerCase()) && !p
          ? `${k.title} · ${k.sub}`
          : (p?.title ?? k.title),
      c: sector(
        [...(k?.topics ?? []), ...(p?.topics ?? [])],
        `${k?.title ?? ''} ${p?.title ?? ''}`,
      ),
      e: [k?.ends, p?.ends, k?.closes].find((x) => x && x > raw.at) ?? null,
      dk: dayK,
      dp: dayP,
      rows: rows.map(({ d, v, ...r }) => r),
      ...(k && { rk: k.rules, tk: k.title }),
      ...(p && { rp: p.rules, tp: p.title }),
    });
  };
  const live = (e) => e.markets.some((m) => m.volume > 0);
  for (const k of raw.k) {
    const pair = pairOfK.get(k.id);
    if (pair) add(k, pair.p, pair.links);
    else if (live(k)) add(k, null);
  }
  for (const p of raw.p) if (!pairedP.has(p.id) && live(p)) add(null, p);
  const both = (e) => e.dk > 0 && e.dp > 0;
  // 앞의 결과가 사실상 정해진 이벤트는 목록 뒤로 보냅니다.
  const done = (e) =>
    Number(
      e.rows
        .slice(0, 2)
        .every((r) => [r.k, r.p].every((q) => !q || q[2] === null || q[2] >= 98 || q[2] <= 2)),
    );
  events.sort(
    (a, b) =>
      done(a) - done(b) ||
      b.dk * 0.5 + b.dp - (a.dk * 0.5 + a.dp) ||
      Number(both(b)) - Number(both(a)),
  );
  if (new Set(events.map((e) => e.id)).size !== events.length)
    throw new Error('Two events share an id');
  return { at: raw.at, listed: { k: raw.k.length, p: raw.p.length }, joined: kept.length, events };
}

/** 목록 한 줄: [번호, 제목, 섹터, 끝나는 때, 칼시 24시간, 폴리마켓 24시간, 결과 수, 앞의 두 결과] */
export const summary = (e) => [
  e.id,
  e.t,
  e.c,
  e.e,
  e.dk,
  e.dp,
  e.rows.length,
  e.rows.slice(0, 2).map((r) => [r.n, r.s ?? 0, r.k?.slice(2, 4) ?? 0, r.p?.slice(2, 4) ?? 0]),
  (e.rk !== undefined ? 1 : 0) + (e.rp !== undefined ? 2 : 0),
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
  for (const e of events)
    shards[shardOf(e.id)][e.id] = { ...e, rk: e.rk?.slice(0, 900), rp: e.rp?.slice(0, 900) };
  await Promise.all(shards.map((s, i) => save(`${i}.json`, s)));
  await save('index.json', { ...head, events: events.map(summary) });
  console.log(
    `Kalshi ${head.listed.k}, Polymarket ${head.listed.p} -> ${events.length} traded events, ${head.joined} on both, as of ${raw.at}`,
  );
}

// 저장해 둔 원자료로 다시 만들기: node scripts/build-markets.mjs raw.json
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await build(JSON.parse(await readFile(process.argv[2], 'utf8')));

// Polymarket의 지금 시세와 결과. 서버와 scripts/duet.mjs가 함께 씁니다.
import { cents, list, P } from '../scripts/update-markets.mjs';

const FRESH = 3_000;

/** 시장별 마지막 시세. 몇 초 안의 요청은 다시 묻지 않습니다. */
const cache = new Map();
/** 마지막으로 물어본 때. 시세의 시각(at)과 다를 수 있습니다. */
const asked = new Map();
/** Polymarket의 공개 호가창. 읽기만 하고 주문은 보내지 않습니다. */
const BOOKS = 'https://clob.polymarket.com';

/** 답과, 그 답이 실제로 만들어진 시각. 중간 서버가 보관하던 답이면 보관한 시간만큼 앞당깁니다. */
async function fetchJson(url, init) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${response.status} ${new URL(url).host}`);
  const age = Number(response.headers.get('age')) || 0;
  return { body: await response.json(), at: Date.now() - age * 1000 };
}

/** 호가를 좋은 단가부터 [센트, 계약 수]로. 화면에 보낼 만큼만 둡니다. */
const ladder = (levels, price, order) =>
  (levels ?? [])
    .map((l) => [cents(price(Number(l.price))), Number(l.size)])
    .filter(([p, size]) => p > 0 && p < 100 && size > 0)
    .sort((a, b) => order * (a[0] - b[0]))
    .slice(0, 40);

/** 지금 호가창. 막혀 있거나 답이 없으면 null이고, 그때는 목록 API의 단가를 그 시각 그대로 씁니다. */
async function booksOf(tokens) {
  try {
    const { body, at } = await fetchJson(`${BOOKS}/books`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(tokens.map((token_id) => ({ token_id }))),
    });
    return new Map(body.map((b) => [String(b.asset_id), { ...b, at }]));
  } catch (e) {
    console.warn(`Order books unavailable: ${e.message}`);
    return null;
  }
}

async function refresh(ids) {
  const query = (list) => list.map((id) => `id=${encodeURIComponent(id)}`).join('&');
  // 닫힌 시장은 따로 물어야 나옵니다. 열린 쪽에 없는 것만 다시 묻습니다.
  const open = await fetchJson(`${P}/markets?limit=${ids.length}&${query(ids)}`);
  const missing = ids.filter((id) => !open.body.some((m) => String(m.id) === id));
  const closed = missing.length
    ? await fetchJson(`${P}/markets?closed=true&limit=${missing.length}&${query(missing)}`)
    : { body: [], at: 0 };
  const tokenOf = (m) => String(list(m.clobTokenIds)[0] ?? '');
  const books = open.body.length ? await booksOf(open.body.map(tokenOf).filter(Boolean)) : null;
  for (const [m, at] of [
    ...open.body.map((m) => [m, open.at]),
    ...closed.body.map((m) => [m, closed.at]),
  ]) {
    const final = list(m.outcomePrices).map(Number);
    // 호가창이 없는 열린 시장은 살 수도 팔 수도 없는 것이라 빈 호가로 둡니다.
    const book =
      books?.get(tokenOf(m)) ??
      (books && !m.closed ? { at: Date.now(), asks: [], bids: [] } : null);
    // '아니오'를 사는 것은 '예'를 사겠다는 사람과 만나는 것이라, 단가는 100에서 뺀 값입니다.
    const depth = book && {
      yes: ladder(book.asks, (p) => p, 1),
      no: ladder(book.bids, (p) => 1 - p, 1),
    };
    cache.set(`p:${m.id}`, {
      venue: 'p',
      market: String(m.id),
      at: new Date(book ? book.at : at).toISOString(),
      yes: depth ? (depth.yes[0]?.[0] ?? null) : cents(m.bestAsk),
      no: depth
        ? (depth.no[0]?.[0] ?? null)
        : m.bestBid === undefined || m.bestBid === null
          ? null
          : cents(1 - m.bestBid),
      yesSize: depth?.yes[0]?.[1] ?? null,
      noSize: depth?.no[0]?.[1] ?? null,
      ...(depth && { depth }),
      rate: m.feesEnabled && m.feeSchedule ? m.feeSchedule.rate : 0,
      exponent: m.feeSchedule?.exponent ?? 1,
      open: m.active && !m.closed && m.acceptingOrders,
      result: m.closed && final[0] === 1 ? 'yes' : m.closed && final[1] === 1 ? 'no' : null,
    });
    asked.set(`p:${m.id}`, Date.now());
  }
}

export async function quotes(keys, age = FRESH) {
  const ids = keys
    .filter((key) => /^p:\d+$/.test(key))
    .filter((key) => !(Date.now() - (asked.get(key) ?? 0) < age))
    .map((key) => key.slice(2));
  const jobs = [];
  for (let i = 0; i < ids.length; i += 50) jobs.push(refresh(ids.slice(i, i + 50)));
  const failed = (await Promise.allSettled(jobs)).filter((r) => r.status === 'rejected');
  if (failed.length) console.warn(`Quotes failed: ${failed[0].reason.message}`);
  return Object.fromEntries(keys.flatMap((key) => (cache.has(key) ? [[key, cache.get(key)]] : [])));
}

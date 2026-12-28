// Polymarket의 지금 시세와 결과. 서버와 scripts/duet.mjs가 함께 씁니다.
import { cents, list, P } from '../scripts/update-markets.mjs';

const FRESH = 3_000;

/** 시장별 마지막 시세. 몇 초 안의 요청은 다시 묻지 않습니다. */
const cache = new Map();

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${response.status}`);
  return response.json();
}

async function refresh(ids) {
  const at = new Date().toISOString();
  const query = (list) => list.map((id) => `id=${encodeURIComponent(id)}`).join('&');
  // 닫힌 시장은 따로 물어야 나옵니다. 열린 쪽에 없는 것만 다시 묻습니다.
  const open = await fetchJson(`${P}/markets?limit=${ids.length}&${query(ids)}`);
  const missing = ids.filter((id) => !open.some((m) => String(m.id) === id));
  const closed = missing.length
    ? await fetchJson(`${P}/markets?closed=true&limit=${missing.length}&${query(missing)}`)
    : [];
  for (const m of [...open, ...closed]) {
    const final = list(m.outcomePrices).map(Number);
    cache.set(`p:${m.id}`, {
      venue: 'p',
      market: String(m.id),
      at,
      yes: cents(m.bestAsk),
      no: m.bestBid === undefined || m.bestBid === null ? null : cents(1 - m.bestBid),
      yesSize: null,
      noSize: null,
      rate: m.feesEnabled && m.feeSchedule ? m.feeSchedule.rate : 0,
      exponent: m.feeSchedule?.exponent ?? 1,
      open: m.active && !m.closed && m.acceptingOrders,
      result: m.closed && final[0] === 1 ? 'yes' : m.closed && final[1] === 1 ? 'no' : null,
    });
  }
}

export async function quotes(keys, age = FRESH) {
  const ids = keys
    .filter((key) => /^p:\d+$/.test(key))
    .filter((key) => !(Date.now() - Date.parse(cache.get(key)?.at ?? 0) < age))
    .map((key) => key.slice(2));
  const jobs = [];
  for (let i = 0; i < ids.length; i += 50) jobs.push(refresh(ids.slice(i, i + 50)));
  const failed = (await Promise.allSettled(jobs)).filter((r) => r.status === 'rejected');
  if (failed.length) console.warn(`Quotes failed: ${failed[0].reason.message}`);
  return Object.fromEntries(keys.flatMap((key) => (cache.has(key) ? [[key, cache.get(key)]] : [])));
}

// 두 시장의 지금 시세와 결과. 서버와 scripts/duet.mjs가 함께 씁니다.
import { cents, K, list, P } from '../scripts/update-markets.mjs';

const FRESH = 3_000;

/** 시장별 마지막 시세. 몇 초 안의 요청은 다시 묻지 않습니다. */
const cache = new Map();
/** 칼시 시리즈의 수수료 배수 */
const rates = new Map();

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${response.status}`);
  return response.json();
}

async function rateOf(ticker) {
  const series = ticker.split('-')[0];
  if (!rates.has(series)) {
    const data = await fetchJson(`${K}/series/${encodeURIComponent(series)}`);
    rates.set(series, 0.07 * (data.series.fee_multiplier ?? 1));
  }
  return rates.get(series);
}

async function refresh(venue, ids) {
  if (!ids.length) return;
  const at = new Date().toISOString();
  if (venue === 'k') {
    const { markets } = await fetchJson(
      `${K}/markets?limit=1000&tickers=${ids.map(encodeURIComponent).join()}`,
    );
    for (const m of markets)
      cache.set(`k:${m.ticker}`, {
        venue,
        market: m.ticker,
        at,
        yes: cents(m.yes_ask_dollars),
        no: cents(m.no_ask_dollars),
        yesSize: Math.floor(Number(m.yes_ask_size_fp) || 0),
        noSize: Math.floor(Number(m.yes_bid_size_fp) || 0),
        rate: await rateOf(m.ticker),
        exponent: 1,
        open: m.status === 'active',
        result: m.result === 'yes' || m.result === 'no' ? m.result : null,
      });
  } else {
    const query = ids.map((id) => `id=${encodeURIComponent(id)}`).join('&');
    // 닫힌 시장은 따로 물어야 나옵니다. 열린 쪽에 없는 것만 다시 묻습니다.
    const open = await fetchJson(`${P}/markets?limit=${ids.length}&${query}`);
    const missing = ids.filter((id) => !open.some((m) => String(m.id) === id));
    const closed = missing.length
      ? await fetchJson(
          `${P}/markets?closed=true&limit=${missing.length}&${missing.map((id) => `id=${encodeURIComponent(id)}`).join('&')}`,
        )
      : [];
    for (const m of [...open, ...closed]) {
      const final = list(m.outcomePrices).map(Number);
      cache.set(`p:${m.id}`, {
        venue,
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
}

export async function quotes(keys, age = FRESH) {
  const stale = keys.filter((key) => !(Date.now() - Date.parse(cache.get(key)?.at ?? 0) < age));
  const jobs = [];
  for (const venue of ['k', 'p']) {
    const ids = stale.filter((key) => key.startsWith(`${venue}:`)).map((key) => key.slice(2));
    for (let i = 0; i < ids.length; i += 50) jobs.push(refresh(venue, ids.slice(i, i + 50)));
  }
  const failed = (await Promise.allSettled(jobs)).filter((r) => r.status === 'rejected');
  if (failed.length) console.warn(`Quotes failed: ${failed[0].reason.message}`);
  return Object.fromEntries(keys.flatMap((key) => (cache.has(key) ? [[key, cache.get(key)]] : [])));
}

// Polymarket의 공개 이벤트와 가격을 모두 받아 scripts/build-markets.mjs로 넘깁니다. 로그인이나 키는 쓰지 않습니다.
// 받은 자료는 저장소에 올리지 않습니다(public/markets/는 .gitignore에 있음).
// 사용법: npm run markets [-- 원자료를 저장할 경로]
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { build } from './build-markets.mjs';

export const P = 'https://gamma-api.polymarket.com';
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export async function get(url) {
  for (let attempt = 0; attempt < 9; attempt++) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return response.json();
    // 요청이 많다는 응답이면 서버가 말한 만큼, 없으면 점점 길게 기다립니다.
    if (response && response.status !== 429 && response.status < 500)
      throw new Error(`${response.status} ${url}`);
    const after = Number(response?.headers.get('retry-after')) * 1000;
    await wait(after || Math.min(30_000, 1500 * 2 ** attempt));
  }
  throw new Error(`No answer: ${url}`);
}

export const cents = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Math.round(Number(value) * 1000) / 10;
  return Number.isFinite(n) ? n : null;
};
export const list = (value) => (typeof value === 'string' ? JSON.parse(value) : (value ?? []));
/**
 * 한 달, 한 주, 하루, 1시간 전의 확률(%). 자료는 지금과의 차이로 오고, 차이가 없으면 빠져 있습니다.
 * 그때 시장이 없었으면 null입니다.
 */
function past(m) {
  const now = Number(list(m.outcomePrices)[0]);
  const born = Date.parse(m.startDate ?? m.createdAt);
  if (!Number.isFinite(now) || !Number.isFinite(born)) return null;
  return [
    [720, m.oneMonthPriceChange],
    [168, m.oneWeekPriceChange],
    [24, m.oneDayPriceChange],
    [1, m.oneHourPriceChange],
  ].map(([hours, change]) => {
    if (Date.now() - born < hours * 3_600_000) return null;
    return Math.min(100, Math.max(0, cents(now - (change ?? 0))));
  });
}
const whole = (value) => Math.round(Number(value) || 0);

async function polymarket() {
  const events = new Map();
  let cursor = '';
  let pages = 0;
  do {
    const page = await get(
      `${P}/events/keyset?closed=false&limit=100${cursor && `&after_cursor=${encodeURIComponent(cursor)}`}`,
    );
    for (const e of page.events) {
      const markets = (e.markets ?? [])
        .filter((m) => m.active && !m.closed && m.acceptingOrders)
        .map((m) => {
          const names = list(m.outcomes);
          const plain = names[0] === 'Yes';
          return {
            id: String(m.id),
            name: m.groupItemTitle || (plain ? '' : m.question),
            question: m.question,
            sides: plain ? null : names,
            type: m.sportsMarketType ?? null,
            // 지금 살 수 있는 가격: 예는 매도 호가, 아니오는 100에서 매수 호가를 뺀 값
            yes: cents(m.bestAsk),
            no: m.bestBid === undefined || m.bestBid === null ? null : cents(1 - m.bestBid),
            fee: m.feesEnabled && m.feeSchedule ? m.feeSchedule.rate : 0,
            exp: m.feeSchedule?.exponent ?? 1,
            past: past(m),
            volume: whole(m.volumeNum),
            day: whole(m.volume24hr),
          };
        });
      if (markets.length)
        events.set(String(e.id), {
          id: String(e.id),
          slug: e.slug,
          title: e.title.trim(),
          // 경기는 시작 시각과 끝나는 시각 중 늦은 쪽을 씁니다.
          ends: [e.endDate, e.startTime].filter(Boolean).sort().at(-1) ?? null,
          topics: (e.tags ?? []).map((tag) => tag.label),
          rules: (e.description || e.markets[0].description || '').trim(),
          markets,
        });
    }
    if (++pages % 20 === 0) console.log(`Polymarket page ${pages}, kept ${events.size}`);
    if (page.next_cursor && page.next_cursor === cursor) throw new Error('Cursor did not move');
    cursor = page.next_cursor;
    await wait(100);
  } while (cursor);
  return [...events.values()];
}

export async function collect() {
  const p = await polymarket();
  if (!p.length) throw new Error('The source was empty; nothing was saved');
  return { at: new Date().toISOString(), p };
}

/** 가지고 있는 시장 중 결과가 나온 것. HELD=p:번호,p:번호 로 넘기면 results.json에 저장합니다. */
async function results(keys) {
  const found = {};
  for (const key of keys) {
    const id = encodeURIComponent(key.slice(2));
    const market = await get(`${P}/markets/${id}`);
    const [yes, no] = list(market.outcomePrices).map(Number);
    if (market.closed && (yes === 1 || no === 1)) found[key] = yes === 1 ? 'yes' : 'no';
  }
  await writeFile(
    new URL('../public/markets/results.json', import.meta.url),
    JSON.stringify(found),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const raw = await collect();
  if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(raw));
  await build(raw);
  await results((process.env.HELD ?? '').split(',').filter(Boolean));
}

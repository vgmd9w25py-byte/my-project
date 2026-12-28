// 실시간 시세와 체결 저장을 맡는 개인용 서버. 사용법: npm start  (인터넷이나 휴대폰에서 열려면 HOST=0.0.0.0 ACCESS_KEY=비밀번호 npm start)
// 시세는 두 시장의 공개 API에서 읽기만 하고, 체결은 이 컴퓨터의 SQLite 파일에만 저장합니다. 실제 주문은 보내지 않습니다.
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { build, shardOf, summary } from '../scripts/build-markets.mjs';
import { cents, collect, K, list, P } from '../scripts/update-markets.mjs';
import { previewClose, previewOpen, replay } from '../src/trade.ts';

const PORT = Number(process.env.PORT ?? 4600);
const HOST = process.env.HOST ?? '127.0.0.1';
const REFRESH = 10 * 60_000;
const FRESH = 3_000;
const path = (p) => fileURLToPath(new URL(p, import.meta.url));

const KEY = process.env.ACCESS_KEY ?? '';
// 비밀번호 없이 이 컴퓨터 밖으로 여는 일을 막습니다.
if (!['127.0.0.1', 'localhost', '::1'].includes(HOST) && KEY.length < 12) {
  console.error('Set ACCESS_KEY (12+ characters) before listening outside this computer.');
  process.exit(1);
}
const pass = createHmac('sha256', KEY).update('openline').digest('hex');
const same = (a, b) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
const entered = (req) =>
  !KEY || same(/(?:^|; )pass=([0-9a-f]+)/.exec(req.headers.cookie ?? '')?.[1] ?? '', pass);
let misses = [];
const loginPage = (
  note = '',
) => `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Openline</title>
<style>body{font:17px system-ui;display:grid;place-items:center;min-height:90vh;margin:0 16px}form{display:grid;gap:12px;width:min(320px,100%)}input,button{font:inherit;height:48px;box-sizing:border-box;padding:0 12px;border-radius:8px;border:1px solid #888}button{background:#111517;color:#fff}</style>
<form method="post" action="/login"><label for="key">비밀번호</label><input id="key" name="key" type="password" autocomplete="current-password" required autofocus><button>들어가기</button><p role="alert">${note}</p></form></html>`;

mkdirSync(path('../data-private'), { recursive: true });
const db = new DatabaseSync(process.env.DB ?? path('../data-private/fills.db'));
db.exec(`CREATE TABLE IF NOT EXISTS fills (
  id TEXT PRIMARY KEY, at TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('open','close','settle')),
  venue TEXT NOT NULL CHECK (venue IN ('k','p')), market TEXT NOT NULL, side TEXT NOT NULL CHECK (side IN ('yes','no')),
  event TEXT NOT NULL, title TEXT NOT NULL, name TEXT NOT NULL,
  shares REAL NOT NULL CHECK (shares > 0), price REAL NOT NULL, fee REAL NOT NULL, quotedAt TEXT NOT NULL)`);
const columns = 'id at kind venue market side event title name shares price fee quotedAt'.split(
  ' ',
);
const insert = db.prepare(
  `INSERT OR IGNORE INTO fills (${columns}) VALUES (${columns.map((c) => `:${c}`)})`,
);
const fills = () =>
  db
    .prepare('SELECT * FROM fills ORDER BY at, id')
    .all()
    .map((row) => ({ ...row }));
const save = (fill) => insert.run(Object.fromEntries(columns.map((c) => [`:${c}`, fill[c]])));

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

async function quotes(keys, age = FRESH) {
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

/** 목록 카드에 보이는 두 결과의 지금 단가 */
async function cards(ids) {
  const shards = new Map();
  for (const n of new Set(ids.map(shardOf)))
    shards.set(n, readFile(path(`../public/markets/${n}.json`), 'utf8').then(JSON.parse));
  const events = (
    await Promise.all(ids.map(async (id) => (await shards.get(shardOf(id)))[id]))
  ).filter(Boolean);
  const top = events.map((e) => ({ ...e, rows: e.rows.slice(0, 2) }));
  const live = await quotes(
    [
      ...new Set(
        top.flatMap((e) =>
          e.rows.flatMap((r) => ['k', 'p'].flatMap((v) => (r[v] ? [`${v}:${r[v][0]}`] : []))),
        ),
      ),
    ],
    10_000,
  );
  const now = (raw, venue) => {
    const q = raw && live[`${venue}:${raw[0]}`];
    if (!q) return raw;
    return raw[1] ? [raw[0], 1, q.no, q.yes] : [raw[0], 0, q.yes, q.no];
  };
  return Object.fromEntries(
    top.map((e) => [
      e.id,
      summary({ ...e, rows: e.rows.map((r) => ({ ...r, k: now(r.k, 'k'), p: now(r.p, 'p') })) })[7],
    ]),
  );
}

/** 결과가 나온 보유분을 정산합니다. */
async function settle() {
  const { holdings } = replay(fills());
  if (!holdings.length) return;
  const live = await quotes([...new Set(holdings.map((h) => `${h.venue}:${h.market}`))], 30_000);
  for (const h of holdings) {
    const q = live[`${h.venue}:${h.market}`];
    if (!q?.result) continue;
    const { key, cost, ...rest } = h;
    save({
      ...rest,
      id: `settle:${key}:${Date.now()}`,
      at: new Date().toISOString(),
      kind: 'settle',
      price: q.result === h.side ? 100 : 0,
      fee: 0,
      quotedAt: q.at,
    });
  }
}

const fail = (code) => Object.assign(new Error(code), { code });
const text = (value, max) => (typeof value === 'string' && value ? value.slice(0, max) : null);

/** 주문을 받은 순간의 시세로 체결합니다. 화면이 보낸 단가는 믿지 않습니다. */
async function order(body) {
  const { kind, venue, side } = body;
  const market = text(body.market, 120);
  if (
    !['open', 'close'].includes(kind) ||
    !['k', 'p'].includes(venue) ||
    !['yes', 'no'].includes(side) ||
    !market
  )
    throw fail('invalid');
  const key = `${venue}:${market}`;
  const quote = (await quotes([key], 1_000))[key];
  if (!quote || Date.now() - Date.parse(quote.at) > 15_000) throw fail('no-quote');
  if (!quote.open) throw fail('closed');
  // 여기부터는 기다리는 일이 없어, 동시에 온 주문도 하나씩 처리됩니다.
  const { cash, holdings } = replay(fills());
  const held = holdings.find((h) => h.venue === venue && h.market === market && h.side === side);
  let fill;
  if (kind === 'open') {
    const budget = Number(body.budget);
    if (!(budget >= 1)) throw fail('too-small');
    if (budget > cash + 1e-6) throw fail('no-cash');
    fill = previewOpen(quote, side, budget);
  } else {
    if (!held) throw fail('not-held');
    fill = previewClose(quote, side, held.shares);
  }
  if (!fill) throw fail('no-size');
  const row = {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    kind,
    venue,
    market,
    side,
    event: held?.event ?? text(body.event, 40) ?? '',
    title: held?.title ?? text(body.title, 300) ?? market,
    name: held?.name ?? text(body.name, 200) ?? '',
    shares: fill.shares,
    price: fill.price,
    fee: fill.fee,
    quotedAt: quote.at,
  };
  save(row);
  return row;
}

let collecting = null;
const refreshAll = () =>
  (collecting ??= collect()
    .then(build)
    .catch((e) => console.warn(`List refresh failed: ${e.message}`))
    .finally(() => (collecting = null)));

const types = { html: 'text/html; charset=utf-8', json: 'application/json' };
const send = (res, status, body, type = types.json) => {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(
    type === types.json && typeof body !== 'string' && !Buffer.isBuffer(body)
      ? JSON.stringify(body)
      : body,
  );
};
async function json(req) {
  let raw = '';
  for await (const part of req) if ((raw += part).length > 10_000) throw fail('invalid');
  return JSON.parse(raw || '{}');
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/healthz') return send(res, 200, { ok: true });
    if (KEY && req.method === 'POST' && url.pathname === '/login') {
      misses = misses.filter((at) => Date.now() - at < 15 * 60_000);
      if (misses.length >= 20)
        return send(res, 429, loginPage('잠시 뒤 다시 해 주세요.'), types.html);
      let raw = '';
      for await (const part of req) if ((raw += part).length > 2_000) throw fail('invalid');
      if (!same(new URLSearchParams(raw).get('key') ?? '', KEY)) {
        misses.push(Date.now());
        return send(res, 401, loginPage('비밀번호가 맞지 않아요.'), types.html);
      }
      const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
      res.writeHead(303, {
        location: '/',
        'set-cookie': `pass=${pass}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax${secure}`,
      });
      return res.end();
    }
    if (!entered(req))
      return url.pathname === '/'
        ? send(res, 200, loginPage(), types.html)
        : send(res, 401, { error: 'login' });
    // 다른 사이트가 이용자 몰래 주문을 넣지 못하게 합니다.
    if (req.method !== 'GET') {
      const origin = req.headers.origin;
      if (
        (origin &&
          ![req.headers.host, req.headers['x-forwarded-host']].includes(new URL(origin).host)) ||
        req.headers['content-type'] !== 'application/json'
      )
        return send(res, 403, { error: 'invalid' });
    }
    const route = `${req.method} ${url.pathname}`;
    if (route === 'GET /api/status') return send(res, 200, { live: true });
    if (route === 'GET /api/quotes')
      return send(
        res,
        200,
        await quotes(
          (url.searchParams.get('keys') ?? '')
            .split(',')
            .filter((k) => /^[kp]:.+/.test(k))
            .slice(0, 200),
        ),
      );
    if (route === 'GET /api/cards')
      return send(
        res,
        200,
        await cards(
          (url.searchParams.get('ids') ?? '')
            .split(',')
            .filter((id) => /^[0-9a-z]{7}$/.test(id))
            .slice(0, 60),
        ),
      );
    if (route === 'GET /api/fills') {
      await settle();
      return send(res, 200, fills());
    }
    if (route === 'POST /api/orders') return send(res, 200, await order(await json(req)));
    if (route === 'DELETE /api/fills') {
      db.exec('DELETE FROM fills');
      return send(res, 200, []);
    }
    const file = url.pathname.match(/^\/markets\/(index|\d+)\.json$/);
    if (req.method === 'GET' && file)
      return send(res, 200, await readFile(path(`../public/markets/${file[1]}.json`)));
    if (route === 'GET /')
      return send(res, 200, await readFile(path('../dist/index.html')), types.html);
    send(res, 404, { error: 'not-found' });
  } catch (error) {
    if (!error.code || error.code === 'ENOENT')
      console.warn(`${req.method} ${url.pathname}: ${error.message}`);
    send(res, error.code === 'ENOENT' ? 404 : error.code ? 400 : 500, {
      error: error.code ?? 'failed',
    });
  }
}).listen(PORT, HOST, () =>
  console.log(`http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`),
);

if (!process.env.NO_REFRESH) {
  refreshAll();
  setInterval(refreshAll, REFRESH);
}

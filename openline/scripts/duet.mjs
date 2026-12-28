// 듀엣의 가상 투자를 지금 시세로 체결해, 페이지 데이터베이스에 쓸 문서를 만듭니다. 실제 주문은 보내지 않습니다.
// 사용법: node scripts/duet.mjs state.json orders.json > writes.json   (사용 순서는 DUET.md)
import { readFile } from 'node:fs/promises';
import { quotes } from '../server/quotes.mjs';
import { previewClose, previewOpen, replay, valueOf } from '../src/trade.ts';
import { audit } from '../src/audit.ts';
import { ended } from '../src/ended.ts';
import { SHARDS } from './build-markets.mjs';

const read = async (file) => JSON.parse(await readFile(file, 'utf8'));
const [stateFile, ordersFile] = process.argv.slice(2);
if (!stateFile) throw new Error('Usage: node scripts/duet.mjs state.json [orders.json]');
const fills = (await read(stateFile)).map(({ id, data }) => ({ ...data, id }));
// 기록이 이상하면 그 위에 더 쓰지 않습니다.
const wrong = audit(fills);
if (wrong.length)
  throw new Error(`Records are inconsistent, nothing written:\n${wrong.join('\n')}`);
const orders = (ordersFile ? await read(ordersFile) : []).map((o) => ({
  ...o,
  venue: 'p',
  market: String(o.market),
}));

/** 시장 번호로 이벤트와 결과 이름을 찾습니다. */
const names = new Map();
for (let i = 0; i < SHARDS && orders.some((o) => !o.close); i++)
  for (const e of Object.values(
    await read(new URL(`../public/markets/${i}.json`, import.meta.url)),
  ))
    for (const r of e.rows) names.set(`p:${r.q[0]}`, { e, r });
const label = (r, side) => (r.s ? r.s[side === 'yes' ? 0 : 1] : side === 'yes' ? '예' : '아니오');

const keyOf = (o) => `${o.venue}:${o.market}`;
const before = replay(fills).holdings;
const live = await quotes([...new Set([...before, ...orders].map(keyOf))], 1_000);
const writes = [];
const refused = [];
const save = (fill) => {
  fills.push(fill);
  const { id, ...data } = fill;
  writes.push({ collection: 'duet', id, data });
};
let tick = Date.now();
const now = () => new Date(tick++).toISOString();

for (const h of before) {
  const q = live[keyOf(h)];
  if (!q?.result) continue;
  const { key, cost, ...rest } = h;
  save({
    ...rest,
    id: `settle-${key.replace(/[^A-Za-z0-9_.-]/g, '-')}`,
    at: now(),
    kind: 'settle',
    price: q.result === h.side ? 100 : 0,
    fee: 0,
    quotedAt: q.at,
  });
}

for (const o of orders) {
  const no = (why) => refused.push({ ...o, why });
  const q = live[keyOf(o)];
  if (!['yes', 'no'].includes(o.side)) no('side는 yes나 no');
  else if (!o.reason?.trim()) no('reason이 필요함');
  else if (!q || Date.now() - Date.parse(q.at) > 15_000)
    no('지금 호가를 받지 못함(clob.polymarket.com 접속 확인)');
  else if (!q.open || q.result) no('거래가 끝난 시장');
  else {
    const { cash, holdings } = replay(fills);
    const held = holdings.find(
      (h) => h.venue === o.venue && h.market === o.market && h.side === o.side,
    );
    const why = { reason: o.reason.slice(0, 1500), model: o.model ?? '' };
    let fill;
    let about;
    if (o.close) {
      if (!held) {
        no('보유하지 않음');
        continue;
      }
      fill = previewClose(q, o.side, held.shares);
      about = { event: held.event, title: held.title, name: held.name };
    } else {
      const found = names.get(keyOf(o));
      const sources = (o.sources ?? []).filter((s) => /^https:\/\//.test(s?.url) && s.title);
      if (!found) {
        no('목록에 없는 시장. npm run markets를 먼저 실행');
        continue;
      }
      if (ended(found.e.e, found.e.c, true)) {
        no('끝난 이벤트. 진행 중인 이벤트에만 투자할 수 있음');
        continue;
      }
      if (!(o.chance > 0 && o.chance < 100)) {
        no('chance는 0~100 사이의 퍼센트');
        continue;
      }
      if (!sources.length) {
        no('sources에 제목과 https 주소가 하나 이상 필요함');
        continue;
      }
      if (!(o.budget >= 1) || o.budget > cash) {
        no(`budget은 1 이상, 현금 ${cash.toFixed(2)} 이하`);
        continue;
      }
      if (o.limit !== undefined && !(q[o.side] <= o.limit)) {
        no(`단가 ${q[o.side]}¢가 limit ${o.limit}¢보다 비쌈`);
        continue;
      }
      // limit까지의 호가만 삽니다. 물량이 모자라면 산 만큼만 기록합니다.
      fill = previewOpen(q, o.side, o.budget, o.limit);
      about = {
        event: found.e.id,
        title: found.e.t,
        name: [found.r.n, label(found.r, o.side)].filter(Boolean).join(' · '),
      };
      Object.assign(why, {
        chance: o.chance,
        sources: sources.slice(0, 8).map(({ title, url }) => ({ title, url })),
      });
    }
    if (!fill) {
      no('이 단가에 체결할 물량이 없음');
      continue;
    }
    save({
      ...about,
      id: crypto.randomUUID(),
      at: now(),
      kind: o.close ? 'close' : 'open',
      venue: o.venue,
      market: o.market,
      side: o.side,
      shares: fill.shares,
      price: fill.price,
      fee: fill.fee,
      quotedAt: q.at,
      ...why,
    });
  }
}

// 지금 자산을 한 점으로 남깁니다. 수익률 그래프와 보유분의 현재가가 됩니다.
const wallet = replay(fills);
const held = Object.fromEntries(
  wallet.holdings
    .filter((h) => live[keyOf(h)])
    .map((h) => {
      const { depth, ...q } = live[keyOf(h)];
      return [keyOf(h), q];
    }),
);
const unpriced = wallet.holdings.filter((h) => !held[keyOf(h)]);
const total =
  wallet.cash + wallet.holdings.reduce((sum, h) => sum + (valueOf(h, held[keyOf(h)]) ?? h.cost), 0);
const at = now();
const bad = audit(fills);
if (bad.length) throw new Error(`Result is inconsistent, nothing written:\n${bad.join('\n')}`);
// 시세가 하나라도 빠지면 자산을 어림해 남기지 않습니다.
if (!unpriced.length)
  writes.push({
    collection: 'duet-prices',
    id: at.replace(/[^0-9TZ]/g, '-'),
    data: {
      at,
      total: Math.round(total * 100) / 100,
      cash: Math.round(wallet.cash * 100) / 100,
      quotes: held,
    },
  });
console.log(JSON.stringify({ writes, refused, total, cash: wallet.cash }, null, 1));

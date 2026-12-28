// 보유한 투자의 지금 시세와 결과를 저장할 문서로 만듭니다. 기록이 하나라도 이상하면 아무것도 만들지 않습니다.
//
//   node scripts/keep.mjs OUT duet.txt mine.txt check.txt     검사하고 OUT에 저장할 문서를 만듦
//   node scripts/keep.mjs --verify OUT duet.txt mine.txt check.txt prices.txt   저장한 뒤 다시 읽어 비교
//
// 입력은 db_list(as_file)가 준 파일 그대로입니다. 빈 모음은 '-'로 씁니다. 순서는 DUET.md에 있습니다.
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { quotes } from '../server/quotes.mjs';
import { audit } from '../src/audit.ts';
import { replay, valueOf } from '../src/trade.ts';

const args = process.argv.slice(2);
const verify = args[0] === '--verify';
if (verify) args.shift();
const [out, ...files] = args;
if (!out || files.length < 3)
  throw new Error('Usage: node scripts/keep.mjs [--verify] OUT duet mine check [prices]');

const stop = (problems) => {
  console.log(JSON.stringify({ ok: false, problems }, null, 1));
  process.exit(1);
};
const load = async (file) =>
  !file || file === '-'
    ? []
    : (await readFile(file, 'utf8'))
        .split('\n')
        .filter((line) => line.trim())
        .map((line) => JSON.parse(line))
        .filter((doc) => doc.id && doc.data);
/** 데이터베이스가 항목 순서를 바꿔도 같은 글이 되게 합니다. */
const plain = (v) =>
  Array.isArray(v)
    ? `[${v.map(plain).join()}]`
    : v && typeof v === 'object'
      ? `{${Object.keys(v)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${plain(v[k])}`)
          .join()}}`
      : JSON.stringify(v);
const mark = (data) => createHash('sha256').update(plain(data)).digest('hex').slice(0, 24);

const [duetDocs, mineDocs, checkDocs, priceDocs] = await Promise.all(files.map(load));

if (verify) {
  const plan = JSON.parse(await readFile(`${out}/plan.json`, 'utf8'));
  const saved = new Map([
    ...duetDocs.map((d) => [`wallets/duet/${d.id}`, d.data]),
    ...mineDocs.map((d) => [d.id, d.data]),
    ...checkDocs.map((d) => [`wallets/duet-check/${d.id}`, d.data]),
    ...(priceDocs ?? []).map((d) => [`wallets/duet-prices/${d.id}`, d.data]),
  ]);
  const problems = [];
  for (const { path, file } of plan.files) {
    const want = JSON.parse(await readFile(file, 'utf8'));
    if (!saved.has(path)) problems.push(`${path}: 저장되지 않음`);
    else if (plain(saved.get(path)) !== plain(want)) problems.push(`${path}: 저장된 값이 다름`);
  }
  if (problems.length) stop(problems);
  console.log(JSON.stringify({ ok: true, verified: plan.files.length }));
  process.exit(0);
}

const toFills = (docs) => docs.map(({ id, data }) => ({ ...data, id }));
const wallets = { duet: toFills(duetDocs), mine: toFills(mineDocs) };
const last = checkDocs.find((d) => d.id === 'latest');
const problems = [
  ...audit(wallets.duet).map((p) => `듀엣 ${p}`),
  ...audit(wallets.mine).map((p) => `내 지갑 ${p}`),
];
// 지난번에 본 듀엣 기록이 그대로 있는지 봅니다. 체결은 더해질 뿐 바뀌거나 지워지지 않습니다.
// 이용자가 지우라고 한 기록만 REMOVED=번호로 알립니다. 지운 번호는 남겨 두어 다시 들어오면 멈춥니다.
const removed = { ...last?.data.removed };
for (const id of (process.env.REMOVED ?? '').split(',').filter(Boolean))
  removed[id] ??= new Date().toISOString();
const now = new Map(duetDocs.map((d) => [d.id, mark(d.data)]));
for (const id of Object.keys(removed))
  if (now.has(id)) problems.push(`듀엣 ${id}: 이용자가 지운 기록이 다시 들어옴`);
for (const [id, was] of Object.entries(last?.data.fills ?? {}))
  if (id in removed) continue;
  else if (!now.has(id)) problems.push(`듀엣 ${id}: 지난 검사 뒤에 사라짐`);
  else if (now.get(id) !== was) problems.push(`듀엣 ${id}: 지난 검사 뒤에 값이 바뀜`);
if (problems.length) stop(problems);

const keyOf = (h) => `${h.venue}:${h.market}`;
const held = Object.values(wallets).flatMap((f) => replay(f).holdings);
const keys = [...new Set(held.map(keyOf))];
const live = await quotes(keys, 0);
const cents = (n) => n === null || (Number.isFinite(n) && n >= 0 && n <= 100);
for (const key of keys) {
  const q = live[key];
  if (!q || Date.now() - Date.parse(q.at) > 30_000) problems.push(`${key}: 지금 호가를 받지 못함`);
  else if (!cents(q.yes) || !cents(q.no)) problems.push(`${key}: 있을 수 없는 시세`);
  // 같은 호가창에서 나온 두 단가의 합은 100¢보다 작을 수 없습니다.
  else if (!q.result && q.yes !== null && q.no !== null && q.yes + q.no < 99.99)
    problems.push(`${key}: 두 단가의 합이 ${q.yes + q.no}¢`);
}
if (problems.length) stop(problems);

const files_ = [];
const at = new Date().toISOString();
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const add = async (path, data, version) => {
  const file = resolve(out, `${files_.length}.json`);
  await writeFile(file, JSON.stringify(data));
  files_.push({ path, file, ...(version && { ifVersion: version }) });
};

// 결과가 나온 보유분을 확정합니다. 번호가 정해져 있어 두 번 저장되지 않습니다.
for (const [name, fills] of Object.entries(wallets))
  for (const { key, cost, ...h } of replay(fills).holdings) {
    const q = live[keyOf(h)];
    if (!q.result) continue;
    const id = `settle-${key.replace(/[^A-Za-z0-9_.-]/g, '-')}`;
    const data = {
      ...h,
      at,
      kind: 'settle',
      price: q.result === h.side ? 100 : 0,
      fee: 0,
      quotedAt: q.at,
    };
    fills.push({ ...data, id });
    if (name === 'duet') now.set(id, mark(data));
    await add(name === 'duet' ? `wallets/duet/${id}` : id, data);
  }
for (const fills of Object.values(wallets)) problems.push(...audit(fills));
if (problems.length) {
  await rm(out, { recursive: true, force: true });
  stop(problems);
}

const wallet = replay(wallets.duet);
const total = wallet.cash + wallet.holdings.reduce((sum, h) => sum + valueOf(h, live[keyOf(h)]), 0);
const round = (n) => Math.round(n * 100) / 100;
await add(`wallets/duet-prices/${at.replace(/[^0-9TZ]/g, '-')}`, {
  at,
  total: round(total),
  cash: round(wallet.cash),
  quotes: Object.fromEntries(
    keys
      .filter((k) => !live[k].result)
      .map((k) => {
        const { depth, ...q } = live[k];
        return [k, q];
      }),
  ),
});
await add(
  'wallets/duet-check/latest',
  { at, count: now.size, fills: Object.fromEntries(now), removed },
  last?.version,
);
await writeFile(`${out}/plan.json`, JSON.stringify({ files: files_ }));
console.log(
  JSON.stringify(
    { ok: true, at, total: round(total), cash: round(wallet.cash), files: files_ },
    null,
    1,
  ),
);

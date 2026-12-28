// 저장된 기록이 맞는지 처음부터 다시 계산해 봅니다. 화면, scripts/duet.mjs, scripts/keep.mjs가 함께 씁니다.
import { keyOf, START, type Fill } from './trade.ts';

const good = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const time = (iso: unknown) => (typeof iso === 'string' ? Date.parse(iso) : NaN);

/** 체결 기록에서 앞뒤가 맞지 않는 점을 모두 찾습니다. 비어 있으면 이상이 없습니다. */
export function audit(fills: Fill[], now = Date.now()): string[] {
  const wrong: string[] = [];
  const ids = new Set<string>();
  const held = new Map<string, number>();
  const settled = new Set<string>();
  let cash = START;
  for (const f of [...fills].sort(
    (a, b) => String(a.at).localeCompare(String(b.at)) || a.id.localeCompare(b.id),
  )) {
    const no = (why: string) => wrong.push(`${f.id}: ${why}`);
    if (ids.has(f.id)) no('같은 번호의 기록이 둘');
    ids.add(f.id);
    if (!['open', 'close', 'settle'].includes(f.kind) || !['yes', 'no'].includes(f.side))
      no('알 수 없는 종류');
    if (!/^\d+$/.test(f.market) || !f.event || !f.title) no('시장이나 이벤트 이름이 없음');
    if (!(time(f.at) <= now + 60_000)) no('시각이 없거나 미래');
    if (!(time(f.quotedAt) <= time(f.at) + 1000)) no('시세 시각이 체결보다 늦음');
    if (!good(f.shares) || !good(f.price) || !good(f.fee)) {
      no('숫자가 아닌 값');
      continue;
    }
    if (f.shares <= 0) no('계약 수가 0 이하');
    if (f.kind === 'settle' ? f.price !== 0 && f.price !== 100 : f.price <= 0 || f.price >= 100)
      no(`있을 수 없는 단가 ${f.price}¢`);
    const value = (f.shares * f.price) / 100;
    if (f.fee < 0 || f.fee > value) no(`있을 수 없는 수수료 ${f.fee}`);
    const key = keyOf(f);
    const have = held.get(key) ?? 0;
    if (settled.has(`${f.venue}:${f.market}`) && f.kind !== 'settle') no('결과가 나온 뒤의 거래');
    if (f.kind === 'open') {
      cash -= value + f.fee;
      held.set(key, have + f.shares);
      if (cash < -0.01) no(`가진 현금보다 많이 투자(${cash.toFixed(2)})`);
    } else {
      if (f.shares > have + 0.005) no('가진 것보다 많이 정리');
      cash += value - f.fee;
      held.set(key, Math.max(0, have - f.shares));
      if (f.kind === 'settle') {
        settled.add(`${f.venue}:${f.market}`);
        if (have - f.shares > 0.005) no('결과가 나왔는데 일부만 확정');
      }
    }
  }
  return wrong;
}

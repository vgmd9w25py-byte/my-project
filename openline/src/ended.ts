/**
 * 저장된 목록에서 뺄 이벤트인지. 거래 중인지는 목록을 받을 때 호가로 판단하므로,
 * 그때 이미 종료일이 지났던 이벤트는 아직 거래 중인 것이라 남깁니다.
 * 목록을 받은 뒤에 종료 시각이 지났으면 지금도 거래되는지 알 수 없어 뺍니다.
 * 실시간 시세가 있으면 날짜로 판단하지 않고 시장이 열려 있는지를 봅니다.
 */
export function ended(end: string | null, listedAt: string, now = Date.now()) {
  if (!end) return false;
  const time = Date.parse(end);
  return time > Date.parse(listedAt) && time <= now;
}
/** 적힌 종료일은 지났지만 아직 거래 중인 이벤트. 결과가 이미 나왔을 수 있습니다. */
export const late = (end: string | null, now = Date.now()) =>
  Boolean(end) && Date.parse(end!) <= now;

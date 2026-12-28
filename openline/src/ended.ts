const HOUR = 3_600_000;

/**
 * 끝난 이벤트인지. 경기는 적힌 시각이 시작 시각일 때가 많아, 실시간 시세가 있으면 4시간을 더 봅니다.
 * 저장된 시세만 있으면(live=false) 시각이 지나는 즉시 끝난 것으로 봅니다.
 */
export function ended(end: string | null, topic: string, live: boolean, now = Date.now()) {
  if (!end) return false;
  return Date.parse(end) + (live && topic === 'sports' ? 4 * HOUR : 0) <= now;
}

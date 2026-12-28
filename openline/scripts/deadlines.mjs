// 적힌 종료일이 지났어도 실제로는 마감이 남은 이벤트를 가립니다.
/**
 * 규칙을 직접 읽고, 결과가 아직 나오지 않은 것을 뉴스로 확인한 이벤트와 규칙에 적힌 마감.
 * 규칙에는 다른 뜻의 날짜도 많아 자동으로 읽지 않습니다. 확인하지 못한 것은 넣지 않습니다.
 */
export const REVIEWED = {
  637442: '2028-04-01T03:59:00Z',
  1413751: '2028-01-01T04:59:00Z',
  431563: '2028-02-01T04:59:00Z',
  435884: '2028-01-01T04:59:00Z',
  881571: '2027-01-01T04:59:00Z',
};

/** 이벤트의 실제 마감. markets는 지금 주문을 받는 시장만 넘깁니다. */
export function deadline(event, markets, now = Date.now()) {
  // 경기는 시작 시각과 끝나는 시각 중 늦은 쪽을 씁니다.
  const listed = [event.endDate, event.startTime].filter(Boolean).sort().at(-1) ?? null;
  // 시작 시각은 선거에도 있어, 경기인지는 경기 번호로 가립니다.
  const game = event.gameId || markets.some((m) => m.gameStartTime || m.sportsMarketType);
  if (!listed || Date.parse(listed) > now || game) return listed;
  // "12월 31일까지"처럼 선택지마다 마감이 따로 있으면 아직 남은 가장 늦은 마감을 씁니다.
  const later = [REVIEWED[event.id], ...markets.map((m) => m.endDate)]
    .filter((d) => d && Date.parse(d) > now)
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  return later.at(-1) ?? listed;
}

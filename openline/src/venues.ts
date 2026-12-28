/** 가격이 어느 시장의 것인지 글자로만 구분합니다. 로고나 고유한 색은 쓰지 않습니다. */
export type Venue = 'k' | 'p';
export const venues: Venue[] = ['k', 'p'];
export const venueName: Record<Venue, string> = { k: 'Kalshi', p: 'Polymarket' };

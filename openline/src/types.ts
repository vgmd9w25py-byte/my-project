export type Venue = 'Polymarket' | 'Kalshi';
export type StepId = 'price' | 'rules' | 'against' | 'late' | 'scenario';

/** 이용자가 기우는 쪽 */
export type Side = 'yes' | 'no' | 'unsure';
export type Verdict = 'checked' | 'caution';
export type Decision = 'confident' | 'explore' | 'pass';

export interface Evidence {
  text: string;
  source: string;
}

export interface Scenario {
  label: string;
  /** 이 사건이 생기면 추정 범위가 움직이는 폭(%p) */
  delta: number;
}

export interface Market {
  id: string;
  /** AI 리서치 지원 여부 */
  covered: boolean;
  category: string;
  question: string;
  closes: string;
  /** 거래액, 백만 달러 */
  volume: number;
  /** '예' 가격(센트). 상장되지 않았으면 null */
  prices: Record<Venue, number | null>;
  /** 추정 확률 범위 [하한, 상한] */
  estimate: [number, number];
  /** 확률 추이, 오래된 것부터 */
  history: number[];
  rule: { summary: string; trap: string };
  supports: Evidence[];
  opposes: Evidence[];
  scenarios: Scenario[];
}

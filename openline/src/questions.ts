import type { Text } from './i18n';
import type { Series } from './stats';
import type { Topic } from './upcoming';

/**
 * 질문은 직접 써서 여기에 넣습니다. 외부에서 가져오지 않습니다.
 * 다른 서비스의 문장, 규칙 문구, 이름, 로고를 그대로 옮기지 말고 우리 말로 쓰세요.
 */
export type Outcome = { id: string; label: Text } & (
  | { above: number } // 발표치(소수 첫째 자리)가 이 값을 넘으면 '예'
  | { move: 'hike' | 'hold' | 'cut' } // 기준금리 결정
);

export interface Question {
  /** 주소와 저장된 포지션에 쓰입니다. 공개한 뒤에는 바꾸지 마세요. */
  id: string;
  topic: Topic;
  title: Text;
  /** 차트에 그릴 공식 통계 */
  series: Series;
  /** 결과가 나오는 통계의 대상 월 */
  month: string;
  /** 발표 시각 (UTC) */
  at: string;
  /** 처음에 선택되는 결과 */
  start: string;
  outcomes: Outcome[];
  /** 확률 범위와 질문 답변을 제공하는지. 과거 성적을 시험한 질문만 켭니다. */
  desk?: boolean;
  settles: Text;
  /** 놓치기 쉬운 규칙 */
  trap: Text;
}

const above = (value: number): Outcome => ({
  id: `above-${value.toFixed(1).replace('.', '-')}`,
  label: { en: `Above ${value.toFixed(1)}%`, ko: `${value.toFixed(1)}% 초과` },
  above: value,
});

const decisions: Outcome[] = [
  { id: 'hike', label: { en: 'Raise', ko: '인상' }, move: 'hike' },
  { id: 'hold', label: { en: 'No change', ko: '동결' }, move: 'hold' },
  { id: 'cut', label: { en: 'Cut', ko: '인하' }, move: 'cut' },
];

const cpiTrap: Text = {
  en: 'The release is rounded to one decimal, so a print exactly on the line isn’t “above” it. Contracts also differ on what happens if the release is delayed.',
  ko: '발표치는 소수 첫째 자리로 반올림돼요. 기준선과 똑같이 나오면 ‘초과’가 아니에요. 발표가 늦어질 때의 처리도 계약마다 달라요.',
};

const fedTrap: Text = {
  en: 'A change made between meetings may not count. Check how your contract treats an unscheduled move.',
  ko: '정기 회의 사이에 바뀐 금리는 인정되지 않을 수 있어요. 예정에 없던 결정을 계약이 어떻게 다루는지 확인하세요.',
};

export const questions: Question[] = [
  {
    id: 'cpi-dec-2026',
    desk: true,
    topic: 'inflation',
    title: { en: 'US inflation in December', ko: '미국 12월 물가 상승률' },
    series: 'cpi',
    month: '2026-12',
    at: '2027-01-13T13:30:00Z',
    start: 'above-3-3',
    outcomes: [above(3.2), above(3.3), above(3.4), above(3.5)],
    settles: {
      en: 'The 12-month change in the all-items consumer price index, before seasonal adjustment, as first published by the Bureau of Labor Statistics.',
      ko: '미국 노동통계국이 처음 발표한 전체 소비자물가지수의 12개월 상승률(계절조정 전)로 정해져요.',
    },
    trap: cpiTrap,
  },
  {
    id: 'core-dec-2026',
    topic: 'inflation',
    title: { en: 'US core inflation in December', ko: '미국 12월 근원물가 상승률' },
    series: 'core',
    month: '2026-12',
    at: '2027-01-13T13:30:00Z',
    start: 'above-2-9',
    outcomes: [above(2.7), above(2.8), above(2.9), above(3.0)],
    settles: {
      en: 'The 12-month change in consumer prices excluding food and energy, before seasonal adjustment, as first published by the Bureau of Labor Statistics.',
      ko: '미국 노동통계국이 처음 발표한 식품·에너지 제외 소비자물가의 12개월 상승률(계절조정 전)로 정해져요.',
    },
    trap: cpiTrap,
  },
  {
    id: 'fed-jan-2027',
    topic: 'fed',
    title: { en: 'Fed rate decision in January', ko: '연준 1월 기준금리 결정' },
    series: 'corePce',
    month: '2027-01',
    at: '2027-01-27T19:00:00Z',
    start: 'hike',
    outcomes: decisions,
    settles: {
      en: 'The change to the federal funds target range announced after the scheduled January meeting.',
      ko: '1월 정기 회의 후 발표되는 연방기금 목표 금리의 변화로 정해져요.',
    },
    trap: fedTrap,
  },
  {
    id: 'cpi-jan-2027',
    topic: 'inflation',
    title: { en: 'US inflation in January', ko: '미국 1월 물가 상승률' },
    series: 'cpi',
    month: '2027-01',
    at: '2027-02-11T13:30:00Z',
    start: 'above-3-4',
    outcomes: [above(3.0), above(3.2), above(3.4), above(3.6)],
    settles: {
      en: 'The 12-month change in the all-items consumer price index, before seasonal adjustment, as first published by the Bureau of Labor Statistics.',
      ko: '미국 노동통계국이 처음 발표한 전체 소비자물가지수의 12개월 상승률(계절조정 전)로 정해져요.',
    },
    trap: cpiTrap,
  },
  {
    id: 'fed-mar-2027',
    topic: 'fed',
    title: { en: 'Fed rate decision in March', ko: '연준 3월 기준금리 결정' },
    series: 'corePce',
    month: '2027-03',
    at: '2027-03-17T18:00:00Z',
    start: 'hold',
    outcomes: decisions,
    settles: {
      en: 'The change to the federal funds target range announced after the scheduled March meeting.',
      ko: '3월 정기 회의 후 발표되는 연방기금 목표 금리의 변화로 정해져요.',
    },
    trap: fedTrap,
  },
];

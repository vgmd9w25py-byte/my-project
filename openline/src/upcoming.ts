import type { Text } from './i18n';

export type Topic =
  | 'inflation'
  | 'fed'
  | 'jobs'
  | 'growth'
  | 'stocks'
  | 'crypto'
  | 'energy'
  | 'politics'
  | 'tech'
  | 'weather';

/** 위쪽 섹터 탭의 순서 */
export const topics: [Topic, Text][] = [
  ['inflation', { en: 'Inflation', ko: '물가' }],
  ['fed', { en: 'Fed', ko: '연준' }],
  ['jobs', { en: 'Jobs', ko: '고용' }],
  ['growth', { en: 'Growth', ko: '성장' }],
  ['stocks', { en: 'Stocks', ko: '주식' }],
  ['crypto', { en: 'Crypto', ko: '코인' }],
  ['energy', { en: 'Energy', ko: '에너지' }],
  ['politics', { en: 'Politics', ko: '정치' }],
  ['tech', { en: 'Tech', ko: '기술' }],
  ['weather', { en: 'Weather', ko: '날씨' }],
];

/** 담당과 자료가 아직 없는 질문. 규칙과 일정만 보여 주고 숫자는 만들지 않습니다. */
export interface Upcoming {
  id: string;
  topic: Topic;
  title: Text;
  /** 결과가 나오는 시각 (UTC) */
  at: string;
  outcomes: Text[];
  settles: Text;
  trap: Text;
}

const higherLower: Text[] = [
  { en: 'Higher', ko: '상승' },
  { en: 'Lower', ko: '하락' },
];

export const upcoming: Upcoming[] = [
  {
    id: 'jobless-dec-2026',
    topic: 'jobs',
    title: { en: 'US unemployment rate in December', ko: '미국 12월 실업률' },
    at: '2027-01-08T13:30:00Z',
    outcomes: [
      { en: 'Up from November', ko: '11월보다 상승' },
      { en: 'Unchanged', ko: '그대로' },
      { en: 'Down from November', ko: '11월보다 하락' },
    ],
    settles: {
      en: 'The seasonally adjusted unemployment rate in the monthly jobs report from the Bureau of Labor Statistics, compared with November.',
      ko: '미국 노동통계국 월간 고용보고서의 계절조정 실업률을 11월과 비교해 정해져요.',
    },
    trap: {
      en: 'December’s report also revises past months. Check whether November means the first figure or the revised one.',
      ko: '12월 보고서는 지난 수치도 함께 고쳐요. 비교할 11월 수치가 처음 발표값인지 수정값인지 확인하세요.',
    },
  },
  {
    id: 'gdp-q4-2026',
    topic: 'growth',
    title: { en: 'US growth in the fourth quarter', ko: '미국 4분기 성장률' },
    at: '2027-01-28T13:30:00Z',
    outcomes: [
      { en: 'Above 1%', ko: '1% 초과' },
      { en: 'Above 2%', ko: '2% 초과' },
      { en: 'Above 3%', ko: '3% 초과' },
    ],
    settles: {
      en: 'The annualized change in real GDP in the first estimate from the Bureau of Economic Analysis.',
      ko: '미국 경제분석국이 처음 발표하는 실질 GDP의 연율 증가율로 정해져요.',
    },
    trap: {
      en: 'Two later estimates can change the figure. Check that your contract uses the first one.',
      ko: '그 뒤 두 번 더 수정돼요. 내 계약이 첫 발표값을 쓰는지 확인하세요.',
    },
  },
  {
    id: 'sp500-jan-2027',
    topic: 'stocks',
    title: { en: 'S&P 500 over January', ko: 'S&P 500의 1월 방향' },
    at: '2027-01-29T21:00:00Z',
    outcomes: higherLower,
    settles: {
      en: 'The index’s official close on January 29 compared with its close on December 31.',
      ko: '1월 29일 공식 종가를 12월 31일 종가와 비교해 정해져요.',
    },
    trap: {
      en: 'Futures keep trading after the close. Only the official closing level counts here.',
      ko: '선물은 장 마감 뒤에도 움직여요. 여기서는 공식 종가만 봐요.',
    },
  },
  {
    id: 'bitcoin-jan-2027',
    topic: 'crypto',
    title: { en: 'Bitcoin over January', ko: '비트코인의 1월 방향' },
    at: '2027-01-31T23:59:00Z',
    outcomes: higherLower,
    settles: {
      en: 'The US dollar price at the end of January 31 compared with the start of January 1, both in UTC.',
      ko: '1월 31일이 끝날 때의 달러 가격을 1월 1일 시작 가격과 비교해 정해져요. 시각은 모두 UTC예요.',
    },
    trap: {
      en: 'Prices differ between venues. Check which price source and time zone your contract names.',
      ko: '거래소마다 가격이 달라요. 내 계약이 어느 가격과 시간대를 쓰는지 확인하세요.',
    },
  },
  {
    id: 'gasoline-jan-2027',
    topic: 'energy',
    title: { en: 'US gasoline price in late January', ko: '미국 1월 말 휘발유 가격' },
    at: '2027-01-25T22:00:00Z',
    outcomes: higherLower,
    settles: {
      en: 'The national average for regular gasoline in the Energy Information Administration’s January 25 weekly survey, compared with December 28.',
      ko: '미국 에너지정보청 주간 조사의 일반 휘발유 전국 평균을 1월 25일과 12월 28일로 비교해 정해져요.',
    },
    trap: {
      en: 'Daily averages from other sources won’t match this weekly survey.',
      ko: '다른 곳의 일일 평균과는 숫자가 달라요.',
    },
  },
  {
    id: 'france-first-round-2027',
    topic: 'politics',
    title: {
      en: 'Will France’s presidential vote need a second round?',
      ko: '프랑스 대선은 2차 투표까지 갈까?',
    },
    at: '2027-04-11T18:00:00Z',
    outcomes: [
      { en: 'Yes', ko: '예' },
      { en: 'No', ko: '아니오' },
    ],
    settles: {
      en: 'Yes if no candidate wins more than half of the valid votes in the first round, in the official results.',
      ko: '공식 결과에서 1차 투표 유효표의 절반을 넘긴 후보가 없으면 ‘예’예요.',
    },
    trap: {
      en: 'The date was moved to April 11 in December 2026. Check that your contract follows the new date.',
      ko: '투표일이 2026년 12월에 4월 11일로 바뀌었어요. 내 계약이 새 날짜를 따르는지 확인하세요.',
    },
  },
  {
    id: 'largest-company-jan-2027',
    topic: 'tech',
    title: {
      en: 'Will Nvidia be the most valuable company at the end of January?',
      ko: '1월 말 시가총액 1위는 엔비디아일까?',
    },
    at: '2027-01-29T21:00:00Z',
    outcomes: [
      { en: 'Yes', ko: '예' },
      { en: 'No', ko: '아니오' },
    ],
    settles: {
      en: 'Yes if Nvidia has the highest market value of any listed company at the US close on January 29.',
      ko: '1월 29일 미국 장 마감 때 상장사 중 시가총액이 가장 크면 ‘예’예요.',
    },
    trap: {
      en: 'Data providers count shares differently, which can change a close ranking.',
      ko: '자료마다 주식 수를 세는 방식이 달라서, 차이가 작으면 순위가 바뀔 수 있어요.',
    },
  },
  {
    id: 'nyc-snow-jan-2027',
    topic: 'weather',
    title: { en: 'New York snowfall in January', ko: '뉴욕 1월 적설량' },
    at: '2027-01-31T23:59:00Z',
    outcomes: [
      { en: 'Above 3 inches', ko: '3인치 초과' },
      { en: 'Above 6 inches', ko: '6인치 초과' },
      { en: 'Above 10 inches', ko: '10인치 초과' },
    ],
    settles: {
      en: 'Total January snowfall measured at Central Park, as reported by the National Weather Service.',
      ko: '미국 기상청이 발표하는 센트럴파크의 1월 적설량 합계로 정해져요.',
    },
    trap: {
      en: 'Airport stations report different totals. Only Central Park counts here.',
      ko: '공항 관측소의 수치는 달라요. 여기서는 센트럴파크만 봐요.',
    },
  },
];

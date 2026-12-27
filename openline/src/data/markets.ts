import type { Market } from '../types';
export const venues = ['Polymarket', 'Kalshi'] as const;

// 모두 예시 데이터입니다. 실제 시세가 아닙니다.
export const markets: Market[] = [
  {
    id: 'cpi',
    covered: true,
    category: 'Economy',
    question: 'Will January US CPI come in above 3.0%?',
    closes: 'Feb 2027',
    volume: 18.4,
    prices: {
      Polymarket: 41,
      Kalshi: 44,
    },
    estimate: [33, 39],
    history: [29, 31, 30, 34, 33, 37, 39, 42],
    rule: {
      summary: 'Settles on the headline year-over-year figure in the first official release.',
      trap: 'The figure is rounded to one decimal. Exactly 3.0% settles as No.',
    },
    supports: [
      {
        text: 'Fuel prices rose through the month',
        source: 'Energy price series',
      },
      {
        text: 'Shelter costs are easing slowly',
        source: 'Rent index',
      },
    ],
    opposes: [
      {
        text: 'Used car prices fell again',
        source: 'Auction index',
      },
      {
        text: 'Last year’s high base drops out',
        source: 'Base-effect model',
      },
    ],
    scenarios: [
      {
        label: 'Hot jobs report',
        delta: 6,
      },
      {
        label: 'Fuel drops 5%',
        delta: -7,
      },
    ],
  },
  {
    id: 'fed',
    covered: true,
    category: 'Economy',
    question: 'Will the Fed cut rates at its March meeting?',
    closes: 'Mar 2027',
    volume: 62.1,
    prices: {
      Polymarket: 58,
      Kalshi: 57,
    },
    estimate: [54, 62],
    history: [49, 52, 55, 51, 54, 56, 59, 58],
    rule: {
      summary: 'Settles on the target range announced after the scheduled meeting.',
      trap: 'A cut made between meetings may not count. Read each venue’s wording.',
    },
    supports: [
      {
        text: 'Hiring has slowed for three months',
        source: 'Payrolls series',
      },
      {
        text: 'Futures lean towards a cut',
        source: 'Rate futures',
      },
    ],
    opposes: [
      {
        text: 'Core inflation is still sticky',
        source: 'Core price series',
      },
      {
        text: 'Recent speeches urge patience',
        source: 'Speech tracker',
      },
    ],
    scenarios: [
      {
        label: 'CPI above 3.0%',
        delta: -15,
      },
      {
        label: 'Unemployment jumps',
        delta: 14,
      },
    ],
  },
  {
    id: 'btc',
    covered: false,
    category: 'Crypto',
    question: 'Will Bitcoin set a new all-time high before April?',
    closes: 'Mar 31, 2027',
    volume: 44.7,
    prices: {
      Polymarket: 27,
      Kalshi: 22,
    },
    estimate: [19, 25],
    history: [35, 33, 30, 31, 28, 26, 24, 25],
    rule: {
      summary: 'Settles if the reference price trades above the previous record.',
      trap: 'The venues use different price feeds, so one could settle Yes and the other No.',
    },
    supports: [
      {
        text: 'Fund inflows turned positive',
        source: 'Fund flow tracker',
      },
    ],
    opposes: [
      {
        text: 'Implied volatility is too low for the move',
        source: 'Options surface',
      },
      {
        text: 'Past rallies of this size took longer',
        source: 'Historical base rate',
      },
    ],
    scenarios: [
      {
        label: 'Rate cut confirmed',
        delta: 7,
      },
      {
        label: 'Two weeks of outflows',
        delta: -8,
      },
    ],
  },
  {
    id: 'shutdown',
    covered: false,
    category: 'Politics',
    question: 'Will a US government shutdown begin before March?',
    closes: 'Feb 28, 2027',
    volume: 9.3,
    prices: {
      Polymarket: 36,
      Kalshi: 31,
    },
    estimate: [28, 37],
    history: [22, 24, 23, 27, 30, 35, 34, 33],
    rule: {
      summary: 'Settles on an official lapse in funding for at least one agency.',
      trap: 'A lapse of a few hours can count on one venue and not on the other.',
    },
    supports: [
      {
        text: 'No full-year bill has passed',
        source: 'Bill tracker',
      },
    ],
    opposes: [
      {
        text: 'Short extensions are the usual outcome',
        source: 'Historical base rate',
      },
    ],
    scenarios: [
      {
        label: 'Extension introduced',
        delta: -14,
      },
      {
        label: 'Talks break down',
        delta: 16,
      },
    ],
  },
  {
    id: 'overtime',
    covered: false,
    category: 'Sports',
    question: 'Will the pro football final go to overtime?',
    closes: 'Feb 2027',
    volume: 6.8,
    prices: {
      Polymarket: 8,
      Kalshi: 7,
    },
    estimate: [4, 7],
    history: [7, 8, 7, 8, 8, 7, 8, 8],
    rule: {
      summary: 'Settles Yes if any overtime period is played.',
      trap: 'Prices move fast in a close fourth quarter, so late entries often overpay.',
    },
    supports: [
      {
        text: 'Both likely finalists play close games',
        source: 'Team ratings',
      },
    ],
    opposes: [
      {
        text: 'Overtime is rare in finals',
        source: 'Historical base rate',
      },
    ],
    scenarios: [
      {
        label: 'Spread under 2 points',
        delta: 2,
      },
      {
        label: 'Key player ruled out',
        delta: -1,
      },
    ],
  },
  {
    id: 'snow',
    covered: true,
    category: 'Weather',
    question: 'Will New York get over 10 inches of snow in January?',
    closes: 'Jan 31, 2027',
    volume: 2.1,
    prices: {
      Polymarket: null,
      Kalshi: 24,
    },
    estimate: [27, 35],
    history: [18, 17, 19, 21, 20, 23, 25, 24],
    rule: {
      summary: 'Settles on the monthly total from one named weather station.',
      trap: 'Only that station counts. Totals elsewhere in the city don’t matter.',
    },
    supports: [
      {
        text: 'Long-range models favour a colder pattern',
        source: 'Ensemble forecast',
      },
    ],
    opposes: [
      {
        text: 'Most recent Januaries fell short',
        source: 'Station history',
      },
    ],
    scenarios: [
      {
        label: 'Coastal storm forms',
        delta: 18,
      },
      {
        label: 'Mild first half',
        delta: -10,
      },
    ],
  },
  {
    id: 'ai',
    covered: false,
    category: 'Tech',
    question: 'Will the top-ranked AI model change before March?',
    closes: 'Feb 28, 2027',
    volume: 12.6,
    prices: {
      Polymarket: 63,
      Kalshi: null,
    },
    estimate: [58, 70],
    history: [55, 58, 61, 57, 60, 66, 64, 63],
    rule: {
      summary: 'Settles on the leaderboard named in the rules, at the stated time.',
      trap: 'Ties are broken by a rule in the fine print, not by who got there first.',
    },
    supports: [
      {
        text: 'The lead has changed often this year',
        source: 'Leaderboard history',
      },
    ],
    opposes: [
      {
        text: 'The current gap is wider than usual',
        source: 'Leaderboard history',
      },
    ],
    scenarios: [
      {
        label: 'Major release announced',
        delta: 13,
      },
      {
        label: 'No launches by February',
        delta: -18,
      },
    ],
  },
  {
    id: 'gdp',
    covered: true,
    category: 'Economy',
    question: 'Will Q4 US GDP growth be above 2.5%?',
    closes: 'Jan 2027',
    volume: 7.5,
    prices: {
      Polymarket: 47,
      Kalshi: 53,
    },
    estimate: [48, 56],
    history: [44, 45, 43, 46, 49, 48, 51, 50],
    rule: {
      summary: 'Settles on the first estimate of annualised quarterly growth.',
      trap: 'Later revisions are ignored, even large ones.',
    },
    supports: [
      {
        text: 'Consumer spending held up',
        source: 'Card spending index',
      },
    ],
    opposes: [
      {
        text: 'Net trade is likely to subtract',
        source: 'Trade balance series',
      },
    ],
    scenarios: [
      {
        label: 'Strong retail sales',
        delta: 6,
      },
      {
        label: 'Wide trade gap',
        delta: -7,
      },
    ],
  },
];

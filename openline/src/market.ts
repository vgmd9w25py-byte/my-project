import { useEffect, useRef, useState } from 'react';
import type { Quote, Side } from './trade.ts';
import { ended } from './ended.ts';
import type { Venue } from './venues.ts';

/** 번호, 예 단가, 아니오 단가, 수수료율, 지수 */
type RawQuote = [string, number | null, number | null, number, number];

/** 이벤트의 결과 하나 */
export interface Row {
  n: string;
  /** 예/아니오가 아닌 두 쪽의 이름(예: 두 팀) */
  s?: [string, string];
  q: RawQuote;
  /** 한 달, 한 주, 하루, 1시간 전의 확률(%) */
  h?: (number | null)[];
}
export interface MarketEvent {
  id: string;
  t: string;
  c: string;
  e: string | null;
  /** 24시간 거래(달러) */
  d: number;
  rows: Row[];
  /** 판정 규칙 */
  r: string;
}

/** 목록 한 줄: 번호, 제목, 섹터, 끝나는 때, 24시간 거래(달러), 결과 수, 앞의 두 결과(이름, 두 쪽 이름, 예, 아니오, 시장 번호) */
export type Item = [
  string,
  string,
  string,
  string | null,
  number,
  number,
  [string, 0 | [string, string], number | null, number | null, string][],
];
export interface Listing {
  at: string;
  listed: number;
  hidden: number;
  events: Item[];
}

const SHARDS = 64;
export const shardOf = (id: string) => parseInt(id.slice(-4), 36) % SHARDS;

async function read<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

/** 이 화면을 우리 서버가 열었는지. 서버가 있으면 시세가 실시간입니다. */
let status: Promise<boolean> | undefined;
export const isLive = () =>
  (status ??= read<{ live?: boolean }>('api/status')
    .then((s) => s.live === true)
    .catch(() => false));

export type Loaded<T> = { state: 'loading' | 'failed'; data?: T } | { state: 'ready'; data: T };

let listing: Listing | undefined;
export function useListing(): Loaded<Listing> {
  const [value, setValue] = useState<Loaded<Listing>>(
    listing ? { state: 'ready', data: listing } : { state: 'loading' },
  );
  useEffect(() => {
    let on = true;
    const load = () =>
      read<Listing>('markets/index.json').then(
        (data) => {
          listing = data;
          if (on) setValue({ state: 'ready', data });
        },
        () => on && setValue((v) => (v.data ? v : { state: 'failed' })),
      );
    if (!listing) load();
    const timer = setInterval(async () => (await isLive()) && load(), 5 * 60_000);
    return () => {
      on = false;
      clearInterval(timer);
    };
  }, []);
  return value;
}

const shards = new Map<number, Promise<Record<string, MarketEvent>>>();
export function loadEvent(id: string): Promise<MarketEvent | undefined> {
  const n = shardOf(id);
  let shard = shards.get(n);
  if (!shard) {
    shard = read<Record<string, MarketEvent>>(`markets/${n}.json`);
    shard.catch(() => shards.delete(n));
    shards.set(n, shard);
  }
  return shard.then((all) => all[id]);
}

export interface Priced extends Quote {
  at: string;
  open: boolean;
  result: Side | null;
}
export type Quotes = Record<string, Priced>;
export const quoteKey = (venue: Venue, market: string) => `${venue}:${market}`;

/** 끝난 시장의 결과. 자료를 새로 받을 때 함께 저장됩니다. */
export const loadResults = () =>
  read<Record<string, Side>>('markets/results.json').catch((): Record<string, Side> => ({}));

/**
 * 두 단가의 가운데로 본 시장의 확률(%). 한쪽 단가가 없거나 두 단가의 차이가 20¢를 넘으면
 * 가운데 값이 뜻이 없어 비웁니다. 거의 정해진 결과는 남은 한쪽으로 봅니다.
 */
export function chanceOf(yes: number | null, no: number | null) {
  const low = no === null || no >= 100 ? null : 100 - no;
  const high = yes === null || yes >= 100 ? null : yes;
  if (low !== null && high !== null) return high - low <= 20 ? (low + high) / 2 : null;
  if (low !== null) return low >= 95 ? low : null;
  return high !== null && high <= 5 ? high : null;
}

function snapshot(event: MarketEvent, at: string): Quotes {
  const all: Quotes = {};
  // 시세를 받은 뒤에 끝난 이벤트는 저장된 단가로 체결하지 않습니다.
  const open = !ended(event.e, event.c, false);
  for (const { q } of event.rows) {
    const [market, yes, no, rate, exponent] = q;
    all[quoteKey('p', market)] = {
      venue: 'p',
      market,
      at,
      yes,
      no,
      yesSize: null,
      noSize: null,
      rate,
      exponent,
      open,
      result: null,
    };
  }
  return all;
}

/**
 * 이벤트들의 시세. 서버가 있으면 watch한 시장을 5초마다 새로 받고, 없으면 저장된 시세를 씁니다.
 */
export function useQuotes(eventIds: string[], watch: string[]) {
  const [saved, setSaved] = useState<Quotes>({});
  const [live, setLive] = useState<Quotes>({});
  const [connected, setConnected] = useState(false);
  const ids = [...new Set(eventIds)].sort().join();
  const keys = [...new Set(watch)].sort().join();
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    let on = true;
    (async () => {
      const at = (listing ??= await read<Listing>('markets/index.json')).at;
      const events = await Promise.all(ids.split(',').filter(Boolean).map(loadEvent));
      if (on) setSaved(Object.assign({}, ...events.map((e) => (e ? snapshot(e, at) : {}))));
    })().catch(() => {});
    return () => {
      on = false;
    };
  }, [ids]);
  useEffect(() => {
    let on = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (!(await isLive()) || !on) return;
      if (latest.current && !document.hidden)
        try {
          const list = latest.current.split(',');
          const parts: string[][] = [];
          while (list.length) parts.push(list.splice(0, 100));
          const next = await Promise.all(
            parts.map((part) => read<Quotes>(`api/quotes?keys=${encodeURIComponent(part.join())}`)),
          );
          if (on) {
            setLive((old) => Object.assign({}, old, ...next));
            setConnected(true);
          }
        } catch {
          if (on) setConnected(false);
        }
      if (on) timer = setTimeout(poll, 5000);
    };
    poll();
    return () => {
      on = false;
      clearTimeout(timer);
    };
  }, [keys]);
  return { quotes: { ...saved, ...live }, connected };
}

export type Tops = Record<string, Item[6]>;
/** 목록에 보이는 카드의 단가를 10초마다 새로 받습니다. 서버가 없으면 비어 있습니다. */
export function useTops(ids: string[]) {
  const [tops, setTops] = useState<Tops>({});
  const [connected, setConnected] = useState(false);
  const list = ids.join();
  useEffect(() => {
    let on = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (!(await isLive()) || !on) return;
      if (list && !document.hidden)
        try {
          const next = await read<Tops>(`api/cards?ids=${list}`);
          if (on) {
            setTops((old) => ({ ...old, ...next }));
            setConnected(true);
          }
        } catch {
          if (on) setConnected(false);
        }
      if (on) timer = setTimeout(poll, 10_000);
    };
    poll();
    return () => {
      on = false;
      clearTimeout(timer);
    };
  }, [list]);
  return { tops, connected };
}

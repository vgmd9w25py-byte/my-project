import { useEffect, useRef, useState } from 'react';
import { isLive, type Priced, type Quotes } from './market.ts';
import { previewClose, previewOpen, replay, type Fill, type Holding, type Side } from './trade.ts';
import type { Venue } from './venues.ts';

interface Snap {
  docs: { id: string; data: () => Record<string, unknown> | undefined }[];
  metadata: { fromCache: boolean };
}
interface Doc {
  set: (data: Record<string, unknown>) => Promise<void>;
  delete: () => Promise<void>;
}
export interface Db {
  collection: (path: string) => {
    doc: (id: string) => Doc;
    onSnapshot: (next: (snap: Snap) => void, error?: (e: { code: string }) => void) => () => void;
  };
}
type Use = (name: string) => Promise<unknown>;

const KEY = 'openline.fills';

/** 체결을 저장하는 곳. server=SQLite, db=이 페이지의 데이터베이스, browser=이 브라우저뿐 */
export type Place = 'server' | 'db' | 'browser';

export interface Target {
  venue: Venue;
  market: string;
  side: Side;
  event: string;
  title: string;
  name: string;
}
export type Problem =
  'no-quote' | 'closed' | 'too-small' | 'no-cash' | 'not-held' | 'no-size' | 'failed';

const local = (): Fill[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

export function useAccount() {
  const [fills, setFills] = useState<Fill[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [trouble, setTrouble] = useState(false);
  const now = useRef<Fill[]>([]);
  const store = useRef<ReturnType<Db['collection']> | null>(null);
  const busy = useRef(false);
  const show = (next: Fill[]) => {
    now.current = next;
    setFills(next);
  };

  useEffect(() => {
    let on = true;
    let stop = () => {};
    const server = async () => {
      try {
        const response = await fetch('api/fills');
        if (!response.ok) throw new Error();
        const next: Fill[] = await response.json();
        if (!on) return;
        show(next);
        setPlace('server');
        setTrouble(false);
      } catch {
        if (on) setTrouble(true);
      }
    };
    (async () => {
      if (await isLive()) {
        await server();
        const timer = setInterval(() => !document.hidden && server(), 30_000);
        stop = () => clearInterval(timer);
        if (!on) stop();
        return;
      }
      const use = (window.claude as { use?: Use } | undefined)?.use;
      const [db, user] = use
        ? await Promise.all([
            use('db') as Promise<Db | null>,
            use('user') as Promise<{ id: () => Promise<string | null> } | null>,
          ])
        : [null, null];
      const id = await user?.id();
      if (!on) return;
      if (!db || !id) {
        show(local());
        setPlace('browser');
        return;
      }
      const list = db.collection(`data/users/${id}`);
      const slow = setTimeout(() => on && setTrouble(true), 10_000);
      stop = list.onSnapshot(
        (snap) => {
          show(snap.docs.map((d) => ({ ...(d.data() as unknown as Fill), id: d.id })));
          // 저장소가 확인해 준 뒤에만 주문을 받습니다. 예전 사본으로 잔액을 계산하지 않습니다.
          if (snap.metadata.fromCache) return;
          clearTimeout(slow);
          store.current = list;
          setPlace('db');
          setTrouble(false);
        },
        () => {
          clearTimeout(slow);
          store.current = null;
          setTrouble(true);
        },
      );
      if (!on) stop();
    })();
    return () => {
      on = false;
      stop();
    };
  }, []);

  const write = async (fill: Fill) => {
    if (place === 'db') {
      if (!store.current) throw new Error('failed');
      const { id, ...data } = fill;
      await store.current.doc(id).set(data);
      if (!now.current.some((f) => f.id === id)) show([...now.current, fill]);
    } else {
      const next = [...now.current, fill];
      localStorage.setItem(KEY, JSON.stringify(next));
      show(next);
    }
  };

  /** budget이 있으면 새로 들어가고, 없으면 가진 것을 정리합니다. */
  const trade = async (
    target: Target,
    quote: Priced | undefined,
    budget?: number,
  ): Promise<Fill> => {
    if (busy.current) throw new Error('failed');
    busy.current = true;
    try {
      const kind = budget === undefined ? 'close' : 'open';
      if (place === 'server') {
        const response = await fetch('api/orders', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...target, kind, budget }),
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        show([...now.current, body]);
        return body;
      }
      if (!quote) throw new Error('no-quote');
      if (!quote.open || quote.result) throw new Error('closed');
      const wallet = replay(now.current);
      let fill;
      if (budget !== undefined) {
        if (budget < 1) throw new Error('too-small');
        if (budget > wallet.cash + 1e-6) throw new Error('no-cash');
        fill = previewOpen(quote, target.side, budget);
      } else {
        const held = wallet.holdings.find(
          (h) => h.venue === target.venue && h.market === target.market && h.side === target.side,
        );
        if (!held) throw new Error('not-held');
        fill = previewClose(quote, target.side, held.shares);
      }
      if (!fill) throw new Error('no-size');
      const { venue, market, side, event, title, name } = target;
      const row: Fill = {
        id: crypto.randomUUID(),
        at: new Date().toISOString(),
        kind,
        venue,
        market,
        side,
        event,
        title,
        name,
        shares: fill.shares,
        price: fill.price,
        fee: fill.fee,
        quotedAt: quote.at,
      };
      await write(row);
      return row;
    } finally {
      busy.current = false;
    }
  };

  /** 결과가 나온 보유분을 정산합니다. 서버에서는 서버가 합니다. */
  const settle = async (holdings: Holding[], results: Record<string, Side>, at: string) => {
    if (place === null || place === 'server' || busy.current) return;
    for (const { key, cost, ...h } of holdings) {
      const result = results[`${h.venue}:${h.market}`];
      if (!result) continue;
      // 같은 정산을 두 번 저장해도 하나로 남도록 번호를 정해 둡니다.
      const id = `settle-${key.replace(/[^A-Za-z0-9_.-]/g, '-')}`;
      if (now.current.some((f) => f.id === id)) continue;
      await write({
        ...h,
        id,
        at: new Date().toISOString(),
        kind: 'settle',
        price: result === h.side ? 100 : 0,
        fee: 0,
        quotedAt: at,
      });
    }
  };

  const reset = async () => {
    if (place === 'server')
      await fetch('api/fills', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
      });
    else if (place === 'db')
      await Promise.all(now.current.map((f) => store.current!.doc(f.id).delete()));
    else localStorage.removeItem(KEY);
    show([]);
  };

  return { fills, place, trouble, trade, settle, reset };
}
export type Account = ReturnType<typeof useAccount>;
export type { Quotes };

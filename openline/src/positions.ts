import { useState } from 'react';
import type { Side } from './check';

const KEY = 'openline.positions';

export interface Position {
  id: string;
  question: string;
  outcome: string;
  side: Side;
  /** 진입 가격(센트) */
  price: number;
  reason: string;
  savedAt: string;
  /** 저장할 때의 추정치. 이후 근거가 바뀌었는지 비교합니다. */
  nowcast: number;
}

function load(): Position[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

/** 포지션은 이 브라우저에만 저장됩니다. */
export function usePositions() {
  const [positions, setPositions] = useState(load);
  const save = (next: Position[]) => {
    setPositions(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // 저장이 막힌 환경에서는 이번 방문 동안만 유지합니다.
    }
  };
  return [positions, save] as const;
}

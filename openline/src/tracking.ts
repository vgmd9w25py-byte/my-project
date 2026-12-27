import { useState } from 'react';

const KEY = 'openline.tracked';

function load(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

/** 추적 중인 질문 id. 이 브라우저에만 저장됩니다. */
export function useTracked() {
  const [tracked, setTracked] = useState(load);

  const toggle = (id: string) => {
    const next = tracked.includes(id) ? tracked.filter((x) => x !== id) : [...tracked, id];
    setTracked(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // 저장이 막힌 환경에서는 이번 방문 동안만 유지합니다.
    }
  };

  return [tracked, toggle] as const;
}

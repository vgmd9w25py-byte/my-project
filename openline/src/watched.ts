import { useState } from 'react';

const KEY = 'openline.watched';

function load(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function useWatched() {
  const [watched, setWatched] = useState(load);
  /** on을 생략하면 켜고 끄기를 바꿉니다. */
  const watch = (id: string, on = !watched.includes(id)) => {
    const next = [...watched.filter((other) => other !== id), ...(on ? [id] : [])];
    setWatched(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // 이번 방문 동안만 유지합니다.
    }
  };
  return [watched, watch] as const;
}

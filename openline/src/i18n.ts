export type Lang = 'en' | 'ko';
/** 두 언어를 나란히 적습니다. 한국어는 검토용입니다. */
export type Text = { en: string; ko: string };

const KEY = 'openline.lang';
let current: Lang = 'en';

export function savedLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'ko' || saved === 'en') return saved;
  } catch {
    // 저장이 막힌 환경에서는 브라우저 언어를 씁니다.
  }
  return navigator.language.startsWith('ko') ? 'ko' : 'en';
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // 이번 방문 동안만 유지합니다.
  }
}

/** App이 렌더링될 때마다 호출합니다. */
export function setLang(lang: Lang) {
  current = lang;
  document.documentElement.lang = lang;
}

export const t = (en: string, ko: string) => (current === 'ko' ? ko : en);
export const tr = (text: Text) => text[current];

/** '2026-12' → Dec / 12월, '2026-12-24' → Dec 24 / 12월 24일 */
export function date(iso: string, withYear = false) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(current === 'ko' ? 'ko-KR' : 'en-US', {
    timeZone: 'UTC',
    month: 'short',
    ...(day && { day: 'numeric' }),
    ...(withYear && { year: 'numeric' }),
  }).format(Date.UTC(year, month - 1, day || 1));
}

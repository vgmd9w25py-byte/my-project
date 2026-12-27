import { ko } from './ko';

export type Lang = 'ko' | 'en';

let current: Lang = 'ko';

/** App이 렌더링될 때마다 호출합니다. 하위 화면은 같은 렌더링에서 새 언어를 씁니다. */
export function setLang(lang: Lang) {
  current = lang;
  document.documentElement.lang = lang;
}

export function t(text: string, values: Record<string, string | number> = {}) {
  const template = current === 'ko' ? (ko[text] ?? text) : text;
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    name in values ? String(values[name]) : match,
  );
}

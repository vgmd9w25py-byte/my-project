import { t } from './i18n';

export const usd = (value: number, digits = 2) =>
  `${value < -0.004 ? '−' : ''}$${Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const signedUsd = (value: number) => `${value > 0.004 ? '+' : ''}${usd(value)}`;
export const percent = (value: number) =>
  `${value > 0.0004 ? '+' : value < -0.0004 ? '−' : ''}${Math.abs(value * 100).toFixed(1)}%`;
export const cent = (value: number | null) =>
  value === null ? '–' : `${Number(value.toFixed(1))}¢`;
export const count = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });
export const short = (value: number) =>
  Intl.NumberFormat(t('en', 'ko'), { notation: 'compact', maximumFractionDigits: 1 }).format(value);
export const tone = (value: number) => (value > 0.004 ? 'up' : value < -0.004 ? 'down' : '');

export function when(iso: string) {
  return new Intl.DateTimeFormat(t('en-US', 'ko-KR'), {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}
export function day(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const far = d.getFullYear() !== new Date().getFullYear();
  return new Intl.DateTimeFormat(t('en-US', 'ko-KR'), {
    month: 'short',
    day: 'numeric',
    ...(far && { year: 'numeric' }),
  }).format(d);
}
export function ago(iso: string) {
  const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (s < 60) return t(`${s}s ago`, `${s}초 전`);
  const m = Math.round(s / 60);
  if (m < 60) return t(`${m}m ago`, `${m}분 전`);
  const h = Math.round(m / 60);
  return h < 48
    ? t(`${h}h ago`, `${h}시간 전`)
    : t(`${Math.round(h / 24)}d ago`, `${Math.round(h / 24)}일 전`);
}
/** 확률(%). 0이나 100에 가까우면 반올림으로 확정처럼 보이지 않게 합니다. */
export const chanceText = (value: number | null) =>
  value === null ? '–' : value < 1 ? '<1%' : value > 99 ? '>99%' : `${Math.round(value)}%`;

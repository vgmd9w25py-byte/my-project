// 지금 서울(UTC+9)의 시각, 날짜, 계절
export const seoul = (t = Date.now()) => { const d = new Date(t + 9 * 3600e3); return { h: d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600, day: Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1 }; };
export const SEASON = { winter: { n: '겨울', day: 15 }, blossom: { n: '벚꽃 (4월 초)', day: 97 }, summer: { n: '여름', day: 196 }, autumn: { n: '가을 단풍', day: 312 } };
export const seasonOf = day => day < 86 || day > 332 ? 'winter' : day < 106 ? 'blossom' : day < 290 ? 'summer' : 'autumn';
// 태양 고도·방위(남쪽 0, 서쪽 +), 라디안
export function sun(day, h) {
  const R = Math.PI / 180, B = 2 * Math.PI * (day - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = 23.45 * R * Math.sin(2 * Math.PI * (284 + day) / 365), H = (h + (127.1 - 135) / 15 + eot / 60 - 12) * 15 * R, p = 37.51 * R;
  return [Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H)), Math.atan2(Math.sin(H) * Math.cos(dec), Math.cos(H) * Math.cos(dec) * Math.sin(p) - Math.sin(dec) * Math.cos(p))];
}

// 잠실역 지상 출입구와 지하 통로. 출입구 위치는 지도 데이터 그대로, 계단 방향과 통로 모양은 추정.
// 역 좌표계(대합실 축이 x)와 세계 좌표를 오가며 쓴다
export const O = [-190, -76.7], TH = .3487; const c = Math.cos(TH), s = Math.sin(TH);
export const toW = (x, z) => [O[0] + x * c + z * s, O[1] - x * s + z * c], toL = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * c - b * s, a * s + b * c]; };
export const TOP = -4.6, END = 5.9, HW = 1.8;                    // 계단 우물: 입구 z, 바닥 z, 반폭 (출입구 좌표계)
// [번호, x, z, 내려가는 방위(북 0도, 시계 방향), 통로 경유점(역 좌표)…, 대합실 벽 구멍 [면, 위치]]
// 자리와 방위: 참고 페이지 36번(2026-12-28 위성사진 측정). 2-1번은 지도 데이터, 1·4·10·11번 방위와 지하 통로 모양은 추정
const E = [
  ['1', -128, -77.7, 250, null, null],
  ['2', -141.35, -39.2, 25, [[47, 47.6], [47, 22]], ['s', 47]],
  ['2-1', -191, -43.09, 145.8, [[-11.0, 40.6], [-18, 40.6], [-18, 22]], ['s', -18]],
  ['3', -210, 15, 301, [[-56, 71], [-56, 22]], ['s', -56]],
  ['4', -300, -8, 70, [[-109, 27], [-109, 10.5], [-95, 10.5]], ['w', 10.5]],
  ['5', -320.3, -61.1, 70, [[-109, -29.7], [-109, 0], [-95, 0]], ['w', 0]],
  ['6', -299.5, -163, 150, [[-70, -98], [-59.5, -78], [-59.5, -22]], ['n', -59.5]],
  ['7', -242.2, -179.8, 151, [[-12, -103], [-18, -92], [-18, -22]], ['n', -18]],
  ['8', -122.8, -140.9, 256, [[72, -38.8], [72, -22]], ['n', 72]],
  ['10', 179.4, -201.6, 248, [[374, 9.2], [374, 0], [95, 0]], ['e', 0]],
  ['11', 138.2, -183.9, 68, [[357, 11.2], [357, 4.6], [95, 4.6]], ['e', 4.6]]
];
export const WELLS = E.map(([no, x, z, h, path, gap]) => { const r = Math.PI - h * Math.PI / 180, at = q => toL(x + Math.sin(r) * q, z + Math.cos(r) * q); return { no, x, z, r, sr: Math.sin(r), cr: Math.cos(r), top: at(TOP), end: at(END), path, gap }; });
export const local = (w, x, z) => { const a = x - w.x, b = z - w.z; return [a * w.cr - b * w.sr, a * w.sr + b * w.cr]; };
export const inWell = (x, z, m = 0) => WELLS.find(w => { const [u, v] = local(w, x, z); return Math.abs(u) < HW + m && v > TOP - m && v < END + m; });
export const wellDist = (x, z) => Math.min(...WELLS.map(w => Math.hypot(x - w.x, z - w.z)));
export const findWell = (x, z) => WELLS.find(w => Math.hypot(w.x - x, w.z - z) < 1);
// 지면 재질에서 계단 자리를 파낸다
export const wellGLSL = [WELLS.filter(w => w.x < 0), WELLS.filter(w => w.x >= 0)].map(g => { const f = (k, s) => (Math[s > 0 ? 'max' : 'min'](...g.map(w => w[k])) + s * 9).toFixed(1); return `if(vW.x>${f('x', -1)}&&vW.x<${f('x', 1)}&&vW.y>${f('z', -1)}&&vW.y<${f('z', 1)}){${g.map(w => `{vec2 q=vW-vec2(${w.x.toFixed(3)},${w.z.toFixed(3)});vec2 l=vec2(dot(q,vec2(${w.cr.toFixed(5)},${(-w.sr).toFixed(5)})),dot(q,vec2(${w.sr.toFixed(5)},${w.cr.toFixed(5)})));if(abs(l.x)<${HW.toFixed(2)}&&l.y>${TOP.toFixed(2)}&&l.y<${END.toFixed(2)})discard;}`).join('')}}`; }).join('');

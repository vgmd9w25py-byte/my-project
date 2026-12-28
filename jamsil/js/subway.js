// 잠실역 지상 출입구와 지하 통로. 출입구 위치는 지도 데이터 그대로, 계단 방향과 통로 모양은 추정.
// 역 좌표계(대합실 축이 x)와 세계 좌표를 오가며 쓴다
export const O = [-190, -76.7], TH = .3487; const c = Math.cos(TH), s = Math.sin(TH);
export const toW = (x, z) => [O[0] + x * c + z * s, O[1] - x * s + z * c], toL = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * c - b * s, a * s + b * c]; };
export const TOP = -4.6, END = 5.9;                    // 계단 우물: 입구 z, 바닥 z (출입구 좌표계)
// 계단 반폭: 서울교통공사 외부출입구 캐노피 설치정보(2026-08-31)의 출입구폭에서 옆벽 두께를 뺀 값. 1번은 대합실 벽에 걸려 좁혔다
const WID = { 1: 1.8, 2: 2.35, '2-1': 1.8, 3: 3, 4: 3, 5: 2, 6: 2.75, 7: 2.75, 8: 2.75, 9: 2.3, 10: 2.15, 11: 2.15 };
// 에스컬레이터가 있는 출구 (8번: 공단 사진, 7번: 배치도)
export const slots = w => w.no === '8' ? [['u', 1.15], ['d', 1.15], ['s', 3.2]] : w.no === '7' ? [['u', 1.2], ['s', 4.3]] : [['s', w.hw * 2]];
// [번호, x, z, 내려가는 방위(북 0도, 시계 방향), 통로 경유점(역 좌표)…, 대합실 벽 구멍 [면, 위치]]
// 3~8번과 2-1번은 서울시설공단 배치도대로 지하상가·지하광장으로 바로 이어진다 (js/arcade.js)
// 자리와 방위: 참고 페이지 36번(2026-12-28 위성사진 측정). 2-1번은 지도 데이터, 1·4·10·11번 방위와 지하 통로 모양은 추정
const E = [
  ['1', -128, -77.7, 250, null, null],
  ['2', -141.35, -39.2, 25, [[47, 47.6], [47, 22]], ['s', 47]],
  ['2-1', -191, -43.09, 145.8, [], null],
  ['3', -210, 15, 301, [], null],
  ['4', -300, -8, 70, [], null],
  ['5', -320.3, -61.1, 70, [], null],
  ['6', -299.5, -163, 150, [], null],
  ['7', -242.2, -179.8, 151, [], null],
  ['8', -122.8, -140.9, 256, [], null],
  ['10', 179.4, -201.6, 248, [[374, 9.2], [374, 0], [95, 0]], ['e', 0]],
  ['11', 138.2, -183.9, 68, [[357, 11.2], [357, 4.6], [95, 4.6]], ['e', 4.6]],
  // 9번: 8호선 역 건물 1층 동쪽 끝, 북북서로 내려감 (참고 페이지 43번). 지하에서 돌아 나오는 통로는 추정. 차례 번호를 쓰는 곳이 있어 맨 뒤에 둔다
  ['9', 158.3, -264.3, 338, [[391, -70.5], [382.5, -70.5], [382.5, -4.7], [95, -4.7]], ['e', -4.7]]
];
export const WELLS = E.map(([no, x, z, h, path, gap]) => { const r = Math.PI - h * Math.PI / 180, at = q => toL(x + Math.sin(r) * q, z + Math.cos(r) * q); return { no, x, z, r, sr: Math.sin(r), cr: Math.cos(r), top: at(TOP), end: at(END), path, gap, hw: WID[no] }; });
export const local = (w, x, z) => { const a = x - w.x, b = z - w.z; return [a * w.cr - b * w.sr, a * w.sr + b * w.cr]; };
export const inWell = (x, z, m = 0) => WELLS.find(w => { const [u, v] = local(w, x, z); return Math.abs(u) < w.hw + m && v > TOP - m && v < END + m; });
export const wellDist = (x, z) => Math.min(...WELLS.map(w => Math.hypot(x - w.x, z - w.z)));
export const findWell = (x, z) => WELLS.find(w => Math.hypot(w.x - x, w.z - z) < 1);
// 지면 재질에서 계단 자리를 파낸다
export const wellGLSL = [WELLS.filter(w => w.x < 0), WELLS.filter(w => w.x >= 0)].map(g => { const f = (k, s) => (Math[s > 0 ? 'max' : 'min'](...g.map(w => w[k])) + s * 9).toFixed(1); return `if(vW.x>${f('x', -1)}&&vW.x<${f('x', 1)}&&vW.y>${f('z', -1)}&&vW.y<${f('z', 1)}){${g.map(w => `{vec2 q=vW-vec2(${w.x.toFixed(3)},${w.z.toFixed(3)});vec2 l=vec2(dot(q,vec2(${w.cr.toFixed(5)},${(-w.sr).toFixed(5)})),dot(q,vec2(${w.sr.toFixed(5)},${w.cr.toFixed(5)})));if(abs(l.x)<${w.hw.toFixed(2)}&&l.y>${TOP.toFixed(2)}&&l.y<${END.toFixed(2)})discard;}`).join('')}}`; }).join('');

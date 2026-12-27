// 잠실역 지상 출입구와 지하 통로. 출입구 위치는 지도 데이터 그대로, 계단 방향과 통로 모양은 추정.
// 역 좌표계(대합실 축이 x)와 세계 좌표를 오가며 쓴다
export const O = [-190, -76.7], TH = .3487; const c = Math.cos(TH), s = Math.sin(TH);
export const toW = (x, z) => [O[0] + x * c + z * s, O[1] - x * s + z * c], toL = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * c - b * s, a * s + b * c]; };
export const TOP = -4.6, END = 5.9, HW = 1.8;                    // 계단 우물: 입구 z, 바닥 z, 반폭 (출입구 좌표계)
// [지도 x, z, 계단 방향(세계), 통로 경유점(역 좌표)…, 대합실 벽 구멍 [면, 위치]]. dir 가 숫자면 지도 방향에서 돌릴 각
const P = Math.PI, E = [
  [-133, -76, { l: [1, 0] }, null, null],
  [-191, -43.09, .597, [[-11.0, 40.6], [-18, 40.6], [-18, 22]], ['s', -18]],
  [-229.15, -23.38, -1.897, [[-60, 31.2], [-60, 22]], ['s', -60]],
  [-187.74, 7.07, .599 + P, [[-30, 65], [-30, 22]], ['s', -30]],
  [-146.93, -31.83, .006, [[22.2, 65.8], [15.5, 65.8], [15.5, 22]], ['s', 15.5]],
  [-127.98, 6.02, .538 + P, [[27.4, 85], [9, 85], [9, 22]], ['s', 9]],
  [-294.69, -61.07, -.812, [[-112, -17.5], [-112, 0], [-95, 0]], ['w', 0]],
  [-275.88, -20.72, -1.277, [[-109, 22.8], [-109, 10.5], [-95, 10.5]], ['w', 10.5]],
  [-271.08, -98.23, 2.892 + P, [[-73.5, -40.5], [-73.5, -22]], ['n', -73.5]],
  [-287.37, -140.92, -2.658 + P, [[-68, -84], [-59.5, -76], [-59.5, -22]], ['n', -59.5]],
  [-247.62, -179.37, -2.525 + P, [[-17, -107], [-18, -100], [-18, -22]], ['n', -18]]
];
export const WELLS = E.map(([x, z, d, path, gap]) => { const r = typeof d === 'number' ? d : Math.atan2(d.l[0] * c + d.l[1] * s, -d.l[0] * s + d.l[1] * c), at = q => toL(x + Math.sin(r) * q, z + Math.cos(r) * q); return { x, z, r, sr: Math.sin(r), cr: Math.cos(r), top: at(TOP), end: at(END), path, gap }; });
export const local = (w, x, z) => { const a = x - w.x, b = z - w.z; return [a * w.cr - b * w.sr, a * w.sr + b * w.cr]; };
export const inWell = (x, z, m = 0) => WELLS.find(w => { const [u, v] = local(w, x, z); return Math.abs(u) < HW + m && v > TOP - m && v < END + m; });
export const wellDist = (x, z) => Math.min(...WELLS.map(w => Math.hypot(x - w.x, z - w.z)));
export const findWell = (x, z) => WELLS.find(w => Math.hypot(w.x - x, w.z - z) < 1);
// 지면 재질에서 계단 자리를 파낸다
export const wellGLSL = `if(vW.x>-305.&&vW.x<-118.&&vW.y>-190.&&vW.y<16.){${WELLS.map(w => `{vec2 q=vW-vec2(${w.x.toFixed(3)},${w.z.toFixed(3)});vec2 l=vec2(dot(q,vec2(${w.cr.toFixed(5)},${(-w.sr).toFixed(5)})),dot(q,vec2(${w.sr.toFixed(5)},${w.cr.toFixed(5)})));if(abs(l.x)<${HW.toFixed(2)}&&l.y>${TOP.toFixed(2)}&&l.y<${END.toFixed(2)})discard;}`).join('')}}`;

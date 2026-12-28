// 5~8번 출구: 청록 유리 옆벽이 밖으로 기울고, 앞은 두꺼운 밝은 금속 처마, 뒤로 휘어 내려가는 유리 지붕.
// 8번은 서울시설공단 안내 사진 그대로, 5~7번은 같은 '신형' 지붕이라 같은 모양으로 폭만 바꿨다 (폭: 서울교통공사 표 2026-08-31)
import * as THREE from 'three';
import { Geo, bar, mesh } from './util.js';
const V0 = -8.2, V1 = 6.3, VF = -4.9, H = 4.35, NO = ['5', '6', '7', '8'], TX = { 5: ['잠실역', '2호선 · 8호선'], 6: ['잠실역지하쇼핑센터', '서울시설공단'], 7: ['잠실역지하쇼핑센터', '서울시설공단'], 8: ['잠실역지하쇼핑센터', '서울시설공단'] };
export class Gates {
  constructor() { this.tl = new Geo(); this.al = new Geo(); this.bk = new Geo(); this.pf = new Geo(); this.sg = new Geo(); }
  add(w, r, hw, no) {
    const { tl, al, bk, pf, sg } = this, b = hw + .2, t = hw + .62, n = 7, Y = v => v < VF ? H : 1.15 + (H - 1.15) * Math.max(0, Math.cos((v - VF) / (V1 - VF) * 1.5708)) ** .7, X = h => b + (t - b) * Math.max(0, (h - 1) / (H - 1)), Z = k => VF + (V1 - VF) * k / n;
    const two = (G, p) => { const u = p[1].map((v, i) => v - p[0][i]), q = p[3].map((v, i) => v - p[0][i]), m = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]], l = Math.hypot(...m) || 1, e = m.map(v => v / l); G.quad(...p, e); G.quad(p[3], p[2], p[1], p[0], e.map(v => -v)); }, box = (G, x, y, z, a, h, c) => G.box(...w(x, y, z), a, h, c, r);
    // 처마: 두꺼운 앞띠와 넓은 불투명 판
    box(al, 0, H + .2, V0 + .06, t * 2 + .1, .42, .12); box(al, 0, H + .14, (V0 + VF) / 2, t * 2 + .06, .12, VF - V0); box(pf, 0, H + .02, (V0 + VF) / 2, t * 2 - .1, .06, VF - V0 - .1); for (const s of [-1, 1]) box(al, s * t, H + .1, (V0 + VF) / 2, .12, .28, VF - V0); for (const u of [-.33, .33]) box(bk, u * t, H - .012, (V0 + VF) / 2, .02, .01, VF - V0 - .2); box(bk, 0, H - .012, -6.6, t * 2 - .2, .01, .02);
    // 유리 지붕 일곱 칸, 칸마다 흰 활대
    for (let k = 0; k < n; k++) { const a = Z(k), c = Z(k + 1), ya = Y(a), yc = Y(c); two(tl, [w(-X(ya), ya, a), w(X(ya), ya, a), w(X(yc), yc, c), w(-X(yc), yc, c)]); for (const u of [-1, -.33, .33, 1]) bar(al, w(u * X(ya), ya - .05, a), w(u * X(yc), yc - .05, c), Math.abs(u) === 1 ? .12 : .045, undefined, 6); bar(al, w(-X(yc), yc - .06, c), w(X(yc), yc - .06, c), .075, undefined, 6); }
    // 옆 유리: 앞변은 비스듬히, 뒤로 지붕선을 따라 낮아진다
    const E = [V0 + .9, -5.9, ...Array.from({ length: n + 1 }, (_, k) => Z(k))]; for (const s of [-1, 1]) { for (let k = 0; k < E.length - 1; k++) { const a = E[k], c = E[k + 1], ya = Y(a), yc = Y(c), a2 = k ? a : V0 + .15; two(tl, [w(s * b, 1, a), w(s * b, 1, c), w(s * X(yc), yc, c), w(s * X(ya), ya, a2)]); bar(al, w(s * b, 1, a), w(s * X(ya), ya, a2), k ? .035 : .08, undefined, 5); }
      for (const [p, q] of [[-4.6, -5.6], [-4.4, -3.1], [-1.8, -2.9], [-1.6, -.4], [1, 0], [1.2, 2.3]]) bar(al, w(s * (b - .12), 1, p), w(s * (X(Y(q)) - .16), Y(q) - .08, q), .13, undefined, 8);
      // 화강석 낮은 벽과 앞 기둥
      box(bk, s * b, .5, .1, .34, 1.02, 12.4); box(bk, s * (b + .1), .56, -6.5, .62, 1.14, .9); box(pf, s * (b - .175), .5, .1, .012, .96, 12.3); }
    box(bk, 0, .5, V1 - .1, b * 2, 1.02, .3);
    // 앞 턱, 볼라드
    box(bk, 0, .15, -6.3, b * 2 - .3, .03, .34); const g = hw - .35; for (const u of [-1, -.36, .22, 1]) { box(al, u * g, .62, -5.6, .13, 1.05, .34); box(bk, u * g, .82, -5.775, .07, .5, .012); }
    // 표지: 매달린 가로 판, 처마 위 파란 원판, 기둥의 주소 원판
    const i = NO.indexOf(no), q = (u0, u1, y0, y1, v, U) => { sg.quad(w(u1, y0, v), w(u0, y0, v), w(u0, y1, v), w(u1, y1, v), [-Math.sin(r), 0, -Math.cos(r)], U); }, uv = (x0, y0, x1, y1) => [[x0 / 1024, 1 - y1 / 512], [x1 / 1024, 1 - y1 / 512], [x1 / 1024, 1 - y0 / 512], [x0 / 1024, 1 - y0 / 512]]; const sw = Math.min(1.9, hw * .72);
    box(bk, 0, H - .42, V0 + .55, sw * 2 + .08, .46, .14); for (const e of [-.7, .7]) box(al, e * sw, H - .12, V0 + .55, .04, .22, .04); q(-sw, sw, H - .63, H - .21, V0 + .475, uv(0, i * 100, 880, i * 100 + 96));
    const D = (cx, cy, R, v, px, py, pr) => { for (let k = 0; k < 24; k += 1) { const a = k / 24 * 6.28319, c = (k + 1) / 24 * 6.28319, P = f => [w(cx - Math.cos(f) * R, cy + Math.sin(f) * R, v), [(px + Math.cos(f) * pr) / 1024, 1 - (py - Math.sin(f) * pr) / 512]], [p0, u0] = P(a), [p1, u1] = P(c), m = w(cx, cy, v), um = [px / 1024, 1 - py / 512]; sg.quad(m, p0, p1, p1, [-Math.sin(r), 0, -Math.cos(r)], [um, u0, u1, u1]); } };
    D(0, H + .3, .37, V0 - .03, 950, 50 + i * 100, 46); D(b + .1, .84, .15, -6.96, 480, 455, 52); 
    for (let k = 0; k < 24; k++) { const a = k / 24 * 6.28319, c = (k + 1) / 24 * 6.28319, p = f => w(Math.cos(f) * .39, H + .3 + Math.sin(f) * .39, V0 + .02); two(bk, [w(0, H + .3, V0 + .02), p(a), p(c), p(c)]); }
  }
  build(scene) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), F = '"IBM Plex Sans KR","Noto Sans KR",sans-serif'; g.textBaseline = 'middle';
    NO.forEach((no, i) => { const y = i * 100, [t, s] = TX[no]; g.fillStyle = '#33393f'; g.fillRect(0, y, 880, 96); g.fillStyle = '#dfe3e6'; g.textAlign = 'center'; g.font = `500 44px ${F}`; g.letterSpacing = '6px'; g.fillText(t, 440, y + 40); g.letterSpacing = '0px'; g.font = `500 19px ${F}`; g.fillStyle = '#9fa7ad'; g.fillText('Jamsil Station', 440, y + 78); g.textAlign = 'left'; g.font = `600 22px ${F}`; g.fillStyle = '#cfd5d9'; g.fillText(s, 34, y + 48); g.textAlign = 'center'; g.fillStyle = '#f2c230'; g.font = `700 46px ${F}`; g.fillText(no, 826, y + 42); g.fillStyle = '#1f57a4'; g.fillRect(890, y, 134, 100); g.fillStyle = '#fff'; g.font = '500 76px "IBM Plex Sans","Helvetica Neue",Arial,sans-serif'; g.fillText(no, 950, y + 55); });
    g.fillStyle = '#1f57a4'; g.fillRect(420, 400, 120, 112); g.fillStyle = '#fff'; g.font = `800 34px ${F}`; g.fillText('265', 480, 458); g.font = `600 16px ${F}`; g.fillText('지하', 480, 428); g.fillText('올림픽로', 480, 486);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const M = o => new THREE.MeshStandardMaterial(o);
    for (const [G, m, sh] of [[this.al, M({ color: 0xb9bdbe, roughness: .42, metalness: .35 }), true], [this.bk, M({ color: 0x24272a, roughness: .32 }), true], [this.pf, M({ color: 0xb4b8b4, roughness: .7 }), false], [this.sg, M({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22, roughness: .45 }), false], [this.tl, new THREE.MeshPhysicalMaterial({ color: 0x3fa89f, transparent: true, opacity: .42, roughness: .06, envMapIntensity: 1.2, depthWrite: false }), false]]) if (G.count) { const o = mesh(G, m, sh); o.userData = { ...o.userData, tile: 200, lod: 420 }; scene.add(o); }
  }
}

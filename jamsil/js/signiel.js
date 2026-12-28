import * as THREE from 'three';
// 롯데월드타워 위층 꾸미기: 시그니엘 최상층(101층) 객실, 81층 레스토랑, 79층 로비, 서울스카이 층별 안내
const T4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), cyl = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n), CY = {}, C = (r, h, n, r2) => CY[[r, h, n, r2]] ||= cyl(r, h, n, r2);
const RING = new THREE.TorusGeometry(1.1, .035, 8, 48).rotateX(Math.PI / 2), GLASS = new THREE.LatheGeometry([[0, 0], [.035, 0], [.036, .004], [.005, .012], [.005, .1], [.03, .13], [.038, .17], [.031, .215]].map(p => new THREE.Vector2(...p)), 14), BALL = new THREE.SphereGeometry(.06, 12, 8);
const tubG = () => { const g = new THREE.LatheGeometry([[0, .06], [.36, .06], [.42, .12], [.47, .55], [.50, .60], [.53, .58], [.50, .4], [.44, .02], [0, .0]].map(p => new THREE.Vector2(...p)), 36); g.scale(1.75, 1, .85); g.computeVertexNormals(); return g; };
let TUB;
export const SPECIAL = { 79: '시그니엘 서울 로비', 81: '시그니엘 레스토랑', 101: '시그니엘 서울 객실 최상층', 117: '서울스카이 입구', 118: '스카이데크 유리바닥', 119: '전망층 카페', 120: '스카이테라스', 121: '기념품점', 122: '전망 카페', 123: '123 라운지' };
export function dress(n, X) {
  const { g, F, L, Y, H, h, R0, O, ROT, boxes, col, sign, off } = X;
  // 코어 축 방향 i 에 맞춘 좌표: u 옆으로, v 바깥으로
  const axis = i => { const am = -ROT + i * Math.PI / 2, r = -am + Math.PI / 2, P = (u, v) => off(O[0], O[1], r, u, v); return { am, r, P, R: R0(am), B: (m, u, y, v, w, hh, d, a = 0, k = 1) => { const p = P(u, v); g(m).box(p[0], Y(y), p[1], w, hh, d, r + a, undefined, k); }, solid: (u, y, v, w, hh, d) => { const p = P(u, v); boxes.push([p[0], Y(y), p[1], w / 2, hh / 2, d / 2, r]); }, A: (m, geo, u, y, v, k) => { const p = P(u, v); g(m).add(geo, T4(p[0], Y(y), p[1]).multiply(new THREE.Matrix4().makeRotationY(r)), undefined, k); }, W: (u0, v0, u1, v1, m) => F.wall(...P(u0, v0), ...P(u1, v1), m) }; };
  if (n === 101) {
    const V0 = h + 2.7, HU = 7.5; for (let i = 0; i < 4; i++) {
      const { r, P, R, B, solid, A, W } = axis(i), Rv = u => Math.sqrt(R * R - u * u) - 1.05, no = 10101 + i * 2;
      // 복도 쪽 벽과 객실 문 (열려 있어 그대로 걸어 들어간다)
      const wood = (a, b) => { W(a, V0, b, V0, 'suitewall'); B('walnut', (a + b) / 2, .5, V0 - .1, Math.abs(b - a), 1, .03, 0, .6); B('brass', (a + b) / 2, 1.01, V0 - .105, Math.abs(b - a), .02, .03); }; wood(-V0, -3.7); wood(-2.5, V0); B('suitewall', -3.1, (H + 2.3) / 2, V0, 1.2, H - 2.3, .16);
      for (const e of [-3.75, -2.45]) B('brass', e, 1.17, V0 - .02, .08, 2.34, .22); B('walnut', -3.72, 1.14, V0 + .66, .05, 2.26, 1.16, 0, .6); B('brass', -3.66, 1.05, V0 + 1.1, .06, .03, .14);
      sign(...P(-2.05, V0 - .12), r, Y(1.55), .34, .2, String(10100 + i + 1), '', '#1d1a16', '#e4c98f');
      // 모퉁이 객실은 닫힌 문
      for (const e of [-10.6, 10.6]) { B('walnut', e, 1.14, V0 - .11, 1.1, 2.28, .06, 0, .6); for (const q of [-.6, .6]) B('brass', e + q, 1.17, V0 - .1, .07, 2.34, .1); B('brass', e + .42, 1.05, V0 - .18, .14, .03, .04); B('light', e, 2.45, V0 - .12, .3, .03, .05); }
      for (let u = -9; u <= 9; u += 3) if (Math.abs(u + 3.1) > 1) { B('brass', u, 1.75, V0 - .13, .07, .34, .07); B('light', u, 1.75, V0 - .16, .045, .28, .06); }
      B('runner', 0, .032, (h + V0) / 2, V0 * 2 - .2, .02, 2.1); B('cove', 0, H - .05, V0 - .3, V0 * 2 - .6, .03, .08);
      // 객실 벽
      W(-HU, V0, -HU, Rv(HU), 'suitewall'); W(HU, V0, HU, Rv(HU), 'suitewall'); W(1.1, V0, 1.1, 17.1, 'suitewall'); W(1.1, 18.4, 1.1, Rv(1.1) - 1.6, 'suitewall'); B('suitewall', 1.1, (H + 2.3) / 2, 17.75, .16, H - 2.3, 1.3); W(1.1, 17, 1.7, 17, 'suitewall'); W(2.7, 17, HU, 17, 'suitewall'); B('suitewall', 2.2, (H + 2.3) / 2, 17, 1, H - 2.3, .16);
      // 바닥: 거실 원목, 침실 카펫, 욕실 대리석
      const vm = (V0 + R - 1.4) / 2, dl = R - 1.4 - V0; B('suitefloor', -3.2, .03, vm, 8.5, .02, dl - .8, 0, .35); B('carpet3', 4.3, .032, 20.1, 6.3, .02, 6); B('marble', 4.3, .034, 15.1, 6.3, .02, 3.7, 0, .4);
      for (const [u, w] of [[-3.2, 8.2], [4.3, 6]]) { B('cove', u, H - .06, V0 + (u > 0 ? 4 : .35), w, .03, .08); }
      // 커튼: 창 양 끝에 모아 둔 주름
      for (const c of [-7.1, .7, 1.5, 7.1]) for (let k = 0; k < 9; k++) { const u = c + (c < 0 || c === 1.5 ? 1 : -1) * k * .1, v = Rv(u) - .3 + (k % 2) * .07; B(k < 6 ? 'curtain' : 'sheer', u, H / 2, v, .105, H - .1, .07, k % 2 ? .5 : -.5); }
      // 침실: 창을 보고 누운 침대, 폭 넓은 누빔 머리판
      const bu = 4.6; F.bed(...P(bu, 18.35), r); for (let k = -4; k <= 4; k++) for (let j = 0; j < 2; j++) B('pad', bu + k * .56, .75 + j * .62, 17.14, .53, .59, .09); B('cove', bu, 1.72, 17.13, 5, .025, .05); B('throw', bu, .66, 19.15, 2.04, .06, .7); 
      B('walnut', bu, .24, 20.05, 1.7, .1, .5, 0, .6); B('pad', bu, .36, 20.05, 1.7, .16, .5); solid(bu, .24, 20.05, 1.7, .48, .5); F.sofa(...P(6.3, Rv(6.3) - 1.4), r + 2.6, 'velvet', 1); F.table(...P(5.1, Rv(5.1) - 1.2), r, .55, .55, .5, 'marbletop');
      A('brass', C(.015, 1.5, 8), 6.9, .75, 20.7); A('shade', C(.2, .3, 24, .26), 6.9, 1.6, 20.7);
      // 욕실: 창 쪽을 보는 욕조, 세면대 둘, 유리 샤워실
      A('tub', TUB ||= tubG(), 5.1, .045, 14.75); solid(5.1, .3, 14.75, 1.8, .6, .9); A('brass', C(.02, 1, 10), 5.1, .5, 14.05); B('brass', 5.1, 1, 14.17, .03, .03, .26);
      B('marbletop', 1.55, .82, 15, .6, .08, 2.6); B('walnut', 1.5, .55, 15, .5, .46, 2.5, 0, .6); solid(1.5, .45, 15, .6, .9, 2.6); for (const v of [14.4, 15.6]) { A('ceramic', C(.2, .1, 24, .15), 1.55, .9, v); B('brass', 1.32, 1, v, .03, .22, .03); B('brass', 1.4, 1.1, v, .18, .025, .03); } B('mirror', 1.2, 1.6, 15, .02, 1.2, 2.4); B('light', 1.2, 2.25, 15, .05, .03, 2.4);
      B('glassw', 6.45, 1.1, 15.65, .02, 2.1, 2.5); B('glassw', 7, 1.1, 14.4, 1, 2.1, .02); A('brass', C(.13, .02, 20), 7, 2.2, 15.7); B('dark2', 7, .05, 15.7, .8, .01, 2.2); solid(6.45, 1, 15.65, .06, 2, 2.5); B('ceramic', 3.6, .22, 13.75, .38, .4, .6); B('ceramic', 3.6, .62, 13.45, .4, .5, .16); for (let k = 0; k < 3; k++) B('linen', 6.3, .5 + k * .09, 13.6, .45, .08, .3);
      // 거실
      const lv = 19.3; B('rug', -3.6, .045, lv, 4.6, .015, 3.4); F.sofa(...P(-3.6, lv - 1.5), r, 'cream', 3); for (const e of [-1, 0, 1]) B(e ? 'velvet' : 'throw', -3.6 + e * 1.1, .72, lv - 1.68, .46, .42, .16, .08 * e); F.sofa(...P(-6.2, lv + .2), r + Math.PI / 2, 'velvet', 1.1); F.sofa(...P(-1.1, lv + .3), r - Math.PI / 2, 'velvet', 1.1);
      A('marbletop', C(.62, .05, 40), -3.6, .4, lv + .1); A('brass', C(.05, .38, 14), -3.6, .2, lv + .1); A('brass', C(.36, .02, 30), -3.6, .04, lv + .1); A('marbletop', C(.36, .04, 32), -2.75, .52, lv + .5); A('brass', C(.03, .5, 12), -2.75, .26, lv + .5); B('black', -3.75, .44, lv, .34, .03, .24, .3); A('ceramic', C(.07, .22, 18, .05), -3.4, .54, lv + .25); F.sprig(...P(-3.4, lv + .25), .66, .5);
      B('walnut', .85, .3, 20, .4, .5, 2.6, 0, .6); solid(.85, .3, 20, .4, .6, 2.6); B('black', .99, 1.35, 20, .05, 1.05, 1.8); B('screen2', .955, 1.35, 20, .012, .98, 1.72);
      A('marbletop', C(.75, .05, 40), -5.6, .74, 15.6); A('brass', C(.07, .7, 14), -5.6, .37, 15.6); A('brass', C(.4, .02, 30), -5.6, .04, 15.6); { const p = P(-5.6, 15.6); boxes.push([p[0], Y(.37), p[1], .5, .37, .5, r]); } for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .4; F.arm(...P(-5.6 + Math.sin(a) * 1.05, 15.6 + Math.cos(a) * 1.05), r + a + Math.PI, 'cream'); } A('brass', RING, -5.6, 1.95, 15.6); A('light', new THREE.TorusGeometry(1.1, .022, 6, 48).rotateX(Math.PI / 2), -5.6, 1.915, 15.6); for (const q of [0, 2.1, 4.2]) A('brass', C(.006, H - 1.95, 5), -5.6 + Math.cos(q) * 1.1, (H + 1.95) / 2, 15.6 + Math.sin(q) * 1.1);
      B('walnut', -.4, .46, 14, 2.4, .9, .5, 0, .6); B('marbletop', -.4, .93, 14, 2.5, .04, .56); solid(-.4, .46, 14, 2.4, .92, .5); for (let k = 0; k < 5; k++) A(k % 2 ? 'wine' : 'glassw', k % 2 ? C(.035, .28, 12) : GLASS, -1.2 + k * .25, k % 2 ? 1.09 : .95, 13.95); for (const [m, u, s] of [['art1', -.4, 1.5], ['art2', -5.7, 1.2]]) { B('brass', u, 1.75, V0 + .1, s + .06, .96, .03); B(m, u, 1.75, V0 + .118, s, .9, .02); }
      F.plant(...P(-6.8, 17.2)); A('brass', C(.015, 1.5, 8), -5.9, .75, lv - 1.6); A('shade', C(.2, .3, 24, .26), -5.9, 1.6, lv - 1.6);
    }
    for (const s of [-1, 1]) sign(...L(s * (h - .3), 0), ROT + Math.PI / 2, Y(H - .45), 2.6, .5, 'SIGNIEL SEOUL', '101F  ·  SUITE', '#1d1a16', '#e4c98f');
    return 'light';
  }
  if (n === 81) {
    // 양쪽 절반씩: 프렌치 레스토랑 / 한식 레스토랑. 사이는 와인 벽
    for (const i of [1, 3]) { const { B, solid, R, A } = axis(i); for (const [v0, v1] of [[h + 2.6, h + 8], [h + 10, R - 1.3]]) { const w = v1 - v0, m = (v0 + v1) / 2; B('walnut', 0, .3, m, .55, .6, w, 0, .6); B('walnut', 0, 2.75, m, .55, .1, w, 0, .6); B('glassw', .27, 1.65, m, .015, 2.1, w); B('glassw', -.27, 1.65, m, .015, 2.1, w); B('cove', 0, 2.67, m, .3, .03, w - .2); solid(0, 1.4, m, .55, 2.8, w); for (let y = .75; y < 2.6; y += .3) { B('brass', 0, y - .06, m, .4, .012, w); for (let v = v0 + .15; v < v1 - .1; v += .21) { const p = off(O[0], O[1], axis(i).r, 0, v); g('wine').add(BOT, new THREE.Matrix4().compose(new THREE.Vector3(p[0], Y(y), p[1]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), axis(i).r), ONE)); } } } }
    for (const i of [0, 2]) {
      const { am, r, P, B, solid, A, R } = axis(i), fr = i === 0, seat = fr ? 'cream' : 'walnut', top = fr ? 'linen' : 'walnut';
      B('stone', 2.9, .55, h + 3.4, 2.2, 1.1, .6, 0, .5); B('brass', 2.9, 1.12, h + 3.4, 2.3, .04, .7); solid(2.9, .55, h + 3.4, 2.2, 1.1, .6); A('ceramic', C(.1, .35, 20, .07), 3.6, 1.3, h + 3.4); F.sprig(...P(3.6, h + 3.4), 1.45, .8); sign(...P(0, h - .3), r, Y(H - .45), 2.6, .5, fr ? 'STAY' : '비채나', fr ? 'FRENCH RESTAURANT · 81F' : 'KOREAN RESTAURANT · 81F', fr ? '#14161a' : '#2b2019', '#ead9b4');
      for (const [ins, step, off0] of [[2.5, 3.1, 0], [6.4, 3.5, .5], [10.6, 3.9, 0]]) for (let k = -20; k <= 20; k++) { const rr = R - ins, a = am + (k + off0) * step / rr; if (Math.abs(a - am) > Math.PI / 2 - 2.2 / rr) continue; const x = O[0] + Math.cos(a) * rr, z = O[1] + Math.sin(a) * rr, q = -a + Math.PI / 2, dv = rr * Math.cos(a - am), du = rr * Math.sin(a - am); if (Math.max(Math.abs(dv), Math.abs(du)) < h + 5 || Math.abs(du) < 1.9 && dv < R - 5 || col(x, z, 2.5)) continue;
        const G = (m, geo, lx, y, lz) => { const p = off(x, z, q, lx, lz); g(m).add(geo, T4(p[0], Y(y), p[1])); };
        if (fr) { G(top, C(.52, .03, 40), 0, .755, 0); G(top, C(.525, .42, 40, .56), 0, .54, 0); G('brass', C(.3, .02, 28), 0, .03, 0); G('brass', C(.05, .35, 12), 0, .2, 0); } else { const p = off(x, z, q, 0, 0); g(top).box(p[0], Y(.74), p[1], 1, .05, 1, q, undefined, .6); g('dark2').box(p[0], Y(.37), p[1], .12, .7, .12, q); g('dark2').box(p[0], Y(.03), p[1], .6, .03, .6, q); }
        boxes.push([x, Y(.38), z, .4, .38, .4, q]); const st = ins < 5 ? [Math.PI / 2, -Math.PI / 2] : [0, Math.PI / 2, Math.PI, -Math.PI / 2];
        for (const s of st) { const sx = Math.sin(s), cz = Math.cos(s); F.arm(...off(x, z, q, sx * .92, cz * .92), q + s + Math.PI, seat); const pl = off(x, z, q, sx * .32, cz * .32); g(fr ? 'ceramic' : 'brass').add(C(.14, .012, 28, .1), T4(pl[0], Y(.785), pl[1])); g('linen').box(pl[0], Y(.8), pl[1], .09, .03, .12, q + s); for (const e of [-.2, .19]) { const f = off(pl[0], pl[1], q + s, e, 0); g('brass').box(f[0], Y(.776), f[1], .016, .006, .2, q + s); } const w = off(pl[0], pl[1], q + s, .2, -.17); g('glassw').add(GLASS, T4(w[0], Y(.77), w[1])); }
        G('light', BALL, 0, .84, 0); G('brass', C(.004, H - 2.05, 5), 0, (H + 2.05) / 2, 0); G(fr ? 'shade' : 'paper', C(fr ? .1 : .24, fr ? .24 : .3, 20, fr ? .17 : .24), 0, 2, 0); }
      if (!fr) for (const e of [-1, 1]) for (let k = 0; k < 16; k++) { B('walnut', e * (4.5 + k * .3), H / 2, h + 2.9, .05, H, .1, 0, .6); }
      B(fr ? 'carpet3' : 'suitefloor', 0, .03, (h + R) / 2 + .4, 3, .015, R - h - 3, 0, .35);
    }
    return 'light';
  }
  if (n === 79) { for (const i of [0, 2]) { const { r, P, B, A } = axis(i); sign(...P(0, h - .3), r, Y(H - .45), 2.6, .5, 'SIGNIEL SEOUL', 'LOBBY · 79F', '#1d1a16', '#e4c98f'); for (const e of [-3.6, 3.6]) { A('stone', C(.45, .6, 28, .35), e, .3, h + 1.6); F.sprig(...P(e, h + 1.6), .6, 1.5); } } }
  if (n >= 117) for (const s of [-1, 1]) { sign(...L(s * (h - .3), 0), ROT + Math.PI / 2, Y(H - .4), 2.6, .5, `SEOUL SKY ${n}F`, SPECIAL[n], '#0b1a2c', '#dff1ff'); }
  if (n === 119 || n === 122 || n === 123) { const { P, B, solid, A, r } = axis(1); const v = h + 2.2; B('walnut', 0, .52, v, 5, 1.04, .7, 0, .6); B('marbletop', 0, 1.06, v, 5.2, .05, .85); B('cove', 0, .08, v + .37, 4.9, .03, .03); solid(0, .55, v, 5, 1.1, .7); for (let k = 0; k < 14; k++) { A('wine', C(.035, .3, 12), -2.2 + k * .3, 1.9, h + .32); } B('walnut', 0, 1.72, h + .3, 4.8, .04, .34, 0, .6); B('cove', 0, 1.69, h + .42, 4.8, .02, .03); B('black', -1.7, 1.28, v, .5, .4, .4); A('glassw', C(.5, .3, 30), 1.2, 1.24, v); sign(...P(0, h + .15), r, Y(2.55), 3, .5, n === 123 ? '123 LOUNGE' : 'SKY CAFE', '', '#14161a', '#f2d9a6'); }
  return '';
}
const ONE = new THREE.Vector3(1, 1, 1), BOT = new THREE.CylinderGeometry(.04, .04, .24, 10).rotateZ(Math.PI / 2);
export function moreMats(S, E, tex) {
  const art = (a, b, c) => { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, a); l.addColorStop(.6, b); l.addColorStop(1, c); g.fillStyle = l; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(30,36,44,${.12 + i * .1})`; g.beginPath(); g.moveTo(0, 128); for (let x = 0; x <= 128; x += 8) g.lineTo(x, 60 + i * 13 + Math.sin(x * .05 + i * 2.1) * 9 + Math.sin(x * .13 + i) * 4); g.lineTo(128, 128); g.fill(); } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return S({ map: t, roughness: .8 }); }, fab = c => S({ color: c, normalMap: tex('fabric_n.jpg', false, 3), roughness: .95 });
  return { suitewall: S({ color: 0xd9cfc0, normalMap: tex('fabric_n.jpg', false, 4), normalScale: new THREE.Vector2(.25, .25), roughness: .9 }), suitefloor: S({ map: tex('wood.jpg'), color: 0xb89a7c, roughness: .35 }), carpet3: fab(0x8b8073), runner: fab(0x5a4c42), rug: fab(0xb9ae9d), cream: fab(0xd8cdbb), velvet: fab(0x6a6259), pad: fab(0xa39482), curtain: fab(0x8d8172), sheer: S({ color: 0xf5f2ea, roughness: 1, transparent: true, opacity: .6 }), brass: S({ color: 0xb99a63, roughness: .28, metalness: .95 }), marbletop: S({ map: tex('marble.jpg'), color: 0xf3efe8, roughness: .12 }), ceramic: S({ color: 0xf6f5f1, roughness: .12 }), tub: S({ color: 0xf4f3ef, roughness: .16, side: 2 }), mirror: S({ color: 0xe8edf0, roughness: .03, metalness: 1 }), glassw: S({ color: 0xdcebee, transparent: true, opacity: .2, roughness: .05, metalness: .1, depthWrite: false }), wine: S({ color: 0x18241a, roughness: .15 }), shade: S({ color: 0xf3e7d0, emissive: 0xffd9a0, emissiveIntensity: .9 }), paper: S({ color: 0xf3ead8, emissive: 0xffcf90, emissiveIntensity: .7 }), cove: E(0xffd9a6, 1.8), dark2: S({ color: 0x2b2724, roughness: .5 }), screen2: S({ color: 0x0a0c10, roughness: .1 }), art1: art('#d9b48a', '#c4c9c6', '#54697a'), art2: art('#e6dccb', '#b98f6b', '#4a4038') };
}

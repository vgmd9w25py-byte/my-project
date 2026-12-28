import * as THREE from 'three';
import { U, Geo, bar, mesh, tex, lerp, smooth, clamp, rng, hash } from './util.js';
import { M, hgt } from './ground.js';
import { dress, moreMats } from './signiel.js';

const C = [14, 6.5], SEAM = [Math.atan2(24 - 6.5, 57 - 14), Math.atan2(-11 - 6.5, -29 - 14)], ROT = -SEAM[0] + Math.PI / 4;   // 실측 외곽선의 중심과 이음선 방향
// 층 -> 바닥 높이(m). 118층 478m, 123층 500m, 꼭대기 555m 은 공표치, 나머지는 보간
const FY = [[1, 0], [2, 7], [12, 58], [14, 68], [38, 168], [42, 188], [71, 294], [76, 316], [101, 408], [107, 434], [117, 473], [118, 478], [120, 487], [123, 500], [124, 505]];
export const floorY = n => { for (let k = 1; k < FY.length; k++) if (n <= FY[k][0]) { const [a, b] = [FY[k - 1], FY[k]]; return lerp(a[1], b[1], (n - a[0]) / (b[0] - a[0])); } return 505; };
const SC = [[0, 1], [60, .995], [170, .965], [230, .915], [294, .84], [345, .765], [408, .655], [434, .605], [478, .515], [505, .455], [555, .33]];   // 높이별 폭 비율 (층별 면적 데이터에서 산출)
export const scaleAt = y => { for (let k = 1; k < SC.length; k++) if (y <= SC[k][0]) return lerp(SC[k - 1][1], SC[k][1], (y - SC[k - 1][0]) / (SC[k][0] - SC[k - 1][0])); return .33; };
export const ZONES = [
  { a: 1, b: 1, n: '메인 로비', k: 'lobby', c: '#e8d9b5' }, { a: 2, b: 12, n: '포디움 (금융·의료·피트니스)', k: 'podium', c: '#f0b95b' }, { a: 13, b: 13, n: '기계·피난층', k: 'mech', c: '#7d8590' }, { a: 14, b: 38, n: '프라임 오피스', k: 'office', c: '#5aa9e6' },
  { a: 39, b: 41, n: '기계·피난층 / 아웃리거', k: 'mech', c: '#7d8590' }, { a: 42, b: 71, n: '시그니엘 레지던스', k: 'home', c: '#e58f65' }, { a: 72, b: 75, n: '기계·피난층 / 아웃리거·벨트트러스', k: 'mech', c: '#7d8590' }, { a: 76, b: 86, n: '시그니엘 서울 (로비·식음·연회)', k: 'hotel', c: '#c86b98' },
  { a: 87, b: 101, n: '시그니엘 서울 (객실)', k: 'rooms', c: '#b85c8c' }, { a: 102, b: 107, n: '기계·피난층 / 벨트트러스', k: 'mech', c: '#7d8590' }, { a: 108, b: 114, n: '프리미어 7 오피스', k: 'office', c: '#4f8fd0' }, { a: 115, b: 116, n: '기계층', k: 'mech', c: '#7d8590' }, { a: 117, b: 123, n: '서울스카이 전망대', k: 'sky', c: '#7ed0c0' }];
export const zoneOf = n => ZONES.find(z => n >= z.a && n <= z.b);
const N = 128;
let BASE;                                              // 각도별 반지름 (실측 외곽선 리샘플)
function setupBase() {
  const P = []; for (let k = 0; k < M.tower.length; k += 2) P.push([M.tower[k] - C[0], M.tower[k + 1] - C[1]]);
  BASE = new Float32Array(N); for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, dx = Math.cos(a), dz = Math.sin(a); let best = 30; P.forEach((p, k) => { const q = P[(k + 1) % P.length], ex = q[0] - p[0], ez = q[1] - p[1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-6) return; const t = (p[0] * ez - p[1] * ex) / D, s = (p[0] * dz - p[1] * dx) / D; if (t > 0 && s >= -.001 && s <= 1.001) best = t; }); BASE[i] = best; }
  for (let r = 0; r < 3; r++) BASE = BASE.map((v, i) => (BASE[(i + N - 1) % N] + 2 * v + BASE[(i + 1) % N]) / 4);
}
export function radius(a, y) {
  const u = ((a / (2 * Math.PI) % 1) + 1) % 1 * N, i = u | 0, r = lerp(BASE[i % N], BASE[(i + 1) % N], u - i), t = smooth(120, 520, y), round = 38.6;       // 위로 갈수록 원형에 가깝게
  return lerp(r, round, t * .72) * scaleAt(y);
}
export const pt = (a, y, inset = 0) => { const r = radius(a, y) - inset; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]; };
const gapAt = y => .9 + 2.2 * smooth(12, 0, y) + 5.2 * smooth(455, 552, y);          // 이음선 반폭(m)
const topAt = a => 555 - 36 * Math.pow(Math.max(Math.abs(Math.cos((a - SEAM[0]))), 0), 5);   // 이음선 쪽이 낮은 첨탑
const coreHalf = n => n < 42 ? 15 : n < 76 ? 13 : n < 102 ? 10.5 : n < 115 ? 8.2 : 6.2;
const local = (x, z) => [C[0] + x * Math.cos(ROT) + z * Math.sin(ROT), C[1] - x * Math.sin(ROT) + z * Math.cos(ROT)];

function skinMat() {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, transparent: false });
  m.userData.u = { uX: { value: 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;varying vec3 vWp;varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=uv;vWp=position;vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vF;varying vec3 vWp;varying vec3 vNw;uniform float uNight,uTime,uX;float h2(vec2 p){p=fract(p*vec2(.1031,.1030)+.123);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*17.);}
      float bx(float x,float a,float b,float w){return clamp((min(x+.5*w,b)-max(x-.5*w,a))/max(w,1e-4),0.,1.);}`)
      .replace('#include <map_fragment>', `
      vec3 V=normalize(cameraPosition-vWp),NN=normalize(vNw);float bw=1.5;vec2 c=vec2(vF.x/bw,vF.y),w=fwidth(c)+1e-4,f=fract(c),id=floor(c);float far=smoothstep(.5,1.6,max(w.x,w.y*1.2));
      vec3 Tg=normalize(vec3(-NN.z,0.,NN.x));float side=dot(V,Tg)/max(abs(dot(V,NN)),.12);
      float finw=clamp(.075+abs(side)*.16,.07,.62);float fin=mix(bx(f.x,0.,finw,w.x),finw,smoothstep(.5,1.6,w.x));           // 외부로 돌출한 세로 핀: 비스듬히 볼수록 넓어진다
      float sp=mix(bx(f.y,0.,.17,w.y),.17,smoothstep(.5,1.6,w.y));float mech=0.;float fl=id.y+1.;
      if((fl>=39.&&fl<=41.)||(fl>=72.&&fl<=75.)||(fl>=104.&&fl<=107.)||fl==13.||fl>=115.&&fl<117.)mech=1.;
      float rh=h2(id*vec2(.34,1.)),on=step(.55,h2(floor(vec2(c.x/3.,id.y))));on=mix(on,.42,far);vec3 room=mix(vec3(.10,.115,.125),vec3(.17,.165,.15),rh)*(1.-far)+far*vec3(.13,.14,.14);
      float crown=step(505.,vWp.y);if(crown>.5){float d1=abs(fract((vF.x+vWp.y*.62)/9.)-.5),d2=abs(fract((vF.x-vWp.y*.62)/9.)-.5);room=mix(vec3(.30,.33,.35),vec3(.62,.64,.65),1.-smoothstep(.02,.05,min(d1,d2)));on=.5;}
      float louv=step(.5,fract(vWp.y*2.2));room=mix(room,mix(vec3(.16),vec3(.30),louv),mech*(1.-far*.5));on*=1.-mech;
      vec3 glass=vec3(.20,.245,.27)*.75+room*.45;vec3 silver=vec3(.80,.82,.83);
      diffuseColor.rgb=mix(glass,vec3(.42,.46,.48),sp*.75);diffuseColor.rgb=mix(diffuseColor.rgb,silver,fin);float gl=(1.-fin)*(1.-sp*.4);
      vec3 emi=vec3(1.,.86,.66)*on*gl*(1.-sp)*uNight*.34*(crown>.5?1.6:1.)+vec3(.75,.88,1.)*fin*uNight*.05*(1.+crown*4.);
      if(uX>.5){float gz=fin*.6+sp*.9;diffuseColor=vec4(vec3(.55,.75,.9),.03+gz*.10);emi=vec3(0.);gl=0.;}
      if(!gl_FrontFacing&&uX<.5){diffuseColor.a=fin>.5||sp>.6?1.:.10;diffuseColor.rgb=mix(vec3(.5,.6,.65),silver*.7,fin);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.34,.055,gl);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(.45,.72,gl);if(uX>.5){metalnessFactor=0.;roughnessFactor=1.;}')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=emi;');
  };
  return m;
}
export class Tower {
  constructor(scene) {
    setupBase(); this.scene = scene; this.g = new THREE.Group(); scene.add(this.g); this.floor = 0; this.xray = false;
    this.white = new THREE.MeshStandardMaterial({ color: 0xe9ebec, roughness: .35, metalness: .55, emissive: 0xbfd8ff, emissiveIntensity: 0 });
    this.conc = new THREE.MeshStandardMaterial({ map: tex('concrete.jpg'), roughness: .9, vertexColors: true });
    this.steel = new THREE.MeshStandardMaterial({ color: 0xd9472b, roughness: .5, metalness: .3, emissive: 0xd9472b, emissiveIntensity: 0 });
    this.seamA = SEAM[0]; this.skin(); this.structure();
  }
  skin() {
    const G = new Geo(), K = 64, ys = []; for (let n = 1; n <= 123; n++) ys.push([floorY(n), n - 1]); for (let y = 505, i = 123; y <= 555; y += 2.5, i += .6) ys.push([y, i]);
    this.skinM = skinMat(); const trim = new Geo(), seam = new Geo();
    for (const s of [0, 1]) {
      const a0 = SEAM[0] + s * Math.PI; let prev = null, arc0 = 0;
      ys.forEach(([y, fl], j) => {
        const row = []; let arc = 0, last = null; for (let k = 0; k <= K; k++) {
          const g0 = gapAt(Math.min(y, 555)) / radius(a0, Math.min(y, 555)); const a = a0 + g0 + (Math.PI - 2 * g0) * k / K, yy = Math.min(y, topAt(a)), p = pt(a, yy), q = pt(a + .01, yy), lo = pt(a, yy - 2), hi = pt(a, yy + 2);
          const t = new THREE.Vector3(q[0] - p[0], 0, q[1] - p[1]), v = new THREE.Vector3(hi[0] - lo[0], 4, hi[1] - lo[1]), n = v.cross(t).normalize(); if (last) arc += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; row.push(G.count); G.vert([p[0], yy + (y ? 0 : -.6), p[1]], n.toArray(), [0, fl]);
        }
        const b = G.uv, L = 57.6 * 1.9; row.forEach((o, k) => b[2 * o] = (k / K - .5) * L);           // 핀이 바닥부터 꼭대기까지 이어지도록 각도 비례
        if (prev) for (let k = 0; k < K; k++) { const door = y <= 7.01 && ((k > 13 && k < 18) || (k > 46 && k < 51)); if (door) continue; G.i.push(prev[k], row[k], prev[k + 1], prev[k + 1], row[k], row[k + 1]); } prev = row;
      });
      // 이음선 양쪽의 밝은 금속 테두리와 안쪽 유리
      for (let y = 0; y < 519; y += 6) for (const e of [-1, 1]) { const P = h => { const g0 = gapAt(h) / radius(a0, h), p = pt(a0 + e * g0, h, -.15); return [p[0], h, p[1]]; }; bar(trim, P(y), P(Math.min(y + 6, 519)), .42, undefined, 8); }
      for (let y = y0(s); y < 505; y += 6) { const Q = (h, e) => { const g0 = (gapAt(h) + .6) / radius(a0, h), p = pt(a0 + e * g0, h, 1.7); return [p[0], h, p[1]]; }, y2 = Math.min(y + 6, 505); seam.quad(Q(y, 1), Q(y, -1), Q(y2, -1), Q(y2, 1), [Math.cos(a0), 0, Math.sin(a0)], [[0, y / 4], [2, y / 4], [2, y2 / 4], [0, y2 / 4]]); }
      let pa = null; for (let k = 0; k <= 80; k++) { const g0 = gapAt(545) / radius(a0, 545), a = a0 + g0 + (Math.PI - 2 * g0) * k / 80, y = topAt(a), p = pt(a, y), q = [p[0], y, p[1]]; if (pa) bar(trim, pa, q, .34, undefined, 6); pa = q; }
    }
    // 첨탑 내부 다이아그리드
    for (const s of [0, 1]) for (let k = 0; k < 12; k++) for (const d of [-1, 1]) { const a0 = SEAM[0] + s * Math.PI + .3; let last = null; for (let j = 0; j <= 8; j++) { const y = 503 + j * 6.2, a = a0 + (Math.PI - .6) * clamp((k + d * j * .5) / 11, 0, 1); if (y > topAt(a) - 1) break; const p = pt(a, y, 1.1), q = [p[0], y, p[1]]; if (last) bar(trim, last, q, .16, undefined, 5); last = q; } }
    this.skinMesh = mesh(G, this.skinM); this.g.add(this.skinMesh, this.trim = mesh(trim, this.white));
    this.seam = mesh(seam, new THREE.MeshStandardMaterial({ color: 0x1b2329, roughness: .12, metalness: .7, side: 2 })); this.g.add(this.seam);
    // 출입구 캐노피
    const can = new Geo(); for (const k of [16, 49]) for (const s of [0, 1]) { const g0 = gapAt(0) / radius(SEAM[0], 0), a = SEAM[0] + s * Math.PI + g0 + (Math.PI - 2 * g0) * k / 64, p = pt(a, 0, -2.6); can.box(p[0], 6.6, p[1], 11, .35, 7, -a + Math.PI / 2); for (const e of [-4.6, 4.6]) { const q = pt(a, 0, -5.4); bar(can, [q[0] - Math.sin(a) * e, 0, q[1] + Math.cos(a) * e], [q[0] - Math.sin(a) * e, 6.5, q[1] + Math.cos(a) * e], .14); } } this.g.add(mesh(can, this.white));
    function y0() { return 0; }
  }
  // 실제 구조 시스템: 콘크리트 코어 + 메가기둥 8 + 아웃리거 2개소 + 벨트트러스 2개소 + 123개 슬래브
  structure() {
    const S = this.st = new THREE.Group(); this.g.add(S); const slabs = new Geo({ color: 3 }), core = new Geo({ color: 3 }), col = new Geo({ color: 3 }), st = new Geo();
    const zc = {}; ZONES.forEach(z => zc[z.a] = new THREE.Color(z.c).toArray());
    for (let n = 2; n <= 123; n++) { const y = floorY(n), z = zoneOf(n), cc = { color: zc[z.a] }; for (const [h, ny] of [[0, 1], [-.35, -1]]) { const o = slabs.count; slabs.vert([C[0], y + h, C[1]], [0, ny, 0], [0, 0], cc); for (let k = 0; k <= 64; k++) { const p = pt(k / 64 * 2 * Math.PI, y, 1.0); slabs.vert([p[0], y + h, p[1]], [0, ny, 0], [p[0] * .1, p[1] * .1], cc); if (k) slabs.i.push(o, ...(ny > 0 ? [o + k + 1, o + k] : [o + k, o + k + 1])); } }
      for (let k = 0; k < 64; k++) { const a = pt(k / 64 * 2 * Math.PI, y, 1), b = pt((k + 1) / 64 * 2 * Math.PI, y, 1), t = (k + .5) / 64 * 2 * Math.PI; slabs.quad([b[0], y - .35, b[1]], [a[0], y - .35, a[1]], [a[0], y, a[1]], [b[0], y, b[1]], [Math.cos(t), 0, Math.sin(t)], null, cc); } }
    const grey = { color: [.60, .60, .58] }; let a = 1; for (const b of [42, 76, 102, 115, 124]) { const h = coreHalf(a), y = floorY(a), H = floorY(b) - y; for (const s of [-1, 1]) { const w = h - 1.9, [x, z] = local(0, s * (1.9 + w / 2)); core.box(x, y + H / 2, z, h * 2, H, w, ROT, grey, .15); } a = b; }
    this.colPos = (k, y) => { const f = Math.floor(k / 2) * Math.PI / 2 + SEAM[0] - Math.PI / 4 + (k % 2 ? .36 : -.36) + Math.PI / 2; const p = pt(f, y, 3.4); return p; };
    for (let k = 0; k < 8; k++) for (let y = 0; y < 434; y += 14) { const p = this.colPos(k, y), q = this.colPos(k, Math.min(434, y + 14)), r = lerp(1.75, .95, y / 434); bar(col, [p[0], y, p[1]], [q[0], Math.min(434, y + 14), q[1]], r, { color: [.72, .70, .66] }, 10); }
    for (const [f0, f1] of [[39, 43], [72, 76]]) { const y0 = floorY(f0), y1 = floorY(f1); for (let k = 0; k < 8; k++) { const p = this.colPos(k, y0), q = this.colPos(k, y1), h = coreHalf(f0), L = Math.hypot(p[0] - C[0], p[1] - C[1]), i = [C[0] + (p[0] - C[0]) * h / L, C[1] + (p[1] - C[1]) * h / L]; bar(st, [i[0], y0, i[1]], [p[0], y0, p[1]], .45); bar(st, [i[0], y1, i[1]], [q[0], y1, q[1]], .45); bar(st, [i[0], y0, i[1]], [q[0], y1, q[1]], .4); bar(st, [i[0], y1, i[1]], [p[0], y0, p[1]], .4); } }
    for (const [f0, f1] of [[72, 76], [104, 107]]) { const y0 = floorY(f0), y1 = floorY(f1), K = 32, P = (k, y) => { const p = pt(k / K * 2 * Math.PI, y, 2.4); return [p[0], y, p[1]]; }; for (let k = 0; k < K; k++) { bar(st, P(k, y0), P(k + 1, y0), .38); bar(st, P(k, y1), P(k + 1, y1), .38); bar(st, k % 2 ? P(k, y0) : P(k, y1), k % 2 ? P(k + 1, y1) : P(k + 1, y0), .32); } }
    this.slabM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
    S.add(this.slabs = mesh(slabs, this.slabM), this.core = mesh(core, this.conc), this.cols = mesh(col, this.conc), this.truss = mesh(st, this.steel)); S.visible = false;
  }
  setXray(v) { this.xray = v; this.skinM.userData.u.uX.value = v ? 1 : 0; this.skinM.transparent = v; this.skinM.depthWrite = !v; this.skinM.needsUpdate = true; this.skinMesh.castShadow = !v; this.st.visible = v; this.seam.visible = !v; this.slabM.emissive.set(v ? 0x222222 : 0); this.steel.emissiveIntensity = v ? .35 : 0; if (v) this.leave(); }
  tick() { this.white.emissiveIntensity = U.uNight.value * .9; }
  near(p) { return Math.hypot(p.x - C[0], p.z - C[1]); }

  // ---------- 걸어다니는 내부 ----------
  leave() { if (this.cur) { this.scene.remove(this.cur); if (this.cur !== this.c1?.G) this.cur.traverse(o => { o.geometry?.dispose(); if (o.userData.sg) { o.material.map.dispose(); o.material.dispose(); } }); this.cur = null; } this.floor = 0; this.see(false); }
  // 위층에서는 바깥 유리 껍데기를 숨겨 창밖으로 잠실이 그대로 보이게 한다
  see(v) { this.skinMesh.visible = !v; this.seam.visible = !v && !this.xray; }
  // 반환: 물리용 {y, boxes:[cx,cy,cz,hx,hy,hz,ry], wall:[ring...], spawn}
  enter(n) { if (n === 1 && this.c1) { this.leave(); this.floor = 1; this.cur = this.c1.G; this.scene.add(this.cur); this.site = this.c1.site; return this.c1.ret; } const ret = this.make(n); this.see(n > 1); if (n === 1) this.c1 = { G: this.cur, ret, site: this.site }; return ret; }
  make(n) {
    this.leave(); this.floor = n; const y = floorY(n), Hh = n === 1 ? 6.6 : Math.min(floorY(n + 1) - y, 6) - .5, z = zoneOf(n), k = z.k, h = coreHalf(n), G = this.cur = new THREE.Group(), R = rng(n * 77), boxes = [];
    const A = this.im ||= this.makeMats(), B = {}, g = m => B[m] ||= new Geo(), Y = v => y + v;
    const fm = { lobby: 'marble', podium: 'marble', office: 'carpet', home: 'wood', hotel: 'marble', rooms: 'carpet2', mech: 'conc', sky: 'dark' }[k];
    const deck = (m, yy, up, inset, hole) => { const Q = g(m), o = Q.count, K = 96, r0 = hole || 0; for (let i = 0; i <= K; i++) { const a = i / K * 2 * Math.PI, p = pt(a, y, inset), q = r0 ? pt(a, y, inset + r0) : C; Q.vert([p[0], yy, p[1]], [0, up, 0], [p[0] / 4, p[1] / 4]); Q.vert([q[0], yy, q[1]], [0, up, 0], [q[0] / 4, q[1] / 4]); if (i) { const b = o + i * 2, c = b - 2; Q.i.push(...(up > 0 ? [c, c + 1, b, b, c + 1, b + 1] : [c, b, c + 1, b, b + 1, c + 1])); } } };
    const open = n === 120 || n === 123 && false;
    if (n > 1) deck(fm, Y(.02), 1, 1.0); else { const Q = g(fm), o = Q.count; Q.vert([C[0], Y(.16), C[1]], [0, 1, 0], [C[0] / 4, C[1] / 4]); for (let i = 0; i <= 96; i++) { const p = pt(i / 96 * 2 * Math.PI, 0, .3); Q.vert([p[0], Y(.16), p[1]], [0, 1, 0], [p[0] / 4, p[1] / 4]); if (i) Q.i.push(o, o + i + 1, o + i); } }
    deck('ceil', Y(Hh), -1, n === 1 ? .6 : 1.0);
    // 코어: 가운데 복도(승강기 홀)를 사이에 둔 두 덩어리
    // 한 칸은 실제로 타는 승강기 자리라 비워 둔다
    const L = local, nd0 = Math.floor(h * 2 / 3.6), li = nd0 >> 1, lx0 = (li - (nd0 - 1) / 2) * 3.6; { const [x, zz] = L(lx0, 1.88), f0 = n === 1 ? .16 : .02; this.site = { x, y: y + f0, z: zz, a: ROT, H: Hh - f0, cur: n, yOf: floorY, lab: q => String(q), sky: true, far: n === 1 ? 24 : Math.max(1, n - 30) }; }
    for (const s of [-1, 1]) { const w = h - 1.9, cm = k === 'mech' ? 'conc' : k === 'lobby' || k === 'hotel' ? 'stone' : 'panel', blk = (a, b, w0, w1) => { const [x, zz] = L((a + b) / 2, s * (w0 + w1) / 2); g(cm).box(x, Y(Hh / 2), zz, b - a, Hh, w1 - w0, ROT, undefined, .25); boxes.push([x, Y(Hh / 2), zz, (b - a) / 2, Hh / 2, (w1 - w0) / 2, ROT]); }; if (s < 0) blk(-h, h, 1.9, h); else { blk(-h, lx0 - 1.35, 1.9, h); blk(lx0 + 1.35, h, 1.9, h); blk(lx0 - 1.35, lx0 + 1.35, 4.25, h); }
      const nd = Math.floor(h * 2 / 3.6); for (let i = 0; i < nd; i++) { if (s > 0 && i === li) continue; const lx = (i - (nd - 1) / 2) * 3.6; const [dx, dz] = L(lx, s * 1.86); g('steel').box(dx, Y(1.15), dz, 1.5, 2.3, .06, ROT); g('gap').box(...at(L(lx, s * 1.82), Y(1.15)), .02, 2.3, .04, ROT); g('frame').box(...at(L(lx, s * 1.87), Y(2.42)), 1.8, .16, .08, ROT); for (const e of [-.83, .83]) g('frame').box(...at(L(lx + e, s * 1.87), Y(1.2)), .14, 2.5, .08, ROT); g('led').box(...at(L(lx, s * 1.84), Y(2.42)), .36, .09, .06, ROT); g('led').box(...at(L(lx + 1.15, s * 1.86), Y(1.15)), .09, .2, .04, ROT); } }
    function at(p, yy) { return [p[0], yy, p[1]]; }
    // 메가기둥 8본
    if (n < 107) for (let i = 0; i < 8; i++) { const p = this.colPos(i, y), r = lerp(1.75, .95, y / 434); g(k === 'mech' ? 'conc' : 'stone').add(new THREE.CylinderGeometry(r, r, Hh, 28, 1, true), new THREE.Matrix4().makeTranslation(p[0], Y(Hh / 2), p[1]), undefined, 2); boxes.push([p[0], Y(Hh / 2), p[1], r * .85, Hh / 2, r * .85, .4]); }
    // 외벽 멀리언
    if (n > 1) for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * Math.PI, p = pt(a, y, .75), q = pt(a, y + Hh, .75); bar(g('frame'), [p[0], Y(0), p[1]], [q[0], Y(Hh), q[1]], .06, undefined, 4); }
    if (n > 1) for (const hh of [.12, 1.05]) for (let i = 0; i < 72; i++) { const p = pt(i / 72 * 2 * Math.PI, y, .8), q = pt((i + 1) / 72 * 2 * Math.PI, y, .8); bar(g(hh > 1 ? 'steel' : 'frame'), [p[0], Y(hh), p[1]], [q[0], Y(hh), q[1]], hh > 1 ? .03 : .1, undefined, 4); }
    // 조명
    if (k !== 'sky' && n !== 101) for (let r = h + 3.2; ; r += k === 'office' ? 2.6 : 3.6) { let any = 0; const cnt = Math.floor(r * 2 * Math.PI / (k === 'office' ? 3 : 4)); for (let i = 0; i < cnt; i++) { const a = i / cnt * 2 * Math.PI, lim = radius(a, y) - 2; if (r * sq(a) > lim) continue; any = 1; const x = C[0] + Math.cos(a) * r * sq(a), zz = C[1] + Math.sin(a) * r * sq(a); if (k === 'office') g('light').box(x, Y(Hh - .02), zz, 1.2, .03, .3, ROT); else g('light').add(DISC, new THREE.Matrix4().makeTranslation(x, Y(Hh - .012), zz)); } if (!any) break; }
    for (let i = -3; i <= 3; i++) g('light').box(...at(L(i * h / 3.6, 0), Y(Hh - .02)), 1.6, .03, .18, ROT);
    function sq(a) { const q = a + ROT; return .86 / Math.max(Math.abs(Math.cos(q)), Math.abs(Math.sin(q)), .75); }
    const place = (step, f) => { for (let i = 0; ; i++) { const r = h * 1.25 + 3 + i * step; let any = 0; for (let j = 0, c = Math.floor(r * 2 * Math.PI / step); j < c; j++) { const a = j / c * 2 * Math.PI, rr = r * sq(a), lim = radius(a, y) - 2.4; if (rr > lim) continue; const x = C[0] + Math.cos(a) * rr, zz = C[1] + Math.sin(a) * rr; if (n < 107 && [0, 1, 2, 3, 4, 5, 6, 7].some(q => { const p = this.colPos(q, y); return Math.hypot(p[0] - x, p[1] - zz) < 3.2; })) continue; const loc = [(x - C[0]) * Math.cos(ROT) - (zz - C[1]) * Math.sin(ROT), (x - C[0]) * Math.sin(ROT) + (zz - C[1]) * Math.cos(ROT)]; if (Math.abs(loc[1]) < 2.6) continue; any = 1; f(x, zz, a, lim - rr, i, j); } if (!any) break; } };
    const F = { // 가구 (m 단위)
      plant: (x, z2) => { g('pot').add(new THREE.CylinderGeometry(.28, .2, .5, 14), new THREE.Matrix4().makeTranslation(x, Y(.25), z2)); for (let i = 0; i < 22; i++) { const a = R() * 6.28, t = R(), p = [x + Math.cos(a) * .42 * t, Y(.6 + R() * 1.1), z2 + Math.sin(a) * .42 * t]; g('plant').add(LEAF, new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 1.4 - .4, a, 0)), new THREE.Vector3(1, 1, 1))); } },
      sofa: (x, z2, r, m = 'fabric', w = 2.1) => { const q = (lx, ly, lz, a, b, c, mm) => { const p = off(x, z2, r, lx, lz); g(mm).box(p[0], Y(ly), p[1], a, b, c, r, undefined, 1); }; q(0, .22, 0, w, .24, .9, m); q(0, .42, .05, w - .3, .18, .78, m); q(0, .62, -.38, w, .6, .2, m); for (const e of [-1, 1]) q(e * (w / 2 - .08), .45, 0, .18, .42, .9, m); boxes.push([x, Y(.35), z2, w / 2, .35, .45, r]); },
      table: (x, z2, r, w, d, hh = .42, m = 'walnut') => { const p = [x, z2]; g(m).box(p[0], Y(hh), p[1], w, .05, d, r, undefined, .6); for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = off(x, z2, r, a * (w / 2 - .06), b * (d / 2 - .06)); g('frame').box(q[0], Y(hh / 2), q[1], .05, hh, .05, r); } if (hh > .6) boxes.push([x, Y(hh / 2), z2, w / 2, hh / 2, d / 2, r]); },
      chair: (x, z2, r, m = 'black') => { const q = (lx, ly, lz, a, b, c, mm) => { const p = off(x, z2, r, lx, lz); g(mm).box(p[0], Y(ly), p[1], a, b, c, r, undefined, 1); }; q(0, .47, 0, .48, .07, .46, m); q(0, .82, -.23, .44, .6, .05, m); q(0, .24, 0, .05, .42, .05, 'steel'); q(0, .04, 0, .5, .04, .06, 'steel'); q(0, .04, 0, .06, .04, .5, 'steel'); },
      desk: (x, z2, r) => { F.table(x, z2, r, 1.6, .8, .73, 'oak'); const p = off(x, z2, r, 0, -.2), q = off(x, z2, r, 0, -.17); g('black').box(p[0], Y(1.12), p[1], .62, .38, .03, r); g('screen').box(q[0], Y(1.12), q[1], .59, .34, .012, r); const s = off(x, z2, r, 0, -.24); g('steel').box(s[0], Y(.86), s[1], .06, .26, .04, r); const c = off(x, z2, r, 0, .72); F.chair(...c, r + Math.PI); const d = off(x, z2, r, 0, -.42); g('fabric').box(d[0], Y(1), d[1], 1.6, .55, .04, r); },
      bed: (x, z2, r) => { const q = (lx, ly, lz, a, b, c, mm) => { const p = off(x, z2, r, lx, lz); g(mm).box(p[0], Y(ly), p[1], a, b, c, r, undefined, .6); }; q(0, .2, 0, 2, .3, 2.1, 'walnut'); q(0, .46, 0, 1.95, .24, 2.05, 'linen'); q(0, .6, .45, 1.98, .08, 1.1, 'throw'); for (const e of [-.48, .48]) q(e, .66, -.75, .75, .16, .45, 'linen'); q(0, .8, -1.08, 2.6, 1.3, .1, 'walnut'); for (const e of [-1.3, 1.3]) { q(e, .28, -.8, .5, .5, .45, 'walnut'); q(e, .72, -.8, .2, .24, .2, 'light'); } boxes.push([x, Y(.35), z2, 1, .35, 1.1, r]); },
      wall: (x0, z0, x1, z1, m = 'panel') => { const l = Math.hypot(x1 - x0, z1 - z0), r = -Math.atan2(z1 - z0, x1 - x0), a = (x0 + x1) / 2, b = (z0 + z1) / 2; g(m).box(a, Y(Hh / 2), b, l, Hh, .16, r, undefined, .4); boxes.push([a, Y(Hh / 2), b, l / 2, Hh / 2, .08, r]); }
    };
    function off(x, z2, r, lx, lz) { return [x + lx * Math.cos(r) + lz * Math.sin(r), z2 - lx * Math.sin(r) + lz * Math.cos(r)]; }
    F.arm = (x, z2, r, m) => { const q = (lx, ly, lz, a, b, c, mm) => { const p = off(x, z2, r, lx, lz); g(mm).box(p[0], Y(ly), p[1], a, b, c, r, undefined, 1); }; q(0, .43, 0, .54, .12, .52, m); q(0, .7, -.25, .54, .5, .07, m); for (const e of [-.27, .27]) q(e, .58, -.05, .05, .24, .42, m); for (const e of [-.22, .22]) for (const f of [-.2, .2]) q(e, .19, f, .03, .38, .03, 'dark2'); };
    F.sprig = (x, z2, y0, s) => { for (let i = 0; i < 16; i++) { const a = R() * 6.28, t = R() * .5; g(i % 4 ? 'plant' : 'ceramic').add(LEAF, new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * t * .4 * s, Y(y0 + .25 * s + R() * .3 * s), z2 + Math.sin(a) * t * .4 * s), new THREE.Quaternion().setFromEuler(new THREE.Euler(t * 1.4, a, 0)), new THREE.Vector3(s * .6, s * .75, s))); } };
    const sign = (x, z2, r, yy, w, hh, t, sub, bg, fg) => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * hh / w); const q = c.getContext('2d'), H2 = c.height; q.fillStyle = bg; q.fillRect(0, 0, 1024, H2); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; let fs = H2 * (sub ? .5 : .66); q.font = `600 ${fs}px "Noto Sans KR",sans-serif`; const mw = q.measureText(t).width; if (mw > 940) q.font = `600 ${fs *= 940 / mw}px "Noto Sans KR",sans-serif`; q.fillText(t, 512, H2 * (sub ? .38 : .53)); if (sub) { q.font = `400 ${H2 * .19}px "Noto Sans KR",sans-serif`; q.fillText(sub, 512, H2 * .78); } const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, .05), new THREE.MeshStandardMaterial({ map: m, emissiveMap: m, emissive: 0xffffff, emissiveIntensity: .35, roughness: .6 })); o.position.set(x, yy, z2); o.rotation.y = r; o.userData.sg = 1; G.add(o); };
    if (n === 1) for (const s of [-1, 1]) sign(...L(s * (h - .3), 0), ROT + Math.PI / 2, Y(3.6), 3.4, .8, 'SIGNIEL · SEOUL SKY', '승강기 타는 곳  ELEVATOR', '#14181e', '#f0e2c0');
    const col = (x, z2, d) => n < 107 && [0, 1, 2, 3, 4, 5, 6, 7].some(q => { const p = this.colPos(q, y); return Math.hypot(p[0] - x, p[1] - z2) < d; }), done = n > 1 && dress(n, { g, F, L, Y, H: Hh, h, R0: a => radius(a, y), O: C, ROT, boxes, col, sign, off });
    const inward = a => -a - Math.PI / 2, outward = a => -a + Math.PI / 2;
    if (k === 'lobby') { place(7.5, (x, z2, a, d, i, j) => { if (d < 3) return j % 2 && F.plant(x, z2); if ((i + j) % 3 === 0) { F.sofa(x, z2, inward(a), 'fabric', 2.4); const t = off(x, z2, inward(a), 0, 1.2); F.table(...t, inward(a), 1.2, .6); } else if ((i + j) % 3 === 1) F.plant(x, z2); });
      for (const s of [-1, 1]) { const [x, zz] = L(0, s * (h + 3.2)); g('stone').box(x, Y(.55), zz, 7, 1.1, .8, ROT, undefined, .5); g('walnut').box(x, Y(1.12), zz, 7.2, .06, 1, ROT, undefined, .5); boxes.push([x, Y(.55), zz, 3.5, .55, .4, ROT]); }
      for (let i = 0; i < 90; i++) { const a = R() * 6.28, r = h + 4 + R() * 7; g('light').add(BULB, new THREE.Matrix4().makeTranslation(C[0] + Math.cos(a) * r, Y(4.2 + R() * 1.9), C[1] + Math.sin(a) * r)); } }
    if (k === 'office') place(3.6, (x, z2, a, d, i, j) => { if (d < 1) return; const q = Math.round((a + ROT) / (Math.PI / 2)) * Math.PI / 2; j % 11 === 0 ? F.plant(x, z2) : F.desk(x, z2, -q + ROT + (i % 2) * Math.PI); });
    if (k === 'podium') place(6.2, (x, z2, a, d, i, j) => { if (d < 2) return F.plant(x, z2); j % 3 === 0 ? F.sofa(x, z2, outward(a), 'fabric2') : j % 3 === 1 ? (F.table(x, z2, -a, 1.4, .8, .73), F.chair(...off(x, z2, -a, 0, .7), -a + Math.PI), F.chair(...off(x, z2, -a, 0, -.7), -a)) : F.plant(x, z2); });
    if (!done && (k === 'home' || k === 'rooms')) { // 방사형 세대/객실 + 코어 둘레 복도
      const c = k === 'home' ? 10 : 22, ri = a => (h + 2.1) * 1.18 * sq(a) / .86; for (let i = 0; i < c; i++) { const a = (i + .5) / c * 2 * Math.PI + ROT, a2 = a + 2 * Math.PI / c, am = a + Math.PI / c, p = pt(a, y, 1), r0 = ri(a); F.wall(C[0] + Math.cos(a) * r0, C[1] + Math.sin(a) * r0, p[0], p[1]);
        const w0 = [C[0] + Math.cos(a) * r0, C[1] + Math.sin(a) * r0], w1 = [C[0] + Math.cos(a2) * ri(a2), C[1] + Math.sin(a2) * ri(a2)], l = Math.hypot(w1[0] - w0[0], w1[1] - w0[1]), t0 = (l / 2 - .6) / l, t1 = (l / 2 + .6) / l, X = t => [lerp(w0[0], w1[0], t), lerp(w0[1], w1[1], t)]; F.wall(...w0, ...X(t0)); F.wall(...X(t1), ...w1); const dm = X(.5), dr = -Math.atan2(w1[1] - w0[1], w1[0] - w0[0]); g('walnut').box(dm[0], Y((Hh + 2.2) / 2), dm[1], 1.2, Hh - 2.2, .15, dr);
        const D = radius(am, y), P = r => [C[0] + Math.cos(am) * r, C[1] + Math.sin(am) * r]; if (k === 'rooms') { F.bed(...off(...P(D - 4.6), inward(am), 0, 0), am + Math.PI > 0 ? -am + Math.PI : 0); F.sofa(...P(D - 2), inward(am), 'fabric2', 1.6); } else { F.sofa(...P(D - 5.6), outward(am), 'fabric', 2.6); F.table(...P(D - 4), outward(am), 1.3, .7); F.plant(...P(D - 2)); const s = off(...P(D - 6), outward(am), 3.6, 0); F.table(...s, outward(am), 2.2, 1, .74); for (const e of [-.7, 0, .7]) { F.chair(...off(...s, outward(am), e, .75), outward(am) + Math.PI, 'fabric2'); F.chair(...off(...s, outward(am), e, -.75), outward(am), 'fabric2'); } const v = off(...P(D - 7.8), outward(am), 0, 0); g('black').box(v[0], Y(1.3), v[1], 1.9, 1.05, .06, outward(am)); } } }
    if (!done && k === 'hotel') { place(5.4, (x, z2, a, d, i, j) => { if (d < 1.2) return; (i + j) % 2 ? (F.table(x, z2, -a, 1, 1, .73), [0, 1, 2, 3].forEach(q => F.chair(...off(x, z2, -a + q * Math.PI / 2, 0, .82), -a + q * Math.PI / 2 + Math.PI, 'fabric2')), g('light').add(BULB, new THREE.Matrix4().makeTranslation(x, Y(2.1), z2))) : j % 4 === 0 ? F.plant(x, z2) : F.sofa(x, z2, outward(a), 'fabric'); }); for (const s of [-1, 1]) { const [x, zz] = L(0, s * (h + 2.2)); g('stone').box(x, Y(.55), zz, 6, 1.1, .7, ROT, undefined, .5); boxes.push([x, Y(.55), zz, 3, .55, .35, ROT]); } }
    if (k === 'mech') { place(6.5, (x, z2, a, d, i, j) => { if (d < 1.5) return; const w = 2 + R() * 1.6; g('machine').box(x, Y(1.1), z2, w, 2.2, 1.6, -a); boxes.push([x, Y(1.1), z2, w / 2, 1.1, .8, -a]); bar(g('pipe'), [x, Y(2.2), z2], [x, Y(Hh), z2], .16, undefined, 10); });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 48; i++) { const p = pt(i / 48 * 6.2832, y, 4 + r), q = pt((i + 1) / 48 * 6.2832, y, 4 + r); bar(g(r ? 'pipe' : 'red'), [p[0], Y(Hh - .5), p[1]], [q[0], Y(Hh - .5), q[1]], .14 - r * .03, undefined, 8); }
      if ((n >= 39 && n < 43) || (n >= 72 && n < 76)) this.steelNear(g('red'), y, Hh, h); }
    if (k === 'sky') { for (let i = 0; i < 64; i++) { const a = i / 64 * 6.2832, p = pt(a, y, 1.4), q = pt(a + .098, y, 1.4); bar(g('led'), [p[0], Y(.07), p[1]], [q[0], Y(.07), q[1]], .025, undefined, 4); }
      if (n === 118) for (const s of [0, 1]) { const a = SEAM[0] + Math.PI / 2 + s * Math.PI; for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) { const p = pt(a + i * .085, y, 2.3 + j * 1.45); g('glassfloor').box(p[0], Y(.045), p[1], 1.36, .03, 1.36, -a + Math.PI / 2, undefined, 1); g('led').box(p[0], Y(.03), p[1], 1.44, .03, 1.44, -a + Math.PI / 2); } }
      if (n === 122 || n === 123) place(3.4, (x, z2, a, d, i, j) => { F.table(x, z2, -a, .8, .8, .74, 'walnut'); F.chair(...off(x, z2, -a, 0, .75), -a + Math.PI, 'fabric2'); F.chair(...off(x, z2, -a, 0, -.75), -a, 'fabric2'); g('light').add(BULB, new THREE.Matrix4().makeTranslation(x, Y(2.2), z2)); });
      else for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + .3, p = pt(a, y, 1.9); g('steel').add(new THREE.CylinderGeometry(.05, .07, 1.15, 10), new THREE.Matrix4().makeTranslation(p[0], Y(.57), p[1])); g('steel').box(p[0], Y(1.28), p[1], .2, .22, .42, -a + Math.PI / 2); }
      for (let i = 0; i < 160; i++) { const a = R() * 6.28, r = h + 1 + R() * (radius(a, y) - h - 3); g('led').add(STAR, new THREE.Matrix4().makeTranslation(C[0] + Math.cos(a) * r, Y(Hh - .02), C[1] + Math.sin(a) * r)); } }
    for (const m in B) { const o = mesh(B[m], A[m], m !== 'light' && m !== 'led' && m !== 'ceil'); G.add(o); }
    // 실내 조명 (개수 제한)
    // 1층은 거리에서 바로 이어지므로 조명 개수를 바꾸지 않는다. 개수가 바뀌면 화면의 모든 셰이더를 새로 만들어 크게 끊긴다
    if (n > 1) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + ROT + .4, r = Math.min(h * 1.3 + 4, radius(a, y) - 3), p = new THREE.PointLight(k === 'office' || k === 'mech' ? 0xf4f8ff : 0xffdcae, k === 'sky' ? 14 : 46, 34, 1.7); p.position.set(C[0] + Math.cos(a) * r, Y(Hh - .7), C[1] + Math.sin(a) * r); G.add(p); } if (n > 1) { const pl = new THREE.PointLight(0xffe6c4, 10, 14, 1.8); pl.position.set(C[0], Y(Hh - .6), C[1]); G.add(pl); }
    this.scene.add(G); const ring = []; for (let i = 0; i <= 96; i++) ring.push(pt(i / 96 * 2 * Math.PI, y, 1.0));
    return { y: n === 1 ? y + .16 : y + .02, H: Hh, boxes, ring, spawn: L(h * .55, 0), look: ROT };
  }
  steelNear(G, y, H, h) { for (let k = 0; k < 8; k++) { const p = this.colPos(k, y), L = Math.hypot(p[0] - C[0], p[1] - C[1]), i = [C[0] + (p[0] - C[0]) * h * 1.2 / L, C[1] + (p[1] - C[1]) * h * 1.2 / L]; bar(G, [i[0], y + H - .3, i[1]], [p[0], y + .3, p[1]], .3); bar(G, [i[0], y + H - .3, i[1]], [p[0], y + H - .3, p[1]], .3); } }
  makeMats() {
    const S = o => new THREE.MeshStandardMaterial(o), E = (c, i) => S({ color: 0x000000, emissive: c, emissiveIntensity: i });
    return { ...moreMats(S, E, tex), marble: S({ map: tex('marble.jpg'), roughness: .12, metalness: .05 }), stone: S({ map: tex('marble.jpg'), color: 0xc9b89c, roughness: .25 }), wood: S({ map: tex('wood.jpg'), color: 0xe8c9a4, roughness: .42 }), walnut: S({ map: tex('wood.jpg'), color: 0xa88468, roughness: .5 }), oak: S({ map: tex('wood.jpg'), color: 0xffe9cf, roughness: .5 }),
      carpet: S({ color: 0x5c6066, normalMap: tex('fabric_n.jpg', false, 4), roughness: 1 }), carpet2: S({ color: 0x7d6a58, normalMap: tex('fabric_n.jpg', false, 4), roughness: 1 }), conc: S({ map: tex('concrete.jpg'), roughness: .9 }), dark: S({ color: 0x1a1d22, roughness: .18, metalness: .2 }), ceil: S({ color: 0xe6e4df, roughness: .95 }), panel: S({ color: 0xd8d2c6, roughness: .7 }),
      steel: S({ color: 0xb8bcc0, roughness: .28, metalness: .95 }), frame: S({ color: 0x55585c, roughness: .4, metalness: .8 }), gap: S({ color: 0x111111 }), black: S({ color: 0x17181a, roughness: .5 }), fabric: S({ color: 0x8a8378, normalMap: tex('fabric_n.jpg', false, 3), roughness: .95 }), fabric2: S({ color: 0x4d5052, normalMap: tex('fabric_n.jpg', false, 3), roughness: .95 }),
      linen: S({ color: 0xf2efe8, roughness: .95 }), throw: S({ color: 0x6d5a4a, roughness: 1 }), pot: S({ color: 0x35373a, roughness: .6 }), plant: S({ color: 0x3f6b34, roughness: .7, side: 2 }), machine: S({ color: 0x8d9aa0, roughness: .55, metalness: .4 }), pipe: S({ color: 0xa7adb2, roughness: .35, metalness: .8 }), red: S({ color: 0xb8331f, roughness: .5, metalness: .3 }),
      light: E(0xfff0d8, 3.2), led: E(0x9fd8ff, 2), screen: E(0x7fb0e0, .9), glassfloor: new THREE.MeshPhysicalMaterial({ color: 0xbfe0ea, transparent: true, opacity: .22, roughness: .04 }) };
  }
}
const DISC = new THREE.CylinderGeometry(.16, .16, .03, 14), BULB = new THREE.SphereGeometry(.09, 10, 8), STAR = new THREE.SphereGeometry(.018, 5, 4), LEAF = new THREE.PlaneGeometry(.16, .6);
export const TC = C, LROT = ROT;

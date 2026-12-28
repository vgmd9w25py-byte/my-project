import * as THREE from 'three';
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 모든 재질이 공유하는 값: 밤(0~1), 시간
export const U = { uNight: { value: 0 }, uTime: { value: 0 }, uWinter: { value: 0 } };

const loader = new THREE.TextureLoader();
export const texJobs = [];
export function tex(name, srgb = true, rep = 1) {
  let done; texJobs.push(new Promise(r => done = r));
  const t = loader.load('tex/' + name, done, undefined, done);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.setScalar(rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 여러 조각을 한 메시로 합치는 빌더
// 숫자를 4바이트로 쌓는 늘어나는 배열. 보통 배열보다 메모리를 절반 넘게 덜 쓴다 (휴대폰에서 중요)
class Buf {
  constructor(T, n = 96) { this.a = new T(n); this.length = 0; }
  need(n) { if (n > this.a.length) { const b = new this.a.constructor(Math.max(n, this.a.length * 1.6 | 0)); b.set(this.a.subarray(0, this.length)); this.a = b; } }
  push(...v) { const l = this.length; if (l + v.length > this.a.length) this.need(l + v.length); for (let k = 0; k < v.length; k++) this.a[l + k] = v[k]; return this.length = l + v.length; }
  splice(s, d, ...v) { if (s < 0) s += this.length; if (d !== v.length) throw new Error('Buf.splice: 길이가 같아야 합니다'); this.a.set(v, s); }
  *[Symbol.iterator]() { for (let k = 0; k < this.length; k++) yield this.a[k]; }
}
const _nm = new THREE.Matrix3();
export class Geo {
  constructor(extra = {}) { this.p = new Buf(Float32Array); this.n = new Buf(Float32Array); this.uv = new Buf(Float32Array); this.i = new Buf(Uint32Array); this.extra = extra; this.ek = Object.keys(extra); this.x = {}; for (const k in extra) this.x[k] = new Buf(Float32Array); }
  get count() { return this.p.length / 3; }
  vert(p, n, uv, ex) {
    const P = this.p, N = this.n, T = this.uv, l = P.length, u = T.length; if (l + 3 > P.a.length) P.need(l + 3); if (l + 3 > N.a.length) N.need(l + 3); if (u + 2 > T.a.length) T.need(u + 2);
    let a = P.a; a[l] = p[0]; a[l + 1] = p[1]; a[l + 2] = p[2]; a = N.a; a[l] = n[0]; a[l + 1] = n[1]; a[l + 2] = n[2]; T.a[u] = uv[0]; T.a[u + 1] = uv[1]; P.length = N.length = l + 3; T.length = u + 2;
    for (const k of this.ek) this.ext(k, ex[k]);
  }
  ext(k, v) { const X = this.x[k], l = X.length, m = v.length; if (l + m > X.a.length) X.need(l + m); for (let q = 0; q < m; q++) X.a[l + q] = v[q]; X.length = l + m; }
  quad(a, b, c, d, n, uvs, ex) {
    const o = this.count; const u = uvs || [[0, 0], [1, 0], [1, 1], [0, 1]];
    [a, b, c, d].forEach((p, k) => this.vert(p, n, u[k], ex)); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // THREE 지오메트리를 행렬로 옮겨 추가
  add(g, m, ex, uvScale) {
    const o = this.count, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, n = P.count, e = m.elements, q = _nm.getNormalMatrix(m).elements, s = uvScale || 1;
    this.p.need(this.p.length + n * 3); this.n.need(this.n.length + n * 3); this.uv.need(this.uv.length + n * 2); const A = this.p.a, B = this.n.a, C = this.uv.a; let l = this.p.length, u = this.uv.length;
    for (let k = 0; k < n; k++, l += 3, u += 2) {
      let x = P.getX(k), y = P.getY(k), z = P.getZ(k); A[l] = e[0] * x + e[4] * y + e[8] * z + e[12]; A[l + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; A[l + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      x = N.getX(k); y = N.getY(k); z = N.getZ(k); const a = q[0] * x + q[3] * y + q[6] * z, b = q[1] * x + q[4] * y + q[7] * z, c = q[2] * x + q[5] * y + q[8] * z, h = Math.sqrt(a * a + b * b + c * c) || 1; B[l] = a / h; B[l + 1] = b / h; B[l + 2] = c / h;
      if (T) { C[u] = T.getX(k) * s; C[u + 1] = T.getY(k) * s; } else C[u] = C[u + 1] = 0; for (const w of this.ek) this.ext(w, ex[w]);
    }
    this.p.length = this.n.length = l; this.uv.length = u; const I = g.index, ni = I ? I.count : n; this.i.need(this.i.length + ni); const J = this.i.a; let w = this.i.length; for (let k = 0; k < ni; k++) J[w++] = o + (I ? I.getX(k) : k); this.i.length = w;
    return this;
  }
  box(cx, cy, cz, sx, sy, sz, ry = 0, ex, uvM = 1) {       // uv = 미터
    const c = Math.cos(ry), s = Math.sin(ry), R = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c], D = (x, y, z) => [x * c + z * s, y, -x * s + z * c];
    const x = sx / 2, y = sy / 2, z = sz / 2, f = (a, b, c2, d, n, w, h) => this.quad(R(...a), R(...b), R(...c2), R(...d), D(...n), [[0, 0], [w * uvM, 0], [w * uvM, h * uvM], [0, h * uvM]], ex);
    f([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [0, 0, 1], sx, sy); f([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z], [0, 0, -1], sx, sy);
    f([x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z], [1, 0, 0], sz, sy); f([-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z], [-1, 0, 0], sz, sy);
    f([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z], [0, 1, 0], sx, sz); f([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [0, -1, 0], sx, sz);
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), n = this.count, B = (a, k) => new THREE.BufferAttribute(a, k); g.userData.own = 1;
    // 같은 조각을 두 번 만드는 곳이 있어 원본은 처음 만든 배열을 가리키게 둔다
    const t = b => { const a = b.a.length === b.length ? b.a : b.a.slice(0, b.length); b.a = a; return a; };
    g.setAttribute('position', B(t(this.p), 3)); g.setAttribute('normal', B(t(this.n), 3)); g.setAttribute('uv', B(t(this.uv), 2)); for (const k in this.extra) g.setAttribute(k, B(t(this.x[k]), this.extra[k]));
    const I = t(this.i); g.setIndex(B(n > 65535 ? I : new Uint16Array(I), 1)); g.computeBoundingSphere(); return g;
  }
}
// 두 점을 잇는 막대
const _u = new THREE.Vector3(0, 1, 0), unitCyl = {};
export function bar(geo, a, b, r, ex, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); if (l < 1e-4) return;
  const q = new THREE.Quaternion().setFromUnitVectors(_u, d.divideScalar(l)), g = unitCyl[seg] ||= new THREE.CylinderGeometry(1, 1, 1, seg, 1, true);
  geo.add(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new THREE.Vector3(r, l, r)), ex);
}
export const mesh = (geo, mat, sh = true) => { const m = new THREE.Mesh(geo.build ? geo.build() : geo, mat); m.castShadow = sh; m.receiveShadow = true; return m; };
// 판재 외벽 무늬: 줄눈과 판마다 조금씩 다른 톤 (n×n 장)
export function panelTex(n, base, joint, v = 5, jw = 3, sub = 0) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), s = 512 / n, R = rng(n * 31 + base[0]);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const d = (R() - .5) * 2 * v; g.fillStyle = `rgb(${base.map(q => Math.round(q + d)).join()})`; g.fillRect(i * s, j * s, s + 1, s + 1); }
  for (let k = 0; k < 5000; k++) { g.fillStyle = R() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.045)'; const q = 1 + R() * 3; g.fillRect(R() * 512, R() * 512, q, q); } for (let k = 0; k < 60; k++) { g.fillStyle = 'rgba(70,60,50,.028)'; const q = 4 + R() * 16; g.fillRect(R() * 512, R() * 512, q, 60 + R() * 200); }
  if (sub) { g.strokeStyle = 'rgba(60,64,66,.22)'; g.lineWidth = 1.5; for (let k = 0; k <= n * sub; k++) { g.beginPath(); g.moveTo(k * s / sub, 0); g.lineTo(k * s / sub, 512); g.moveTo(0, k * s / sub); g.lineTo(512, k * s / sub); g.stroke(); } }
  g.strokeStyle = joint; g.lineWidth = jw; for (let k = 0; k <= n; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, 512); g.moveTo(0, k * s); g.lineTo(512, k * s); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

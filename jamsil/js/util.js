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
export class Geo {
  constructor(extra = {}) { this.p = []; this.n = []; this.uv = []; this.i = []; this.extra = extra; this.x = {}; for (const k in extra) this.x[k] = []; }
  get count() { return this.p.length / 3; }
  vert(p, n, uv, ex) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.uv.push(uv[0], uv[1]); for (const k in this.extra) this.x[k].push(...ex[k]); }
  quad(a, b, c, d, n, uvs, ex) {
    const o = this.count; const u = uvs || [[0, 0], [1, 0], [1, 1], [0, 1]];
    [a, b, c, d].forEach((p, k) => this.vert(p, n, u[k], ex)); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // THREE 지오메트리를 행렬로 옮겨 추가
  add(g, m, ex, uvScale) {
    const o = this.count, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.uv.push(T ? T.getX(k) * (uvScale || 1) : 0, T ? T.getY(k) * (uvScale || 1) : 0);
      for (const q in this.extra) this.x[q].push(...ex[q]);
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(o + g.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(o + k);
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
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    for (const k in this.extra) g.setAttribute(k, new THREE.Float32BufferAttribute(this.x[k], this.extra[k]));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g;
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

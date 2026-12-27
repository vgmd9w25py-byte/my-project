import * as THREE from 'three';
// 맵 전체에 걸친 큰 메시를 타일로 쪼개 화면 밖·먼 곳은 그리지 않게 한다
export function splitMesh(m, tile, lod) {
  const g = m.geometry, P = g.attributes.position, ix = g.index, T = new Map(), n = ix ? ix.count : P.count, at = k => ix ? ix.getX(k) : k;
  for (let k = 0; k < n; k += 3) { const a = at(k), key = Math.floor(P.getX(a) / tile) * 4096 + Math.floor(P.getZ(a) / tile); let l = T.get(key); if (!l) T.set(key, l = []); l.push(a, at(k + 1), at(k + 2)); }
  const out = [];
  for (const l of T.values()) {
    const re = new Map(), src = [], idx = new Uint32Array(l.length); l.forEach((v, k) => { let q = re.get(v); if (q === undefined) { re.set(v, q = src.length); src.push(v); } idx[k] = q; });
    const o = new THREE.BufferGeometry(); for (const [name, A] of Object.entries(g.attributes)) { const s = A.itemSize, d = new A.array.constructor(src.length * s); src.forEach((v, k) => { for (let c = 0; c < s; c++) d[k * s + c] = A.array[v * s + c]; }); o.setAttribute(name, new THREE.BufferAttribute(d, s, A.normalized)); }
    o.setIndex(new THREE.BufferAttribute(src.length > 65535 ? idx : new Uint16Array(idx), 1)); o.computeBoundingSphere();
    const q = new THREE.Mesh(o, m.material); q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; if (lod) q.userData.lod = lod; out.push(q);
  }
  m.parent.add(...out); m.removeFromParent(); g.dispose(); return out;
}
export function optimize(scene) {
  const big = []; for (const m of scene.children) if (m.isMesh && !m.isInstancedMesh && m.userData.tile) big.push(m);
  big.forEach(m => splitMesh(m, m.userData.tile, m.userData.lod));
  for (const m of scene.children) if (m.isMesh && !m.isInstancedMesh && !m.position.lengthSq() && !m.rotation.x && !m.rotation.y && !m.rotation.z && m.scale.x === 1) { m.updateMatrix(); m.matrixAutoUpdate = false; }
}
// 실제 프레임 시간을 보고 화질 단계를 정한다. 한 번 버벅인 단계로는 다시 올리지 않는다
export class Governor {
  constructor() { this.k = 1; this.cap = 1; this.n = this.sum = 0; this.good = 0; }
  frame(ms) { if (ms > 250) return false; this.sum += ms; if (++this.n < 40) return false; const a = this.sum / this.n; this.n = this.sum = 0;
    if (a > 21 && this.k > .7) { this.cap = this.k * .97; this.k = Math.max(.7, this.k * (a > 34 ? .74 : .87)); this.good = 0; return true; }
    if (a < 17.4 && this.k < 1 && ++this.good > 12) { this.good = 0; const t = Math.min(1, this.k * 1.1); if (t < this.cap) { this.k = t; return true; } } return false; }
}

import * as THREE from 'three';
import { Geo, bar, mesh, hash } from './util.js';
import { hgt } from './ground.js';
import { model, Mt } from './cars.js';
// 주택가 골목: 전봇대와 전선, 길가 주차 차량. 도로 선형은 지도 그대로, 전봇대와 차의 자리는 추정
export function buildAlley(scene, roads, bld, inBld) {
  const pole = new Geo({ color: 3 }), wire = new Geo(), conc = { color: [.50, .49, .46] }, st = { color: [.33, .34, .35] }, gray = { color: [.55, .57, .58] }, cars = [], cols = [], seen = new Set();
  const homes = (x, z) => { let n = 0; for (const b of bld.chunks.get(Math.floor(x / 52) + ',' + Math.floor(z / 52)) || []) if (b.st === 1 || b.st === 2) n++; return n; };
  roads.forEach((r, ri) => {
    if (r[5] !== 5 || r[6] || r[4] > 8.5) return; const p = r[8], s = [0]; for (let k = 3; k < p.length; k += 3) s.push(s.at(-1) + Math.hypot(p[k] - p[k - 3], p[k + 2] - p[k - 1])); const L = s.at(-1); if (L < 22) return;
    const side = hash(ri * 3.1) < .5 ? 1 : -1, at = (d, o) => { let k = 1; while (k < s.length - 1 && s[k] < d) k++; const t = (d - s[k - 1]) / (s[k] - s[k - 1] || 1), i = 3 * k, dx = (p[i] - p[i - 3]) / (s[k] - s[k - 1] || 1), dz = (p[i + 2] - p[i - 1]) / (s[k] - s[k - 1] || 1); return [p[i - 3] + (p[i] - p[i - 3]) * t - dz * o, p[i - 1] + (p[i + 2] - p[i - 1]) * t + dx * o, dx, dz]; };
    let prev = null; const n = Math.max(1, Math.round((L - 10) / 32));
    for (let k = 0; k <= n; k++) { const [x, z, dx, dz] = at(5 + (L - 10) * k / n, side * (r[4] / 2 + .45)); const gk = Math.round(x / 9) * 4096 + Math.round(z / 9); if (homes(x, z) < 4 || inBld(x, z) || seen.has(gk) || seen.has(gk + 1) || seen.has(gk - 1) || seen.has(gk + 4096) || seen.has(gk - 4096)) { prev = null; continue; }
      seen.add(gk); const y = hgt(x, z), H = 10.2, a = Math.atan2(dx, dz), px = -dz, pz = dx; bar(pole, [x, y - .3, z], [x, y + H, z], .16, conc, 8); pole.box(x, y + H - .5, z, 1.9, .09, .09, Math.atan2(-pz, px), st); for (const o of [-.85, 0, .85]) bar(pole, [x + px * o, y + H - .46, z + pz * o], [x + px * o, y + H - .2, z + pz * o], .05, { color: [.72, .70, .66] }, 6);
      if (hash(ri * 7 + k) < .3) for (const o of [-.48, .48]) bar(pole, [x + px * o, y + H - 2.6, z + pz * o], [x + px * o, y + H - 1.5, z + pz * o], .3, gray, 10); pole.box(x + dx * .2, y + 4.6, z + dz * .2, .4, .55, .25, a, gray); for (let q = 0; q < 6; q++) pole.box(x, y + .75 + q * .22, z, .345, .1, .345, a, { color: q % 2 ? [.75, .58, .04] : [.05, .05, .05] });
      const now = [[-.85, H - .2, .012, .5], [0, H - .2, .012, .5], [.85, H - .2, .012, .5], [.2, 6.6, .035, .65], [.16, 6.25, .03, .8], [-.18, 6.0, .022, .7], [.2, 5.7, .028, 1]].map(([o, h, w, sag]) => [x + px * o, y + h, z + pz * o, w, sag]);
      if (prev) now.forEach((q, j) => { const e = prev[j], m = 5; for (let i = 0; i < m; i++) { const g = t => [e[0] + (q[0] - e[0]) * t, e[1] + (q[1] - e[1]) * t - q[4] * 4 * t * (1 - t), e[2] + (q[2] - e[2]) * t]; bar(wire, g(i / m), g((i + 1) / m), q[3], undefined, 3); } }); prev = now; cols.push([x, y + 2, z, .17, 2.3, .17, 0]);
    }
    for (let d = 11; d < L - 11; d += 6.2) { if (hash(ri * 13.7 + d) > .30) continue; const [x, z, dx, dz] = at(d, -side * (r[4] / 2 + .15)), t = [[0, 0], [2.4, .95], [2.4, -.95], [-2.4, .95], [-2.4, -.95]]; if (homes(x, z) < 3 || t.some(([u, v]) => inBld(x + dx * u - dz * v, z + dz * u + dx * v))) continue; cars.push([x, hgt(x, z) + .02, z, Math.atan2(dx, dz) + (hash(d + ri) < .5 ? Math.PI : 0), hash(ri + d * 3) < .5 ? 'sedan' : 'suv', PC[Math.floor(hash(ri * 5 + d * 7) * PC.length)]]); }
  });
  const pm = mesh(pole, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 })), wm = mesh(wire, new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: .7 }), false); pm.userData = { tile: 200, lod: 330 }; wm.userData = { tile: 200, lod: 260 }; scene.add(pm, wm); return { cars, cols };
}
const PC = [0xf2f3f4, 0xf2f3f4, 0xe9eaeb, 0x15171a, 0x15171a, 0x6e7378, 0xa9adb1, 0x1c2c4a, 0x5b1218, 0x7d8a92];
// 주차 차량은 가까운 것만 인스턴스로 그린다. 먼 차는 차체와 유리만
export class Parked {
  constructor(scene, cars, phys) {
    this.cars = cars; this.phys = phys; this.at = null; this.cl = []; this.T = {}; const N = this.N = 34;
    for (const t of ['sedan', 'suv']) { const m = model(t), L = []; for (const [k, g] of m.parts) { const M = k === 'paint' ? new THREE.MeshPhysicalMaterial({ roughness: .34, metalness: .35, clearcoat: 1, clearcoatRoughness: .05 }) : Mt[k]; const I = new THREE.InstancedMesh(g, M, N); I.castShadow = k === 'paint'; I.userData.far = k === 'paint' || k === 'glass' || k === 'black'; I.userData.paint = k === 'paint'; L.push(I); } const w = m.wheel.map((g, i) => { const I = new THREE.InstancedMesh(g, i ? Mt.rim : Mt.tire, N * 4); return I; }); [...L, ...w].forEach(I => { I.frustumCulled = false; I.receiveShadow = true; I.count = 0; scene.add(I); }); this.T[t] = { L, w, m }; }
  }
  update(P, hide) {
    const v = !hide; if (v !== this.v) { this.v = v; for (const t of Object.values(this.T)) [...t.L, ...t.w].forEach(I => I.visible = v); } if (hide || this.at && Math.hypot(P.x - this.at[0], P.z - this.at[1]) < 9) return; this.at = [P.x, P.z];
    const near = []; for (const c of this.cars) { const d = Math.hypot(c[0] - P.x, c[2] - P.z); if (d < 170) near.push([d, c]); } near.sort((a, b) => a[0] - b[0]); this.cl.forEach(c => this.phys.w.removeCollider(c, false)); this.cl = [];
    const m = _m, q = _q, o = _o; for (const [t, { L, w, m: md }] of Object.entries(this.T)) { const l = near.filter(e => e[1][4] === t).slice(0, this.N), nf = l.filter(e => e[0] < 48).length; l.forEach(([d, c], i) => { q.setFromAxisAngle(Y, c[3]); m.compose(_p.set(c[0], c[1], c[2]), q, o); for (const I of L) { I.setMatrixAt(i, m); if (I.userData.paint) I.setColorAt(i, _c.set(c[5])); } let k = 0; for (const sz of [-1, 1]) for (const sx of [-1, 1]) { _p.set(sx * (md.T.W / 2 - .11), md.T.r, sz * md.T.wb).applyQuaternion(q); _p.x += c[0]; _p.y += c[1]; _p.z += c[2]; m.compose(_p, q, o); w.forEach(I => I.setMatrixAt(i * 4 + k, m)); k++; } if (d < 40) this.cl.push(this.phys.box([c[0], c[1] + .7, c[2], md.T.W / 2, .7, md.T.L / 2, c[3]])); });
      for (const I of L) { I.count = I.userData.far ? l.length : nf; I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; } w.forEach((I, i) => { I.count = (i ? nf : Math.min(l.length, nf + 8)) * 4; I.instanceMatrix.needsUpdate = true; }); }
  }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _o = new THREE.Vector3(1, 1, 1), _c = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);

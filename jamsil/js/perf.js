import * as THREE from 'three';
// 맵 전체에 걸친 큰 메시를 타일로 쪼개 화면 밖·먼 곳은 그리지 않게 한다
export function splitMesh(m, tile, lod) {
  const g = m.geometry, P = g.attributes.position, ix = g.index, T = new Map(), n = ix ? ix.count : P.count, at = k => ix ? ix.getX(k) : k;
  for (let k = 0; k < n; k += 3) { const a = at(k), key = Math.floor(P.getX(a) / tile) * 4096 + Math.floor(P.getZ(a) / tile); let l = T.get(key); if (!l) T.set(key, l = []); l.push(a, at(k + 1), at(k + 2)); }
  const out = [];
  for (const l of T.values()) {
    const re = new Map(), src = [], idx = new Uint32Array(l.length); l.forEach((v, k) => { let q = re.get(v); if (q === undefined) { re.set(v, q = src.length); src.push(v); } idx[k] = q; });
    const o = new THREE.BufferGeometry(); o.userData.own = 1; for (const [name, A] of Object.entries(g.attributes)) { const s = A.itemSize, d = new A.array.constructor(src.length * s); src.forEach((v, k) => { for (let c = 0; c < s; c++) d[k * s + c] = A.array[v * s + c]; }); o.setAttribute(name, new THREE.BufferAttribute(d, s, A.normalized)); }
    o.setIndex(new THREE.BufferAttribute(src.length > 65535 ? idx : new Uint16Array(idx), 1)); o.computeBoundingSphere();
    const q = new THREE.Mesh(o, m.material); q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; if (lod) q.userData.lod = lod; out.push(q);
  }
  m.parent.add(...out); m.removeFromParent(); g.dispose(); return out;
}
// 역에서 먼 작은 조각은 재질별로 큰 칸에 합친다. 멀리 보이는 동네를 조각마다 따로 그리지 않아 그리기 호출이 줄고, 메모리는 늘지 않는다
export function mergeFar(scene, near = 700, cell = 900, max = 2500, lodMin = 0) {
  const Z = new Map(); let nIn = 0, nOut = 0;
  for (const m of scene.children) {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.children.length || m.name || !m.visible || Array.isArray(m.material) || m.material.transparent || m.position.lengthSq() || m.rotation.x || m.rotation.y || m.rotation.z || m.scale.x !== 1 || Object.keys(m.userData).some(k => k !== 'lod' && k !== 'tile') || Object.hasOwn(m, 'onBeforeRender') || (m.userData.lod || 1e9) < lodMin) continue;
    const g = m.geometry, P = g.attributes.position, n = g.index ? g.index.count : P.count; if (n > max * 3 || g.groups.length || g.morphAttributes.position || Object.values(g.attributes).some(A => A.isInterleavedBufferAttribute) || g.drawRange.count !== Infinity) continue; if (!g.boundingSphere) g.computeBoundingSphere();
    const c = g.boundingSphere.center, r = g.boundingSphere.radius; if (r > cell * .6 || Math.hypot(c.x, c.z) - r < near) continue;
    const k = [m.material.uuid, m.castShadow, m.receiveShadow, m.renderOrder, m.userData.lod || 0, Math.floor(c.x / cell), Math.floor(c.z / cell), Object.entries(g.attributes).map(([q, A]) => q + A.itemSize + A.array.constructor.name + A.normalized).sort()].join(); let l = Z.get(k); if (!l) Z.set(k, l = []); l.push(m);
  }
  for (const l of Z.values()) { if (l.length < 2) continue; nIn += l.length; nOut++;
    const g = new THREE.BufferGeometry(); g.userData.own = 1; const nv = l.reduce((s, m) => s + m.geometry.attributes.position.count, 0), ni = l.reduce((s, m) => s + (m.geometry.index || m.geometry.attributes.position).count, 0);
    for (const [name, A] of Object.entries(l[0].geometry.attributes)) { const d = new A.array.constructor(nv * A.itemSize); let o = 0; for (const m of l) { const B = m.geometry.attributes[name]; d.set(B.array.subarray(0, B.count * B.itemSize), o); o += B.count * B.itemSize; } g.setAttribute(name, new THREE.BufferAttribute(d, A.itemSize, A.normalized)); }
    const ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, v = 0; for (const m of l) { const I = m.geometry.index, c = m.geometry.attributes.position.count, n = I ? I.count : c; for (let k = 0; k < n; k++) ix[o + k] = v + (I ? I.getX(k) : k); o += n; v += c; m.removeFromParent(); m.geometry.dispose(); }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); const q = new THREE.Mesh(g, l[0].material); q.castShadow = l[0].castShadow; q.receiveShadow = l[0].receiveShadow; q.renderOrder = l[0].renderOrder; if (l[0].userData.lod) q.userData.lod = l[0].userData.lod; scene.add(q); }
  return [nIn, nOut];
}
export function optimize(scene) {
  const big = []; for (const m of scene.children) if (m.isMesh && !m.isInstancedMesh && m.userData.tile) big.push(m);
  big.forEach(m => splitMesh(m, m.userData.tile, m.userData.lod));
  scene.userData.merged = mergeFar(scene); scene.userData.merged2 = mergeFar(scene, -1e9, 320, 400, 650);   // 가까운 곳도 아주 작은 조각은 320m 칸으로 묶는다
  for (const m of scene.children) if (m.isMesh && !m.isInstancedMesh && !m.position.lengthSq() && !m.rotation.x && !m.rotation.y && !m.rotation.z && m.scale.x === 1) { m.updateMatrix(); m.matrixAutoUpdate = false; }
}
// 그래픽카드에 올라간 모형과 그림은 본체 메모리에서 지운다. half 면 그림을 절반 크기로 줄인다 (휴대폰)
const drop = function () { this.array = new this.array.constructor(0); };
// 휴대폰에서는 법선과 색을 짧은 정수로 바꿔 모형 자료를 3분의 1 줄인다
const pack = (g, k, T, max) => { const A = g.attributes[k]; if (!A || A.itemSize !== 3 || !(A.array instanceof Float32Array)) return; const a = A.array, n = A.count, o = new T(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const v = a[3 * i + c]; if (v > 1.001) return; o[4 * i + c] = Math.round(v * max); if (c === 2) o[4 * i + 3] = max; } g.setAttribute(k, new THREE.BufferAttribute(o, 4, true)); };
export function freeGeometry(scene, small) { scene.traverse(o => { const g = o.geometry; if (!g?.userData.own || g.userData.freed) return; g.userData.freed = 1; if (!g.boundingSphere) g.computeBoundingSphere(); if (small && !o.isInstancedMesh) { pack(g, 'normal', Int8Array, 127); if (!o.material.transparent) pack(g, 'color', Uint16Array, 65535); } for (const A of [...Object.values(g.attributes), g.index]) if (A && A.array.length > 60) A.onUpload(drop); }); }
const seen = new WeakSet();
export function slimTextures(scene, half) {
  const by = new Map(); scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) for (const k in m) { const t = m[k]; if (t?.isTexture && t.source && !t.isRenderTargetTexture && !t.isDataTexture && !t.isCubeTexture) { let s = by.get(t.source); if (!s) by.set(t.source, s = new Set()); s.add(t); } } });
  for (const [src, ts] of by) { const c = src.data; if (seen.has(src) || !c?.width || !(c instanceof HTMLCanvasElement || half && c instanceof HTMLImageElement)) continue; seen.add(src); let q = c;
    if (half && Math.max(c.width, c.height) >= 512) { q = document.createElement('canvas'); q.width = Math.max(1, c.width >> 1); q.height = Math.max(1, c.height >> 1); const g = q.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, q.width, q.height); if (c.getContext) c.width = c.height = 0; src.data = q; for (const t of ts) t.dispose(); src.needsUpdate = true; for (const t of ts) t.needsUpdate = true; }
    if (ts.size === 1) for (const t of ts) { const u = t.onUpdate; t.onUpdate = x => { u?.(x); q.width = q.height = 0; }; } }
}
// 실제 프레임 시간을 보고 화질 단계를 정한다. 한 번 버벅인 단계로는 다시 올리지 않는다
export class Governor {
  constructor() { this.k = 1; this.cap = 1; this.n = this.sum = 0; this.good = 0; }
  frame(ms) { if (ms > 250) return false; this.sum += ms; if (++this.n < 40) return false; const a = this.sum / this.n; this.n = this.sum = 0;
    if (a > 20.5 && this.k > .42) { this.cap = this.k * .97; this.k = Math.max(.42, this.k * (a > 34 ? .7 : .85)); this.good = 0; return true; }
    if (a < 17.4 && this.k < 1 && ++this.good > 12) { this.good = 0; const t = Math.min(1, this.k * 1.1); if (t < this.cap) { this.k = t; return true; } } return false; }
}
// 곧 보일 모형과 그림을 조금씩 미리 그래픽카드에 올린다. 처음 보이는 순간에 한꺼번에 올리느라 끊기는 것을 막는다
const MAPS = ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap', 'metalnessMap', 'aoMap'];
export class Prefetch {
  constructor(r, scene) { this.r = r; this.L = []; scene.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && !o.isSkinnedMesh && o.geometry?.attributes.position && !Object.hasOwn(o, 'onBeforeRender')) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); o.updateWorldMatrix(true, false); const c = g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld); this.L.push([o, c.x, c.z, g.boundingSphere.radius, o.userData.lod || 1e9]); } });
    this.rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }); this.sc = new THREE.Scene(); this.sc.matrixWorldAutoUpdate = false; this.sc.overrideMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthTest: false, depthWrite: false }); this.cam = new THREE.OrthographicCamera(); this.cam.layers.enableAll(); this.tx = new Set(); this.q = []; this.n = 0; }
  step(p, R = 330, budget = 24000, tmax = 1) {
    if (!this.q.length && (this.n++ % 30 === 0 || budget > 1e6)) { const near = []; this.L = this.L.filter(e => { const d = Math.hypot(e[1] - p.x, e[2] - p.z) - e[3]; if (d < Math.min(R, e[4] + 60)) { near.push([d, e[0]]); return false; } return true; }); near.sort((a, b) => a[0] - b[0]); this.q = near.map(e => e[1]); }
    if (!this.q.length) return false; const r = this.r, old = r.getRenderTarget(), pick = []; let v = 0, t = 0;
    while (this.q.length && v < budget && t < tmax) { const o = this.q[0]; let w = 0; for (const m of [].concat(o.material)) for (const k of MAPS) { const x = m[k]; if (x && x.image && x.version > 0 && !x.isRenderTargetTexture && !this.tx.has(x)) { if (t >= tmax) { w = 1; break; } this.tx.add(x); r.initTexture(x); t++; } } if (w) break; this.q.shift(); pick.push(o); v += o.geometry.attributes.position.count; }
    if (pick.length) { const st = pick.map(o => [o.visible, o.frustumCulled, o.children]); pick.forEach(o => { o.visible = true; o.frustumCulled = false; o.children = []; }); this.sc.children = pick; r.setRenderTarget(this.rt); r.render(this.sc, this.cam); r.setRenderTarget(old); this.sc.children = []; pick.forEach((o, i) => { [o.visible, o.frustumCulled, o.children] = st[i]; }); } return true;
  }
}

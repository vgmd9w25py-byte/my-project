import * as THREE from 'three';
import { tex, Geo, rng, U, clamp } from './util.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// 0 느티/플라타너스 1 은행 2 벚나무(만개) 3 소나무
const SP = [{ leaf: 'plane', h: 11, tr: .20, start: .30, w: 3.9, n: 190, s: 2.0, tint: 0xd4dcb8 }, { leaf: 'ginkgo', h: 11.5, tr: .17, start: .24, w: 2.7, n: 170, s: 1.7, tint: 0xe4e8c0 }, { leaf: 'cherry', h: 7.2, tr: .20, start: .30, w: 4.2, n: 200, s: 1.75, tint: 0xffffff }, { leaf: 'pine', h: 11.5, tr: .19, start: .62, w: 3.1, n: 170, s: 1.35, tint: 0xc8d4b8 }];
function species(o, seed) {
  const R = rng(seed), wood = new Geo(), twig = new Geo(), leaf = new Geo(), tips = [], up = new THREE.Vector3(0, 1, 0);
  const limb = (a, d, len, r0, r1, depth) => {
    const n = depth === 2 ? 2 : 4, G = depth === 2 ? twig : wood; let p = a.clone(), dir = d.clone(), prev = null; for (let k = 0; k <= n; k++) {
      const r = r0 + (r1 - r0) * k / n, ax = new THREE.Vector3(1, 0, .2).cross(dir).normalize(), bx = dir.clone().cross(ax), ring = []; const S = depth === 2 ? 3 : depth ? 5 : 8;
      for (let j = 0; j <= S; j++) { const t = j / S * 6.2832, nn = ax.clone().multiplyScalar(Math.cos(t)).addScaledVector(bx, Math.sin(t)), v = p.clone().addScaledVector(nn, r); ring.push(G.count); G.vert(v.toArray(), nn.toArray(), [j / S * (depth ? 1 : 2), k / n * len * .5]); }
      if (prev) for (let j = 0; j < S; j++) G.i.push(prev[j], ring[j], prev[j + 1], prev[j + 1], ring[j], ring[j + 1]); prev = ring;
      if (k < n) { p = p.clone().addScaledVector(dir, len / n); dir.add(new THREE.Vector3(R() - .5, (R() - .3) * .5, R() - .5).multiplyScalar(depth ? .35 : .08)).normalize(); if (depth === 1) { tips.push(p.clone()); if (o.leaf !== 'pine') for (let q = 0; q < 3; q++) limb(p, dir.clone().add(new THREE.Vector3(R() - .5, R() * .7 - .05, R() - .5).multiplyScalar(1.9)).normalize(), len * (.24 + R() * .3), .016, .005, 2); } }
    } return p;
  };
  const pine = o.leaf === 'pine', trunkTop = o.h * (pine ? .92 : o.leaf === 'ginkgo' ? .9 : .5); limb(new THREE.Vector3(0, -.3, 0), up.clone(), trunkTop, o.tr, o.tr * .35, 0);
  const nb = pine || o.leaf === 'ginkgo' ? 16 : 11; for (let k = 0; k < nb; k++) { const y = o.h * (o.start + (trunkTop / o.h - o.start) * (k / nb)), a = k * 2.4 + R(), t = k / nb, L = o.w * (pine ? (1 - t * .55) : o.leaf === 'ginkgo' ? 1 - t * .8 : .9 + R() * .3), rise = pine ? .12 : o.leaf === 'ginkgo' ? .7 : .35 + t * 1.1; limb(new THREE.Vector3(0, y, 0), new THREE.Vector3(Math.cos(a), rise, Math.sin(a)).normalize(), L, o.tr * .42, .02, 1); }
  const c = new THREE.Vector3(0, o.h * (o.start + 1) / 2, 0); for (let k = 0; k < o.n; k++) {
    const t = tips[(R() * tips.length) | 0], j = pine ? .5 : 1.0, p = t.clone().add(new THREE.Vector3(R() - .5, R() * .8 - .25, R() - .5).multiplyScalar(2 * j)), e = new THREE.Euler((R() - .5) * 1.6 - (pine ? .9 : 0), R() * 6.28, (R() - .5) * 1.6), s = o.s * (.7 + R() * .6);
    const n = p.clone().sub(c).normalize().add(new THREE.Vector3(0, .35, 0)).normalize().toArray(), q = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(v => new THREE.Vector3(v[0] * s, v[1] * s, 0).applyEuler(e).add(p).toArray()); leaf.quad(...q, n);
  }
  return { wood: wood.build(), twig: twig.build(), leaf: leaf.build() };
}
export class Forest {
  constructor(scene, renderer, rows) {
    this.scene = scene; this.near = []; this.rows = rows; this.cells = new Map(); const bark = new THREE.MeshStandardMaterial({ map: tex('bark.jpg'), color: 0xc9bfb2, normalMap: tex('bark_n.jpg', false), roughness: .95 }); this.bark = bark;
    this.maps = {}; for (const n of ['plane', 'ginkgo', 'cherry', 'pine', 'zelkova']) { const m = this.maps[n] = tex(`leaf_${n}.png`); m.wrapS = m.wrapT = THREE.ClampToEdgeWrapping; }
    this.sp = SP.map((o, i) => {
      const g = species(o, i * 91 + 7), map = this.maps[o.leaf];
      const lm = new THREE.MeshStandardMaterial({ map, color: o.tint, side: THREE.DoubleSide, alphaTest: .42, roughness: .8, alphaToCoverage: true });
      lm.onBeforeCompile = s => { Object.assign(s.uniforms, U);        // 바람, 잎 뒤에서 비치는 빛, 양면 법선 유지
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `vec3 transformed=position;vec4 ip=instanceMatrix*vec4(position,1.);float wv=sin(uTime*1.7+ip.x*.35+ip.z*.3+position.y)*.05+sin(uTime*4.1+ip.x*2.+position.x*3.)*.018;transformed.xz+=wv*(position.y*.12);`);
        s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS>0
          reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*.10*(.4+pow(max(dot(-directionalLights[0].direction,normalize(vViewPosition))*-1.,0.),3.));
          #endif`); };
      return { o, g, lm };
    });
    const by = SP.map(() => []); rows.forEach((r, i) => { by[r[0]].push(r); const k = Math.floor(r[1] / 60) + ',' + Math.floor(r[3] / 60); (this.cells.get(k) || this.cells.set(k, []).get(k)).push(r); }); this.by = by;
    this.renderer = renderer;
  }
  // 계절: 종마다 [잎 텍스처, 색] 또는 null(앙상한 가지)
  setSeason(k) {
    const T = { winter: [null, null, null, ['pine', [.36, .35, .33]]], blossom: [['plane', [1.0, 1.15, .62]], ['ginkgo', [1.0, 1.15, .6]], ['cherry', [1, 1, 1]], ['pine', [.78, .83, .72]]], summer: [['plane', [.72, .80, .58]], ['ginkgo', [.78, .84, .6]], ['zelkova', [.72, .80, .56]], ['pine', [.78, .83, .72]]], autumn: [['plane', [1.7, .92, .42]], ['ginkgo', [2.0, 1.35, .28]], ['zelkova', [1.9, .72, .36]], ['pine', [.78, .83, .72]]] }[k];
    this.bare = T.map(t => !t); this.sp.forEach((s, i) => { const t = T[i]; if (t) { s.lm.map = this.maps[t[0]]; s.lm.color.setRGB(...t[1]); const D = this.near[i]?.[1].customDepthMaterial; if (D) D.map = s.lm.map; } if (this.near[i]) { this.near[i][1].visible = !!t; this.near[i][2].visible = !t; } if (s.im) { s.im.alphaTest = t ? .38 : .16; s.im.needsUpdate = true; } });
    if (this.sp[0].rt) this.bake(); U.uWinter.value = k === 'winter' ? 1 : k === 'autumn' ? .35 : 0;
  }
  init(maxNear) {                                     // 텍스처가 준비된 뒤 원경용 임포스터를 굽는다
    const TILE = 420 * 2; this.max = maxNear;
    this.sp.forEach((s, i) => {
      const w = s.o.w + 1.8, h = s.o.h + 1.6, rt = s.rt = new THREE.WebGLRenderTarget(512, 512, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.NoColorSpace });
      const G = new Geo(); for (const t of [0, Math.PI / 2]) { const c = Math.cos(t), z = Math.sin(t); G.quad([-w * c, 0, -w * z], [w * c, 0, w * z], [w * c, h, w * z], [-w * c, h, -w * z], [0, .8, .6]); } const g = G.build();
      const im = s.im = new THREE.MeshStandardMaterial({ map: rt.texture, side: 2, alphaTest: .38, roughness: .9, alphaToCoverage: true }); im.onBeforeCompile = q => { Object.assign(q.uniforms, this.uN); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uC;uniform float uR;').replace('#include <project_vertex>', 'vec4 iw=instanceMatrix*vec4(0.,0.,0.,1.);if(distance(iw.xyz,uC)<uR)transformed*=0.;\n#include <project_vertex>'); q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', 'vec4 sm=texture2D(map,vMapUv);sm.rgb/=max(sm.a,.03);diffuseColor*=sm;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(0.,.85,0.,0.)).xyz+normalize(vViewPosition)*.5);vec3 nonPerturbedNormal=normal;'); };
      const T = new Map(); this.by[i].forEach(r => { const k = Math.floor(r[1] / TILE) + ',' + Math.floor(r[3] / TILE); (T.get(k) || T.set(k, []).get(k)).push(r); }); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
      for (const l of T.values()) { const I = new THREE.InstancedMesh(g, im, l.length); l.forEach((r, k) => I.setMatrixAt(k, m.compose(new THREE.Vector3(r[1], r[2], r[3]), q.setFromAxisAngle(Y, r[1] * 7.1), new THREE.Vector3(r[4], r[4], r[4])))); I.computeBoundingSphere(); I.receiveShadow = true; this.scene.add(I); }
      const W = new THREE.InstancedMesh(s.g.wood, this.bark, maxNear), Lf = new THREE.InstancedMesh(s.g.leaf, s.lm, maxNear), Tw = new THREE.InstancedMesh(s.g.twig, this.bark, maxNear); for (const n of [W, Lf, Tw]) { n.castShadow = n.receiveShadow = true; n.frustumCulled = false; n.count = 0; this.scene.add(n); } Lf.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: s.lm.map, alphaTest: .42, side: 2 }); Tw.castShadow = false; this.near.push([W, Lf, Tw]);
    });
    this.bake();
  }
  bake() {
    const cam = new THREE.OrthographicCamera(-1, 1, 1, 0, .1, 60), sc = new THREE.Scene(), cc = new THREE.Color(), old = this.renderer.getRenderTarget(), oc = this.renderer.getClearColor(new THREE.Color()).clone(), oa = this.renderer.getClearAlpha(), tm = this.renderer.toneMapping;
    this.sp.forEach((s, i) => {
      const w = s.o.w + 1.8, h = s.o.h + 1.6; cam.left = -w; cam.right = w; cam.top = h; cam.bottom = 0; cam.updateProjectionMatrix(); cam.position.set(0, 0, 30); cam.lookAt(0, 0, 0);
      const rt = s.rt, bare = this.bare?.[i], a = new THREE.Mesh(s.g.wood, new THREE.MeshBasicMaterial({ map: this.bark.map })), b = new THREE.Mesh(s.g.leaf, new THREE.MeshBasicMaterial({ map: s.lm.map, color: s.lm.color, side: 2, alphaTest: .4 }));
      const shade = m => m.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvS=.45+.55*smoothstep(-1.,1.,normal.y+normal.z*.5);`); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <opaque_fragment>', 'outgoingLight*=vS;\n#include <opaque_fragment>'); }; shade(b.material); shade(a.material);
      if (s.im) { s.im.color.setScalar(bare ? 1.25 : 1); s.im.alphaTest = bare ? .13 : .38; s.im.needsUpdate = true; } sc.clear(); sc.add(a, bare ? new THREE.Mesh(s.g.twig, a.material) : b); this.renderer.toneMapping = THREE.NoToneMapping; this.renderer.setRenderTarget(rt); this.renderer.setClearColor(cc.set(bare ? 0x4a4038 : s.lm.map === this.maps.cherry ? 0xb98d98 : 0x39421f), 0); this.renderer.clear(); this.renderer.render(sc, cam);
    });
    this.renderer.setRenderTarget(old); this.renderer.setClearColor(oc, oa); this.renderer.toneMapping = tm;
  }
  uN = { uC: { value: new THREE.Vector3(1e6, 0, 0) }, uR: { value: 90 } };
  update(p, R) {
    if (this.lp && this.lp.distanceTo(p) < 9 && this.lr === R) return; this.lp = p.clone(); this.lr = R; const L = SP.map(() => []), a = Math.floor(p.x / 60), b = Math.floor(p.z / 60), n = Math.ceil(R / 60);
    for (let i = a - n; i <= a + n; i++) for (let j = b - n; j <= b + n; j++) for (const r of this.cells.get(i + ',' + j) || []) { const d = Math.hypot(r[1] - p.x, r[3] - p.z, r[2] - p.y); if (d < R) L[r[0]].push([d, r]); }
    let lim = R; L.forEach(l => { l.sort((x, y) => x[0] - y[0]); if (l.length > this.max) lim = Math.min(lim, l[this.max][0]); });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    L.forEach((l, i) => { if (!this.near[i]) return; l = l.filter(x => x[0] < lim); const N = this.near[i]; l.forEach(([, r], k) => { m.compose(new THREE.Vector3(r[1], r[2], r[3]), q.setFromAxisAngle(Y, r[1] * 7.1), new THREE.Vector3(r[4], r[4], r[4])); for (const x of N) x.setMatrixAt(k, m); }); for (const x of N) { x.count = l.length; x.instanceMatrix.needsUpdate = true; } });
    this.uN.uC.value.copy(p); this.uN.uR.value = lim;
  }
}

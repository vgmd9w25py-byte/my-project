import * as THREE from 'three';
import { tex, U, Geo, mesh, clamp } from './util.js';
import { wellGLSL } from './subway.js';

export let M, H;                                     // 메타, 높이격자
export function setMap(meta, h) { M = meta; H = new Float32Array(meta.nx * meta.nz); h.forEach((r, j) => r.forEach((v, i) => H[j * meta.nx + i] = v / 100)); }
export function hgt(x, z) {
  let u = clamp((x - M.x0) / M.cell, 0, M.nx - 1.001), v = clamp((z - M.z0) / M.cell, 0, M.nz - 1.001); const i = u | 0, j = v | 0; u -= i; v -= j; const o = j * M.nx + i;
  return (H[o] * (1 - u) + H[o + 1] * u) * (1 - v) + (H[o + M.nx] * (1 - u) + H[o + M.nx + 1] * u) * v;
}

// 반복이 보이지 않게 월드 좌표로 두 스케일을 섞고 큰 얼룩을 더한 지면 재질
export function groundMat(name, scale, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex(name + '.jpg'), normalMap: tex(name + '_n.jpg', false), roughness: o.rough ?? .92, metalness: 0, color: o.color ?? 0xffffff, normalScale: new THREE.Vector2(o.ns ?? 1, o.ns ?? 1) });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;\nvMapUv=vW*${scale.toFixed(4)};vNormalMapUv=vMapUv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vW;uniform float uWinter;float gh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <map_fragment>', `${wellGLSL}vec3 t1=texture2D(map,vMapUv).rgb,t2=texture2D(map,vMapUv*.231+.37).rgb;
        float mac=gn(vW*.021)*.6+gn(vW*.13)*.4;diffuseColor.rgb*=mix(t1,t2,.38)*(.72+.56*mac);${o.frag || ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;${o.roughFrag || ''}`);
  };
  m.customProgramCacheKey = () => name + scale + (o.key || ''); return m;
}
export const mats = {};
export function buildGround(scene, d) {
  Object.assign(mats, {
    road: groundMat('asphalt', .22, { rough: .9, ns: .7, frag: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.6)*vec3(4.7,4.35,4.12);', roughFrag: 'roughnessFactor*=.86+.14*gn(vW*.3);' }),
    walk: groundMat('paver', .25, { ns: .9, frag: 'diffuseColor.rgb*=vec3(1.55,1.5,1.42);' }), pave: groundMat('concrete', .12, { color: 0xffffff, ns: .6, key: 'v', frag: 'vec2 tq=vW/vec2(.9,.45);tq.x+=.5*mod(floor(tq.y),2.);vec2 ti=floor(tq),jf=abs(fract(tq)-.5)*vec2(.9,.45);float jw=fwidth(vW.x)+fwidth(vW.y),jv=1.-smoothstep(.05,.35,jw);float jn=max(smoothstep(.4465-jw,.449,jf.x),smoothstep(.2215-jw,.224,jf.y))*jv;float tn=fract(sin(dot(ti,vec2(12.9898,78.233)))*43758.5);diffuseColor.rgb*=vec3(1.08,1.04,.98)*mix(1.,.86+.24*tn,1.-smoothstep(.3,1.2,jw))*mix(1.,.93,step(.86,tn))*(1.-.42*jn);' }), path: groundMat('asphalt', .3, { key: 'r', ns: .5, frag: 'diffuseColor.rgb*=vec3(4.4,1.75,1.25);' }),
    grass: groundMat('grass', .3, { ns: .8, color: 0xffffff, frag: 'diffuseColor.rgb*=mix(mix(vec3(1.45,1.75,.95),vec3(2.1,2.0,1.15),gn(vW*.05+7.)),mix(vec3(2.5,1.62,1.25),vec3(2.0,1.25,.95),gn(vW*.09+3.)),uWinter);' }),
    pitch: groundMat('concrete', .1, { key: 'p', color: 0xb8623e, ns: .8 }), curb: new THREE.MeshStandardMaterial({ color: 0x9c9a94, roughness: .85 })
  });
  const LIFT = .13;
  // 옮기기 전 출입구 자리에 뚫려 있던 바닥을 메운다. [재질, x, z, 방향]
  for (const [kind, x, z, r] of [['walk', -133, -76, 2.479], ['walk', -146.93, -31.83, .006], ['walk', -127.98, 6.02, .538], ['pave', -187.74, 7.07, .599], ['pave', -229.15, -23.38, -1.897], ['pave', -275.88, -20.72, -1.277], ['pave', -294.69, -61.07, -.812], ['pave', -271.08, -98.23, 2.892], ['pave', -287.37, -140.92, -2.658], ['walk', -247.62, -179.37, -2.525]]) {
    const G = new Geo(), P = (u, w) => { const X = x + u * Math.cos(r) + w * Math.sin(r), Z = z - u * Math.sin(r) + w * Math.cos(r); return [X, hgt(X, Z) + (kind === 'walk' ? LIFT : LIFT * .85), Z]; }; G.quad(P(-1.92, 5.22), P(1.92, 5.22), P(1.92, -5.22), P(-1.92, -5.22), [0, 1, 0]); const m = new THREE.Mesh(G.build(), mats[kind]); m.receiveShadow = true; scene.add(m);
  }
  // 5번 출구 둘레: 잔디 사이 보도 (지도 자료에 빠져 있어 채움)
  { const x = -320.3, z = -61.1, r = Math.PI - 70 * Math.PI / 180, G = new Geo(), P = (u, w) => { const X = x + u * Math.cos(r) + w * Math.sin(r), Z = z - u * Math.sin(r) + w * Math.cos(r); return [X, hgt(X, Z) + LIFT + .015, Z]; }; for (let k = 0; k < 6; k++) { const a = -13 + k * 3.5, b = a + 3.5; G.quad(P(-4.6, b), P(4.6, b), P(4.6, a), P(-4.6, a), [0, 1, 0]); if (k < 2) G.quad(P(4.6, b), P(11, b), P(11, a), P(4.6, a), [0, 1, 0]); } const m = new THREE.Mesh(G.build(), mats.walk); m.receiveShadow = true; scene.add(m); }
  for (const [kind, tx, tz, v, idx] of d.surface) {
    const n = v.length / 2, p = new Float32Array(n * 3), up = kind === 'walk' ? LIFT : kind === 'grass' || kind === 'pave' || kind === 'pitch' || kind === 'path' ? LIFT * .85 : 0;
    for (let k = 0; k < n; k++) { const x = tx + v[2 * k] / 100, z = tz + v[2 * k + 1] / 100; p[3 * k] = x; p[3 * k + 1] = hgt(x, z) + up; p[3 * k + 2] = z; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    g.userData.own = 1; g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mats[kind]); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
    if (kind === 'road') {                            // 연석: 도로 경계의 수직면
      const e = new Map(), ids = new Map(), id = new Uint32Array(n); for (let k = 0; k < n; k++) { const q = v[2 * k] * 65536 + v[2 * k + 1]; let w = ids.get(q); if (w === undefined) ids.set(q, w = ids.size); id[k] = w; } const key = (a, b) => id[a] * 65536 + id[b];
      for (let k = 0; k < idx.length; k += 3) for (let q = 0; q < 3; q++) e.set(key(idx[k + q], idx[k + (q + 1) % 3]), [idx[k + q], idx[k + (q + 1) % 3]]);
      const G = new Geo(), C = M.cell * 100;
      for (const [k, [a, b]] of e) {
        if (e.has(key(b, a))) continue; const ax = v[2 * a], az = v[2 * a + 1], bx = v[2 * b], bz = v[2 * b + 1];
        if ((Math.abs(ax - bx) < 2 && ax % C === 0) || (Math.abs(az - bz) < 2 && az % C === 0)) continue;
        const A = [p[3 * a], p[3 * a + 1], p[3 * a + 2]], B = [p[3 * b], p[3 * b + 1], p[3 * b + 2]], l = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, nx = -(B[2] - A[2]) / l, nz = (B[0] - A[0]) / l, w = .16;
        const up3 = (P, o, h) => [P[0] - nx * o, P[1] + h, P[2] - nz * o];
        G.quad(up3(B, 0, -.05), up3(A, 0, -.05), up3(A, 0, LIFT + .012), up3(B, 0, LIFT + .012), [nx, 0, nz]); G.quad(up3(B, 0, LIFT + .012), up3(A, 0, LIFT + .012), up3(A, w, LIFT + .012), up3(B, w, LIFT + .012), [0, 1, 0]);
      }
      if (G.count) { mats.curb.side = THREE.DoubleSide; const c = mesh(G, mats.curb, false); c.userData.lod = 420; scene.add(c); }
    }
  }
  const mm = { white: 0xe4e4e0, yellow: 0xe0a21a };
  for (const k in mm) mm[k] = new THREE.MeshStandardMaterial({ color: mm[k], roughness: .7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  for (const [col, tx, tz, v, idx] of d.marks) {
    const n = v.length / 2, p = new Float32Array(n * 3), nn = new Float32Array(n * 3); for (let k = 0; k < n; k++) { const x = tx + v[2 * k] / 100, z = tz + v[2 * k + 1] / 100; p.set([x, hgt(x, z) + .022, z], 3 * k); nn[3 * k + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setIndex(new THREE.BufferAttribute(idx instanceof Uint16Array ? idx : new Uint16Array(idx), 1)); g.userData.own = 1; g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mm[col]); m.receiveShadow = true; m.userData.lod = 1100; scene.add(m);
  }
}
export function buildWater(scene, d, hi) {
  const wn = tex('water_n.jpg', false), out = [];
  d.water.forEach(([y, v, idx], k) => {
    const n = v.length / 2, p = new Float32Array(n * 3), q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set([v[2 * i] / 100, y, v[2 * i + 1] / 100], 3 * i); q[3 * i + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setIndex(idx); g.computeBoundingSphere();
    // 하늘 반사는 환경맵으로, 물결은 겹친 노멀맵 두 장으로
    const m = new THREE.MeshPhysicalMaterial({ color: k ? 0x1d3a35 : 0x21404a, roughness: .07, metalness: 0, ior: 1.333, envMapIntensity: .48, normalMap: wn });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW3;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW3=position;vNormalMapUv=position.xz*.05;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW3;uniform float uTime,uNight;')
        .replace('#include <normal_fragment_maps>', `vec2 w1=texture2D(normalMap,vW3.xz*.043+uTime*vec2(.006,.004)).xy,w2=texture2D(normalMap,vW3.xz*.011-uTime*vec2(.0022,.0031)).xy,w3=texture2D(normalMap,vW3.zx*.17+uTime*vec2(-.018,.013)).xy;
          float wd=length(cameraPosition-vW3);vec2 ww=((w1-.5)+(w2-.5)*1.1+(w3-.5)*.8)*mix(.2,.03,smoothstep(3.,130.,wd));
          normal=normalize((viewMatrix*vec4(normalize(vec3(ww.x,1.,ww.y)),0.)).xyz);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.07,.24,smoothstep(20.,500.,length(cameraPosition-vW3)));'); };
    const w = new THREE.Mesh(g, m); w.receiveShadow = true; scene.add(w); out.push(w);
  });
  return out;
}

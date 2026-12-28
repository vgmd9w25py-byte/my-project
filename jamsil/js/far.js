import * as THREE from 'three';
import { U, rng, clamp, smooth } from './util.js';
import { M } from './ground.js';
// 지도 밖 먼 서울: 높이 올라갔을 때만 보이는 한강, 시가지, 산. 강줄기와 산은 실제 위경도와 해발을 옮긴 것이다
const X = lo => (lo - 127.1025) * 88300, Z = la => (37.5126 - la) * 111000;
const RIV = [[127.235, 37.59], [127.18, 37.57], [127.12, 37.545], [127.10, 37.526], [127.07, 37.522], [127.04, 37.533], [127.02, 37.535], [127, 37.517], [126.97, 37.51], [126.94, 37.52], [126.9, 37.55], [126.85, 37.58], [126.79, 37.60]].map(([a, b]) => [X(a), Z(b)]);
const MT = [[127.181, 37.479, 480, 1900], [127.215, 37.46, 420, 2200], [127.08, 37.475, 290, 1000], [127.062, 37.471, 300, 900], [127.043, 37.42, 610, 2200], [126.964, 37.445, 630, 2300], [126.945, 37.437, 480, 1500], [127.101, 37.566, 300, 800], [127.095, 37.585, 330, 900], [126.988, 37.551, 255, 650], [126.98, 37.659, 830, 2900], [126.958, 37.635, 560, 1700], [127.015, 37.70, 730, 2500], [127.08, 37.699, 630, 1900], [127.096, 37.662, 500, 1300], [127.258, 37.511, 650, 2100], [127.262, 37.555, 680, 2300], [126.966, 37.594, 330, 900], [127.29, 37.44, 560, 3200], [127.0, 37.39, 520, 2600]].map(([a, b, h, s]) => [X(a), Z(b), h, s]);
const rd = (x, z) => { let d = 1e9; for (let k = 1; k < RIV.length; k++) { const [ax, az] = RIV[k - 1], [bx, bz] = RIV[k], ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1); d = Math.min(d, Math.hypot(ax + ex * t - x, az + ez * t - z)); } return d; };
const rn = (x, z) => { let s = 0, a = 1, f = 1 / 1500; for (let k = 0; k < 4; k++) { s += a * (1 - Math.abs(Math.sin(x * f + Math.sin(z * f * 1.3) * 1.7) * Math.cos(z * f * 1.1 + Math.sin(x * f * .7)))); a *= .5; f *= 2.1; } return s / 1.9; };
const mh = (x, z) => { let h = 0; for (const [a, b, H, s] of MT) { const q = ((x - a) ** 2 + (z - b) ** 2) / (s * s); if (q < 6) h = Math.max(h, H * Math.exp(-q * 1.15)); } return h < 14 ? 0 : (h - 14) * (.62 + .55 * rn(x, z)); };
export class Far {
  constructor(scene) { this.scene = scene; }
  build() {
    const g = this.g = new THREE.Group(), N = 190, R = 27000, p = new Float32Array((N + 1) ** 2 * 3), c = new Float32Array((N + 1) ** 2 * 3), ix = [], ease = t => Math.sign(t) * (Math.abs(t) * .35 + Math.abs(t) ** 2.2 * .65);
    for (let j = 0, o = 0; j <= N; j++) for (let i = 0; i <= N; i++, o++) { const x = ease(i / N * 2 - 1) * R, z = ease(j / N * 2 - 1) * R, h = mh(x, z), q = smooth(10, 70, h); p.set([x, h - 5, z], 3 * o); c.set([q, 0, 0], 3 * o); if (i < N && j < N) ix.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('mt', new THREE.BufferAttribute(c, 3)); G.setIndex(ix); G.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ roughness: .95 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { box: { value: new THREE.Vector4(M.x0 + 25, M.z0 + 25, M.x1 - 25, M.z1 - 25) }, rv: { value: RIV.map(q => new THREE.Vector2(...q)) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mt;varying vec3 vP;varying float vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vM=mt.x;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP;varying float vM;uniform vec4 box;uniform float uNight;uniform vec2 rv[${RIV.length}];float rk;float hh(vec2 q){q=fract(q*vec2(.1031,.103)+.17);q+=dot(q,q.yx+33.3);return fract((q.x+q.y)*q.y*17.);}`)
        .replace('#include <map_fragment>', `vec2 w=vP.xz;if(w.x>box.x&&w.x<box.z&&w.y>box.y&&w.y<box.w)discard;
        float d=1e9;for(int k=1;k<${RIV.length};k++){vec2 a=rv[k-1],e=rv[k]-a;float t=clamp(dot(w-a,e)/dot(e,e),0.,1.);d=min(d,distance(w,a+e*t));}rk=smoothstep(470.,440.,d);float bank=smoothstep(600.,560.,d);
        vec2 r=mat2(.94,.34,-.34,.94)*w;float px=max(length(fwidth(r)),.01);vec2 b1=r/vec2(210.,150.),id=floor(b1),f=fract(b1);float road=max(smoothstep(.06,.03,min(f.x,1.-f.x)),smoothstep(.08,.04,min(f.y,1.-f.y)));vec2 b2=r/26.;float roof=mix(hh(floor(b2)),.5,smoothstep(12.,60.,px)),big=hh(id);
        vec3 city=mix(vec3(.30,.295,.28),vec3(.58,.565,.54),roof*.75+big*.25);city=mix(city,vec3(.21,.215,.22),road*(1.-smoothstep(30.,120.,px)));city=mix(city,vec3(.20,.21,.14),step(.86,big)*.8);
        vec3 wood=mix(vec3(.17,.155,.105),vec3(.27,.235,.17),hh(floor(w/90.))*.5+.25);vec3 col=mix(city,wood,vM);col=mix(col,vec3(.30,.29,.19),bank*(1.-vM));col=mix(col,vec3(.13,.19,.22),rk);diffuseColor.rgb=col;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.18,rk);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.72,.42)*uNight*(1.-vM)*(1.-rk)*(road*.22+.05+.5*step(.9,roof));'); };
    const o = new THREE.Mesh(G, m); o.receiveShadow = false; g.add(o);
    // 지도 가장자리 너머의 아파트와 빌딩
    const n = 9000, R0 = rng(77), B = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshStandardMaterial({ roughness: .8 }), n), T = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), cl = new THREE.Color(); let k = 0, gx = 0, gz = 0, ga = 0, gh = 0, gn = 0;
    for (let t = 0; t < 60000 && k < n; t++) { if (gn <= 0) { const a = R0() * 6.283, d = 300 + R0() ** 1.7 * 8200; gx = (M.x0 + M.x1) / 2 + Math.cos(a) * (d + 2300); gz = (M.z0 + M.z1) / 2 + Math.sin(a) * (d + 1500); ga = R0() * .5 - .25 + (R0() < .5 ? 0 : 1.57); gh = R0() < .55 ? 38 + R0() * 60 : 10 + R0() * 14; gn = 6 + R0() * 14 | 0; } gn--; const x = gx + (R0() - .5) * 460, z = gz + (R0() - .5) * 460; if (x > M.x0 - 15 && x < M.x1 + 15 && z > M.z0 - 15 && z < M.z1 + 15 || rd(x, z) < 640 || mh(x, z) > 5) continue; const h = gh * (.8 + R0() * .4), wd = gh > 30 ? 40 + R0() * 40 : 14 + R0() * 16; B.setMatrixAt(k, T.compose(new THREE.Vector3(x, -5, z), q.setFromAxisAngle(up, ga), new THREE.Vector3(wd, h + 5, gh > 30 ? 13 : wd * .8))); const v = .26 + R0() * .26; B.setColorAt(k++, cl.setRGB(v, v * .985, v * .95)); }
    B.count = k; B.frustumCulled = false; g.add(B); this.scene.add(g);
  }
  // 높이 올라갔을 때만 만들고 보인다
  update(alt, cam, far) { const on = alt > 70; if (on && !this.g) this.build(); if (this.g) this.g.visible = on; const f = on ? 30000 : far; if (cam.far !== f) { cam.far = f; cam.updateProjectionMatrix(); } }
}

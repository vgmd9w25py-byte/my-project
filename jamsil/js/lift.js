import * as THREE from 'three';
import { Geo, mesh, tex, clamp, lerp, smooth } from './util.js';
// 실제로 오가는 승강기 한 대. 홀에서 부르면 오고, 문이 열리면 걸어 들어가 층을 고른다.
// 자리(site): {x,y,z,a,H,cur,yOf(n),lab(n),sky} — 문 한가운데 바닥이 원점, +w(그룹의 z)가 승강기 안쪽, a 는 그룹의 y축 회전
const HW = 1.1, D0 = .22, D1 = 2.2, OP = .75, DH = 2.3, CH = 2.55;
let A; const mats = () => { if (A) return A; const S = o => new THREE.MeshStandardMaterial(o);
  return A = { steel: S({ color: 0xc3c6c8, roughness: .32, metalness: .9 }), dark: S({ color: 0x26282b, roughness: .35, metalness: .6 }), wood: S({ map: tex('wood.jpg'), color: 0xb08c6c, roughness: .4 }), floor: S({ map: tex('marble.jpg'), color: 0xd9cdb9, roughness: .15 }), brass: S({ color: 0xc9a868, roughness: .25, metalness: .95 }), light: S({ color: 0, emissive: 0xfff1da, emissiveIntensity: 2.6 }), door: S({ color: 0xb9a27c, roughness: .3, metalness: .85 }) }; };
// 서울스카이 승강기 벽 화면: 올라간 높이에 맞춰 서울 풍경이 내려간다
const screenMat = () => new THREE.ShaderMaterial({ uniforms: { h: { value: 0 }, t: { value: 0 }, on: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float h,t,on;
  float r(float n){return fract(sin(n*127.1)*43758.5);}
  void main(){float y=v.y*1.5-.25+h*.9;vec3 c=mix(vec3(.96,.62,.38),vec3(.10,.22,.46),smoothstep(-.1,1.1,y));c=mix(c,vec3(.02,.04,.12),smoothstep(.9,1.7,y));
  for(float k=0.;k<3.;k++){float s=14.+k*13.,x=v.x*s+k*7.3,id=floor(x),f=fract(x),b=(.55-k*.13)*(.35+.65*r(id+k*31.))-h*(1.1-k*.12);float w=v.y*1.5-.25;if(w<b&&f>.06&&f<.94){vec2 g=vec2(f*4.,(w-b)*46.);float l=step(.62,r(floor(g.x)+id*9.+floor(g.y)*17.))*step(.25,fract(g.x))*step(.3,fract(g.y));c=mix(vec3(.05,.08,.14)+k*.05,vec3(1.,.8,.48),l*.85);}}
  float st=step(.9965,r(floor(v.x*160.)+floor((y)*110.)*57.));c+=st*smoothstep(.8,1.3,y);c*=.9+.1*sin(v.y*500.);gl_FragColor=vec4(mix(vec3(.05,.08,.13)+.10*smoothstep(.02,.0,abs(fract(v.y*3.-t*.12)-.5)),c,on),1.);
  #include <colorspace_fragment>
  }` });
export class Lift {
  constructor(scene, phys, cb) { this.scene = scene; this.phys = phys; this.cb = cb; this.site = null; this.cols = []; this.o = 0; this.want = 0; }
  build() {
    const M = mats(), g = this.g = new THREE.Group(), q = {}, G = m => q[m] ||= new Geo(), B = (m, u, y, w, su, sy, sw, k) => G(m).box(u, y, w, su, sy, sw, 0, undefined, k ?? 1), dm = (D0 + D1) / 2, dl = D1 - D0;
    B('floor', 0, -.03, dm, 2 * HW + .1, .1, dl, .5); B('dark', 0, .01, .1, 2 * OP, .03, .24); B('steel', 0, CH + .05, dm, 2 * HW + .1, .1, dl);
    for (const s of [-1, 1]) { B('wood', s * (HW + .04), CH / 2, dm, .08, CH, dl, .5); B('steel', s * (HW - .04), .92, dm, .035, .05, dl - .3); B('dark', s * HW, .06, dm, .05, .12, dl); B('steel', s * (OP + (HW - OP) / 2), CH / 2, D0 + .03, HW - OP, CH, .06); B('light', s * .72, CH - .01, dm, .07, .02, dl - .3);
      B('brass', s * (OP + .09), DH / 2 + .05, -.03, .18, DH + .1, .14); B('steel', s * (1.35 + OP + .18) / 2, DH / 2, .08, 1.35 - OP - .18, DH, .2); }
    B('wood', 0, CH / 2, D1 + .04, 2 * HW, CH, .08, .5); B('steel', 0, .92, D1 - .05, 1.9, .05, .035); B('steel', 0, (DH + CH) / 2, D0 + .03, 2 * OP, CH - DH, .06); B('brass', 0, DH + .14, -.03, 2 * OP + .36, .18, .14);
    // 층 단추판(안)과 호출 단추(밖)
    B('dark', HW - .02, 1.25, .62, .03, .62, .26); for (let i = 0; i < 12; i++) B('light', HW - .037, 1.02 + (i % 6) * .09, .57 + (i / 6 | 0) * .1, .008, .04, .04); B('dark', 1.12, 1.15, -.035, .13, .3, .03);
    for (const m in q) { const o = mesh(q[m], M[m], false); g.add(o); }
    this.lintel = mesh(new THREE.BoxGeometry(2.7, 1, .2), M.steel, false); this.lintel.position.z = .08; g.add(this.lintel);
    this.scr = screenMat(); const pl = (w, h) => new THREE.PlaneGeometry(w, h), S = new THREE.Group(), p = (geo, x, z, ry) => { const o = new THREE.Mesh(geo, this.scr); o.position.set(x, 1.72, z); o.rotation.y = ry; S.add(o); }; p(pl(2.1, 1.4), 0, D1 - .005, Math.PI); p(pl(1.35, 1.4), HW - .005, 1.42, -Math.PI / 2); p(pl(1.75, 1.4), -HW + .005, 1.2, Math.PI / 2); g.add(this.S = S);
    this.btn = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, .02, 18), new THREE.MeshStandardMaterial({ color: 0xd8d8d8, emissive: 0xffa030, emissiveIntensity: 0 })); this.btn.rotation.x = Math.PI / 2; this.btn.position.set(1.12, 1.17, -.055); g.add(this.btn);
    this.dr = [-1, 1].map(s => { const o = new THREE.Group(), x = new Geo(), y = new Geo(); x.box(0, DH / 2, .035, OP + .01, DH, .035); x.box(0, DH / 2, D0 - .06, OP + .01, DH, .035); y.box(-s * (OP / 2 - .008), DH / 2, .012, .016, DH, .02); o.add(mesh(x, M.door, false), mesh(y, M.dark, false)); o.userData.s = s; g.add(o); return o; });
    const c = this.c = document.createElement('canvas'); c.width = 256; c.height = 96; this.ct = new THREE.CanvasTexture(c); this.ct.colorSpace = THREE.SRGBColorSpace; const im = new THREE.MeshBasicMaterial({ map: this.ct }); for (const [z, y, r] of [[-.105, DH + .14, Math.PI], [D0 + .065, DH + .13, 0]]) { const o = new THREE.Mesh(pl(.44, .165), im); o.position.set(0, y, z); o.rotation.y = r; g.add(o); }
  }
  show(txt, dir) { const k = txt + dir; if (k === this.k) return; this.k = k; const g = this.c.getContext('2d'); g.fillStyle = '#07090c'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ffb347'; g.font = '700 68px "Roboto Mono",ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, dir ? 150 : 128, 52); if (dir) { g.beginPath(); const y = 48, s = -dir * 22; g.moveTo(44, y + s); g.lineTo(22, y - s * .7); g.lineTo(66, y - s * .7); g.fill(); } this.ct.needsUpdate = true; }
  loc(p) { const s = this.site, x = p.x - s.x, z = p.z - s.z, c = Math.cos(s.a), n = Math.sin(s.a); return [x * c - z * n, x * n + z * c, p.y - s.y]; }
  out(u, w, h = 0) { const s = this.site, c = Math.cos(s.a), n = Math.sin(s.a); return [s.x + u * c + w * n, s.y + h, s.z - u * n + w * c]; }
  // keep: 타고 있는 동안 층이 바뀔 때, 승강기 안의 같은 자리로 사람을 옮긴다
  place(site, keep) {
    if (!this.g) { this.build(); this.g.traverse(o => o.layers.enable(1)); } let q; if (keep && this.site) q = this.loc(keep); const a0 = this.site?.a ?? site.a; this.drop(); this.site = site; this.g.position.set(site.x, site.y, site.z); this.g.rotation.y = site.a; this.scene.add(this.g); this.S.visible = !!site.sky;
    const lh = Math.max(.05, site.H - DH); this.lintel.scale.y = lh; this.lintel.position.y = DH + lh / 2;
    for (const [u, w, h, su, sw, sh] of [[-HW - .12, 1.2, 1.4, .12, 1.25, 1.4], [HW + .12, 1.2, 1.4, .12, 1.25, 1.4], [0, D1 + .1, 1.4, 1.3, .1, 1.4], [-1.05, .1, 1.4, .3, .1, 1.4], [1.05, .1, 1.4, .3, .1, 1.4], [0, 1.2, 2.75, 1.3, 1.3, .1]]) this.cols.push(this.col(u, w, h, su, sw, sh));
    if (q) { const p = this.out(q[0], q[1], q[2]); keep.x = p[0]; keep.y = p[1]; keep.z = p[2]; return site.a - a0; }
    this.st = 'away'; this.o = this.want = 0; this.pick = null; this.asked = false; this.at = site.far ?? site.cur; this.show(site.lab(this.at), 0); this.pose(); return 0;
  }
  // 문이 열린 채 이 층에 와 있는 상태로 둔다
  ready() { this.st = 'here'; this.at = this.site.cur; this.want = this.o = 1; this.hold = 9; this.show(this.site.lab(this.at), 0); this.pose(); }
  col(u, w, h, su, sw, sh) { const p = this.out(u, w, h); return this.phys.box([p[0], p[1], p[2], su, sh, sw, this.site.a]); }
  drop() { for (const c of this.cols) this.phys.w.removeCollider(c, false); this.cols = []; if (this.dc) { this.phys.w.removeCollider(this.dc, false); this.dc = null; } if (this.g) this.scene.remove(this.g); this.site = null; }
  pose() { const e = smooth(0, 1, this.o); for (const d of this.dr) d.position.x = d.userData.s * (OP / 2 + e * (OP - .06)); const shut = this.o < .55; if (shut && !this.dc) this.dc = this.col(0, .1, 1.2, .8, .1, 1.2); else if (!shut && this.dc) { this.phys.w.removeCollider(this.dc, false); this.dc = null; } }
  get busy() { return this.st === 'ride'; }
  // 지금 할 수 있는 일: 'call' 부르기, 'wait' 오는 중, 'pick' 층 고르기
  can(p) { if (!this.site) return ''; const [u, w, h] = this.loc(p); if (Math.abs(h - 1) > 1.6) return ''; if (this.inside(p)) return this.st === 'here' && this.pick === null ? 'pick' : ''; if (Math.abs(u) < 2.2 && w < .1 && w > -3) return this.st === 'coming' ? 'wait' : this.o < .5 && !this.want ? 'call' : ''; return ''; }
  inside(p) { if (!this.site) return false; const [u, w, h] = this.loc(p); return Math.abs(u) < HW + .1 && w > .3 && w < D1 + .1 && Math.abs(h - 1) < 1.6; }
  call() { if (!this.site) return; if (this.st === 'here') { this.want = 1; this.hold = 9; return; } if (this.st !== 'away') return; this.st = 'coming'; this.t = 0; this.from = this.at; this.to = this.site.cur; this.T = clamp(2.2 + Math.abs(this.site.yOf(this.to) - this.site.yOf(this.from)) / 70, 2.5, 6.5); }
  go(n) { if (this.st !== 'here' || !this.site) return; if (n === this.site.cur) { this.want = 1; this.hold = 9; return; } this.pick = n; this.want = 0; }
  update(dt, S) {
    if (!this.site) return; const inn = this.inside(S.pos); this.btn.material.emissiveIntensity = this.st === 'coming' ? 3 : 0;
    const o = this.o; this.o = clamp(o + (this.want ? 1 : -1) * dt / 1.5, 0, 1); if (o !== this.o) this.pose();
    const num = e => { const n = Math.round(lerp(this.from, this.to, e)); this.at = n; this.show(this.site.lab(n), Math.sign(this.to - this.from)); };
    this.scr.uniforms.t.value += dt; const U = this.scr.uniforms; U.on.value = 1; U.h.value = this.site.yOf(this.at) / 500;
    if (this.st === 'coming') { this.t += dt / this.T; num(smooth(0, 1, this.t)); if (this.t >= 1) { this.arrive(); } return; }
    if (this.st === 'here') {
      if (this.pick !== null) { if (!inn) { this.pick = null; this.want = 1; this.hold = 5; } else if (this.o === 0) { this.st = 'ride'; this.t = 0; this.sw = false; this.from = this.site.cur; this.to = this.pick; this.T = clamp(4 + Math.abs(this.site.yOf(this.to) - this.site.yOf(this.from)) / 42, 4.5, 15); this.cb.start?.(this); } }
      else if (inn) { if (!this.asked && this.o > .9) { this.asked = true; this.cb.ask(this); } }
      else { this.asked = false; if (this.want) { const [u, w] = this.loc(S.pos); this.hold -= dt; if (this.hold < 0 && !(Math.abs(u) < 1.3 && w > -1.6)) this.want = 0; } }
      return;
    }
    if (this.st === 'ride') { this.t += dt / this.T; const e = smooth(0, 1, this.t); if (!this.sw && this.t > .5) { this.sw = true; this.cb.go(this, this.to); } if (this.t < 1) { num(e); this.phys && (U.h.value = lerp(this.site.yOf(this.from), this.site.yOf(this.to), e) / 500); } else { this.arrive(); this.asked = true; this.cb.end(this); } }
  }
  arrive() { this.st = 'here'; this.pick = null; this.at = this.site.cur; this.show(this.site.lab(this.at), 0); this.want = 1; this.hold = 9; this.cb.ding?.(); }
}

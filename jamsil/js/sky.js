import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sun } from './live.js';
import { U, clamp, smooth, lerp } from './util.js';

const CLOUD = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
uniform float uNight,uTime,uCloud,uEnv;uniform vec3 uSunCol;
`;
export class Atmosphere {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer;
    const sky = this.sky = new Sky(); sky.scale.setScalar(9000);
    const m = sky.material, u = m.uniforms; u.turbidity.value = 3.2; u.rayleigh.value = 1.25; u.mieCoefficient.value = .004; u.mieDirectionalG.value = .82;
    Object.assign(u, U, { uCloud: { value: .5 }, uSunCol: { value: new THREE.Color() }, uEnv: { value: 0 } });
    // 구름, 별, 밤하늘을 대기 산란 위에 얹는다
    m.fragmentShader = m.fragmentShader.replace('void main() {', CLOUD + 'void main() {')
      .replace(/gl_FragColor = vec4\( retColor, 1.0 \);/, `
        retColor=min(retColor*.62,vec3(6.));
        vec3 dd=direction;float up=max(dd.y,0.);
        vec3 night=mix(vec3(.030,.034,.050),vec3(.004,.007,.018),smoothstep(0.,.5,up));
        vec2 sp=dd.xz/(up+.25)*190.;float st=step(.9975,h21(floor(sp)))*smoothstep(.45,.1,length(fract(sp)-.5))*smoothstep(.08,.4,up);
        retColor=mix(retColor,night+st*.5,uNight);
        if(dd.y>.012){
          vec2 q=dd.xz/(dd.y+.10)*1.15+uTime*.0022;
          float n=fbm(q+fbm(q*.6)*.8),cov=smoothstep(uCloud,uCloud+.34,n);
          float lit=clamp((n-fbm(q+normalize(vSunDirection.xz+.001)*.14))*3.+.62,0.,1.);
          vec3 cc=mix(mix(vec3(.38,.43,.52),vec3(1.),lit)*uSunCol,vec3(.022,.024,.032),uNight);
          retColor=mix(retColor,cc,cov*.9*smoothstep(.012,.16,dd.y));
        }
        retColor=mix(retColor,vec3(dot(retColor,vec3(.3,.5,.2)))*vec3(1.,1.,1.02),max(uEnv,.16*(1.-uNight)));
        gl_FragColor=vec4(retColor,1.0);`);
    scene.add(sky);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbcd4f0, 0x6b6558, .25); scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0xb8c8d8, .00015);
    this.pm = new THREE.PMREMGenerator(renderer); this.es = new THREE.Scene(); this.last = -99; this.day0 = 97; this.dir = new THREE.Vector3();
  }
  inside(v) { this.ind = v; if (v) this.room ||= this.pm.fromScene(new RoomEnvironment(), .04).texture; this.scene.environment = v ? this.room : this.rt.texture; this.scene.environmentIntensity = v ? .62 : this.envI; }
  shadow(size) { const s = this.sun.shadow; s.mapSize.set(size, size); s.bias = -.00025; s.normalBias = .06; s.map?.dispose(); s.map = null; }
  setHour(h, day0 = this.day0) {
    if (day0 !== this.day0) { this.day0 = day0; this.last = -99; } this.hour = h; const [e, z] = sun(day0, h), el = e * 180 / Math.PI;       // 날짜와 시각으로 계산한 서울의 실제 태양 위치
    this.dir.set(-Math.sin(z) * Math.cos(e), Math.sin(e), Math.cos(z) * Math.cos(e));
    const day = smooth(-5, 7, el), low = 1 - smooth(3, 28, el), night = 1 - smooth(-8, 1.5, el); U.uNight.value = night;
    const u = this.sky.material.uniforms; u.sunPosition.value.copy(this.dir).multiplyScalar(1000);
    const c = new THREE.Color().setRGB(1, lerp(.95, .55, low), lerp(.88, .25, low)); u.uSunCol.value.copy(c).multiplyScalar(lerp(.25, 1.02, day)); u.rayleigh.value = lerp(1.15, 2.4, low);
    const moon = night > .85; this.lightDir = moon ? new THREE.Vector3(.4, .75, .35).normalize() : this.dir.clone().setY(Math.max(this.dir.y, .04)).normalize();
    this.sun.color.copy(moon ? new THREE.Color(.55, .68, 1) : c); this.sun.intensity = moon ? .16 : 4.9 * smooth(-1, 12, el); this.hemi.intensity = lerp(.22, .75, day);
    this.hemi.color.setRGB(lerp(.35, .95, day), lerp(.42, .90, day), lerp(.62, .84, day)); this.hemi.groundColor.setRGB(lerp(.5, .42, day), lerp(.36, .4, day), lerp(.22, .36, day));
    this.scene.fog.color.setRGB(lerp(.030, lerp(.58, .80, low), day), lerp(.034, lerp(.69, .62, low), day), lerp(.052, lerp(.82, .50, low), day));
    if (Math.abs(h - this.last) > .12) {
      this.last = h; const p = this.sky.parent; if (!this.gd) { const g = new THREE.CircleGeometry(9000, 48); g.rotateX(-Math.PI / 2); this.gd = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); this.gd.position.y = -40; this.es.add(this.gd); this.ct = new THREE.Group(); for (let k = 0; k < 150; k++) { const f = n => { const v = Math.sin(k * 91.7 + n * 47.3) * 9871.3; return v - Math.floor(v); }, a = k / 150 * 6.2832, R = 420 + f(1) * 500, h = 30 + f(2) ** 2 * 170, b = new THREE.Mesh(new THREE.BoxGeometry(26 + f(3) * 50, h, 30), new THREE.MeshBasicMaterial()); b.position.set(Math.cos(a) * R, h / 2 - 40, Math.sin(a) * R); b.rotation.y = -a + 1.57; b.userData.g = .20 + f(4) * .28; this.ct.add(b); } this.es.add(this.ct); } this.gd.material.color.setRGB(.34, .32, .29).multiplyScalar(lerp(.05, 1, day) * lerp(1, .6, low)); for (const b of this.ct.children) { const g = b.userData.g * lerp(.05, 1, day), k = 1 + .6 * Math.max(0, -(b.position.x * this.dir.x + b.position.z * this.dir.z) / 700); b.material.color.setRGB(g * k, g * k * .97, g * k * .93); } this.es.add(this.sky); this.rt?.dispose(); this.sky.material.uniforms.uEnv.value = .62; this.rt = this.pm.fromScene(this.es, .01, 1, 20000); this.sky.material.uniforms.uEnv.value = 0; p.add(this.sky);
      this.envI = lerp(1.3, 1.0, day); this.inside(this.ind);
    }
  }
  follow(cam, focus, span) {
    this.sky.position.copy(cam.position); this.sky.visible = true;
    const s = this.sun, texel = span * 2 / s.shadow.mapSize.x, f = focus.clone(); f.x = Math.round(f.x / texel / 4) * texel * 4; f.z = Math.round(f.z / texel / 4) * texel * 4;
    s.target.position.copy(f); s.position.copy(f).addScaledVector(this.lightDir, 900);
    const c = s.shadow.camera; if (c.right !== span) { c.left = c.bottom = -span; c.right = c.top = span; c.near = 10; c.far = 2200; c.updateProjectionMatrix(); s.shadow.normalBias = texel * .9; }
  }
}

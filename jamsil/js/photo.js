import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
// 접촉 그늘: 깊이 버퍼만으로 벽 밑·창틀·차 밑의 어두움을 만든다 (장면을 다시 그리지 않는다)
const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class ContactPass extends Pass {
  constructor(cam) { super(); this.cam = cam; this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tD: { value: null }, P: { value: new THREE.Matrix4() }, R: { value: new THREE.Vector2() } }, vertexShader: vs, fragmentShader: `
    uniform sampler2D tD;uniform mat4 P;uniform vec2 R;varying vec2 vUv;
    float dz(vec2 u){float d=texture2D(tD,u).x*2.-1.;return P[3][2]/(d+P[2][2]);}
    vec3 vp(vec2 u,float z){return vec3((u*2.-1.+vec2(P[2][0],P[2][1]))/vec2(P[0][0],P[1][1])*z,-z);}
    void main(){float d0=texture2D(tD,vUv).x;if(d0>.99999){gl_FragColor=vec4(1.);return;}float z=dz(vUv);float fade=1.-smoothstep(45.,110.,z);if(fade<=0.){gl_FragColor=vec4(1.);return;}
      vec3 p=vp(vUv,z);vec2 e=1./R;float zr=dz(vUv+vec2(e.x,0.)),zl=dz(vUv-vec2(e.x,0.)),zu=dz(vUv+vec2(0.,e.y)),zd=dz(vUv-vec2(0.,e.y));
      vec3 dx=abs(zr-z)<abs(zl-z)?vp(vUv+vec2(e.x,0.),zr)-p:p-vp(vUv-vec2(e.x,0.),zl),dy=abs(zu-z)<abs(zd-z)?vp(vUv+vec2(0.,e.y),zu)-p:p-vp(vUv-vec2(0.,e.y),zd);vec3 n=normalize(cross(dx,dy));
      vec2 fc=mod(gl_FragCoord.xy,4.);float bn=mod(fc.x*5.+fc.y*7.+floor(fc.y*.5)*3.,16.)/16.;float a=bn*6.2832,rad=mix(.9,2.2,smoothstep(3.,40.,z)),rp=clamp(rad*P[1][1]*.5/z,.004,.16),s=0.;
      for(int i=0;i<12;i++){float t=(float(i)+fract(bn*7.+.5))/12.,g=a+float(i)*2.39996;vec2 u=vUv+vec2(cos(g)*R.y/R.x,sin(g))*rp*sqrt(t);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;float q=dz(u);vec3 v=vp(u,q)-p;float l=dot(v,v);s+=max(0.,dot(v,n)-.0045*z-.02)/(l+.06)*step(l,rad*rad*2.2)*rad;}
      float ao=clamp(1.-s/12.*1.5,.32,1.);gl_FragColor=vec4(mix(1.,ao,fade));}` }); this.q = new FullScreenQuad(this.m); this.t = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    // 4×4 점무늬를 같은 깊이끼리만 평균 내어 매끈하게 편 뒤 화면에 곱한다
    this.b = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tD: this.m.uniforms.tD, tA: { value: this.t.texture }, P: this.m.uniforms.P, R: this.m.uniforms.R }, vertexShader: vs, fragmentShader: `
    uniform sampler2D tC,tD,tA;uniform mat4 P;uniform vec2 R;varying vec2 vUv;
    float dz(vec2 u){float d=texture2D(tD,u).x*2.-1.;return P[3][2]/(d+P[2][2]);}
    void main(){vec4 c=texture2D(tC,vUv);if(texture2D(tD,vUv).x>.99999){gl_FragColor=c;return;}float z=dz(vUv),s=0.,w=0.;vec2 e=1./R,g=vec2(dz(vUv+vec2(e.x,0.))-dz(vUv-vec2(e.x,0.)),dz(vUv+vec2(0.,e.y))-dz(vUv-vec2(0.,e.y)))*.5*R;float lim=.02+z*.012;g=clamp(g,-lim*R*.6,lim*R*.6);
      vec2 o0=(floor(vUv*R)+.5)/R;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 o=(vec2(float(x),float(y))-1.5)*e,u=o0+o;float k=1./(1e-3+smoothstep(0.,lim*2.,abs(dz(u)-z-dot(g,u-vUv)))*30.+.03);s+=texture2D(tA,u).x*k;w+=k;}
      float ao=s/w,lum=dot(c.rgb,vec3(.3,.59,.11));ao=mix(ao,1.,smoothstep(.9,2.5,lum));gl_FragColor=vec4(c.rgb*mix(vec3(ao),pow(vec3(ao),vec3(.86,.94,1.)),.6),c.a);}` }); this.qb = new FullScreenQuad(this.b); }
  setSize(w, h) { w = Math.max(1, Math.round(w / 2)); h = Math.max(1, Math.round(h / 2)); this.t.setSize(w, h); this.m.uniforms.R.value.set(w, h); }
  render(r, wb, rb) { const u = this.m.uniforms; u.tD.value = rb.depthTexture; this.b.uniforms.tC.value = rb.texture; u.P.value.copy(this.cam.projectionMatrix); r.setRenderTarget(this.t); this.q.render(r); r.setRenderTarget(this.renderToScreen ? null : wb); this.qb.render(r); }
  dispose() { this.m.dispose(); this.b.dispose(); this.t.dispose(); this.q.dispose(); this.qb.dispose(); }
}
// 카메라 현상: 선명도 보정(CAS), 렌즈 주변 감광, 필름 톤, 미세한 입자
export class CameraPass extends Pass {
  constructor() { super(); this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, R: { value: new THREE.Vector2() }, t: { value: 0 }, nt: { value: 0 }, sh: { value: .62 } }, vertexShader: vs, fragmentShader: `
    uniform sampler2D tC;uniform vec2 R;uniform float t,nt,sh;varying vec2 vUv;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec2 e=1./R;vec3 c=texture2D(tC,vUv).rgb,a=texture2D(tC,vUv+vec2(0.,e.y)).rgb,b=texture2D(tC,vUv-vec2(0.,e.y)).rgb,l=texture2D(tC,vUv-vec2(e.x,0.)).rgb,r=texture2D(tC,vUv+vec2(e.x,0.)).rgb;
      vec3 mn=min(c,min(min(a,b),min(l,r))),mx=max(c,max(max(a,b),max(l,r)));vec3 w=sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(1e-3)),0.,1.))*-mix(.125,.2,sh);c=clamp((c+(a+b+l+r)*w)/(1.+4.*w),0.,1.);
      float L=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(L),c,mix(.90,1.02,smoothstep(.0,.35,L)));
      c=mix(c,c*c*(3.-2.*c),.22);c=pow(c,vec3(.93))*.985+.01;c*=mix(vec3(.985,1.,1.02),vec3(1.018,1.,.972),smoothstep(.15,.8,L));
      vec2 v=vUv-.5;v.x*=R.x/R.y*.8;c*=1.-.2*smoothstep(.12,.95,dot(v,v)*1.6);
      float g=h(gl_FragCoord.xy+fract(t)*vec2(311.,173.))-.5;c+=g*mix(.016,.034,nt)*(1.-.6*L);gl_FragColor=vec4(c,1.);}` }); this.q = new FullScreenQuad(this.m); }
  setSize(w, h) { this.m.uniforms.R.value.set(w, h); }
  render(r, wb, rb) { this.m.uniforms.tC.value = rb.texture; r.setRenderTarget(this.renderToScreen ? null : wb); this.q.render(r); }
  dispose() { this.m.dispose(); this.q.dispose(); }
}

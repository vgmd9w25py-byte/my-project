import * as THREE from 'three';
import { tex, U, Geo, hash, rng, mesh } from './util.js';

// 실제 상호가 아닌 가상의 간판 (업종명 위주)
const SIGNS = ['행복약국', '새내부동산', '석촌국밥', '우리분식', '호수카페', '한강치킨', '바른정형외과', '송파수학학원', '잠실헤어', '미소치과', '골목포차', '별난김밥', '24시 편의점', '정든식당', '석촌갈비', '열린안경', '푸른내과', '댄스스튜디오', '왕족발보쌈', '무한노래방', '당구장', '스터디카페', '참숯구이', '손칼국수', '세탁소', '영어학원', '필라테스', '동네빵집', '꽃집', '횟집', '피아노교습소', '한의원'];
function signAtlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'), P = [['#c8202b', '#fff'], ['#fff', '#1a3f8f'], ['#0f6b3c', '#fff'], ['#ffd21f', '#1c1c1c'], ['#1b2f63', '#fff'], ['#fff', '#c8202b'], ['#222', '#ffe07a'], ['#e8701a', '#fff'], ['#f4efe4', '#3a2a1d'], ['#117a8b', '#fff']];
  SIGNS.forEach((s, i) => {
    const x = (i % 4) * 512, y = (i >> 2) * 128, [b, f] = P[(i * 7) % P.length]; g.fillStyle = b; g.fillRect(x, y, 512, 128); g.fillStyle = f; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${Math.min(84, 440 / s.length * 1.05)}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; g.fillText(s, x + 256, y + 58); g.font = '600 20px sans-serif'; g.fillText('02-555-01' + String(10 + i), x + 256, y + 112);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function facadeMat() {
  const m = new THREE.MeshStandardMaterial({ roughness: .8 }), T = { tBrick: { value: tex('brick.jpg') }, tConc: { value: tex('concrete.jpg') }, tSign: { value: signAtlas() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, T);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aB;flat varying vec4 vB;varying vec2 vF;varying vec3 vWp;flat varying vec3 vNw;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=aB;vF=uv;vWp=position;vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      flat varying vec4 vB;varying vec2 vF;varying vec3 vWp;flat varying vec3 vNw;uniform float uNight;uniform sampler2D tBrick,tConc,tSign;
      float h1(float n){return fract(sin(n*127.1+311.7)*43758.5453);} float h2(vec2 p){p=fract(p*vec2(.1031,.1030)+.123);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*17.);}
      float bx(float x,float a,float b,float w){return clamp((min(x+.5*w,b)-max(x-.5*w,a))/max(w,1e-4),0.,1.);}
      vec3 pal(float r,vec3 a,vec3 b,vec3 c,vec3 d){return r<.25?a:r<.5?b:r<.75?c:d;}`)
      .replace('#include <map_fragment>', `
      float L=vB.x,HT=vB.y,sd=vB.z;int st=int(vB.w+.5);bool blank=st>=10;if(blank)st-=10;
      vec3 V=normalize(cameraPosition-vWp),N=normalize(vNw),Tg=vec3(N.z,0.,-N.x);vec3 vt=vec3(dot(V,Tg),V.y,max(dot(V,N),.05));
      float r0=h1(sd),r1=h1(sd+3.1),r2=h1(sd+7.7);
      float fh=3.,bw=3.4;vec4 wr=vec4(.2,.8,.3,.85);vec3 wall=vec3(.7),glass=vec3(.05,.065,.075);float gm=.35,frame=.05,mull=2.;
      vec3 brick=texture2D(tBrick,vF*.5).rgb,conc=texture2D(tConc,vF*.05).rgb*.55+.62;
      if(st==0){fh=2.9;bw=3.8;wr=vec4(.05,.95,.34,.93);wall=pal(r0,vec3(.80,.77,.70),vec3(.76,.76,.75),vec3(.82,.79,.74),vec3(.73,.71,.67))*conc;
        float tone=step(HT*.86,vF.y);wall=mix(wall,wall*mix(vec3(.62,.55,.48),vec3(.55,.62,.70),step(.5,r1)),tone*.8);wall=mix(wall,wall*vec3(.70,.64,.58),step(vF.y,fh*3.));frame=.035;}
      else if(st==1){fh=3.;bw=3.1+r1;wr=vec4(.2,.8,.32,.82);wall=brick*pal(r0,vec3(.86,.47,.36),vec3(1.05,.93,.80),vec3(.72,.42,.34),vec3(1.12,1.08,1.02));}
      else if(st==2){fh=3.6;bw=3.4;wr=r1<.5?vec4(.03,.97,.28,.92):vec4(.12,.88,.26,.86);wall=pal(r0,vec3(.72,.71,.69),vec3(.60,.52,.45),vec3(.80,.78,.74),vec3(.42,.43,.46))*conc;if(r2>.7)wall=brick*vec3(.9,.72,.6);}
      else if(st==3){fh=4.;bw=1.6;wr=vec4(.03,.97,.0,1.);wall=pal(r0,vec3(.55,.58,.6),vec3(.30,.32,.35),vec3(.62,.6,.56),vec3(.75,.76,.77));glass=pal(r1,vec3(.03,.06,.09),vec3(.03,.07,.07),vec3(.05,.05,.055),vec3(.04,.07,.11));gm=.62;mull=1.;}
      else if(st==4){fh=3.4;bw=3.7;wr=vec4(.14,.86,.24,.88);wall=pal(r0,vec3(.78,.72,.63),vec3(.70,.69,.67),vec3(.83,.80,.75),vec3(.52,.44,.38))*conc;}
      else if(st==5){fh=6.;bw=3.;wr=vec4(.02,.98,.05,.97);wall=pal(r0,vec3(.80,.78,.75),vec3(.62,.58,.53),vec3(.82,.82,.81),vec3(.70,.62,.52));gm=.5;mull=2.;}
      else if(st==6){fh=3.6;bw=4.2;wr=vec4(.08,.92,.3,.86);wall=pal(r0,vec3(.80,.70,.56),vec3(.78,.77,.74),vec3(.70,.45,.36),vec3(.82,.79,.70))*conc;mull=3.;}
      else{wall=vec3(.62,.64,.66);blank=true;}
      if(st==1&&r2>.6||st==6)wall*=.95;
      float nb=max(1.,floor(L/bw+.5));bw=L/nb;float nf=max(1.,floor((HT-1.1)/fh+.5));float fv=(HT-1.1)/nf;
      vec2 c=vec2(vF.x/bw,vF.y/fv),w=vec2(fwidth(c.x),fwidth(c.y))+1e-4,id=floor(c),f=fract(c);float far=smoothstep(.45,1.4,max(w.x,w.y));
      float top=step(nf,id.y);
      bool shop=(st==2||(st==1&&r2>.72))&&id.y<.5;if(shop){wr=vec4(.03,.97,.03,.72);gm=.25;}
      bool solidB=(st==5&&h2(floor(vec2(c.x/6.,c.y))+sd)<.62)||(st==0&&h2(vec2(id.x,sd))<.10);
      float inX=bx(f.x,wr.x,wr.y,w.x),inY=bx(f.y,wr.z,wr.w,w.y),win=mix(inX*inY,(wr.y-wr.x)*(wr.w-wr.z),far);
      if(blank||solidB)win=0.;win*=1.-top;
      // 창이 벽보다 안쪽에 있는 깊이감: 시선 방향으로 밀어 창틀 안쪽 면을 드러낸다
      float dep=st==3?.05:st==5?.12:.22;vec2 sh=-vt.xy/vt.z*dep/vec2(bw,fv);vec2 fi=f+sh;
      float glassIn=mix(bx(fi.x,wr.x,wr.y,w.x)*bx(fi.y,wr.z,wr.w,w.y),1.,far);
      // 창 안쪽 방 (인테리어 매핑)
      vec2 ro=vec2(fi.x*bw,fi.y*fv);vec3 rd=vec3(-vt.x,-vt.y,vt.z);float RD=4.2;
      float tx=(rd.x>0.?bw-ro.x:ro.x)/max(abs(rd.x),1e-3),ty=(rd.y>0.?fv-ro.y:ro.y)/max(abs(rd.y),1e-3),tz=RD/rd.z,tt=min(tx,min(ty,tz));
      float rh=h2(id+sd*3.7),rh2=h2(id*1.7+sd);vec3 hit=vec3(ro,0.)+rd*tt;
      vec3 roomC=mix(vec3(.62,.56,.48),vec3(.55,.58,.60),rh2);roomC*=tt==ty?(rd.y>0.?1.05:.42):tt==tx?.72:.86;if(tt==tz)roomC*=mix(.45,1.,step(.9,hit.y+rh));
      roomC*=mix(1.,.35,hit.z/RD);roomC=mix(roomC,vec3(.5,.48,.45),far);
      float cur=step(fract(fi.x*1.0),.12+rh*.5)*step(.35,rh2)*step(.5,1.-far);if(st==3||shop)cur=0.;vec3 curC=mix(vec3(.72,.68,.60),vec3(.62,.66,.70),rh)*(.82+.18*sin(fi.x*bw*26.));roomC=mix(roomC,curC*.75,cur);
      float on=step(st==3?.45:st==0?.5:st==5||shop?.05:.58,h2(id*vec2(st==3?.21:1.,1.)+sd*1.3));on=mix(on,.42,far);
      vec3 lamp=st==3?vec3(1.,.96,.88):mix(vec3(1.,.72,.40),vec3(.92,.95,1.),step(.62,rh2));
      // 창틀
      float mx=fract((fi.x-wr.x)/(wr.y-wr.x)*mull),fw=frame/((wr.y-wr.x)*bw/mull)*1.2,mw=fwidth(fi.x)/(wr.y-wr.x)*mull;
      float fr=(1.-bx(mx,fw,1.-fw,mw))+(1.-bx(fi.y,wr.z+frame/fv,wr.w-frame/fv,w.y));fr=clamp(fr,0.,1.)*(1.-far)+far*.12;
      vec3 frC=st==0?vec3(.72):st==3?wall*.8:vec3(.13);
      // 층간 띠, 때, 난간
      float slab=bx(f.y,0.,.05,w.y);wall*=1.-.12*slab*(1.-far);float grime=texture2D(tConc,vec2(vF.x*.05,vF.y*.012)+sd).r;wall*=.93+.12*grime;wall*=mix(.72,1.,smoothstep(0.,2.2,vF.y));
      if(st==3){float sp=bx(f.y,0.,.22,w.y);roomC=mix(roomC,glass*1.4,sp);on*=1.-sp;}
      vec3 inner=glass+roomC*.11;vec3 col=mix(wall*.42,mix(inner,frC,fr),glassIn);diffuseColor.rgb=mix(wall,col,win);
      float gl=win*glassIn*(1.-fr);vec3 emi=lamp*roomC*on*gl*uNight*mix(1.25,.9,far)*(cur>.5?.55:1.);
      // 간판: 상가 1층 위 + 일부 위층
      if((st==2||(st==1&&r2>.72))&&!blank){float sw=max(bw,3.);vec2 sc=vec2(vF.x/sw,0.);float sid=floor(sc.x),fy=vF.y-fv*.76;float has=step(.12,h2(vec2(sid,sd)));
        if(id.y>.5&&id.y<4.5&&st==2){fy=(f.y-.0)*fv-.05;has=step(.62,h2(vec2(sid,id.y+sd)));}else if(id.y>.5)has=0.;
        float sy=fy/.86,sx=(fract(sc.x)-.04)/.92;if(has>.5&&sy>0.&&sy<1.&&sx>0.&&sx<1.){float k=floor(h2(vec2(sid+.5,id.y*3.+sd))*32.);vec2 cell=vec2(mod(k,4.),floor(k/4.));
          vec3 sg=texture2D(tSign,vec2((cell.x+sx)/4.,1.-(cell.y+1.-sy)/8.)).rgb;diffuseColor.rgb=sg*.85;gl=0.;emi=sg*uNight*1.1;}}
      if(shop&&gl>.1)emi+=vec3(1.,.9,.75)*.05;
      if(top>.5&&st!=3)diffuseColor.rgb=wall*.93;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.86,.06,gl);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gl*gm;if(gl>.01)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(1.-gm)+vec3(.42,.47,.52)*gm*(st==3?.9:.75),gl);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=emi;');
  };
  return m;
}
// 옥상: 한국 빌라 특유의 초록 방수 페인트 / 콘크리트
function roofMat() {
  const m = new THREE.MeshStandardMaterial({ roughness: .93, vertexColors: true, map: tex('concrete.jpg') });
  return m;
}
export function buildBuildings(scene, rows, skip) {
  const TILE = 260, tiles = new Map(), fm = facadeMat(), rm = roofMat(), chunks = new Map(), all = [];
  const shape = new THREE.Shape();
  rows.forEach((b, i) => {
    const [st, h, mh, y0, name, rings] = b, sd = hash(i) * 97 + 1, R = rings.map(r => { const o = []; for (let k = 0; k < r.length; k += 2) o.push([r[k] / 100, r[k + 1] / 100]); return o; });
    let cx = 0, cz = 0; R[0].forEach(p => { cx += p[0]; cz += p[1]; }); cx /= R[0].length; cz /= R[0].length; if (skip(cx, cz, name)) return;
    const key = Math.floor(cx / TILE) + ',' + Math.floor(cz / TILE); let t = tiles.get(key); if (!t) tiles.set(key, t = { w: new Geo({ aB: 4 }), r: new Geo({ color: 3 }) });
    const base = y0 + mh - (mh ? 0 : 1.2), top = y0 + h, par = st === 7 ? 0 : st === 0 ? 1.2 : .9;
    let maxL = 0; R.forEach(r => r.forEach((p, k) => { const q = r[(k + 1) % r.length]; maxL = Math.max(maxL, Math.hypot(q[0] - p[0], q[1] - p[1])); }));
    R.forEach((r, ri) => {
      let ar = 0; r.forEach((p, k) => { const q = r[(k + 1) % r.length]; ar += p[0] * q[1] - q[0] * p[1]; }); const cw = (ar > 0) === (ri === 0);
      r.forEach((p, k) => {
        let q = r[(k + 1) % r.length], a = p; if (cw) [a, q] = [q, p]; const L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < .05) return; const n = [-(q[1] - a[1]) / L, 0, (q[0] - a[0]) / L];
        const blank = L < 1.6 || (st === 0 && L < 15 && maxL > 24) || (st === 1 && hash(i * 3 + k) < .22) ? 10 : 0, ex = { aB: [L, h - mh, sd, st + blank] }, v0 = mh ? 0 : -1.2, v1 = h - mh + par;
        t.w.quad([a[0], base, a[1]], [q[0], base, q[1]], [q[0], top + par, q[1]], [a[0], top + par, a[1]], n, [[0, v0], [L, v0], [L, v1], [0, v1]], ex);
        if (par) { const ix = -n[0] * .22, iz = -n[2] * .22, C = { color: [.62, .61, .59] }; t.r.quad([a[0], top + par, a[1]], [q[0], top + par, q[1]], [q[0] + ix, top + par, q[1] + iz], [a[0] + ix, top + par, a[1] + iz], [0, 1, 0], null, C); t.r.quad([q[0] + ix, top, q[1] + iz], [a[0] + ix, top, a[1] + iz], [a[0] + ix, top + par, a[1] + iz], [q[0] + ix, top + par, q[1] + iz], [-n[0], 0, -n[2]], null, C); }
      });
    });
    const vv = R.map(r => r.map(p => new THREE.Vector2(p[0], p[1]))); if (!THREE.ShapeUtils.isClockWise(vv[0])) vv[0].reverse(); vv.slice(1).forEach(o => { if (THREE.ShapeUtils.isClockWise(o)) o.reverse(); });
    const f = THREE.ShapeUtils.triangulateShape(vv[0], vv.slice(1)), flat = vv.flat(), o = t.r.count, g = hash(i * 7.3), rc = (st === 1 && g < .62) || (st === 2 && g < .3) ? [.24 + g * .1, .52, .36] : st === 0 ? [.62, .60, .57] : [.55 + g * .1, .54 + g * .1, .52 + g * .1];
    flat.forEach(p => t.r.vert([p.x, top, p.y], [0, 1, 0], [p.x * .12, p.y * .12], { color: rc })); f.forEach(q => { const [a, b2, c] = q.map(k => flat[k]), s = (b2.x - a.x) * (c.y - a.y) - (b2.y - a.y) * (c.x - a.x); t.r.i.push(o + q[0], o + (s > 0 ? q[2] : q[1]), o + (s > 0 ? q[1] : q[2])); });
    // 옥탑: 계단실, 물탱크, 실외기
    const inside = (x, z) => { let c = false; const r = R[0]; for (let a = 0, b2 = r.length - 1; a < r.length; b2 = a++) if ((r[a][1] > z) !== (r[b2][1] > z) && x < (r[b2][0] - r[a][0]) * (z - r[a][1]) / (r[b2][1] - r[a][1]) + r[a][0]) c = !c; return c; };
    let e0 = R[0][0], e1 = R[0][1], bl = 0; R[0].forEach((p, k) => { const q = R[0][(k + 1) % R[0].length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > bl) { bl = l; e0 = p; e1 = q; } }); const ry = -Math.atan2(e1[1] - e0[1], e1[0] - e0[0]), rr = rng(i + 5);
    if (st !== 7 && bl > 5 && inside(cx, cz)) {
      const wh = { color: [.70, .69, .66] }, s = Math.min(bl * .22, 7), hh = st === 0 || h > 30 ? 4.2 : 2.6; t.r.box(cx, top + hh / 2, cz, Math.max(2.6, s), hh, Math.max(2.4, Math.min(s, 4.5)), ry, wh, .12);
      for (let k = 0; k < (h > 30 ? 5 : 3); k++) { const d = (rr() - .5) * bl * .7, e = (rr() - .5) * 4, x = cx + Math.cos(ry) * d + Math.sin(ry) * e, z = cz - Math.sin(ry) * d + Math.cos(ry) * e; if (inside(x, z)) { if (k === 0 && st === 1) t.r.add(CYL, new THREE.Matrix4().compose(new THREE.Vector3(x, top + 1, z), new THREE.Quaternion(), new THREE.Vector3(.8, 1.6, .8)), { color: [.16, .34, .62] }); else t.r.box(x, top + .5, z, 1 + rr(), 1, .8, ry, { color: [.78, .78, .76] }, .12); } }
      if (h > 28 && bl > 25) for (const q of [-.32, .32]) { const x = cx + Math.cos(ry) * bl * q, z = cz - Math.sin(ry) * bl * q; if (inside(x, z)) t.r.box(x, top + 1.8, z, 6, 3.6, 5, ry, wh, .12); }
    }
    const rec = { R, y0: base, y1: top + par, name, cx, cz, h, st }; all.push(rec);
    const C = 52, xs = R[0].map(p => p[0]), zs = R[0].map(p => p[1]); for (let a = Math.floor(Math.min(...xs) / C); a <= Math.floor(Math.max(...xs) / C); a++) for (let b2 = Math.floor(Math.min(...zs) / C); b2 <= Math.floor(Math.max(...zs) / C); b2++) { const k = a + ',' + b2; (chunks.get(k) || chunks.set(k, []).get(k)).push(rec); }
  });
  for (const t of tiles.values()) { scene.add(mesh(t.w, fm)); scene.add(mesh(t.r, rm)); }
  return { chunks, all, fm };
}
const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);

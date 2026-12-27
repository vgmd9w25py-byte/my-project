import * as THREE from 'three';
import { tex, U, Geo, hash, rng, mesh } from './util.js';

// 실제 상호가 아닌 가상의 간판 (업종명 위주)
const SIGNS = ['행복약국', '새내부동산', '석촌국밥', '우리분식', '호수카페', '한강치킨', '바른정형외과', '송파수학학원', '잠실헤어', '미소치과', '골목포차', '별난김밥', '24시 편의점', '정든식당', '석촌갈비', '열린안경', '푸른내과', '댄스스튜디오', '왕족발보쌈', '무한노래방', '당구장', '스터디카페', '참숯구이', '손칼국수', '세탁소', '영어학원', '필라테스', '동네빵집', '꽃집', '횟집', '피아노교습소', '한의원'];
let SA; function signAtlas() {
  if (SA) return SA;
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'), P = [['#c8202b', '#fff'], ['#fff', '#1a3f8f'], ['#0f6b3c', '#fff'], ['#ffd21f', '#1c1c1c'], ['#1b2f63', '#fff'], ['#fff', '#c8202b'], ['#222', '#ffe07a'], ['#e8701a', '#fff'], ['#f4efe4', '#3a2a1d'], ['#117a8b', '#fff']];
  SIGNS.forEach((s, i) => {
    const x = (i % 4) * 512, y = (i >> 2) * 128, [b, f] = P[(i * 7) % P.length]; g.fillStyle = b; g.fillRect(x, y, 512, 128); g.fillStyle = f; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${Math.min(84, 440 / s.length * 1.05)}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; g.fillText(s, x + 256, y + 58); g.font = '600 20px sans-serif'; g.fillText('02-555-01' + String(10 + i), x + 256, y + 112);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return SA = t;
}

// 가게 안쪽 벽 그림 8종: 카페, 편의점, 식당, 약국, 옷가게, 미용실, 빵집, 사무실 (직접 그린 것)
export function shopAtlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'), R = rng(77), W = 512, r = (c2, x, y, w, h) => { g.fillStyle = c2; g.fillRect(x, y, w, h); }, goods = (x, y, w, h, P) => { for (let a = x; a < x + w - 6;) { const q = 7 + R() * 13, t = h * (.55 + R() * .42); r(P[(R() * P.length) | 0], a, y + h - t, q, t); r('rgba(255,255,255,.35)', a + 1, y + h - t * .62, q - 2, t * .2); a += q + 1.5; } }, shelf = (x, y, w, n, st, P, bd) => { r(bd, x - 5, y - 6, w + 10, n * st + 12); for (let k = 0; k < n; k++) { r('rgba(0,0,0,.35)', x, y + k * st, w, st - 6); goods(x + 3, y + k * st + 4, w - 6, st - 12, P); } }, person = (x, y, s, a) => { r(a, x - 13 * s, y - 74 * s, 26 * s, 74 * s); g.fillStyle = '#c99b7d'; g.beginPath(); g.arc(x, y - 86 * s, 10 * s, 0, 7); g.fill(); g.fillStyle = '#221a16'; g.beginPath(); g.arc(x, y - 90 * s, 10.5 * s, 3.1, 6.3); g.fill(); };
  for (let i = 0; i < 8; i++) { g.save(); g.translate((i % 4) * W, (i >> 2) * W); g.beginPath(); g.rect(0, 0, W, W); g.clip(); r(['#6d5843', '#e8e8e4', '#b99a72', '#f0f2f1', '#d9d2c8', '#cfd0d2', '#c9a77c', '#d5d3cc'][i], 0, 0, W, W);
    if (i === 0) { r('#2a2521', 60, 60, 400, 110); for (let k = 0; k < 18; k++) r('#d9d2c4', 80 + (k % 3) * 128, 78 + ((k / 3) | 0) * 14, 60 + R() * 40, 4); r('#4a3524', 0, 330, W, 182); r('#8d6f4f', 0, 318, W, 16); r('#b8bcc0', 330, 240, 90, 78); r('#222', 340, 262, 70, 30); for (const x of [90, 200, 310, 420]) { r('#111', x, 0, 3, 190); g.fillStyle = '#ffd99a'; g.beginPath(); g.arc(x, 200, 15, 0, 7); g.fill(); } person(210, 330, 1.35, '#33424a'); }
    if (i === 1) { const P = ['#c33', '#2a63b8', '#e8b51f', '#3a9a52', '#f1f1ee', '#e27a24', '#7c3f98', '#d95d86']; shelf(16, 96, 150, 6, 62, P, '#cfd2d4'); shelf(186, 96, 150, 6, 62, P, '#cfd2d4'); r('#dfe9ee', 356, 80, 146, 400); shelf(366, 96, 126, 6, 60, ['#2f8f4a', '#d43', '#f3d13a', '#eee', '#386fc4'], '#aab6bd'); }
    if (i === 2) { r('#7d5a3a', 0, 300, W, 212); for (let k = 0; k < 6; k++) { r('#f4ead2', 40 + k * 76, 90, 52, 86); r('#8c2f22', 48 + k * 76, 102, 36, 8); r('#55463a', 48 + k * 76, 120, 34, 4); r('#55463a', 48 + k * 76, 132, 28, 4); } for (const x of [30, 200, 370]) { r('#3d2a1c', x, 360, 120, 12); r('#2a1d14', x + 12, 372, 8, 110); r('#2a1d14', x + 100, 372, 8, 110); person(x + 30, 400, 1.2, '#564a52'); person(x + 92, 400, 1.2, '#8a7a5c'); } }
    if (i === 3) { shelf(20, 70, 472, 4, 60, ['#fff', '#d8e8f4', '#e6efe4', '#f7d9d9', '#cfe0ef', '#7fb1d6', '#d66'], '#fafafa'); r('#dfe5e6', 0, 340, W, 172); r('#fff', 0, 330, W, 14); r('#2f8f5b', 0, 20, W, 30); person(260, 340, 1.4, '#f4f6f6'); }
    if (i === 4) for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { r('#33302d', 24 + x * 246, 92 + y * 196, 218, 5); for (let k = 0; k < 13; k++) { const q = ['#20262e', '#8d8276', '#c7bba9', '#5a6b57', '#7a2f35', '#dcd8d0', '#3f4d66'][(R() * 7) | 0]; r(q, 28 + x * 246 + k * 16, 98 + y * 196, 14, 118 + R() * 30); } }
    if (i === 5) for (let k = 0; k < 3; k++) { const x = 30 + k * 164; r('#2b2b2d', x, 80, 124, 220); r('#a9b9c2', x + 7, 87, 110, 206); r('#fff6e2', x + 7, 87, 110, 10); r('#1f1f22', x + 28, 330, 68, 90); r('#808488', x + 56, 420, 12, 60); person(x + 62, 330, 1.2, '#444'); }
    if (i === 6) { r('#5b4029', 0, 60, W, 60); shelf(24, 150, 464, 3, 70, ['#c98a3f', '#a8652b', '#e0b06a', '#8d4f22', '#d9a55a'], '#7a5838'); r('#efe4cf', 0, 380, W, 132); r('#6b4b30', 0, 370, W, 12); }
    if (i === 7) { r('#8e9aa3', 40, 70, 190, 120); r('#fff', 280, 70, 180, 120); for (let k = 0; k < 7; k++) r('#9aa', 292, 84 + k * 14, 100 + R() * 50, 3); r('#8b6b4c', 20, 340, 220, 12); r('#8b6b4c', 272, 340, 220, 12); r('#1d2126', 90, 280, 80, 52); r('#1d2126', 340, 280, 80, 52); person(60, 340, 1.2, '#3b4b61'); person(310, 340, 1.2, '#6d5a55'); }
    const v = g.createLinearGradient(0, 0, 0, W); v.addColorStop(0, 'rgba(255,240,210,.20)'); v.addColorStop(.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.38)'); g.fillStyle = v; g.fillRect(0, 0, W, W); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function facadeMat() {
  const m = new THREE.MeshStandardMaterial({ roughness: .8 }), T = { tBrick: { value: tex('brick.jpg') }, tConc: { value: tex('concrete.jpg') }, tSign: { value: signAtlas() }, tInt: { value: shopAtlas() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, T);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aB;flat varying vec4 vB;varying vec2 vF;varying vec3 vWp;flat varying vec3 vNw;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=aB;vF=uv;vWp=position;vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      flat varying vec4 vB;varying vec2 vF;varying vec3 vWp;flat varying vec3 vNw;uniform float uNight;uniform sampler2D tBrick,tConc,tSign,tInt;
      float h1(float n){return fract(sin(n*127.1+311.7)*43758.5453);} float h2(vec2 p){p=fract(p*vec2(.1031,.1030)+.123);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*17.);}
      float bx(float x,float a,float b,float w){return clamp((min(x+.5*w,b)-max(x-.5*w,a))/max(w,1e-4),0.,1.);}
      vec3 pal(float r,vec3 a,vec3 b,vec3 c,vec3 d){return r<.25?a:r<.5?b:r<.75?c:d;}`)
      .replace('#include <map_fragment>', `
      float L=vB.x,HT=vB.y,sd=vB.z;int st=int(vB.w+.5);bool real=st>=40;if(real)st-=40;bool blank=st>=20;if(blank)st-=20;bool pod=st==12,ston=st==13;if(pod)st=3;if(ston)st=4;bool slab=st==9,gold=st==10,hotel=st==11;if(slab)st=0;if(gold)st=3;if(hotel)st=4;
      vec3 V=normalize(cameraPosition-vWp),N=normalize(vNw),Tg=vec3(N.z,0.,-N.x);vec3 vt=vec3(dot(V,Tg),V.y,max(dot(V,N),.05));
      float r0=h1(sd),r1=h1(sd+3.1),r2=h1(sd+7.7);
      float fh=3.,bw=3.4;vec4 wr=vec4(.2,.8,.3,.85);vec3 wall=vec3(.7),glass=vec3(.05,.065,.075);float gm=.35,frame=.05,mull=2.;
      vec3 brick=mix(mix(texture2D(tBrick,vF*.95).rgb,texture2D(tBrick,vF*.95+vec2(.37,.5)*floor(vF.yx*.21)).rgb,.5),texture2D(tBrick,vF*.95,9.).rgb,.42)*(.80+.34*texture2D(tConc,vF*.021+sd).r),conc=texture2D(tConc,vF*.05).rgb*.55+.62;
      if(st==0){fh=2.9;bw=3.8;wr=vec4(.05,.95,.34,.93);wall=pal(r0,vec3(.80,.77,.70),vec3(.76,.76,.75),vec3(.82,.79,.74),vec3(.73,.71,.67))*conc;
        float tone=step(HT*.86,vF.y);float band=step(.5,r2)*step(abs(vF.x/max(L,1.)-.5),.16);wall=mix(wall,wall*mix(vec3(.62,.50,.40),vec3(.45,.56,.68),step(.5,r1)),max(tone,band)*.85);wall=mix(wall,wall*vec3(.70,.64,.58),step(vF.y,fh*3.));frame=.035;}
      else if(st==1){fh=3.;bw=3.1+r1;wr=vec4(.2,.8,.32,.82);wall=brick*pal(r0,vec3(.86,.47,.36),vec3(1.05,.93,.80),vec3(.72,.42,.34),vec3(1.12,1.08,1.02));
        // 화강석·타일·도장 외벽을 섞고, 벽돌 빌라도 1층은 돌로 두른 경우가 많다
        float mk=h1(sd+11.3);bool gr=mk>.72;float gy=vF.y;if(gr||(mk>.3&&vF.y<fh)){vec2 gq=vF/vec2(.9,.45);gq.x+=.5*mod(floor(gq.y),2.);vec2 gi=floor(gq),gf=abs(fract(gq)-.5);float gw=max(fwidth(vF.x),fwidth(vF.y));float gj=max(smoothstep(.49-gw,.494,gf.x),smoothstep(.482-gw*2.,.488,gf.y))*(1.-smoothstep(.06,.4,gw));wall=pal(h1(sd+5.),vec3(.70,.68,.64),vec3(.62,.58,.54),vec3(.55,.56,.57),vec3(.74,.69,.61))*(.90+.16*h2(gi+sd))*(1.-.2*gj)*(conc*.5+.5);}
        else if(mk<.10)wall=pal(r1,vec3(.88,.84,.76),vec3(.80,.80,.79),vec3(.84,.74,.62),vec3(.72,.76,.76))*conc;}
      else if(st==2){fh=3.6;bw=3.4;wr=r1<.5?vec4(.03,.97,.28,.92):vec4(.12,.88,.26,.86);wall=pal(r0,vec3(.72,.71,.69),vec3(.60,.52,.45),vec3(.80,.78,.74),vec3(.42,.43,.46))*conc;if(r2>.7)wall=brick*vec3(.9,.72,.6);}
      else if(st==3){fh=4.;bw=1.6;wr=vec4(.03,.97,.0,1.);wall=pal(r0,vec3(.55,.58,.6),vec3(.30,.32,.35),vec3(.62,.6,.56),vec3(.75,.76,.77));glass=pal(r1,vec3(.03,.06,.09),vec3(.03,.07,.07),vec3(.05,.05,.055),vec3(.04,.07,.11));gm=.62;mull=1.;}
      else if(st==4){fh=3.4;bw=3.7;wr=vec4(.14,.86,.24,.88);wall=pal(r0,vec3(.78,.72,.63),vec3(.70,.69,.67),vec3(.83,.80,.75),vec3(.52,.44,.38))*conc;}
      else if(st==5){fh=6.;bw=3.;wr=vec4(.02,.98,.05,.97);wall=pal(r0,vec3(.80,.78,.75),vec3(.62,.58,.53),vec3(.82,.82,.81),vec3(.70,.62,.52));gm=.5;mull=2.;}
      else if(st==6){fh=3.6;bw=4.2;wr=vec4(.08,.92,.3,.86);wall=pal(r0,vec3(.80,.70,.56),vec3(.78,.77,.74),vec3(.70,.45,.36),vec3(.82,.79,.70))*conc;mull=3.;}
      else if(st==8){fh=3.8;bw=3.2;wr=vec4(.22,.78,.22,.84);wall=pal(r0,vec3(.95,.78,.58),vec3(.72,.84,.86),vec3(.94,.70,.66),vec3(.95,.90,.74))*conc;float bt=step(vF.y,.9);wall=mix(wall,vec3(.55,.46,.40)*conc,bt);wall=mix(wall,vec3(.95,.93,.88),step(HT-.7,vF.y));}
      else{wall=vec3(.62,.64,.66);blank=true;}
      if(slab){bw=4.2;fh=2.9;mull=4.;wr=vec4(.015,.985,.40,.965);wall=vec3(.86,.82,.75)*conc;frame=.03;glass=mix(vec3(.10,.075,.055),vec3(.05,.085,.085),step(.72,h2(floor(vec2(vF.x/8.4,vF.y/2.9))+sd)));}
      if(st==0&&blank)wall=(slab?vec3(1.02,1.,.95):vec3(.90,.845,.81))*conc;
      if(gold){bw=1.5;fh=3.7;mull=1.;wr=vec4(.02,.98,.40,.97);wall=mix(vec3(.47,.375,.215),vec3(.55,.45,.28),h2(floor(vF/vec2(1.5,3.7))+sd))*(1.-.25*step(.95,fract(vF.x/1.5)));wall=mix(wall,vec3(.62,.63,.62),step(fract(vF.x/9.),.05));glass=mix(vec3(.10,.12,.12),vec3(.22,.21,.17),step(.6,h2(floor(vF/vec2(1.5,3.7))+sd*2.)));gm=.6;frame=.03;}
      if(hotel){fh=3.35;bw=3.2;mull=1.;wr=vec4(.27,.73,.27,.72);wall=vec3(1.24,1.20,1.12)*conc;}
      float lad=0.;if(pod){fh=4.6;bw=1.55;mull=1.;wr=vec4(.02,.98,.03,.97);wall=vec3(.30,.29,.25);glass=vec3(.075,.085,.07);gm=.62;frame=.03;lad=step(abs(vF.x/max(L,1.)-.5)*L,3.4)*step(36.,L);if(lad>.5){fh=3.1;bw=3.4;mull=1.;wr=vec4(.16,.84,.24,.84);wall=vec3(1.16,1.15,1.11)*conc;}}
      if(ston){fh=5.4;bw=5.2;mull=4.;frame=.035;wr=vec4(.16,.84,.16,.86);vec2 pq=vF/vec2(1.5,.75);vec2 pg=abs(fract(pq)-.5);float pw=max(fwidth(pq.x),fwidth(pq.y));wall=vec3(1.10,1.05,.96)*conc*(.94+.1*h2(floor(pq)+sd))*(1.-.22*max(smoothstep(.485-pw,.495,pg.x),smoothstep(.47-pw*2.,.49,pg.y))*(1.-smoothstep(.1,.5,pw)));}
      if(st==1&&r2>.6||st==6)wall*=.95;
      wall*=st==1?.94:st==2?.86:.74;float nb=max(1.,floor(L/bw+.5));bw=L/nb;float nf=max(1.,floor((HT-1.1)/fh+.5));float fv=(HT-1.1)/nf;
      vec2 c=vec2(vF.x/bw,vF.y/fv),w=vec2(fwidth(c.x),fwidth(c.y))+1e-4,id=floor(c),f=fract(c);float far=smoothstep(.45,1.4,max(w.x,w.y));
      float top=step(nf,id.y);
      if(st==0&&!slab){float k=mod(id.x,4.);bool wide=k<.5||k>2.5;wr=wide?vec4(.03,.97,.30,.93):vec4(.20,.80,.38,.88);if(!wide)mull=2.;else mull=3.;}
      bool shop=(st==2||(st==1&&r2>.72))&&id.y<.5;if(shop){wr=vec4(.03,.97,.03,.72);gm=.25;}
      bool solidB=(st==5&&h2(floor(vec2(c.x/6.,c.y))+sd)<.62)||(st==0&&!slab&&h2(vec2(id.x,sd))<.10);
      if(st==8){float ax=(f.x-.5)*bw;wr.w=min(wr.w,.62+sqrt(max(0.,.8-ax*ax))/fv);}float inX=bx(f.x,wr.x,wr.y,w.x),inY=bx(f.y,wr.z,wr.w,w.y),win=mix(inX*inY,(wr.y-wr.x)*(wr.w-wr.z),far);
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
      float slb=bx(f.y,0.,.05,w.y);wall*=1.-.12*slb*(1.-far);float grime=texture2D(tConc,vec2(vF.x*.05,vF.y*.012)+sd).r;wall*=.93+.12*grime;wall*=mix(.72,1.,smoothstep(0.,2.2,vF.y));
      if(st==3){float sp=bx(f.y,0.,.22,w.y);roomC=mix(roomC,glass*1.4,sp);on*=1.-sp;}
      vec3 inner=glass+roomC*.11;vec3 col=mix(wall*.42,mix(inner,frC,fr),glassIn);diffuseColor.rgb=mix(wall,col,win);
      float gl=win*glassIn*(1.-fr);vec3 emi=lamp*roomC*on*gl*uNight*mix(1.25,.9,far)*(cur>.5?.55:1.);
      // 간판: 상가 1층 위 + 일부 위층
      if((st==2||(st==1&&r2>.72))&&!blank&&!real){float sw=max(bw,3.);vec2 sc=vec2(vF.x/sw,0.);float sid=floor(sc.x),fy=vF.y-fv*.76;float has=step(.12,h2(vec2(sid,sd)));
        if(id.y>.5&&id.y<4.5&&st==2){fy=(f.y-.0)*fv-.05;has=step(.62,h2(vec2(sid,id.y+sd)));}else if(id.y>.5)has=0.;
        float sy=fy/.86,sx=(fract(sc.x)-.04)/.92;if(has>.5&&sy>0.&&sy<1.&&sx>0.&&sx<1.){float k=floor(h2(vec2(sid+.5,id.y*3.+sd))*32.);vec2 cell=vec2(mod(k,4.),floor(k/4.));
          vec3 sg=texture2D(tSign,vec2((cell.x+sx)/4.,1.-(cell.y+1.-sy)/8.)).rgb;diffuseColor.rgb=sg*.85;gl=0.;emi=sg*uNight*1.1;}}
      if(shop&&far<1.){float kd=floor(h2(vec2(floor(id.x*.5),sd+2.))*8.),hy=clamp(hit.y/(fv*.80),0.,1.);vec3 sc3;
        if(tt==ty)sc3=rd.y>0.?mix(vec3(.62,.60,.56),vec3(1.5,1.42,1.28),step(.7,fract(hit.x*.8))*step(.3,fract(hit.z*.7))):vec3(.42,.36,.29)*(.9+.2*step(.5,fract(hit.x*1.6)));
        else{vec2 iu=vec2(clamp((tt==tx?hit.z/RD:hit.x/bw),.01,.99),clamp(hy,.01,.99));sc3=texture2D(tInt,vec2((mod(kd,4.)+iu.x)/4.,1.-(floor(kd/4.)+1.-iu.y)/2.),-.5).rgb*(tt==tx?.62:1.);}
        sc3*=mix(1.,.62,hit.z/RD);sc3=mix(sc3,vec3(.42,.38,.33),far);emi+=sc3*vec3(1.,.95,.86)*gl*mix(.40,.85,uNight);}
      if(top>.5&&st!=3)diffuseColor.rgb=wall*.93;
      // 창 위 물끊기 그늘, 창 아래 빗물 자국
      if(!blank&&st!=3){float nr=1.-far;float sill=bx(f.y,wr.z-.045,wr.z,w.y)*inX*(1.-win)*nr;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.65,.62),sill*.7*(1.-top));
        float str=texture2D(tConc,vec2(vF.x*.9,vF.y*.02+sd)).r;diffuseColor.rgb*=1.-(slab||hotel?.08:.22)*(1.-win)*inX*nr*smoothstep(wr.z,0.,f.y)*(1.-smoothstep(.3,.75,str));}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      // 유리 한 장마다 조금씩 다른 각도 → 반사가 실제 유리벽처럼 조각난다
      if(gl>.01){float mi=floor(mx+floor((fi.x-wr.x)/(wr.y-wr.x)*mull));vec2 j=vec2(h2(id+mi*.37+sd),h2(id*1.31+mi*.71+sd))-.5;vec2 wv=vec2(sin(vF.x*2.1+sd)+sin(vF.y*3.3),sin(vF.y*2.7+sd)+sin(vF.x*1.7))*.004;vec3 up=vec3(0.,1.,0.),wn=normalize(N+Tg*(j.x*.05+wv.x)*(1.-far)+up*(j.y*.045+wv.y)*(1.-far));normal=normalize(mix(normal,normalize((viewMatrix*vec4(wn,0.)).xyz),gl));}
      else if(far<.9){float hb=dot(diffuseColor.rgb,vec3(.33));vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);vec3 rx=cross(dpy,normal),ry=cross(normal,dpx);float dt=dot(dpx,rx);vec3 gr=sign(dt)*(dFdx(hb)*rx+dFdy(hb)*ry);normal=normalize(abs(dt)*normal-gr*.02*(1.-far));}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.86,.06,gl);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gl*gm;if(gl>.01)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(1.-gm)+(gold?vec3(.66,.58,.42):vec3(.42,.47,.52))*gm*(st==3?.8:.5),gl);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=emi;');
  };
  return m;
}
// 옥상: 한국 빌라 특유의 초록 방수 페인트 / 콘크리트
function roofMat() {
  const m = new THREE.MeshStandardMaterial({ roughness: .93, vertexColors: true, map: tex('concrete.jpg') });
  return m;
}
// 아파트 옆벽의 동 번호. 지도에 이름이 있는 동만 실제 번호를 그린다
const GL = '0123456789동';
function numMat() { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...GL].forEach((s, i) => { g.font = `800 ${i > 9 ? 84 : 122}px "Noto Sans KR","IBM Plex Sans KR",sans-serif`; g.fillText(s, (i % 8) * 128 + 64, (i >> 3) * 128 + 68); }); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return new THREE.MeshStandardMaterial({ color: 0x2f4a66, alphaMap: t, alphaTest: .5, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }); }
export function buildBuildings(scene, rows, skip, roofs = {}) {
  const nm = numMat();
  const TILE = 260, tiles = new Map(), fm = facadeMat(), rm = roofMat(), chunks = new Map(), all = [];
  const shape = new THREE.Shape();
  rows.forEach((b, i) => {
    let [st, h, mh, y0, name, rings] = b; if (name === '_dup') return; const sv = st; if (st === 9) st = 0; else if (st === 10) st = 3; else if (st === 11 || st === 13) st = 4; else if (st === 12) st = 3; const real = b[6] ? 40 : 0; const hand = sv === 14; const sd = hash(i) * 97 + 1, R = rings.map(r => { const o = []; for (let k = 0; k < r.length; k += 2) o.push([r[k] / 100, r[k + 1] / 100]); return o; });
    let cx = 0, cz = 0; R[0].forEach(p => { cx += p[0]; cz += p[1]; }); cx /= R[0].length; cz /= R[0].length; if (skip(cx, cz, name)) return;
    // 매직아일랜드: 지도에는 외곽선만 있어 놀이공원 건물풍의 낮은 파스텔 건물로 (모양은 추정)
    const stage = name.includes('놀이마당'), isle = stage; if (isle) { st = 8; h = stage ? 11 : 5.5 + hash(i * 3.7) * 5; }
    const svv = isle ? 8 : sv;
    const key = Math.floor(cx / TILE) + ',' + Math.floor(cz / TILE); let t = tiles.get(key); if (!t) tiles.set(key, t = { w: new Geo({ aB: 4 }), r: new Geo({ color: 3 }), q: new Geo({ color: 3 }), n: new Geo(), d: new Geo({ color: 3 }), s: new Geo() });
    const base = y0 + mh - (mh ? 0 : 1.2), top = y0 + h, par = st > 6 ? 0 : st === 0 ? 1.2 : .9;
    if (hand) { const rec = { R, y0: base, y1: top, name: name.slice(1), cx, cz, h, st: 3 }; all.push(rec); reg(rec); return; }
    let maxL = 0; R.forEach(r => r.forEach((p, k) => { const q = r[(k + 1) % r.length]; maxL = Math.max(maxL, Math.hypot(q[0] - p[0], q[1] - p[1])); }));
    R.forEach((r, ri) => {
      let ar = 0; r.forEach((p, k) => { const q = r[(k + 1) % r.length]; ar += p[0] * q[1] - q[0] * p[1]; }); const cw = (ar > 0) === (ri === 0);
      r.forEach((p, k) => {
        let q = r[(k + 1) % r.length], a = p; if (cw) [a, q] = [q, p]; const L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < .05) return; const n = [-(q[1] - a[1]) / L, 0, (q[0] - a[0]) / L];
        if (st === 0 && L > 8 && L < 17 && maxL > 24 && /^\d+동$/.test(name)) { const S = Math.min(3.4, L / name.length * .8), y = top - 4 - S, w = S * .62; [...name].forEach((ch, j) => { const e = (j - (name.length - 1) / 2) * w, g = GL.indexOf(ch), u = (g % 8) / 8, v = 1 - ((g >> 3) + 1) / 2, d = [(q[0] - a[0]) / L, (q[1] - a[1]) / L], P = (o, h) => [a[0] + d[0] * (L / 2 + e + o) + n[0] * .04, y + h, a[1] + d[1] * (L / 2 + e + o) + n[2] * .04]; t.n.quad(P(-S / 2, 0), P(S / 2, 0), P(S / 2, S), P(-S / 2, S), n, [[u, v], [u + .125, v], [u + .125, v + .5], [u, v + .5]]); }); }
        const blank = L < 1.2 || st !== 8 && L < 1.6 || (st === 0 && L < 15 && maxL > 24) || (st === 1 && hash(i * 3 + k) < .22) ? 20 : 0, ex = { aB: [L, h - mh, sd, svv + blank + real] }, v0 = mh ? 0 : -1.2, v1 = h - mh + par;
        t.w.quad([a[0], base, a[1]], [q[0], base, q[1]], [q[0], top + par, q[1]], [a[0], top + par, a[1]], n, [[0, v0], [L, v0], [L, v1], [0, v1]], ex);
        // 외벽 부착물: 실외기, 빗물 홈통, 돌출 간판
        if (!mh && h > 6 && (st === 1 || st === 2) && L > 3.4) { const d = [(q[0] - a[0]) / L, (q[1] - a[1]) / L], ay = -Math.atan2(d[1], d[0]), W = (u, y, o) => [a[0] + d[0] * u + n[0] * o, y0 + y, a[1] + d[1] * u + n[2] * o], fh = st === 1 ? 3 : 3.6, nf = Math.max(1, Math.floor((h - 1.1) / fh + .5)), fv = (h - 1.1) / nf, hs = i * 3.7 + k * 11.3; if (hash(hs) < .6) t.d.box(...W(.3, h / 2, .07), .09, h, .09, ay, { color: [.62, .60, .55] });
          for (let f = 1; f < nf; f++) if (hash(hs + f * 5.1) < .42) { const u = .8 + hash(hs + f * 2.3) * (L - 1.6), c = W(u, f * fv + .45, .28); t.d.box(...c, .82, .56, .32, ay, { color: [.74, .73, .69] }); t.d.box(...W(u - .1, f * fv + .45, .445), .46, .46, .012, ay, { color: [.16, .16, .17] }); t.d.box(...W(u, f * fv + .13, .28), .9, .05, .4, ay, { color: [.30, .31, .32] }); }
          if (st === 2 && !real && L > 7 && hash(hs + 1.7) < .55) for (let j = 0; j < 1 + hash(hs + 9) * 3; j++) { const u = j % 2 ? L - .4 : .4, y = 4.4 + j * 1.15, g = Math.floor(hash(hs + j * 4.4) * 32), U0 = (g % 4) / 4, V0 = 1 - ((g >> 2) + 1) / 8; t.d.box(...W(u, y, .75), .16, 1, 1.15, ay, { color: [.2, .2, .21] }); for (const e of [-1, 1]) { const P = (o, v) => W(u + e * .085, y + v, .75 + o), A = [P(.55 * -e, -.46), P(.55 * e, -.46), P(.55 * e, .46), P(-.55 * e, .46)]; t.s.quad(...(e > 0 ? [A[1], A[0], A[3], A[2]] : [A[1], A[0], A[3], A[2]]), [d[0] * e, 0, d[1] * e], [[U0 + .005, V0 + .022], [U0 + .245, V0 + .022], [U0 + .245, V0 + .12], [U0 + .005, V0 + .12]]); } } }
        if (par) { const ix = -n[0] * .22, iz = -n[2] * .22, C = { color: [.62, .61, .59] }; t.q.quad([a[0], top + par, a[1]], [q[0], top + par, q[1]], [q[0] + ix, top + par, q[1] + iz], [a[0] + ix, top + par, a[1] + iz], [0, 1, 0], null, C); t.q.quad([q[0] + ix, top, q[1] + iz], [a[0] + ix, top, a[1] + iz], [a[0] + ix, top + par, a[1] + iz], [q[0] + ix, top + par, q[1] + iz], [-n[0], 0, -n[2]], null, C); }
      });
    });
    const vv = R.map(r => r.map(p => new THREE.Vector2(p[0], p[1]))); if (!THREE.ShapeUtils.isClockWise(vv[0])) vv[0].reverse(); vv.slice(1).forEach(o => { if (THREE.ShapeUtils.isClockWise(o)) o.reverse(); });
    const f = THREE.ShapeUtils.triangulateShape(vv[0], vv.slice(1)), flat = vv.flat(), o = t.r.count, g = hash(i * 7.3), rc = (st === 1 && g < .62) || (st === 2 && g < .3) ? [.24 + g * .1, .52, .36] : st === 0 ? [.62, .60, .57] : [.55 + g * .1, .54 + g * .1, .52 + g * .1];
    const rs = roofs[i]; if (rs) rs.forEach((v, k) => { rc[k] = Math.min(.95, Math.max(.13, v * 1.35)); });
    flat.forEach(p => t.r.vert([p.x, top, p.y], [0, 1, 0], [p.x * .12, p.y * .12], { color: rc })); f.forEach(q => { const [a, b2, c] = q.map(k => flat[k]), s = (b2.x - a.x) * (c.y - a.y) - (b2.y - a.y) * (c.x - a.x); t.r.i.push(o + q[0], o + (s > 0 ? q[2] : q[1]), o + (s > 0 ? q[1] : q[2])); });
    if (isle) { const r = R[0], xs = r.map(p => p[0]), zs = r.map(p => p[1]), D = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)), H = stage ? 7 : Math.min(9, D * (.22 + hash(i * 9.1) * .3)), c = stage ? [.9, .9, .9] : [[.34, .62, .74], [.48, .68, .74], [.30, .54, .70], [.58, .55, .46], [.42, .62, .60]][i % 5], o = stage || D < 22 ? 0 : .55; const K = p => [cx + (p[0] - cx) * o, top + H * (1 - o * .4), cz + (p[1] - cz) * o]; r.forEach((p, k) => { const q = r[(k + 1) % r.length], a = [p[0], top - .05, p[1]], b2 = [q[0], top - .05, q[1]], c2 = K(q), d2 = K(p), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let n = [(q[1] - p[1]) / l, 1, -(q[0] - p[0]) / l]; if (n[0] * (p[0] - cx) + n[2] * (p[1] - cz) < 0) n = [-n[0], 1, -n[2]]; const m = Math.hypot(...n); n = n.map(v => v / m); const cr = (b2[2] - a[2]) * (d2[0] - a[0]) - (b2[0] - a[0]) * (d2[2] - a[2]); const uv = [[0, 0], [l * .2, 0], [l * .2, 1], [0, 1]]; cr > 0 ? t.r.quad(a, b2, c2, d2, n, uv, { color: c }) : t.r.quad(b2, a, d2, c2, n, uv, { color: c }); }); if (o) { const s = t.r.count; flat.forEach(p => t.r.vert(K([p.x, p.y]), [0, 1, 0], [p.x * .12, p.y * .12], { color: c })); const src = t.r.i.length; for (let k = 0; k < f.length; k++) { const [a, b2, c3] = f[k].map(k2 => flat[k2]), g2 = (b2.x - a.x) * (c3.y - a.y) - (b2.y - a.y) * (c3.x - a.x); t.r.i.push(s + f[k][0], s + f[k][g2 > 0 ? 2 : 1], s + f[k][g2 > 0 ? 1 : 2]); } } }
    // 옥탑: 계단실, 물탱크, 실외기
    const inside = (x, z) => { let c = false; const r = R[0]; for (let a = 0, b2 = r.length - 1; a < r.length; b2 = a++) if ((r[a][1] > z) !== (r[b2][1] > z) && x < (r[b2][0] - r[a][0]) * (z - r[a][1]) / (r[b2][1] - r[a][1]) + r[a][0]) c = !c; return c; };
    let e0 = R[0][0], e1 = R[0][1], bl = 0; R[0].forEach((p, k) => { const q = R[0][(k + 1) % R[0].length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > bl) { bl = l; e0 = p; e1 = q; } }); const ry = -Math.atan2(e1[1] - e0[1], e1[0] - e0[0]), rr = rng(i + 5);
    if (st < 7 && bl > 5 && inside(cx, cz)) {
      const wh = { color: [.70, .69, .66] }, s = Math.min(bl * .22, 7), hh = st === 0 || h > 30 ? 4.2 : 2.6; t.q.box(cx, top + hh / 2, cz, Math.max(2.6, s), hh, Math.max(2.4, Math.min(s, 4.5)), ry, wh, .12);
      for (let k = 0; k < (h > 30 ? 5 : 3); k++) { const d = (rr() - .5) * bl * .7, e = (rr() - .5) * 4, x = cx + Math.cos(ry) * d + Math.sin(ry) * e, z = cz - Math.sin(ry) * d + Math.cos(ry) * e; if (inside(x, z)) { if (k === 0 && st === 1) t.q.add(CYL, new THREE.Matrix4().compose(new THREE.Vector3(x, top + 1, z), new THREE.Quaternion(), new THREE.Vector3(.8, 1.6, .8)), { color: [.16, .34, .62] }); else t.q.box(x, top + .5, z, 1 + rr(), 1, .8, ry, { color: [.78, .78, .76] }, .12); } }
      if (h > 28 && bl > 25) for (const q of [-.32, .32]) { const x = cx + Math.cos(ry) * bl * q, z = cz - Math.sin(ry) * bl * q; if (inside(x, z)) t.q.box(x, top + 1.8, z, 6, 3.6, 5, ry, wh, .12); }
    }
    const rec = { R, y0: base, y1: top + par, name, cx, cz, h, st }; all.push(rec); reg(rec);
  });
  function reg(rec) { const R = rec.R; const C = 52, xs = R[0].map(p => p[0]), zs = R[0].map(p => p[1]); for (let a = Math.floor(Math.min(...xs) / C); a <= Math.floor(Math.max(...xs) / C); a++) for (let b2 = Math.floor(Math.min(...zs) / C); b2 <= Math.floor(Math.max(...zs) / C); b2++) { const k = a + ',' + b2; (chunks.get(k) || chunks.set(k, []).get(k)).push(rec); }
  }
  const dm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), sm = new THREE.MeshStandardMaterial({ map: signAtlas(), emissiveMap: signAtlas(), emissive: 0xffffff, emissiveIntensity: 0, side: 2, roughness: .5 });
  for (const t of tiles.values()) { if (t.d.count) { const o = mesh(t.d, dm); o.userData.lod = 190; scene.add(o); } if (t.s.count) { const o = mesh(t.s, sm, false); o.userData.lod = 260; scene.add(o); } scene.add(mesh(t.w, fm)); scene.add(mesh(t.r, rm, false)); const q = mesh(t.q, rm); q.userData.lod = 650; scene.add(q); if (t.n.count) { const o = mesh(t.n, nm, false); o.userData.lod = 700; scene.add(o); } }
  return { chunks, all, fm, sm };
}
const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);

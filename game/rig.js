// 캐릭터 모형, 관절, 영웅별 고유 모션
/* ---------- 도형 도구: 조각은 [도형, 색, x, y, z, rx, rz, 외곽선 없음] ---------- */
const INK='#15121f';
let DET=1; // 많이 그리는 병사와 적은 면 수를 줄인다
const seg=q=>Math.max(5,Math.round(q*DET));
const eg=(x,y,z,q=14)=>new THREE.SphereGeometry(1,seg(q),Math.max(4,seg(q-4))).scale(x,y,z);
const cy=(a,b,h,q=12)=>new THREE.CylinderGeometry(a,b,h,seg(q));
const co=(r,h,q=8)=>new THREE.ConeGeometry(r,h,seg(q));
const bx=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
const rk=r=>new THREE.DodecahedronGeometry(r,0);
const oc=(x,y,z)=>new THREE.OctahedronGeometry(1).scale(x,y,z);
const dome=(r,cut=1.6,q=14)=>new THREE.SphereGeometry(r,seg(q),seg(7),0,6.2832,0,cut);
const tor=(r,t,arc=6.2832)=>new THREE.TorusGeometry(r,t,DET<1?4:6,seg(18),arc);
// 회전체: [반지름, 높이] 목록
const la=(p,sx=1,sz=1,q=14)=>{let a=0;for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length];a+=u[0]*v[1]-v[0]*u[1]}if(a<0)p=[...p].reverse();return new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),seg(q)).scale(sx,1,sz)};
// 모서리가 둥근 상자
function rb(x,y,z,r=.04){const n=DET<1?2:3,g=new THREE.BoxGeometry(x,y,z,n,n,n),a=g.attributes.position,b=g.attributes.normal,v=new THREE.Vector3(),i=new THREE.Vector3(),l=(t,m)=>Math.max(-m,Math.min(m,t));
  for(let k=0;k<a.count;k++){v.fromBufferAttribute(a,k);i.set(l(v.x,x/2-r),l(v.y,y/2-r),l(v.z,z/2-r));v.sub(i);if(v.lengthSq()<1e-9)v.fromBufferAttribute(b,k);v.normalize();a.setXYZ(k,i.x+v.x*r,i.y+v.y*r,i.z+v.z*r);b.setXYZ(k,v.x,v.y,v.z)}return g}
// 가장자리를 깎은 판
const slab=(pts,d=.04,bev=.012)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),D=DET<1;return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:!D,bevelThickness:bev,bevelSize:bev,bevelSegments:1}).translate(0,0,-d/2)};
// 끝으로 갈수록 가늘어지는 휜 뿔
function horn(pts,r0,r1=.004){const n=DET<1?4:8,c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(c,n,1,6),a=g.attributes.position,v=new THREE.Vector3(),q=new THREE.Vector3();
  for(let i=0;i<a.count;i++){const t=Math.floor(i/7)/n;c.getPointAt(t,q);v.fromBufferAttribute(a,i).sub(q).multiplyScalar(r0+(r1-r0)*t).add(q);a.setXYZ(i,v.x,v.y,v.z)}return g}
const mix=(a,b,t)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
const dark=(c,k=.7)=>'#'+new THREE.Color(c).multiplyScalar(k).getHexString();
function raw(p,n,c){const g=new THREE.BufferGeometry();for(const [k,d] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new THREE.Float32BufferAttribute(d,3));return g}
// hull이 있으면 외곽선 껍데기. 아니면 조각마다 아래쪽을 어둡게 칠해 입체감을 준다
function merge(parts,hull){
  const p=[],n=[],c=[],v=new THREE.Vector3(),cool=new THREE.Color('#2a1f5c'),ink=new THREE.Color(INK),k=new THREE.Color(),q=new THREE.Color();
  for(const [geo,col,x=0,y=0,z=0,rx=0,rz=0,bare] of parts){
    if(hull&&bare)continue;
    const g=geo.index?geo.toNonIndexed():geo.clone();
    if(hull){g.computeBoundingBox();const m=g.boundingBox.getCenter(new THREE.Vector3()),a=g.attributes.position;
      for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).sub(m);const l=v.length()||1;v.multiplyScalar((l+hull)/l).add(m);a.setXYZ(i,v.x,v.y,v.z)}}
    if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);
    g.computeBoundingBox();const lo=g.boundingBox.min.y,hi=Math.max(1e-3,g.boundingBox.max.y-lo);g.translate(x,y,z);
    const a=g.attributes.position.array,b=g.attributes.normal.array;k.set(col);if(hull)k.lerp(ink,.8);
    for(let i=0;i<a.length;i+=3){p.push(a[i],a[i+1],a[i+2]);n.push(b[i],b[i+1],b[i+2]);
      if(hull){c.push(k.r,k.g,k.b);continue}if(bare){c.push(k.r*1.15,k.g*1.15,k.b*1.15);continue}
      const s=((a[i+1]-y-lo)/hi)*.6+(b[i+1]*.5+.5)*.4;q.copy(k).lerp(cool,(1-s)*.34).multiplyScalar(.86+s*.24);c.push(q.r,q.g,q.b)}
  }
  return raw(p,n,c);
}
// 영웅 재질: 부드러운 명암 단계와 테두리 빛
function heroMaterials(){
  const t=new THREE.DataTexture(new Uint8Array([158,196,232,255]),4,1,THREE.LuminanceFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
  const m=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:t});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\nfloat rm=1.-saturate(dot(normalize(normal),normalize(vViewPosition)));rm=smoothstep(.55,1.,rm)*(.35+.65*saturate(normal.y+.3));float sp=pow(saturate(dot(normalize(normal),normalize(normalize(vViewPosition)+vec3(-.4,.75,.55)))),42.);gl_FragColor.rgb+=rm*.42*vec3(.75,.88,1.)+smoothstep(.3,.65,sp)*.3;')};
  return [m,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})];
}

/* ---------- 관절 ---------- */
const HIP=.44;
const PIV={torso:[0,HIP,0],head:[0,.43,0],armR:[.285,.345,0],armL:[-.285,.345,0],foreR:[0,-.19,0],foreL:[0,-.19,0],wpR:[0,-.21,0],wpL:[0,-.21,0],legR:[.12,HIP,0],legL:[-.12,HIP,0],shinR:[0,-.2,0],shinL:[0,-.2,0],cape:[0,.37,.15],wingR:[.09,.27,.17],wingL:[-.09,.27,.17]};
const PARENT={torso:'root',head:'torso',armR:'torso',armL:'torso',foreR:'armR',foreL:'armL',wpR:'foreR',wpL:'foreL',legR:'root',legL:'root',shinR:'legR',shinL:'legL',cape:'torso',wingR:'torso',wingL:'torso'};
const AIM=h=>h.wp==='bow'||h.wp==='crossbow';
function limbs(h){
  const B={};for(const k in PIV)B[k]=[];
  const M=h.metal,T=h.trim,S=h.skin,Cl=h.cloth,lea=h.leather||'#5a3b28',G=h.rock,t=(...x)=>B.torso.push(x),hd=(...x)=>B.head.push(x);
  const plate=!h.bare&&(!h.robe||h.robe<1);
  // 다리
  for(const [q,l,s] of[[1,B.legR,B.shinR],[-1,B.legL,B.shinL]]){
    if(G){l.push([rk(.12),S,0,-.08,0]);s.push([rk(.13),M,0,-.05,0],[rb(.24,.13,.3,.04),dark(S,.8),0,-.175,-.04]);continue}
    l.push([la([[0,-.21],[.075,-.2],[.105,-.06],[.11,.02],[0,.06]],1,1.05,10),h.pants||dark(Cl,.75),0,0,0]);
    s.push([la([[0,-.2],[.07,-.19],[.082,-.06],[.098,0],[.1,.03],[0,.035]],1,1.05,10),h.bare?lea:plate?M:lea,0,0,0],[rb(.155,.11,.27,.05),plate?dark(M,.72):dark(lea,.8),0,-.185,-.045],[tor(.097,.016).rotateX(1.57),T,0,.02,0]);
    if(plate){s.push([oc(.055,.075,.05),T,0,.02,-.095]);l.push([rb(.15,.17,.05,.03),M,q*.015,-.06,-.095,.12,q*.12])}
  }
  // 몸통
  if(G){t(rk(.3),S,0,.24,0);t(rk(.2),M,0,.06,.0);t(rk(.17),M,.12,.33,-.13);t(rk(.17),M,-.12,.33,-.13);t(oc(.07,.09,.05),T,0,.25,-.29,0,0,1);for(const [x,y,z,r] of[[.2,.45,.08,.09],[-.17,.47,.05,.11],[.02,.48,.13,.08]])t(eg(r,r*.5,r,8),T,x,y,z);if(h.evo)for(let i=0;i<4+h.evo*3;i++){const a=i*2.4;t(oc(.05,.16+.05*(i%3),.05),i%2?h.fx:T,Math.cos(a)*.17,.46+.03*(i%3),.1+Math.abs(Math.sin(a))*.13,.5,-Math.cos(a)*.7,1)}floats(h,t)}
  else{
    t(la([[0,-.03],[.16,-.02],[.145,.06],[.185,.2],[.215,.3],[.15,.385],[.07,.44],[0,.445]],1.08,.78),h.bare?S:Cl);
    t(la([[.15,-.02],[.178,-.015],[.178,.05],[.15,.055]],1.06,.84),lea);t(rb(.1,.085,.04,.02),T,0,.018,-.15);
    if(h.bare){for(const q of[-1,1])t(eg(.105,.075,.05,10),mix(S,'#ffffff',.08),q*.095,.275,-.135,0,0,1);for(let i=0;i<2;i++)for(const q of[-1,1])t(eg(.045,.03,.02,7),mix(S,'#ffffff',.05),q*.045,.17-i*.065,-.135,0,0,1);t(rb(.06,.52,.035,.015),lea,.0,.2,-.165,-.1,.62);t(eg(.045,.045,.025,8),M,-.0,.215,-.19)}
    if(h.r>=3)lux(h,t);
    if(plate){t(la([[.16,.1],[.2,.115],[.232,.23],[.236,.3],[.175,.385],[.1,.42],[.09,.41]],1.08,.86),M);t(slab([[-.028,.0],[0,-.05],[.028,0],[.02,.17],[-.02,.17]],.02),T,0,.19,-.205,.1,0,1);t(oc(.04,.05,.03),h.gem||T,0,.31,-.21,0,0,1);t(tor(.115,.022).rotateX(1.57),T,0,.405,0);for(const q of[-1,1])t(rb(.13,.17,.04,.03),M,q*.09,-.08,-.125,-.18,q*.16)}
    if(h.robe){const L=h.robe;t(la([[.15,.03],[.2,-.08],[.235,-.2*L],[.29,-.38*L],[.27,-.385*L],[.12,-.1]],1,.88),Cl);t(la([[.272,-.355*L],[.3,-.36*L],[.303,-.395*L],[.27,-.4*L]],1,.88),T);if(L>=1){t(slab([[-.06,.02],[.06,.02],[.085,-.36],[0,-.42],[-.085,-.36]],.02),T,0,0,-.2,.2);t(la([[.2,.31],[.25,.28],[.255,.31],[.12,.44],[.1,.42]],1.1,.9),dark(Cl,.8));t(tor(.13,.02).rotateX(1.57),T,0,.4,0);t(oc(.045,.06,.03),h.gem||T,0,.3,-.21,0,0,1)}}
    if(h.fur)for(let i=0;i<9;i++){const a=i/9*6.283;t(co(.075,.17,5),h.fur,Math.cos(a)*.19,.39,Math.sin(a)*.15,Math.sin(a)*1.1,-Math.cos(a)*1.1)}
  }
  if(h.cape)B.cape.push([slab([[-.17,.03],[.17,.03],[.25,-.2],[.33,-.62],[.2,-.55],[.1,-.68],[0,-.57],[-.1,-.68],[-.2,-.55],[-.33,-.62],[-.25,-.2]],.025),h.cape],[slab([[-.09,-.1],[0,-.03],[.09,-.1],[.06,-.28],[0,-.36],[-.06,-.28]],.03,.004),T,0,0,.012,0,0,1]);
  if(h.tail)for(let i=0;i<6;i++)t(eg(.1-.014*i,.095-.013*i,.12,9),i%2?S:dark(S,.88),0,-.03-.055*i,.17+.125*i);
  if(h.wings)for(const [q,l] of[[1,B.wingR],[-1,B.wingL]]){const f=h.feather;
    if(f)for(let i=0;i<5;i++)l.push([slab([[0,0],[q*.09,.03],[q*(.5-.05*i),.05],[q*(.62-.06*i),0],[q*(.48-.05*i),-.05],[q*.08,-.04]],.02),i%2?h.wings:mix(h.wings,T,.25),0,.06-.055*i,.01*i,0,q*(.85-.34*i)]);
    else{l.push([slab([[0,0],[q*.24,.36],[q*.72,.5],[q*.86,.12],[q*.6,.16],[q*.52,-.12],[q*.32,.0],[q*.2,-.24]],.018),h.wings]);for(const [a,L] of[[.98,.45],[.62,.86],[.1,.62],[-.35,.36]])l.push([co(.026,L,5),M,q*Math.cos(a)*L/2,Math.sin(a)*L/2,-.02,0,q*(a-1.571)])}}
  if(!G)floats(h,t);
  if(h.ring){t(tor(.42,.018),T,0,.5,.26,0,0,1);for(let i=0;i<8;i++){const a=i*.785;t(oc(.03,.09,.02),T,Math.cos(a)*.42,.5+Math.sin(a)*.42,.26,0,a-1.571,1)}}
  // 팔
  for(const [q,a,f,w,it] of[[1,B.armR,B.foreR,B.wpR,h.wp],[-1,B.armL,B.foreL,B.wpL,h.left]]){
    if(G){a.push([rk(.21),M,q*.05,.05,0],[rk(.12),S,0,-.11,0],[eg(.12,.05,.11,8),T,q*.05,.23,0]);f.push([rk(.14),S,0,-.05,0]);w.push([rk(.2),M,0,0,0],[rk(.1),dark(M,.85),q*.08,.09,-.08]);continue}
    a.push([la([[0,-.2],[.06,-.195],[.082,-.08],[.09,0],[0,.08]],1,1,10),h.bare?S:Cl]);
    f.push([la([[0,-.19],[.052,-.18],[.075,-.07],[.066,.02],[0,.05]],1,1,10),h.bare||h.robe?S:Cl]);
    f.push(plate||h.bare?[la([[.055,-.175],[.075,-.17],[.105,-.03],[.09,-.02]],1,1,10),h.bare?lea:M]:[la([[.05,-.09],[.13,-.15],[.115,-.16],[.075,.02],[.05,.02]],1,1,10),Cl],[tor(plate||h.bare?.097:.12,.014).rotateX(1.57),T,0,plate||h.bare?-.03:-.15,0]);
    if(h.stone){a.push([rk(h.pad),h.padC,q*.05,.03,0],[rk(h.pad*.6),dark(h.padC,.85),q*.14,.14,.03],[eg(.1,.05,.1,8),T,q*.03,.17,0]);f.push([rk(.11),h.padC,0,-.09,0])}
    else if(h.pad){const r=h.pad*1.05,c=h.padC||M;if(h.r>=3)a.push([dome(r*1.18,1.35,14).scale(1.06,.62,1.06),dark(c,.82),q*.05,-.085,0,0,-q*.42],[tor(r*1.14,.018).rotateX(1.57),T,q*.045,-.09,0,0,-q*.42],[oc(.04,.055,.03),h.gem||h.fx,q*.07,.03,-r*1.02,0,0,1]);if(h.evo)for(const [u,L] of[[.2,.36],[-.35,.26],[.95,.24]])a.push([co(.045,L,6),h.evo>1?h.fx:T,q*(.08+u*.08),.17-Math.abs(u)*.07,.02,.25,-q*(.3+u),h.evo>1]);a.push([dome(r,1.75,12).scale(1.05,.9,1.05),c,q*.035,.0,0,0,-q*.32],[tor(r*.99,.02).rotateX(1.57),T,q*.02,-.02,0,0,-q*.32],[dome(r*.72,1.4,10).scale(1.1,1,1.1),mix(c,'#ffffff',.16),q*.06,.055,0,0,-q*.4]);if(h.spike)for(const [u,L] of[[.0,.24],[.75,.17]])a.push([co(.042,L,6),T,q*(.08+u*.08),.13-u*.07,0,0,-q*(.35+u)])}
    if(it!=='fist'){w.push([eg(.072,.068,.075,9),h.robe||h.bare?S:dark(M,.7)]);for(let i=0;i<3;i++)w.push([eg(.022,.03,.035,6),h.robe||h.bare?S:dark(M,.62),(i-1)*.036,.0,-.06])}
    if(it)weapon((...x)=>w.push(x),it,h,q);
  }
  headParts(h,hd);
  return B;
}
function headParts(h,hd){
  const y=.17,H=h.head,S=h.skin,M=h.metal,T=h.trim,Cl=h.cloth,E=h.eye||'#4a2f1c',hc=h.hairC||'#3a2a20';
  // 날카로운 빛나는 눈
  const glare=(c,yy=y,z=-.19,k=1)=>{for(const q of[-1,1]){const p=[[-.07,.03],[.06,-.018],[.035,-.04],[-.05,-.02]].map(a=>[a[0]*-q*k,a[1]*k]);hd(slab(q>0?p:p.reverse(),.012,.004),c,q*.078*k,yy,z,0,0,1)}};
  if(h.evo>1&&H!=='golem'){hd(tor(.2,.016).rotateX(1.571),h.fx,0,y+.46,.03,-.12,0,1);for(let i=0;i<6;i++)hd(oc(.022,.07,.022),'#ffffff',Math.cos(i*1.047)*.2,y+.49+Math.sin(i*1.047)*.02,.03+Math.sin(i*1.047)*.2,0,0,1)}
  if(H==='golem'){if(h.evo)for(const q of[-1,1]){const c=h.evo>1?'#c9a25a':h.fx;hd(horn([[q*.12,.14,.02],[q*.28,.22,.02],[q*.34,.38,0],[q*.3,.54,-.04]],.05,.012),c,0,y,0);hd(horn([[q*.29,.24,.02],[q*.42,.3,.02],[q*.46,.42,0]],.032,.01),c,0,y,0);if(h.evo>1)for(const [x,e,r] of[[.3,.56,.1],[.46,.44,.08],[.38,.36,.06]])hd(rk(r),T,q*x,y+e,-.02)}hd(rk(.22),S,0,y,0);hd(rb(.36,.1,.16,.03),dark(S,.75),0,y+.07,-.14);hd(rb(.27,.13,.2,.03),M,0,y-.12,-.07);glare(E,y,-.225,1.1);hd(eg(.17,.07,.16,8),T,0,y+.2,.01);for(const [x,r] of[[.05,-.2],[-.06,.35]])hd(co(.05,.18,5),T,x,y+.3,0,0,r);return}
  if(H==='dragon'){hd(eg(.185,.19,.2),S,0,y,.02);hd(la([[0,-.2],[.045,-.185],[.07,-.12],[.095,0],[.15,.13],[0,.15]],1.05,.62,10).rotateX(1.571).rotateY(3.1416),S,0,y-.035,-.2);hd(rb(.07,.035,.26,.015),dark(S,.8),0,y+.035,-.24,-.16);hd(rb(.15,.045,.2,.02),dark(S,.7),0,y-.12,-.2,.12);for(const q of[-1,1]){for(let i=0;i<3;i++)hd(co(.013,.045,5),'#fff8e6',q*(.06+.012*i),y-.095,-.33+.05*i,3.14,0,1);hd(eg(.01,.008,.018,6),INK,q*.03,y+.0,-.37,0,0,1);
      const hn=h.crown?M:'#ecd9ae';hd(horn([[q*.1,.12,.03],[q*.2,.26,.14],[q*.25,.42,.16],[q*.2,.58,.06]],.055),hn,0,y,0);for(let i=0;i<3;i++)hd(tor(.05-.007*i,.009).rotateX(1.2),dark(hn,.7),q*(.135+.04*i),y+.17+.06*i,.07+.035*i,0,-q*.5,1);hd(co(.03,.15,6),hn,q*.17,y+.04,.12,1.2,-q*.9);hd(rb(.12,.035,.09,.015),dark(S,.75),q*.08,y+.1,-.15,-.15,q*.35)}
    for(let i=0;i<4;i++)hd(co(.038,.13-.015*i,5),T,0,y+.2-.075*i,.06+.075*i,.5+.45*i);glare(E,y+.055,-.19);if(h.crown){hd(la([[.13,0],[.145,0],[.16,.07],[.145,.07]],1,1),M,0,y+.15,-.02);for(let i=0;i<5;i++){const a=-1.571+(i-2)*.6;hd(oc(.025,.07,.02),i===2?T:M,Math.cos(a)*.15,y+.25,Math.sin(a)*.15-.02)}}return}
  // 얼굴
  hd(la([[0,-.19],[.075,-.18],[.135,-.11],[.17,0],[.17,.09],[.12,.17],[0,.2]],1,1.02),S,0,y,0);hd(la([[.06,0],[.06,.1]],1,1,8),dark(S,.85),0,-.06,.01);
  for(const q of[-1,1])hd(eg(.03,.045,.025,7),S,q*.172,y-.01,.01);
  const look=()=>{for(const q of[-1,1]){const w=[[-.058,.024],[-.015,.03],[.04,.012],[.05,-.008],[.02,-.03],[-.035,-.026]].map(a=>[a[0]*-q,a[1]]);hd(slab(q>0?w:w.reverse(),.008,.003),'#ffffff',q*.077,y+.005,-.168,.06,q*.1,1);hd(eg(.024,.026,.01,9),E,q*.07,y+.002,-.182,0,0,1);hd(eg(.011,.016,.008,6),INK,q*.07,y+.002,-.19,0,0,1);hd(eg(.007,.007,.005,5),'#ffffff',q*.07-.009,y+.011,-.197,0,0,1);{const e=[[-.068,.034],[-.012,.042],[.05,.018],[.056,.0],[.038,.008],[-.015,.027]].map(a=>[a[0]*-q,a[1]]);hd(slab(q>0?e:e.reverse(),.014,.003),INK,q*.077,y+.005,-.176,.06,q*.1,1)}
      const b=[[-.075,.035],[.06,.0],[.055,-.016],[-.06,.012]].map(a=>[a[0]*-q,a[1]]);hd(slab(q>0?b:b.reverse(),.022,.004),dark(hc==='#ffffff'?'#8a93a8':hc,.62),q*.085,y+.062,-.165,0,0,1)}
    hd(la([[0,.035],[.014,0],[.022,-.03],[0,-.036]],1,1,7),mix(S,'#d06a4a',.18),0,y-.045,-.178,.25,0,1);hd(rb(.065,.012,.012,.005),dark(S,.42),0,y-.105,-.15,0,0,1)};
  const spikes=(n,r,L,z=0,sp=2.6,rx=.35)=>{for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*sp;hd(co(r,L*(1-.25*Math.abs(i/(n-1)-.5)),6),hc,Math.sin(a)*.135,y+.09+Math.cos(a)*.12,z,rx,-a*.85)}};
  const cap=(c=hc,k=1)=>hd(dome(.188*k,1.62).scale(1,1.12,1.04),c,0,y+.035,.018,.28);
  const hood=c=>{hd(la([[.0,.36],[.07,.29],[.17,.2],[.215,.05],[.205,-.1],[.24,-.2],[.2,-.21],[.17,-.08],[.17,.05]],1,1.05),c,0,y,.045,.12);hd(co(.09,.24,8),c,0,y+.22,.18,1.25)};
  switch(H){
    case'visor':{hd(la([[0,.23],[.08,.22],[.17,.14],[.2,.02],[.19,-.12],[.13,-.21],[.1,-.2]],1,1.06),M,0,y,0);hd(rb(.27,.03,.05,.01),INK,0,y+.015,-.185,0,0,1);glare(h.eye,y+.02,-.216,.95);hd(slab([[-.02,.17],[.02,.17],[.035,-.0],[0,-.19],[-.035,0]],.03),T,0,y,-.205,-.1);for(let i=0;i<3;i++)for(const q of[-1,1])hd(rb(.05,.012,.02,.004),INK,q*.07,y-.06-.035*i,-.18+.012*i,0,q*.2,1);for(const q of[-1,1]){hd(horn([[q*.15,.1,.02],[q*.28,.15,.02],[q*.33,.28,0],[q*.29,.42,-.05]],.05),T,0,y,0)}break}
    case'mask':look();cap(dark(hc,1),1.06);hd(la([[.176,.0],[.185,-.02],[.15,-.13],[.08,-.205],[.07,-.19]],1,1.06),T,0,y-.015,-.004);hd(rb(.37,.05,.37,.02),dark(T,.8),0,y+.1,.005);for(const [a,b] of[[.25,.1],[.3,-.12]])hd(slab([[0,.02],[a,.03+b],[a+.03,b-.03],[0,-.025]],.012),T,.05,y+.09,.2);break;
    case'hood':if(h.r>=2){hd(eg(.165,.18,.06,10),'#0c0814',0,y,-.135,0,0,1);glare(h.eye||T,y+.02,-.2)}else look();hood(hc);if(h.r>=2)for(const q of[-1,1])hd(co(.03,.2,6),T,q*.15,y+.25,.0,-.2,-q*.5);break;
    case'spike':look();cap();spikes(6,.065,h.big?.3:.2,-.03,2.6,.2);spikes(5,.07,h.big?.34:.22,.07,2.3,.75);for(const q of[-1,1])hd(co(.04,.15,6),hc,q*.155,y+.0,-.06,3.0,q*.15);if(h.big)hd(tor(.18,.014).rotateX(1.57),M,0,y+.085,0);break;
    case'flame':look();cap();spikes(6,.07,.28,-.02,2.4,.15);spikes(5,.075,.36,.07,2,.5);for(const [x,L] of[[0,.3],[-.08,.2],[.08,.22]])hd(co(.045,L,6),'#ffcf4a',x,y+.25,-.05,.1,-x*2.5);hd(co(.06,.16,7),hc,0,y-.2,-.12,3.35);break;
    case'storm':look();cap();spikes(7,.06,.34,.0,2.7,.25);spikes(6,.065,.36,.08,2.3,.8);hd(la([[0,-.3],[.05,-.2],[.12,-.05],[.13,.03],[0,.05]],1,.6,10),hc,0,y-.1,-.11);for(const q of[-1,1])hd(co(.025,.18,6),hc,q*.06,y-.09,-.17,2.6,q*1.2);hd(la([[.18,0],[.195,0],[.205,.045],[.185,.045]],1,1.04),M,0,y+.075,0);hd(oc(.03,.06,.02),T,0,y+.12,-.205,0,0,1);break;
    case'hat':look();cap('#6b4226');hd(la([[0,.05],[.16,.045],[.3,.0],[.33,-.03],[.3,-.035],[.16,.01]],1,1.05,18),Cl,0,y+.12,0,.1);hd(la([[.165,0],[.15,.12],[.09,.27],[.05,.34],[0,.36]],1,1,14),Cl,0,y+.14,.0,.12);hd(co(.052,.22,8),Cl,0,y+.52,.1,1.0);hd(la([[.165,0],[.178,.0],[.172,.05],[.16,.05]],1,1),T,0,y+.15,.01,.12);hd(rb(.06,.06,.02,.01),M,0,y+.175,-.17,.1);break;
    case'helm':look();hd(dome(.2,1.5).scale(1,1.1,1.06),M,0,y+.035,.01,.08);hd(la([[.185,0],[.215,-.005],[.21,.04],[.19,.045]],1,1.05),T,0,y+.045,.005,.08);hd(slab([[-.018,.09],[.018,.09],[.014,-.07],[-.014,-.07]],.02),M,0,y+.0,-.2);for(const q of[-1,1])hd(slab([[-.05,.06],[.05,.06],[.03,-.13],[-.045,-.09]],.02).rotateY(1.571),M,q*.182,y-.02,-.03);hd(co(.03,.1,7),T,0,y+.28,.0);break;
    case'crest':look();hd(dome(.2,1.65).scale(1,1.1,1.06),M,0,y+.03,.015,.12);for(let i=0;i<9;i++)hd(rb(.045,.15,.07,.02),i%2?hc:dark(hc,.8),0,y+.27-.0055*(i-2)*(i-2),-.15+.052*i,-.7+.2*i);for(const q of[-1,1])hd(slab([[-.06,.06],[.05,.07],[.05,-.12],[-.03,-.15]],.02).rotateY(1.571),M,q*.182,y-.03,-.05);break;
    case'cap':look();cap(hc,1.05);hd(la([[.17,.0],[.25,-.03],[.24,-.045],[.16,-.01]],.85,1.1),dark(hc,.75),0,y+.09,-.035);hd(rb(.3,.035,.04,.012),lea0,0,y+.14,-.165,-.2);for(const q of[-1,1]){hd(cy(.05,.05,.05,12),M,q*.065,y+.145,-.18,1.35);hd(cy(.036,.036,.055,12),'#8fe3ff',q*.065,y+.145,-.183,1.35,0,1)}break;
    case'band':look();cap();spikes(6,.06,.2,.0,2.5,.3);spikes(5,.06,.2,.08,2.1,.9);hd(la([[.176,0],[.19,.0],[.19,.045],[.176,.045]],1,1.04),T==='#26202a'?'#e0442a':T,0,y+.055,0);for(const [a,b] of[[.28,.06],[.34,-.1]])hd(slab([[0,.02],[a,.02+b],[a+.02,b-.03],[0,-.02]],.012),'#e0442a',.02,y+.07,.19);break;
    case'pony':look();cap();hd(eg(.06,.055,.06,9),T,0,y+.19,.13);for(let i=0;i<6;i++)hd(eg(.065-.007*i,.075,.055,8),i%2?hc:dark(hc,.88),0,y+.2-.085*i+(i?0:.0),.2+.03*Math.sin(i*.8));for(const q of[-1,1]){hd(co(.038,.24,6),hc,q*.15,y-.0,-.085,3.05,q*.1);hd(co(.045,.14,6),hc,q*.055,y+.125,-.15,2.6,q*.5)}break;
    case'beard':look();cap(dark(hc,.9),1.03);hd(la([[0,-.36],[.05,-.27],[.13,-.1],[.165,.0],[.15,.02],[0,.0]],1,.62,12),hc,0,y-.06,-.075);for(const q of[-1,1]){hd(co(.028,.13,6),hc,q*.055,y-.085,-.17,1.9,q*1.4);hd(rk(.05),M,q*.14,y+.19,-.02);hd(co(.03,.13,5),T,q*.1,y+.26,.02,0,-q*.3)}for(let i=0;i<2;i++)hd(tor(.045,.013).rotateX(1.57),T,0,y-.3-.06*i,-.075);break;
    case'halo':look();hood(hc);hd(la([[.17,0],[.215,0],[.215,.035],[.17,.035]],1,1.04),M,0,y+.09,.0);hd(tor(.17,.016).rotateX(1.571),mix(M,'#ffffff',.4),0,y+.4,.03,-.1,0,1);break;
    case'wing':look();if(h.r<4)hd(la([[.12,.1],[.19,.0],[.17,-.2],[.1,-.3],[.12,-.1]],1,.6,10),hc,0,y,.1);hd(dome(.2,1.6).scale(1,1.1,1.06),M,0,y+.035,.012,.1);hd(slab([[-.03,.14],[0,.19],[.03,.14],[.022,-.06],[0,-.1],[-.022,-.06]],.02),T,0,y+.04,-.205);hd(oc(.025,.035,.02),h.gem||'#7de8ff',0,y+.12,-.225,0,0,1);for(const q of[-1,1])for(let i=0;i<3;i++){const p=[[0,-.03],[.05,.0],[.17-.03*i,.2-.05*i],[.2-.03*i,.27-.06*i],[.1,.15-.03*i],[0,.05]].map(a=>[a[0]*q,a[1]]);hd(slab(q>0?p:p.reverse(),.014),i%2?mix(h.feather?h.wings:'#ffffff',T,.3):'#ffffff',q*.185,y+.06-.05*i,.02+.022*i)}break;
  }
}
// 전설 이상: 허리 갑옷, 세운 깃, 보석 흉장
function lux(h,t){const M=h.metal,T=h.trim,g=h.gem||h.fx;
  for(const q of[-1,1]){
    if(!h.robe){t(slab([[-.085,.03],[.085,.03],[.105,-.12],[0,-.2],[-.105,-.12]],.025).rotateY(1.571),M,q*.205,-.01,.0,0,q*.32);t(slab([[-.05,.0],[.05,.0],[.06,-.09],[0,-.14],[-.06,-.09]],.02,.005).rotateY(1.571),T,q*.232,-.015,0,0,q*.32,1)}
    t(slab([[0,0],[q*.1,.02],[q*.19,.21],[q*.08,.13],[q*.02,.1]],.022),h.bare?T:M,q*.07,.37,.1,.28);
    t(slab([[0,0],[q*.13,.07],[q*.15,.04],[q*.02,-.04]],.014,.004),T,q*.045,.27,-.212,.05,0,1)}
  t(tor(.055,.014),T,0,.27,-.222,0,0,1);t(oc(.042,.052,.03),g,0,.27,-.232,0,0,1);t(oc(.03,.04,.02),g,0,.018,-.178,0,0,1)}
// 진화하면 등 뒤에 떠다니는 결정
function floats(h,t){if(!h.evo)return;const n=h.evo>1?8:5;for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*3.3,R=.5+.05*(i%2);t(oc(.035,.12+.03*(i%2),.03),i%2?'#ffffff':h.fx,Math.sin(a)*R,.36+Math.cos(a)*R,.24,0,-a,1)}if(h.evo>1)t(tor(.5,.014),h.fx,0,.36,.25,0,0,1)}
const lea0='#4a3324';
// 무기: 손(원점)에서 휘두르는 무기는 -z, 겨누는 무기는 -y 방향
function weapon(a,w,h,q){
  const wood='#6b4526',M=h.metal,T=h.trim,g=h.gem,st=h.wpC||'#dbe4ee',F=-1.5708,
    blade=(L,wd,tip=.8)=>slab([[-wd*.8,0],[wd*.8,0],[wd*1.05,L*tip],[0,L],[-wd*1.05,L*tip]],.018,.016),core=(L,wd)=>slab([[-wd*.22,0],[wd*.22,0],[wd*.16,L*.7],[0,L*.78],[-wd*.16,L*.7]],.052,.004),
    grip=(z0,z1,c=lea0)=>a(cy(.024,.026,z0+z1,8),c,0,0,(z0-z1)/2,F),orbR=(x,z,r,c)=>a(eg(r,r,r,12),c,x,0,z,0,0,1);
  if(w==='sword'){grip(.1,.08);a(blade(.6,.055),st,0,0,-.11,F);a(core(.6,.055),mix(st,'#6f86a0',.5),0,0,-.11,F,0,1);a(slab([[-.13,.02],[0,-.01],[.13,.02],[.12,.055],[0,.035],[-.12,.055]],.05),T,0,0,-.075,F);a(eg(.035,.035,.035,8),T,0,0,.11)}
  if(w==='great'){grip(.2,.1);a(blade(1.02,.1,.84),st,0,0,-.17,F);a(core(1.02,.13),h.r>3?'#ffffff':T,0,0,-.17,F,0,1);a(slab([[-.2,.09],[-.17,-.01],[0,-.05],[.17,-.01],[.2,.09],[.1,.05],[0,.03],[-.1,.05]],.07),M,0,0,-.12,F);a(oc(.035,.035,.055),g||T,0,0,-.13);a(oc(.045,.045,.06),T,0,0,.23)}
  if(w==='katana'){grip(.15,.1,'#20242e');a(slab([[-.022,0],[.024,0],[.05,.45],[.115,.9],[.03,.72],[-.01,.4]],.012,.008),'#eef7ff',0,0,-.12,F);a(tor(.05,.016),T,0,0,-.11);a(oc(.03,.03,.04),T,0,0,.17)}
  if(w==='dagger'){grip(.08,.06);a(blade(.32,.042,.6),st,0,0,-.08,F);a(rb(.14,.035,.035,.012),T,0,0,-.075)}
  if(w==='axe'){grip(.3,.62,wood);for(const s of h.wpC?[-1,1]:[1])a(slab((s>0?x=>x:x=>x.reverse())([[.02,-.06],[.12,-.09],[.24,-.2],[.31,-.05],[.31,.09],[.22,.22],[.12,.1],[.02,.07]].map(p=>[p[0]*s,p[1]])),.03,.018),st,0,0,-.5,F,1.571*0);a(cy(.045,.045,.2,8),M,0,0,-.5,F);a(co(.035,.13,7),T,0,0,-.68,F);a(tor(.03,.012),T,0,0,-.2)}
  if(w==='mace'){grip(.14,.32,wood);a(eg(.1,.1,.11,10),'#8d98a4',0,0,-.38);for(let i=0;i<8;i++){const b=i*.785;a(co(.025,.08,5),'#c4ced8',Math.cos(b)*.11,Math.sin(b)*.11,-.38,0,b-1.571)}}
  if(w==='hammer'){grip(.35,.6,wood);a(rb(.42,.25,.24,.04),mix(M,'#ffffff',.1),0,0,-.6);for(const s of[-1,1])a(rb(.06,.3,.29,.025),T,s*.2,0,-.6);a(oc(.07,.07,.05),'#fff6c8',0,.13,-.6,0,0,1);a(co(.04,.12,7),M,0,0,-.78,F)}
  if(w==='spear'){grip(.6,.75,'#dce9f2');a(oc(.07,.022,.24),g,0,0,-.95);a(oc(.035,.03,.16),'#ffffff',0,0,-.95,0,0,1);for(const s of[-1,1])a(oc(.1,.02,.05),mix(g,'#4aa0e0',.4),s*.08,0,-.78);a(tor(.035,.015),T,0,0,-.72)}
  if(w==='boltspear'){grip(.6,.7,'#2a4fa8');a(slab([[-.03,0],[.1,.02],[.045,.17],[.12,.19],[-.04,.5],[-.01,.25],[-.095,.23]],.03),g,0,0,-.68,F);a(tor(.05,.018),T,0,0,-.68);a(oc(.03,.03,.09),T,0,0,.64)}
  if(w==='scythe'){grip(.55,.7,'#3a3048');a(slab([[-.04,0],[.05,-.02],[.3,.1],[.66,.02],[.86,-.2],[.62,-.09],[.3,-.05]],.018,.014),st,0,0,-.7,F);a(oc(.05,.05,.07),T,0,0,-.72);a(co(.03,.14,6),T,0,0,-.84,F)}
  if(w==='staff'){grip(.52,.55,h.r>2?M:wood);if(h.r<1){a(tor(.075,.02,4.6).rotateY(1.571),wood,0,.0,-.63);orbR(0,-.63,.055,g)}else{for(const s of[-1,1])a(slab((s>0?x=>x:x=>x.reverse())([[0,0],[.07,.03],[.13,.14],[.1,.3],[.07,.16],[.02,.09]].map(p=>[p[0]*s,p[1]])),.03),M,0,0,-.52,F);a(oc(.065,.05,.12),g,0,0,-.68,0,0,1);a(tor(.035,.016),T,0,0,-.5);if(h.r>2)a(tor(.15,.014).rotateX(1.571),T,0,0,-.68,0,0,1)}}
  if(w==='rockstaff'){grip(.5,.5,'#5a3a20');a(rk(.15),M,0,0,-.58);for(const [x,y,z,r] of[[.12,.03,-.52,.07],[-.11,.05,-.62,.08],[.02,-.11,-.54,.07]])a(rk(r),dark(M,.85),x,y,z);a(oc(.045,.045,.14),g,0,.02,-.74,0,0,1);a(oc(.03,.03,.09),g,.1,.04,-.66,0,0,1)}
  if(w==='bow'){for(const s of[-1,1])a(tor(.36,.02,1.25).rotateZ(s>0?-.05-1.2:3.1416+.05).rotateX(0),wood,0,.3,0);a(rb(.09,.06,.05,.02),T,0,-.06,0);a(cy(.005,.005,.7,4).rotateZ(1.571),'#ffffff',0,.16,0,0,0,1);a(cy(.011,.011,.42,6),'#e8dcc0',0,.0,0,0,0,1);a(co(.028,.08,6),'#dbe4ee',0,-.24,0,3.1416)}
  if(w==='crossbow'){a(rb(.07,.56,.09,.025),wood,0,-.1,0);a(slab([[-.34,.14],[-.2,.03],[0,-.02],[.2,.03],[.34,.14],[.32,.17],[.18,.08],[0,.04],[-.18,.08],[-.32,.17]],.045),M,0,-.32,0);a(cy(.005,.005,.62,4).rotateZ(1.571),'#ffffff',0,-.16,-.05,0,0,1);a(co(.035,.13,7),T,0,-.42,-.03,3.1416);a(rb(.05,.05,.13,.015),M,0,.1,.05)}
  if(w==='fist'){a(rb(.25,.25,.27,.09),M,0,-.03,0);a(la([[.1,.1],[.14,.08],[.16,.16],[.11,.17]],1,1,12),T,0,0,0);for(let i=0;i<4;i++)a(rb(.052,.06,.08,.02),mix(M,'#ffffff',.25),(i-1.5)*.058,-.15,-.05);for(let i=0;i<3;i++)a(co(.035,.15,6),h.fx,(i-1)*.08,.06,.15,1.1,0,1)}
  if(w==='shield'){a(slab([[-.21,.2],[-.1,.25],[0,.22],[.1,.25],[.21,.2],[.2,-.05],[.1,-.23],[0,-.31],[-.1,-.23],[-.2,-.05]],.03,.02),T,0,.02,-.09);a(slab([[-.165,.155],[0,.17],[.165,.155],[.155,-.04],[.08,-.18],[0,-.245],[-.08,-.18],[-.155,-.04]],.03,.01),M,0,.02,-.115);a(slab([[-.02,.13],[.02,.13],[.02,.05],[.1,.05],[.1,.01],[.02,.01],[0,-.17],[-.02,.01],[-.1,.01],[-.1,.05],[-.02,.05]],.02,.006),T,0,.02,-.14,0,0,1)}
  if(w==='orb'){orbR(0,-.16,.075,'#ffffff');a(new THREE.IcosahedronGeometry(.1,0),h.fx,0,0,-.16,0,0,1);a(tor(.15,.01),h.fx,0,0,-.16,1.1,0,1);a(tor(.15,.01),h.fx,0,0,-.16,1.1,1.2,1)}
}
const kitCache={};
function rig(h,mat,ink,hull=.013){
  const b={root:new THREE.Group()},P=limbs(h);
  for(const k in PIV){const g=b[k]=new THREE.Group();g.position.set(...PIV[k]);b[PARENT[k]].add(g);if(h.wk&&k.startsWith('wing'))g.scale.setScalar(h.wk);if(!P[k].length)continue;
    const c=kitCache[h.id+k]=kitCache[h.id+k]||[merge(P[k]),merge(P[k],hull)];g.add(new THREE.Mesh(c[0],mat),new THREE.Mesh(c[1],ink))}
  return b;
}

/* ---------- 모션 ----------
채널: y 뜀, z 전진(-가 앞), sq 눌림, lean 숙임(-가 앞), tw 몸통 비틀기, yaw 회전, flip 앞뒤 구르기,
R/Rz/Ry/Re/W 오른팔 들기/벌리기/안팎/팔꿈치/손목, L/Lz/Le 왼팔, lr/kr ll/kl 다리/무릎, hx 고개, wing 날개 */
const REST=h=>{const o={y:0,z:0,sq:1,lean:-.03,tw:0,yaw:0,flip:0,R:.12,Rz:.22,Ry:-.45,Re:.78,W:0,L:.12,Lz:-.25,Le:.5,lr:.14,kr:-.16,ll:-.12,kl:-.14,hx:0,wing:.1};
  const w=h.wp;
  if(w==='staff'||w==='rockstaff'||w==='scythe')Object.assign(o,{R:.35,Re:.85,W:.32,Ry:-.4});
  if(w==='spear'||w==='boltspear')Object.assign(o,{R:.25,Re:.85,W:.3,Ry:-.35});
  if(AIM(h))Object.assign(o,{R:.75,Re:.65,Ry:.12,Rz:.05,L:.8,Le:.75,Lz:.42});
  if(w==='fist')Object.assign(o,h.rock?{R:.2,Re:.35,Ry:0,Rz:.32,L:.2,Le:.35,Lz:-.32}:{R:.55,Re:1.5,Ry:.1,Rz:.12,L:.8,Le:1.45,Lz:-.1});
  if(h.left==='shield')Object.assign(o,{L:.35,Le:.95,Lz:-.12});if(h.left==='orb')Object.assign(o,{L:.45,Le:1.0,Lz:-.3});
  return o};
// [길이(초), 타격 시점, ...[시각, 채널값, 급격히]] 처음과 끝은 기본 자세로 돌아온다
const CLIPS={
 // 뛰어들며 내려베기
 rookie:[.8,.46,[.3,{R:2.9,Re:.5,Ry:0,Rz:.1,lean:.22,tw:-.45,z:.08,sq:.94,L:.9,lr:-.3,kr:-.4,ll:.2}],[.4,{y:.2,z:-.15,sq:1.06}],[.48,{R:.75,Re:.1,lean:-.42,tw:.45,z:-.36,y:0,sq:.9,L:-.6,lr:.75,kr:-.6,ll:-.65,kl:-.1,W:-.5},1],[.7,{R:.6,Re:.1,lean:-.36,tw:.4,z:-.34,sq:.98,lr:.7,kr:-.6,ll:-.6,W:-.5}]],
 // 시위를 귀까지 당겼다 놓기
 hunter:[.95,.55,[.2,{R:1.35,Re:.2,Ry:-.35,tw:.35,L:1.3,Le:.5,Lz:.4,lr:.4,ll:-.4}],[.5,{R:1.5,Re:.05,Ry:-.75,Rz:0,tw:.75,L:1.45,Le:2.2,Lz:-.5,lean:.1,sq:.96,hx:-.05}],[.57,{R:1.65,Re:.05,Ry:-.7,tw:.7,L:1.1,Le:1.1,Lz:-1.35,lean:.16,sq:1.03},1],[.78,{R:1.45,Ry:-.6,tw:.6,L:1.0,Le:1.0,Lz:-1.2}]],
 // 지팡이를 한 바퀴 돌려 찌르기
 novice:[.9,.52,[.2,{R:1.2,Re:.6,Ry:0,W:-1.2,lean:.08,y:.03}],[.42,{R:1.0,Re:1.4,W:5.2,lean:.18,z:.08,L:1.0,Le:.3}],[.53,{R:1.5,Re:.1,W:6.1,lean:-.32,z:-.2,L:-.5,lr:.5,kr:-.4,ll:-.5,y:.05},1],[.75,{R:1.45,Re:.12,W:6.2,lean:-.26,z:-.18}],[.99,{W:6.6}]],
 // 방패를 앞세운 돌진 후 내던지기
 guard:[.9,.5,[.28,{L:.3,Le:1.7,Lz:.5,tw:.75,lean:-.1,sq:.9,z:.1,lr:-.2,kr:-.6,ll:.3,kl:-.6}],[.5,{L:1.5,Le:.05,Lz:-.2,tw:-.7,lean:-.45,sq:1.05,z:-.45,y:.06,lr:-.7,ll:.8,kl:-.5},1],[.72,{L:1.4,Le:.1,tw:-.6,lean:-.35,z:-.4,lr:-.6,ll:.75,kl:-.6}]],
 // 뒤로 공중제비하며 단검 뿌리기
 thief:[.95,.62,[.18,{sq:.82,lean:-.3,lr:.5,kr:-1.1,ll:.5,kl:-1.1,R:-.6,L:-.6}],[.38,{y:.55,flip:3.1,z:.1,lr:1.4,kr:-1.8,ll:1.4,kl:-1.8,R:.5,Re:1.4,L:.5,Le:1.4}],[.58,{y:.3,flip:6.283,z:.2,R:2.4,Re:1.2,L:2.4,Le:1.2,lean:.2,lr:.2,ll:-.2}],[.66,{y:.08,flip:6.283,R:1.2,Re:0,Rz:.35,Ry:0,L:1.2,Le:0,Lz:-.35,lean:-.4,W:-.9},1],[.99,{flip:6.283}]],
 // 지팡이로 땅을 세 번째에 크게 내리찍기
 earth:[1.15,.6,[.12,{y:.0,R:.9,Re:.9,W:1}],[.22,{R:.4,Re:.6,sq:.95,W:1}],[.45,{R:2.6,Re:.5,Ry:0,L:2.4,Le:.5,Lz:.2,lean:.25,y:.22,W:.3,lr:.5,kr:-.9,ll:.3,kl:-.9}],[.6,{R:.7,Re:.25,L:.7,Le:.25,Lz:.3,lean:-.5,y:0,sq:.86,z:-.15,W:-.75,lr:.6,kr:-1.0,ll:-.35,kl:-.7},1],[.82,{R:.7,Re:.25,L:.7,Le:.25,lean:-.45,sq:.92,z:-.15,W:-.75,lr:.6,kr:-1,ll:-.35,kl:-.7}]],
 // 도끼를 휘돌려 던지기
 gladi:[1,.6,[.2,{R:.6,Re:.3,Rz:1.2,Ry:0,tw:-.8,lean:.05,sq:.93}],[.42,{R:1.3,Re:.6,Rz:1.6,yaw:3.6,tw:-.4,y:.1}],[.6,{R:1.9,Re:.05,Rz:.1,yaw:6.283,tw:.7,lean:-.4,z:-.3,L:-.3,lr:.8,kr:-.5,ll:-.7,W:.2},1],[.8,{R:1.0,Re:.1,yaw:6.283,tw:.6,lean:-.3,z:-.28,lr:.7,kr:-.5,ll:-.6}],[.999,{yaw:6.283}]],
 // 무릎 꿇고 쏜 뒤 크게 밀려나기
 bolter:[1,.48,[.28,{y:-.16,lr:1.3,kr:-1.45,ll:-.35,kl:-1.35,R:1.1,Re:.45,L:1.05,Le:.6,lean:-.12}],[.45,{y:-.17,lr:1.3,kr:-1.45,ll:-.35,kl:-1.35,R:1.15,Re:.4,L:1.1,Le:.55,lean:-.16,hx:-.08}],[.52,{y:-.1,z:.22,R:1.7,Re:.5,L:1.5,Le:.6,lean:.3,sq:1.04,lr:1.15,kr:-1.2,ll:-.3,kl:-1.1},1],[.75,{y:-.14,z:.16,lean:-.02,R:1.15,Re:.45,lr:1.25,kr:-1.4,ll:-.35,kl:-1.3}]],
 // 원투 후 승룡권
 fist:[1.05,.62,[.14,{R:1.55,Re:.05,tw:.55,z:-.15,lean:-.15},1],[.28,{R:.4,Re:1.7,L:1.55,Le:.05,tw:-.6,z:-.22},1],[.46,{R:-.5,Re:1.6,L:.7,Le:1.6,tw:-.8,sq:.78,lean:-.25,z:-.2,lr:.6,kr:-1.3,ll:.1,kl:-1}],[.62,{R:2.75,Re:.25,L:.2,Le:1.4,tw:.75,sq:1.14,y:.45,z:-.38,lean:.12,lr:1.2,kr:-1.6,ll:-.3,kl:-.2,hx:.3},1],[.8,{R:2.6,Re:.3,y:.2,sq:1.03,tw:.6,z:-.36,lr:.8,kr:-1.2}]],
 // 창을 돌려 잡아 투창
 lancer:[1,.56,[.2,{R:1.1,Re:.5,Ry:0,W:-2.4,L:1.0}],[.44,{R:2.7,Re:1.1,W:-5.0,Rz:.35,lean:.3,tw:-.7,z:.16,L:1.5,Le:.1,lr:-.35,kr:-.3,ll:.5}],[.57,{R:1.35,Re:.05,W:-7.75,lean:-.45,tw:.6,z:-.32,L:-.6,lr:.85,kr:-.6,ll:-.7,y:.02},1],[.78,{R:1.0,Re:.1,W:-7.5,lean:-.35,tw:.5,z:-.3,lr:.8,kr:-.6,ll:-.65}],[.999,{W:-5.983}]],
 // 떠올라 양손에 전기를 모아 내리꽂기
 volt:[1.15,.58,[.25,{y:.12,R:.4,Re:1.5,Rz:.9,L:.4,Le:1.5,Lz:-.9,lean:-.15,hx:-.2}],[.46,{y:.42,R:2.9,Re:.15,Rz:.4,Ry:0,L:2.9,Le:.15,Lz:-.4,lean:.22,hx:.35,lr:-.2,kr:-.9,ll:.1,kl:-.6}],[.58,{y:.3,R:1.2,Re:0,L:1.2,Le:0,Lz:-.15,lean:-.4,hx:.1,lr:-.4,kr:-.7,ll:-.2,kl:-.9,W:-.6},1],[.8,{y:.26,R:1.25,Re:.05,L:1.25,Le:.05,lean:-.3,W:-.6}]],
 // 바닥을 긁으며 올려베고 되돌려 베기
 black:[1.1,.52,[.24,{R:-.5,Re:.1,Rz:.4,Ry:0,W:-.6,tw:-.95,lean:-.35,sq:.9,z:.05,lr:.6,kr:-.9,ll:-.4}],[.38,{R:2.4,Re:.3,Rz:-.1,W:.3,tw:.5,lean:.2,sq:1.1,z:-.2,y:.08},1],[.45,{R:2.8,Re:.5,tw:.1,lean:.2,y:.12}],[.54,{R:.6,Re:.05,W:-.55,tw:.75,lean:-.5,sq:.88,z:-.42,y:0,lr:.9,kr:-.8,ll:-.75},1],[.78,{R:.55,Re:.05,W:-.55,tw:.7,lean:-.45,sq:.95,z:-.4,lr:.85,kr:-.8,ll:-.7}]],
 // 발도: 웅크려 멈췄다가 순간 이동하듯 베기
 wind:[1.05,.52,[.22,{R:.5,Re:.9,Rz:-.75,Ry:.6,W:-1.5,tw:.75,lean:-.4,sq:.86,L:.5,Le:1.0,Lz:.4,lr:.7,kr:-1.1,ll:-.5,kl:-.6}],[.45,{R:.5,Re:.95,Rz:-.8,Ry:.6,W:-1.5,tw:.85,lean:-.45,sq:.84,L:.5,Le:1,Lz:.4,lr:.75,kr:-1.15,ll:-.55,kl:-.6,z:.05}],[.53,{R:1.3,Re:0,Rz:1.1,Ry:-.3,W:-1.2,tw:-.75,lean:-.25,sq:1.02,z:-.75,L:-.5,lr:.95,kr:-.7,ll:-.95,kl:-.1},1],[.78,{R:1.2,Re:.05,Rz:1.15,W:-1.2,tw:-.7,lean:-.22,z:-.72,L:-.5,lr:.9,kr:-.7,ll:-.9}]],
 // 불씨를 머리 위에서 키워 내던지기
 pyro:[1.15,.62,[.25,{L:1.2,Le:1.2,Lz:-.5,R:.5,tw:.35,lean:.05}],[.5,{L:3.0,Le:.3,Lz:-.15,R:.9,Re:1.1,tw:.6,lean:.32,z:.12,sq:1.06,hx:.35,y:.04}],[.63,{L:1.0,Le:.05,Lz:.25,R:-.4,Re:.4,tw:-.6,lean:-.5,z:-.28,sq:.9,ll:.8,kl:-.6,lr:-.6},1],[.82,{L:.7,Le:.1,tw:-.55,lean:-.42,z:-.26,ll:.75,kl:-.6,lr:-.55}]],
 // 무릎 꿇어 기도한 뒤 망치를 하늘로
 priest:[1.2,.55,[.25,{y:-.16,lr:1.3,kr:-1.4,ll:-.35,kl:-1.35,R:1.0,Re:1.3,Ry:.4,L:1.0,Le:1.4,Lz:.55,hx:-.35,lean:-.15}],[.5,{y:.1,R:3.05,Re:.05,Rz:.08,Ry:0,W:1.45,L:1.8,Le:.4,Lz:-.9,lean:.15,hx:.4,sq:1.08,lr:.1,ll:-.1},1],[.78,{R:3.0,Re:.08,W:1.45,L:1.7,Le:.4,Lz:-.9,lean:.12,hx:.35,y:.02}]],
 // 크게 들이마시고 불 뿜기
 dragon:[1.4,.44,[.34,{lean:.45,hx:.45,R:-.3,Rz:.7,L:-.3,Lz:-.7,sq:1.1,z:.12,wing:.9,lr:-.2,ll:.3}],[.46,{lean:-.42,hx:.2,R:-.7,Re:.3,Rz:.9,L:-.7,Le:.3,Lz:-.9,sq:.93,z:-.28,wing:-.45,lr:.75,kr:-.8,ll:-.6},1],[.6,{lean:-.4,tw:.2,z:-.26,wing:-.3}],[.76,{lean:-.42,tw:-.2,hx:.2,R:-.65,Rz:.85,L:-.65,Lz:-.85,z:-.24,wing:-.45,lr:.7,kr:-.8,ll:-.6}]],
 // 뛰어올라 두 주먹으로 지진
 golem:[1.2,.54,[.2,{sq:.8,lean:-.2,R:-.3,L:-.3,lr:.5,kr:-.9,ll:.5,kl:-.9}],[.4,{y:.6,R:2.9,Re:.3,L:2.9,Le:.3,Rz:.05,Lz:-.05,lean:.3,sq:1.12,lr:.7,kr:-1.3,ll:.7,kl:-1.3}],[.54,{y:-.1,R:.95,Re:.0,L:.95,Le:.0,lean:-.6,sq:.8,z:-.2,lr:.7,kr:-1.1,ll:.7,kl:-1.1},1],[.8,{y:-.06,R:.9,L:.9,lean:-.55,sq:.9,z:-.2,lr:.6,kr:-1,ll:.6,kl:-1}]],
 // 그림자처럼 낮게 깔려 돌며 낫 던지기
 shadow:[1.05,.6,[.22,{y:-.12,lean:-.4,tw:-.7,sq:.86,R:.3,Rz:.9,lr:.8,kr:-1.3,ll:-.5,kl:-.9}],[.46,{y:.22,yaw:4.4,R:1.1,Re:.1,Rz:1.2,Ry:0,L:.6,Lz:-1.2,lean:-.1,lr:.4,ll:-.5,kl:-1.0}],[.6,{y:.04,yaw:6.283,R:1.5,Re:0,Rz:.2,tw:.8,lean:-.4,z:-.3,L:-.4,lr:.8,kr:-.6,ll:-.8,W:-.4},1],[.8,{yaw:6.283,R:1.2,Re:.1,tw:.6,lean:-.3,z:-.28,lr:.75,kr:-.6,ll:-.7}],[.999,{yaw:6.283}]],
 // 높이 도약해 번개창 내리꽂기
 thunder:[1.15,.58,[.18,{sq:.8,lean:-.25,lr:.6,kr:-1.3,ll:.5,kl:-1.2,R:-.3}],[.42,{y:.85,R:2.9,Re:.8,Ry:0,W:-.5,Rz:.2,lean:.35,tw:-.5,L:1.6,Le:.1,sq:1.08,lr:-.5,kr:-1.3,ll:.7,kl:-1.4}],[.57,{y:.6,R:1.0,Re:0,W:-1.35,lean:-.5,tw:.6,L:-.7,z:-.2,lr:.6,kr:-.5,ll:-.7,kl:-.4},1],[.74,{y:0,sq:.86,R:.8,Re:.2,lean:-.35,z:-.2,lr:.7,kr:-1,ll:-.4,kl:-.7}]],
 // 날개를 펴고 떠올라 흑염을 두른 대검 내려치기
 dking:[1.5,.56,[.24,{y:.15,wing:1.0,lean:.15,hx:.3,R:.2,Rz:.8,L:.2,Lz:-.8,sq:1.05}],[.45,{y:.6,wing:.75,R:2.95,Re:.35,Rz:.05,Ry:0,L:2.7,Le:.6,Lz:.35,lean:.35,tw:-.3,lr:-.3,kr:-1.0,ll:.3,kl:-1.2}],[.56,{y:0,wing:-.55,R:.7,Re:.05,L:.8,Le:.2,Lz:.4,W:-.5,lean:-.6,tw:.3,sq:.82,z:-.45,lr:.95,kr:-1.0,ll:-.8,kl:-.2},1],[.8,{wing:-.3,R:.65,Re:.05,L:.8,Le:.2,Lz:.4,W:-.5,lean:-.52,sq:.93,z:-.42,lr:.9,kr:-1,ll:-.75}]],
 // 가부좌로 떠올라 천둥을 부르고 손가락으로 지목
 storm:[1.5,.6,[.28,{y:.4,lr:1.35,kr:-2.0,ll:1.35,kl:-2.0,R:.6,Re:1.0,Rz:1.1,L:.6,Le:1.0,Lz:-1.1,hx:.1}],[.5,{y:.55,lr:1.35,kr:-2.0,ll:1.35,kl:-2.0,R:2.8,Re:.1,Rz:.7,Ry:0,L:2.8,Le:.1,Lz:-.7,lean:.2,hx:.4}],[.61,{y:.42,lr:.9,kr:-1.6,ll:1.1,kl:-1.8,R:.8,Re:1.2,L:1.55,Le:0,Lz:.1,tw:-.45,lean:-.25,hx:0,W:.2},1],[.82,{y:.38,lr:.9,kr:-1.6,ll:1.1,kl:-1.8,L:1.5,Le:.05,Lz:.1,tw:-.4,lean:-.2}]],
 // 검을 세워 경례한 뒤 하늘의 검을 부름
 hero:[1.4,.58,[.2,{R:1.0,Re:1.35,Ry:.55,Rz:0,W:.8,L:.4,Le:1.1,lean:.03,hx:-.1,lr:0,ll:0}],[.42,{R:3.05,Re:.05,Rz:.05,Ry:0,W:1.5,L:.2,Lz:-.7,lean:.18,hx:.35,y:.22,wing:.9,sq:1.06}],[.58,{R:1.45,Re:0,W:-1.45,lean:-.35,z:-.32,y:0,wing:-.4,tw:.4,L:-.5,lr:.8,kr:-.6,ll:-.75,sq:.95},1],[.8,{R:1.4,Re:.02,W:-1.45,lean:-.3,z:-.3,wing:-.1,tw:.35,lr:.75,kr:-.6,ll:-.7}]]
};
// 기본 공격: 무기마다 두 동작을 번갈아 쓴다
const BASIC={
 slash:[[.55,.42,[.26,{R:2.4,Re:.7,Rz:.7,Ry:0,tw:-.65,lean:.1,L:.7,lr:-.15,ll:.2,sq:.97}],[.43,{R:.75,Re:.1,Rz:-.35,Ry:.25,W:-.65,tw:.6,lean:-.3,z:-.18,L:-.45,lr:.55,kr:-.45,ll:-.5},1],[.7,{R:.7,Re:.12,Rz:-.35,Ry:.25,W:-.65,tw:.5,lean:-.24,z:-.16,lr:.5,kr:-.4,ll:-.45}]],
  [.55,.42,[.26,{R:1,Re:1.3,Rz:-.7,Ry:.6,W:-1,tw:.7,lean:-.1,sq:.93,lr:.35,kr:-.5,ll:-.2}],[.43,{R:1.4,Re:.05,Rz:1.15,Ry:-.2,W:-1.15,tw:-.65,lean:-.2,z:-.2,L:-.3,lr:-.4,ll:.6,kl:-.5},1],[.7,{R:1.3,Re:.1,Rz:1.1,W:-1.1,tw:-.55,lean:-.15,z:-.16,lr:-.35,ll:.5,kl:-.45}]]],
 heavy:[[.8,.48,[.32,{R:2.9,Re:.5,Rz:.1,Ry:0,L:2.5,Le:.6,Lz:.4,lean:.28,tw:-.2,y:.1,sq:1.05}],[.49,{R:.6,Re:.05,L:.75,Le:.2,Lz:.4,W:-.55,lean:-.5,sq:.86,z:-.2,lr:.7,kr:-.8,ll:-.55},1],[.74,{R:.6,Re:.08,L:.75,Le:.2,Lz:.4,W:-.55,lean:-.42,sq:.94,z:-.18,lr:.65,kr:-.8,ll:-.5}]],
  [.8,.48,[.3,{R:.9,Re:.2,Rz:1.4,Ry:-.3,W:-1.2,tw:-1,lean:-.1,sq:.92,L:.9,lr:-.2,ll:.3,kl:-.6}],[.49,{R:1.2,Re:.05,Rz:-.35,Ry:.3,W:-1.2,tw:.95,yaw:.35,lean:-.25,z:-.2,L:-.5,lr:.6,kr:-.5,ll:-.6},1],[.74,{R:1.1,Re:.1,Rz:-.3,W:-1.2,tw:.8,yaw:.25,lean:-.2,z:-.18,lr:.55,kr:-.5,ll:-.55}]]],
 thrust:[[.55,.42,[.26,{R:-.35,Re:1.5,Ry:0,W:-1.6,tw:-.7,lean:.08,L:1.2,Le:.2,ll:.2,lr:-.15}],[.42,{R:1.4,Re:.02,Ry:0,Rz:.05,W:-1.4,tw:.55,lean:-.35,z:-.35,L:-.4,lr:.8,kr:-.55,ll:-.7},1],[.66,{R:1.3,Re:.08,Ry:0,W:-1.4,tw:.45,lean:-.28,z:-.3,lr:.75,kr:-.55,ll:-.65}]],
  [.55,.42,[.26,{R:.8,Re:.4,Rz:1.3,Ry:0,W:-1.3,tw:-.8,lean:-.05,sq:.94}],[.43,{R:1.2,Re:.05,Rz:-.3,Ry:0,W:-1.3,tw:.75,lean:-.25,z:-.18,L:-.3,lr:.5,kr:-.4,ll:-.5},1],[.68,{R:1.15,Re:.1,Rz:-.25,W:-1.3,tw:.6,lean:-.2,z:-.16,lr:.45,ll:-.45}]]],
 cast:[[.6,.42,[.26,{R:.9,Re:1.3,W:.2,tw:-.35,lean:.12,L:.9,Le:.9}],[.42,{R:1.45,Re:.1,Ry:0,W:-.7,tw:.4,lean:-.25,z:-.12,L:-.2,lr:.35,ll:-.35},1],[.7,{R:1.35,Re:.15,Ry:0,W:-.65,tw:.3,lean:-.2,z:-.1}]],
  [.6,.42,[.26,{L:2.2,Le:.8,Lz:-.5,tw:.4,lean:.15,hx:.15}],[.42,{L:1.45,Le:.02,Lz:.05,tw:-.45,lean:-.25,z:-.12,R:.1,ll:.35,lr:-.35},1],[.7,{L:1.35,Le:.08,Lz:.05,tw:-.35,lean:-.18,z:-.1}]]],
 bow:[[.6,.5,[.42,{R:1.5,Re:.05,Ry:-.7,Rz:0,tw:.7,L:1.45,Le:2.2,Lz:-.5,lean:.08}],[.52,{R:1.62,Re:.05,Ry:-.65,tw:.65,L:1.1,Le:1.1,Lz:-1.3,lean:.14},1],[.75,{R:1.45,Ry:-.5,tw:.5,L:1,Le:1,Lz:-1.1}]]],
 gun:[[.6,.3,[.24,{R:1.1,Re:.45,L:1.05,Le:.6,lean:-.14,hx:-.06}],[.33,{z:.14,R:1.55,Re:.5,L:1.4,Le:.6,lean:.2,sq:1.03},1],[.62,{R:1,L:1,lean:-.05,z:.04}]]],
 toss:[[.42,.42,[.24,{R:2.4,Re:1.4,Rz:.3,tw:-.6,lean:.1}],[.43,{R:1.2,Re:0,Rz:.05,Ry:0,W:-.9,tw:.6,lean:-.3,z:-.12,L:-.4,lr:.4,ll:-.4},1]],
  [.42,.42,[.24,{L:2.4,Le:1.4,Lz:-.3,tw:.6,lean:.1}],[.43,{L:1.2,Le:0,Lz:-.05,tw:-.6,lean:-.3,z:-.12,R:-.3,ll:.4,lr:-.4},1]]],
 jab:[[.4,.4,[.2,{R:.2,Re:1.8,tw:-.5,sq:.95}],[.4,{R:1.55,Re:.02,Rz:0,tw:.65,lean:-.25,z:-.22,L:.5,lr:.5,kr:-.5,ll:-.4},1]],
  [.4,.4,[.2,{L:.2,Le:1.8,tw:.5,sq:.95}],[.4,{L:1.55,Le:.02,Lz:0,tw:-.7,lean:-.25,z:-.24,R:.4,ll:.5,kl:-.5,lr:-.4},1]]],
 pound:[[.9,.5,[.32,{R:2.8,Re:.4,Rz:.15,tw:-.6,lean:.2,lr:.5,kr:-.9,y:.06}],[.5,{R:.9,Re:0,Rz:.1,tw:.5,lean:-.5,sq:.88,z:-.15,L:-.3,lr:.5,kr:-.7},1],[.72,{R:.85,tw:.4,lean:-.42,sq:.95,z:-.14,lr:.4,kr:-.6}]],
  [.9,.5,[.32,{L:2.8,Le:.4,Lz:-.15,tw:.6,lean:.2,ll:.5,kl:-.9,y:.06}],[.5,{L:.9,Le:0,Lz:-.1,tw:-.5,lean:-.5,sq:.88,z:-.15,R:-.3,ll:.5,kl:-.7},1],[.72,{L:.85,tw:-.4,lean:-.42,sq:.95,z:-.14,ll:.4,kl:-.6}]]]};
const KIND={sword:'slash',katana:'slash',mace:'slash',scythe:'slash',great:'heavy',axe:'heavy',hammer:'heavy',spear:'thrust',boltspear:'thrust',staff:'cast',rockstaff:'cast',bow:'bow',crossbow:'gun',dagger:'toss',fist:'jab'};
// name: skill이면 고유 기술, b0/b1이면 기본 공격
const rawClip=(h,name)=>{if(name==='skill')return CLIPS[h.base||h.id];const l=BASIC[h.rock?'pound':KIND[h.wp]];return l[+name[1]%l.length]};
const clipOf=(h,name='skill')=>{const c=rawClip(h,name);return {dur:c[0],hit:c[1]}};
const trackCache={};
function tracks(h,name){
  const key=h.id+name;if(trackCache[key])return trackCache[key];const base=REST(h),out={};
  for(const k in base)out[k]=[[0,base[k],0]];
  for(const [t,o,e] of rawClip(h,name).slice(2))for(const k in o)out[k].push([t,o[k],e||0]);
  for(const k in out)out[k].push([1,out[k][out[k].length-1][0]>.99?out[k][out[k].length-1][1]:base[k],0]);
  return trackCache[key]=out;
}
function sample(l,p){for(let i=1;i<l.length;i++)if(p<=l[i][0]){const a=l[i-1],b=l[i];let t=b[0]>a[0]?(p-a[0])/(b[0]-a[0]):1;t=b[2]?1-(1-t)**4:t*t*(3-2*t);return a[1]+(b[1]-a[1])*t}return l[l.length-1][1]}
const restCache={};
// clip: idle | run, atk: 0~1이면 고유 공격 모션
function pose(b,h,clip,t,atk=-1,name='skill'){
  const o={...(restCache[h.id]=restCache[h.id]||REST(h))};let cape=.1+Math.sin(t*2.1)*.05;
  if(atk>=0&&atk<=1){const T=tracks(h,name);for(const k in T)o[k]=sample(T[k],atk);
    const u=Math.min(1,atk+.05);cape=.15+Math.max(-.1,(sample(T.z,atk)-sample(T.z,u))*4+(sample(T.y,atk)-sample(T.y,u))*-1.5)+Math.max(0,-o.lean)*.5}
  else if(clip==='run'){const w=t*10.5,s=Math.sin(w),c=Math.cos(w);
    o.lr=s*.85+.12;o.ll=-s*.85+.12;o.kr=-.25-1.05*Math.max(0,-c);o.kl=-.25-1.05*Math.max(0,c);
    o.y=Math.abs(Math.cos(w))*.075;o.lean=-.24;o.tw=s*.17;o.sq=1+Math.abs(c)*.03;o.hx=.1;cape=.75+Math.sin(w*2)*.13;o.wing=.25+s*.12;
    if(!AIM(h)){o.R+=-s*.28;if(!h.left){o.L=s*.75;o.Le=1.05;o.Lz=-.12}}}
  else{const s=Math.sin(t*2.4),q=Math.sin(t*1.2);o.sq=1+s*.014;o.y=0;o.tw=q*.05;o.R+=s*.035;o.L-=s*.035;o.Re+=q*.04;o.hx=q*.04;o.wing=.12+Math.sin(t*3)*.12;o.kr-=.02*s;
    if(h.robe>=1&&h.r>=2){o.y=.05+s*.03}}
  const iw=1/Math.sqrt(o.sq),set=(k,x,y=0,z=0)=>b[k].rotation.set(x,y,z);
  b.torso.position.set(0,HIP*o.sq+o.y,o.z);b.torso.rotation.set(o.lean-o.flip,o.tw+o.yaw,0);b.torso.scale.set(iw,o.sq,iw);
  set('head',o.hx-o.lean*.65,-o.tw*.65);set('armR',o.R,o.Ry,o.Rz);set('foreR',o.Re);set('wpR',o.W);
  set('armL',o.L,0,o.Lz);set('foreL',o.Le);set('wpL',h.left==='shield'?-(o.L+o.Le)*.92:h.left==='orb'?.4-(o.L+o.Le)*.3:0);
  // 구르거나 돌 때 다리도 몸을 따라간다
  const yw=o.yaw+o.tw*.25,cs=Math.cos(yw)*.12,sn=Math.sin(yw)*.12,f=o.flip;
  for(const [k,q,l,kn] of[['legR',1,o.lr,o.kr],['legL',-1,o.ll,o.kl]]){b[k].position.set(q*cs,HIP*o.sq+o.y,o.z*.72-q*sn);b[k].rotation.order='YXZ';b[k].rotation.set(l-f,yw,q*.05);b[k==='legR'?'shinR':'shinL'].rotation.x=kn}
  set('cape',-cape);set('wingR',0,-.35-o.wing*.6,o.wing*.5);set('wingL',0,.35+o.wing*.6,-o.wing*.5);
}
/* ---------- 병사와 적 떼: 한 자세로 굳힌 도형 (다리는 따로 그린다) ---------- */
function bake(h,hull,o){
  DET=.55;const P=limbs(h);DET=1;const b={root:new THREE.Group()},p=[],n=[],c=[];
  for(const k in PIV){const g=b[k]=new THREE.Group();g.position.set(...PIV[k]);b[PARENT[k]].add(g)}
  pose(b,h,'idle',0);for(const k in o)b[k].rotation.set(...o[k]);b.torso.rotation.x=-.12;b.root.updateMatrixWorld(true);
  for(const k in PIV){if(/leg|shin/.test(k)||!P[k].length)continue;const g=merge(P[k],hull).applyMatrix4(b[k].matrixWorld);for(const [a,l] of[['position',p],['normal',n],['color',c]])for(const v of g.attributes[a].array)l.push(v)}
  return raw(p,n,c);
}
const SOLDIER={id:'_s',r:0,skin:'#e6b083',cloth:'#2360c4',metal:'#7fa3d6',trim:'#f0b93a',head:'helm',pad:.1,wp:'crossbow'};
const soldierGeo=hull=>bake(SOLDIER,hull,{});
const zombieGeo=(t,hull)=>bake({id:'_z'+t.c,r:0,skin:'#86a865',cloth:t.d,metal:dark(t.d,.7),trim:t.c,head:'mask',hairC:t.c,eye:'#e8412f',bare:0,robe:0,pad:0,wp:''},hull,{armR:[1.2,0,.1],foreR:[.25,0,0],armL:[1.35,0,-.1],foreL:[.2,0,0]});

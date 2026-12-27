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
const tor=(r,t,arc=6.2832)=>new THREE.TorusGeometry(r,t,DET<.5?3:DET<1?4:6,seg(18),arc);
// 회전체: [반지름, 높이] 목록
const la=(p,sx=1,sz=1,q=14)=>{let a=0;for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length];a+=u[0]*v[1]-v[0]*u[1]}if(a<0)p=[...p].reverse();return new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),seg(q)).scale(sx,1,sz)};
// 모서리가 둥근 상자
function rb(x,y,z,r=.04){if(DET<.5)return new THREE.BoxGeometry(x,y,z);const n=DET<1?2:3,g=new THREE.BoxGeometry(x,y,z,n,n,n),a=g.attributes.position,b=g.attributes.normal,v=new THREE.Vector3(),i=new THREE.Vector3(),l=(t,m)=>Math.max(-m,Math.min(m,t));
  for(let k=0;k<a.count;k++){v.fromBufferAttribute(a,k);i.set(l(v.x,x/2-r),l(v.y,y/2-r),l(v.z,z/2-r));v.sub(i);if(v.lengthSq()<1e-9)v.fromBufferAttribute(b,k);v.normalize();a.setXYZ(k,i.x+v.x*r,i.y+v.y*r,i.z+v.z*r);b.setXYZ(k,v.x,v.y,v.z)}return g}
// 가장자리를 깎은 판
const slab=(pts,d=.04,bev=.012)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),D=DET<1;return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:!D,bevelThickness:bev,bevelSize:bev,bevelSegments:1}).translate(0,0,-d/2)};
// 끝으로 갈수록 가늘어지는 휜 뿔
function horn(pts,r0,r1=.004){const n=DET<.5?3:DET<1?4:8,c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(c,n,1,6),a=g.attributes.position,v=new THREE.Vector3(),q=new THREE.Vector3();
  for(let i=0;i<a.count;i++){const t=Math.floor(i/7)/n;c.getPointAt(t,q);v.fromBufferAttribute(a,i).sub(q).multiplyScalar(r0+(r1-r0)*t).add(q);a.setXYZ(i,v.x,v.y,v.z)}return g}
// 색 앞의 !는 금속 표시
const mcol=(c,f)=>c[0]==='!'?'!'+f(c.slice(1)):f(c);
const mix=(a,b,t)=>mcol(a,x=>'#'+new THREE.Color(x).lerp(new THREE.Color(b.replace('!','')),t).getHexString());
const dark=(c,k=.7)=>mcol(c,x=>'#'+new THREE.Color(x).multiplyScalar(k).getHexString());
// 앞(-z)으로 갈수록 좁아지는 각진 덩어리
function tap(w0,h0,w1,h1,L,dy=0){const g=new THREE.BoxGeometry(1,1,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const f=a.getZ(i)<0;a.setXYZ(i,a.getX(i)*(f?w1:w0),a.getY(i)*(f?h1:h0)+(f?dy:0),a.getZ(i)*L)}const n=g.toNonIndexed();n.computeVertexNormals();return n}
function raw(p,n,c,m){const g=new THREE.BufferGeometry();for(const [k,d] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new THREE.Float32BufferAttribute(d,3));g.setAttribute('aM',new THREE.Float32BufferAttribute(m||new Float32Array(p.length/3),1));return g}
// hull이 있으면 외곽선 껍데기. 아니면 조각마다 아래쪽을 어둡게 칠해 입체감을 준다
function merge(parts,hull){
  const p=[],n=[],c=[],mt=[],v=new THREE.Vector3(),cool=new THREE.Color('#2a1f5c'),ink=new THREE.Color(INK),k=new THREE.Color(),q=new THREE.Color();
  for(let [geo,col,x=0,y=0,z=0,rx=0,rz=0,bare] of parts){
    if(hull&&bare)continue;const met=col[0]==='!';if(met)col=col.slice(1);
    const g=geo.index?geo.toNonIndexed():geo.clone();
    if(hull){g.computeBoundingBox();const m=g.boundingBox.getCenter(new THREE.Vector3()),a=g.attributes.position;
      for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).sub(m);const l=v.length()||1;v.multiplyScalar((l+hull)/l).add(m);a.setXYZ(i,v.x,v.y,v.z)}}
    if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);
    g.computeBoundingBox();const lo=g.boundingBox.min.y,hi=Math.max(1e-3,g.boundingBox.max.y-lo);g.translate(x,y,z);
    const a=g.attributes.position.array,b=g.attributes.normal.array;k.set(col);if(hull)k.lerp(ink,.8);
    for(let i=0;i<a.length;i+=3){p.push(a[i],a[i+1],a[i+2]);n.push(b[i],b[i+1],b[i+2]);
      mt.push(met&&!bare?1:0);if(hull){c.push(k.r,k.g,k.b);continue}if(bare){c.push(k.r*1.15,k.g*1.15,k.b*1.15);continue}
      const s=((a[i+1]-y-lo)/hi)*.6+(b[i+1]*.5+.5)*.4;q.copy(k).lerp(cool,(1-s)*.34).multiplyScalar(.86+s*.24);c.push(q.r,q.g,q.b)}
  }
  return raw(p,n,c,mt);
}
// 영웅 재질: 부드러운 명암 단계와 테두리 빛
// 적 떼의 움직임은 정점 셰이더가 만든다. aA = (걸음 위상, 덤벼드는 정도, 몸 종류)
const WIG=`
#ifdef USE_INSTANCING
 float ph=aA.x,hp=aA.y,md=aA.z,ax=abs(position.x),sg=sign(position.x),py=position.y,sw=sin(ph);
 if(md<.5){transformed.x+=sin(ph+py*5.)*.09*py;transformed.z+=cos(ph*.7+py*4.)*.05*py-hp*.4*py;}
 else if(md<1.5){float w=smoothstep(.22,.31,ax)*(1.-smoothstep(.62,.74,py)),a=(sw*sg*.75+hp*2.1)*w,y=py-.6,z=position.z;transformed.y+=y*cos(a)-z*sin(a)-y;transformed.z+=y*sin(a)+z*cos(a)-z;transformed.z-=hp*.2*py;}
 else if(md<2.5){float w=1.-smoothstep(.16,.36,py),g=sg*sign(position.z);transformed.z+=sw*g*.2*w;transformed.y+=max(0.,cos(ph)*g)*.09*w;if(position.z<-.25)transformed.y+=sin(ph*2.)*.03+hp*.16;}
 else if(md<3.5){float w=max(0.,ax-.14);transformed.y+=sin(ph*1.7)*w*.95;transformed.z-=hp*.25;}
 else if(md<4.5){float w=smoothstep(.2,.42,ax),q=ph*1.3+floor((position.z+.8)*4.)*1.57+sg*1.57;transformed.y+=max(0.,sin(q))*.17*w;transformed.z+=cos(q)*.1*w;transformed.y+=hp*.2*(1.-w)*step(position.z,-.05);}
 else if(md<5.5){float w=1.-smoothstep(.08,.55,py);transformed.z+=sin(ph*.8+py*9.)*.13*w;transformed.x+=cos(ph*.6+py*7.)*.07*w;transformed.z-=hp*.35*py;}
 else{transformed.x+=sw*.05*py;transformed.z-=hp*.4*py;}
#endif
`;
function heroMaterials(anim){
  const t=new THREE.DataTexture(new Uint8Array([158,196,232,255]),4,1,THREE.LuminanceFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
  const m=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:t});
  const wig=s=>{if(anim)s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aA;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+WIG)};
  m.customProgramCacheKey=()=>'hero'+(anim?1:0);
  m.onBeforeCompile=s=>{wig(s);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aM;varying float vM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvM=aM;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vM;').replace('#include <dithering_fragment>',`#include <dithering_fragment>
      vec3 vv=normalize(vViewPosition),nn=normalize(normal),rr=reflect(-vv,nn);
      // 금속: 하늘과 땅이 비친 것처럼 밝고 어두운 띠를 만든다
      float sky=smoothstep(-.15,.75,rr.y),hz=smoothstep(.0,.1,rr.y)*(1.-smoothstep(.1,.34,rr.y)),st=smoothstep(.93,.97,sin(rr.x*5.+rr.y*7.+1.)*.5+.5)*.25;
      vec3 me=gl_FragColor.rgb*(.5+1.05*sky)+hz*vec3(.32,.34,.38)+st*sky;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,me,vM);
      float rm=smoothstep(.55,1.,1.-saturate(dot(nn,vv)))*(.35+.65*saturate(nn.y+.3)),sp=pow(saturate(dot(nn,normalize(vv+vec3(-.4,.75,.55)))),mix(26.,60.,vM));
      gl_FragColor.rgb+=rm*.42*vec3(.75,.88,1.)+smoothstep(.3,.65,sp)*mix(.1,.55,vM);`)};
  const k=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide});if(anim){k.onBeforeCompile=wig;k.customProgramCacheKey=()=>'ink1'}
  return [m,k];
}

/* ---------- 관절 ---------- */
const HIP=.44;
const PIV={torso:[0,HIP,0],head:[0,.43,0],armR:[.285,.345,0],armL:[-.285,.345,0],foreR:[0,-.19,0],foreL:[0,-.19,0],wpR:[0,-.21,0],wpL:[0,-.21,0],legR:[.12,HIP,0],legL:[-.12,HIP,0],shinR:[0,-.2,0],shinL:[0,-.2,0],cape:[0,.37,.15],wingR:[.09,.27,.17],wingL:[-.09,.27,.17]};
const PARENT={torso:'root',head:'torso',armR:'torso',armL:'torso',foreR:'armR',foreL:'armL',wpR:'foreR',wpL:'foreL',legR:'root',legL:'root',shinR:'legR',shinL:'legL',cape:'torso',wingR:'torso',wingL:'torso'};
const AIM=h=>h.wp==='bow'||h.wp==='crossbow';
function limbs(h){
  if(h.brute)return bruteLimbs(h);
  const g0=h.gem||h.fx;
  const B={};for(const k in PIV)B[k]=[];
  const G=h.rock,M=(G?'':'!')+h.metal,T=(G?'':'!')+h.trim,S=h.skin,Cl=h.cloth,lea=h.leather||'#5a3b28',t=(...x)=>B.torso.push(x),hd=(...x)=>B.head.push(x);
  const plate=!h.bare&&(!h.robe||h.robe<1);
  // 다리
  for(const [q,l,s] of[[1,B.legR,B.shinR],[-1,B.legL,B.shinL]]){
    if(G){l.push([rk(.12),S,0,-.08,0]);s.push([rk(.13),M,0,-.05,0],[rb(.24,.13,.3,.04),dark(S,.8),0,-.175,-.04]);continue}
    l.push([la(h.robe>=1?[[0,-.21],[.07,-.2],[.08,-.06],[.07,.02],[0,.04]]:[[0,-.21],[.075,-.2],[.105,-.06],[.11,.02],[0,.06]],1,1.05,10),h.pants||dark(Cl,.75),0,0,0]);
    s.push([la([[0,-.2],[.07,-.19],[.082,-.06],[.098,0],[.1,.03],[0,.035]],1,1.05,10),h.bare?lea:plate?M:lea,0,0,0],[rb(.155,.11,.27,.05),plate?dark(M,.72):dark(lea,.8),0,-.185,-.045],...h.robe>=1?[]:[[tor(.097,.016).rotateX(1.57),T,0,.02,0]]);
    if(plate){s.push([slab([[-.055,.06],[0,.12],[.055,.06],[.045,-.05],[0,-.09],[-.045,-.05]],.03,.012),T,0,.015,-.1],[slab([[-.05,.02],[.05,.02],[.035,-.13],[-.035,-.13]],.02,.01),M,0,-.03,-.085,-.06],[tap(.13,.07,.05,.03,.14,-.02),M,0,-.185,-.19],[tap(.135,.03,.09,.02,.05),T,0,-.15,-.13]);l.push([slab([[-.075,.07],[.075,.07],[.07,-.08],[0,-.12],[-.07,-.08]],.03,.014),M,q*.015,-.05,-.1,.1,q*.1],[slab([[-.05,.03],[.05,.03],[.0,-.06]],.012,.004),T,q*.015,-.03,-.125,.1,q*.1])}
  }
  // 몸통
  if(G){t(rk(.3),S,0,.24,0);t(rk(.2),M,0,.06,.0);t(rk(.17),M,.12,.33,-.13);t(rk(.17),M,-.12,.33,-.13);t(oc(.07,.09,.05),T,0,.25,-.29,0,0,1);for(const [x,y,z,r] of[[.2,.45,.08,.09],[-.17,.47,.05,.11],[.02,.48,.13,.08]])t(eg(r,r*.5,r,8),T,x,y,z);if(h.evo)for(let i=0;i<4+h.evo*3;i++){const a=i*2.4;t(oc(.05,.16+.05*(i%3),.05),i%2?h.fx:T,Math.cos(a)*.17,.46+.03*(i%3),.1+Math.abs(Math.sin(a))*.13,.5,-Math.cos(a)*.7,1)}floats(h,t);
    // 등: 바위 등뼈와 빛나는 금, 이끼
    if(DET===1){for(let i=0;i<4;i++){t(rk(.12-.012*i),i%2?dark(M,.85):M,0,.42-.115*i,.25-.02*i);t(oc(.03,.05,.03),h.fx,0,.36-.115*i,.35-.02*i,0,0,1)}for(const q of[-1,1])for(let i=0;i<3;i++){t(slab([[-.012,.07],[.014,.03],[.004,.0],[.018,-.07],[-.014,-.02],[-.002,.01]],.02,.003),h.fx,q*(.13+.02*i),.36-.12*i,.265-.03*i,0,q*(.7+.2*i),1);t(co(.05,.2-.03*i,5),dark(S,.8),q*.17,.46-.1*i,.2,.7,-q*.5)}t(eg(.13,.05,.1,8),T,.05,.5,.2)}}
  else{
    t(la([[0,-.03],[.16,-.02],[.132,.07],[.18,.2],[.22,.3],[.155,.385],[.07,.44],[0,.445]],1.08,.78),h.bare?S:Cl);
    t(la([[.15,-.02],[.178,-.015],[.178,.05],[.15,.055]],1.06,.84),lea);t(rb(.1,.085,.04,.02),T,0,.018,-.15);
    if(h.bare&&!h.tail){for(const q of[-1,1])t(eg(.105,.075,.05,10),mix(S,'#ffffff',.08),q*.095,.275,-.135,0,0,1);for(let i=0;i<2;i++)for(const q of[-1,1])t(eg(.045,.03,.02,7),mix(S,'#ffffff',.05),q*.045,.17-i*.065,-.135,0,0,1);t(rb(.06,.52,.035,.015),lea,.0,.2,-.165,-.1,.62);t(eg(.045,.045,.025,8),M,-.0,.215,-.19)}
    if(h.r>=3)lux(h,t);
    if(plate){ // 가슴판 두 장, 배 겹판, 목 가리개, 허리 치마판
      t(la([[.15,.08],[.165,.1],[.2,.2],[.235,.27],[.225,.33],[.16,.39],[.1,.41]],1.08,.86),dark(M,.82));
      for(const q of[-1,1]){const p=[[.008,.1],[.1,.115],[.175,.06],[.165,-.03],[.09,-.075],[.008,-.045]].map(v=>[v[0]*q,v[1]]);t(slab(q>0?p:p.reverse(),.04,.018).rotateY(-q*.24),M,0,.285,-.2,.1);const e=[[.02,.098],[.1,.11],[.165,.06],[.17,.045],[.1,.09],[.02,.078]].map(v=>[v[0]*q,v[1]]);t(slab(q>0?e:e.reverse(),.05,.006).rotateY(-q*.24),T,0,.288,-.21,.1,0,0);
        t(slab([[-.06,.05],[.06,.05],[.075,-.09],[0,-.14],[-.075,-.09]],.022,.012),M,q*.095,-.06,-.135,-.2,q*.14);t(slab([[-.066,-.08],[0,-.128],[.066,-.08],[.075,-.09],[0,-.142],[-.075,-.09]],.03,.005),T,q*.095,-.06,-.14,-.2,q*.14);t(slab([[-.055,.05],[.055,.05],[.07,-.09],[-.07,-.09]],.022,.012).rotateY(1.571),dark(M,.85),q*.185,-.05,.0,0,q*.22)}
      for(let i=0;i<3;i++)t(la([[.128-.002*i,-.016],[.165-.012*i,-.018],[.17-.012*i,.012],[.14-.01*i,.03]],1.06,.86,12),i%2?M:dark(M,.88),0,.155-.045*i,0);
      t(la([[.1,-.03],[.15,-.02],[.13,.05],[.1,.045]],1,.95,12),M,0,.405,0);t(tor(.128,.012).rotateX(1.57),T,0,.455,0);
      t(slab([[-.03,.05],[0,.085],[.03,.05],[.022,-.05],[0,-.09],[-.022,-.05]],.03,.008),T,0,.265,-.243,.08);t(oc(.024,.034,.02),h.gem||h.fx,0,.275,-.268,0,0,1);
      t(rb(.11,.075,.045,.018),T,0,.02,-.165);t(oc(.022,.022,.02),h.gem||h.fx,0,.02,-.192,0,0,1)}
    if(h.robe&&DET===1){const L=h.robe,n=9;t(pleat([[.14,.05],[.2,-.04],[.245,-.18*L],[.31,-.385*L],[.29,-.39*L],[.12,-.1]],1,.9,n,.075),Cl);t(pleat([[.289,-.33*L],[.306,-.33*L],[.324,-.392*L],[.29,-.4*L]],1,.9,n,.02),T);
      // 겉자락: 앞이 트인 짧은 덧치마
      for(const q of[-1,1])t(sheet((u,v)=>{const a=lp(.42,3.0,u)*q,r=lp(.185,.285+.012*Math.cos(u*22),v),d=lp(.05,-.26*L-.05*u*L,v);return[Math.sin(a)*r,d,-Math.cos(a)*r*.92]},14,5,.018,1),mix(Cl,T.replace('!',''),.2)),t(sheet((u,v)=>{const a=lp(.42,3.0,u)*q,k=lp(.86,1.0,v),r=lp(.185,.285+.012*Math.cos(u*22),k)+.01,d=lp(.05,-.26*L-.05*u*L,k);return[Math.sin(a)*r,d,-Math.cos(a)*r*.92]},14,1,.016,1),T);
      if(L>=1){t(sheet((u,v)=>[(u-.5)*(.12+.07*v),.03-.4*v-.03*(1-Math.abs(u-.5)*2)*v,-.19-.115*v+.008*Math.cos(u*12.6)],6,6,.022),T);t(sheet((u,v)=>[(u-.5)*(.07+.055*v),.0-.33*v-.03*(1-Math.abs(u-.5)*2)*v,-.206-.1*v],4,5,.016),dark(Cl,.85));for(let i=0;i<3;i++)t(oc(.02+.004*i,.028+.004*i,.012),g0,0,-.08-.1*i,-.24-.031*i,0,0,1);
        t(la([[.2,.29],[.262,.27],[.268,.3],[.2,.39],[.12,.45],[.1,.42]],1.1,.9),dark(Cl,.8));t(la([[.25,.262],[.275,.262],[.278,.288],[.25,.3]],1.1,.9),T);t(tor(.13,.02).rotateX(1.57),T,0,.43,0);t(slab([[-.05,.045],[0,.075],[.05,.045],[.035,-.05],[0,-.085],[-.035,-.05]],.03,.008),T,0,.31,-.245);t(oc(.034,.046,.03),g0,0,.31,-.27,0,0,1);
        for(let i=0;i<8;i++)if(i!==2)t(oc(.016,.024,.01),g0,Math.cos(i*.785)*-.283,.285,Math.sin(i*.785)*-.235,0,0,1)}}
    else if(h.robe){const L=h.robe;t(la([[.15,.03],[.2,-.08],[.235,-.2*L],[.29,-.38*L],[.27,-.385*L],[.12,-.1]],1,.88),Cl);t(la([[.272,-.355*L],[.3,-.36*L],[.303,-.395*L],[.27,-.4*L]],1,.88),T);if(L>=1){t(slab([[-.06,.02],[.06,.02],[.085,-.36],[0,-.42],[-.085,-.36]],.02),T,0,0,-.2,.2);t(la([[.2,.31],[.25,.28],[.255,.31],[.12,.44],[.1,.42]],1.1,.9),dark(Cl,.8));t(tor(.13,.02).rotateX(1.57),T,0,.4,0);t(oc(.045,.06,.03),h.gem||T,0,.3,-.21,0,0,1)}}
    if(h.fur)for(let i=0;i<9;i++){const a=i/9*6.283;t(co(.075,.17,5),h.fur,Math.cos(a)*.19,.39,Math.sin(a)*.15,Math.sin(a)*1.1,-Math.cos(a)*1.1)}
  }
  if(h.cape&&DET===1)cloak(B.cape,h,T);else if(h.cape)B.cape.push([slab([[-.17,.03],[.17,.03],[.25,-.2],[.33,-.62],[.2,-.55],[.1,-.68],[0,-.57],[-.1,-.68],[-.2,-.55],[-.33,-.62],[-.25,-.2]],.025),h.cape],[slab([[-.09,-.1],[0,-.03],[.09,-.1],[.06,-.28],[0,-.36],[-.06,-.28]],.03,.004),T,0,0,.012,0,0,1]);
  if(h.tail)for(let i=0;i<6;i++)t(eg(.1-.014*i,.095-.013*i,.12,9),i%2?S:dark(S,.88),0,-.03-.055*i,.17+.125*i),DET===1&&t(horn([[0,.07-.055*i,.16+.125*i],[0,.13-.06*i,.21+.125*i],[0,.15-.065*i,.28+.125*i]],.034-.003*i),T,0,0,0);if(h.tail&&DET===1)t(oc(.05,.09,.13),h.fx,0,-.37,.98,.45,0,1);
  if(h.wings)for(const [q,l] of[[1,B.wingR],[-1,B.wingL]]){const f=h.feather;
    if(DET===1){(f?birdWing:batWing)(l,q,h.wings,f?T:M,h.fx);continue}
    if(f)for(let i=0;i<5;i++)l.push([slab([[0,0],[q*.09,.03],[q*(.5-.05*i),.05],[q*(.62-.06*i),0],[q*(.48-.05*i),-.05],[q*.08,-.04]],.02),i%2?h.wings:mix(h.wings,T,.25),0,.06-.055*i,.01*i,0,q*(.85-.34*i)]);
    else{l.push([slab([[0,0],[q*.24,.36],[q*.72,.5],[q*.86,.12],[q*.6,.16],[q*.52,-.12],[q*.32,.0],[q*.2,-.24]],.018),h.wings]);for(const [a,L] of[[.98,.45],[.62,.86],[.1,.62],[-.35,.36]])l.push([co(.026,L,5),M,q*Math.cos(a)*L/2,Math.sin(a)*L/2,-.02,0,q*(a-1.571)])}}
  if(!G)floats(h,t);if(DET===1&&!G)gear(h,t,(...x)=>B.cape.push(x),M,T);
  if(h.evo>2){for(const [q,l] of[[1,B.wingR],[-1,B.wingL]])for(let i=0;i<4;i++)l.push([plume(.1,-.02-.03*i,.1+.012*i,-.2-.24*i,.56-.06*i,.034,q,.06),i%2?'#ffffff':h.fx,0,0,0,0,0,1]);
    t(tor(.6,.02),h.fx,0,.5,.34,0,0,1);for(let i=0;i<12;i++){const a=i*.5236;t(oc(.022,i%3?.09:.17,.015),i%3?'#ffffff':h.fx,Math.cos(a)*.66,.5+Math.sin(a)*.66,.34,0,a-1.571,1)}}
  if(h.ring){t(tor(.42,.018),T,0,.5,.26,0,0,1);for(let i=0;i<8;i++){const a=i*.785;t(oc(.03,.09,.02),T,Math.cos(a)*.42,.5+Math.sin(a)*.42,.26,0,a-1.571,1)}}
  // 팔
  for(const [q,a,f,w,it] of[[1,B.armR,B.foreR,B.wpR,h.wp],[-1,B.armL,B.foreL,B.wpL,h.left]]){
    if(G){a.push([rk(.21),M,q*.05,.05,0],[rk(.12),S,0,-.11,0],[eg(.12,.05,.11,8),T,q*.05,.23,0]);f.push([rk(.14),S,0,-.05,0]);w.push([rk(.2),M,0,0,0],[rk(.1),dark(M,.85),q*.08,.09,-.08]);continue}
    a.push([la([[0,-.2],[.06,-.195],[.082,-.08],[.09,0],[0,.08]],1,1,10),h.bare?S:Cl]);
    f.push([la([[0,-.19],[.052,-.18],[.075,-.07],[.066,.02],[0,.05]],1,1,10),h.bare||h.robe?S:Cl]);
    f.push(...plate||h.bare?[[la([[.055,-.175],[.072,-.17],[.09,-.08],[.118,-.02],[.105,-.005],[.07,-.02]],1,1.05,10),h.bare?lea:M],[slab([[-.035,.06],[0,.12],[.035,.06],[.03,-.09],[-.03,-.09]],.02,.01).rotateY(q*1.571),h.bare?M:T,q*.105,-.08,0,0,q*.12]]:[[la([[.05,-.09],[.13,-.15],[.115,-.16],[.075,.02],[.05,.02]],1,1,10),Cl]],[tor(plate||h.bare?.097:.12,.014).rotateX(1.57),T,0,plate||h.bare?-.03:-.15,0]);
    if(h.stone){a.push([rk(h.pad),h.padC,q*.05,.03,0],[rk(h.pad*.6),dark(h.padC,.85),q*.14,.14,.03],[eg(.1,.05,.1,8),T,q*.03,.17,0]);f.push([rk(.11),h.padC,0,-.09,0])}
    else if(h.pad){const r=h.pad*.98,c='!'+(h.padC||h.metal),z=-q*.36,g=h.r>=2?1.12:1;
      for(let i=0;i<(h.r>=2?3:2);i++)a.push([dome(r*(1.02-.1*i),1.05,12).scale(1.08,.6,1.12*g),i?dark(c,.88-.1*i):c,q*(.05-.012*i),.05-.062*i,0,0,z-q*.12*i],[tor(r*(1.02-.1*i)*.87,.013).scale(1.08,1.12*g,1).rotateX(1.57),T,q*(.045-.012*i),.355*r+.0-.062*i+.02,0,0,z-q*.12*i]);
      a.push([slab([[-r*1.1,.0],[-r*.7,.07],[0,.1],[r*.7,.07],[r*1.1,0],[r*.6,-.0],[-r*.6,.0]],.022,.007).rotateY(1.571),T,q*.055,r*.55,0,0,z]);
      for(const e of[-1,1])a.push([eg(.016,.016,.016,6),T,q*(.05+r*.72),.035,e*r*.55]);
      if(h.r>=3)a.push([slab([[0,.0],[q*.06,.03],[q*.2,.2],[q*.24,.34],[q*.13,.22],[q*.0,.1]].map(v=>v),.03,.012),c,q*.04,.07,.03,.1],[slab([[q*.02,.03],[q*.17,.18],[q*.22,.31],[q*.12,.2]],.045,.004),T,q*.04,.07,.03,.1],[oc(.045,.055,.03),h.gem||h.fx,q*.09,.03,-r*1.08,0,0,1],[tor(.055,.011),T,q*.09,.03,-r*1.05]);
      if(h.spike)for(const [u,L] of[[.1,.26],[.75,.2]])a.push([horn([[q*(.04+.1*u),.08,0],[q*(.1+.14*u),.16-.05*u,.0],[q*(.12+.22*u),.1+L-.12*u,-.03]],.036),T,0,0,0]);
      if(h.evo)for(const [u,L] of[[.2,.42],[-.35,.3],[.95,.28]])a.push([horn([[q*.06,.1,.02],[q*(.12+u*.1),.2,.03],[q*(.1+u*.26),.12+L,-.02]],.045),h.evo>1?h.fx:T,0,0,.02,0,0,h.evo>1])}
    if(it!=='fist'){w.push([eg(.072,.068,.075,9),h.robe||h.bare?S:dark(M,.7)]);for(let i=0;i<3;i++)w.push([eg(.022,.03,.035,6),h.robe||h.bare?S:dark(M,.62),(i-1)*.036,.0,-.06])}
    if(it)weapon((...x)=>w.push(x),it,h,q);
  }
  headParts(h,hd);
  return B;
}
function headParts(h,hd){
  const y=.17,H=h.head,S=h.skin,M=(h.rock?'':'!')+h.metal,T=(h.rock?'':'!')+h.trim,Cl=h.cloth,E=h.eye||'#4a2f1c',hc=h.hairC||'#3a2a20';
  // 날카로운 빛나는 눈
  const glare=(c,yy=y,z=-.19,k=1)=>{for(const q of[-1,1]){const p=[[-.07,.03],[.06,-.018],[.035,-.04],[-.05,-.02]].map(a=>[a[0]*-q*k,a[1]*k]);hd(slab(q>0?p:p.reverse(),.012,.004),c,q*.078*k,yy,z,0,0,1)}};
  if(h.evo>1&&H!=='golem'){hd(tor(.2,.016).rotateX(1.571),h.fx,0,y+.46,.03,-.12,0,1);for(let i=0;i<6;i++)hd(oc(.022,.07,.022),'#ffffff',Math.cos(i*1.047)*.2,y+.49+Math.sin(i*1.047)*.02,.03+Math.sin(i*1.047)*.2,0,0,1)}
  if(H==='golem'){if(h.evo)for(const q of[-1,1]){const c=h.evo>1?'#c9a25a':h.fx;hd(horn([[q*.12,.14,.02],[q*.28,.22,.02],[q*.34,.38,0],[q*.3,.54,-.04]],.05,.012),c,0,y,0);hd(horn([[q*.29,.24,.02],[q*.42,.3,.02],[q*.46,.42,0]],.032,.01),c,0,y,0);if(h.evo>1)for(const [x,e,r] of[[.3,.56,.1],[.46,.44,.08],[.38,.36,.06]])hd(rk(r),T,q*x,y+e,-.02)}hd(rk(.22),S,0,y,0);hd(rb(.36,.1,.16,.03),dark(S,.75),0,y+.07,-.14);hd(rb(.27,.13,.2,.03),M,0,y-.12,-.07);glare(E,y,-.225,1.1);hd(eg(.17,.07,.16,8),T,0,y+.2,.01);for(const [x,r] of[[.05,-.2],[-.06,.35]])hd(co(.05,.18,5),T,x,y+.3,0,0,r);return}
  if(H==='skull'){const b='#f0e8d2';hd(eg(.2,.2,.2,14),b,0,y+.02,0);hd(tap(.24,.16,.17,.1,.12),b,0,y-.1,-.1);hd(rb(.19,.07,.14,.025),dark(b,.85),0,y-.215,-.07,.25);for(let i=0;i<6;i++){hd(rb(.024,.045,.02,.006),'#ffffff',(i-2.5)*.03,y-.155,-.165,0,0,1);if(i<5)hd(co(.012,.04,4),'#ffffff',(i-2)*.03,y-.18,-.145,0,0,1)}
    hd(slab([[-.02,-.02],[.02,-.02],[0,.035]],.02),INK,0,y-.055,-.175,0,0,1);for(const q of[-1,1]){hd(eg(.062,.058,.04,9),INK,q*.08,y+.02,-.165,0,0,1);hd(oc(.028,.034,.02),E,q*.08,y+.015,-.2,0,0,1);hd(horn([[q*.02,.06,-.19],[q*.1,.1,-.17],[q*.18,.09,-.07]],.024),dark(b,.92),0,y,0);
      hd(horn([[q*.14,.1,0],[q*.3,.16,.05],[q*.38,.32,-.02],[q*.33,.48,-.12]],.06,.006),h.hairC||'#3a2a2a',0,y,0)}
    if(h.crown){hd(la([[.17,0],[.195,0],[.205,.05],[.18,.06]],1,1),T,0,y+.1,0);for(let i=0;i<9;i++){const a=i*.698-1.571;hd(slab([[-.03,0],[.03,0],[0,i%2?.12:.2]],.014,.006),T,Math.cos(a)*.19,y+.14,Math.sin(a)*.19)}hd(oc(.03,.04,.02),h.gem||h.fx,0,y+.14,-.21,0,0,1)}return}
  if(H==='oni'){const c=h.hairC||'#1c1620';hd(tap(.36,.34,.3,.26,.32),S,0,y,0);hd(tap(.3,.15,.22,.1,.12),dark(S,.88),0,y-.12,-.16);hd(eg(.055,.045,.05,8),dark(S,.8),0,y-.03,-.19);hd(slab([[-.1,.03],[0,.045],[.1,.03],[.08,-.04],[0,-.02],[-.08,-.04]],.02),'#2a0a10',0,y-.13,-.225,0,0,1);
    for(const q of[-1,1]){hd(horn([[q*.06,-.16,-.2],[q*.085,-.08,-.245],[q*.075,.01,-.235]],.028),'#fff4da',0,y,0);const p=[[.025,-.012],[.13,.045],[.12,-.012],[.06,-.035]].map(v=>[v[0]*q,v[1]]);hd(slab(q>0?p:p.reverse(),.02,.004),E,0,y+.045,-.185,0,0,1);hd(horn([[q*.01,.05,-.19],[q*.09,.11,-.18],[q*.19,.17,-.1]],.036,.01),c,0,y,0);
      hd(horn([[q*.1,.15,-.08],[q*.2,.3,-.12],[q*.2,.5,-.05],[q*.13,.62,.02]],.065,.006),'#e9d3a0',0,y,0);hd(tor(.066,.014).rotateX(1.3),T,q*.13,y+.2,-.095,0,0);hd(slab(q>0?[[0,-.03],[.13,.05],[.02,.06]]:[[-.02,.06],[-.13,.05],[0,-.03]],.03),S,q*.17,y+.01,.02);hd(tor(.03,.009),T,q*.21,y-.05,.02)}
    for(let i=0;i<9;i++){const a=i*.4-1.6;hd(horn([[Math.sin(a)*.14,.12,.05],[Math.sin(a)*.24,.17+.05*Math.cos(a),.16],[Math.sin(a)*.27,-.06,.27]],.07,.008),c,0,y,0)}hd(horn([[0,.14,-.02],[0,.3,.06],[0,.28,.24]],.09,.01),c,0,y,0);return}
  if(H==='dragon'){ // 악마 용: 각진 두개골, 벌린 턱과 송곳니, 앞으로 휜 뿔
    const bone=h.crown?M:'#e9d7ae',hn=h.crown?M:'#2b1a1c',fire=h.fx;
    hd(tap(.31,.25,.25,.17,.25),S,0,y+.045,-.0);hd(tap(.25,.2,.31,.25,.13),dark(S,.85),0,y+.05,.17);hd(tap(.25,.13,.13,.07,.24,-.02),S,0,y+.0,-.215);hd(tap(.085,.05,.035,.03,.3,-.035),bone,0,y+.082,-.21,.04);
    hd(tap(.2,.05,.09,.035,.24,0),dark(S,.72),0,y-.145,-.165,.36);hd(tap(.17,.03,.08,.02,.2),fire,0,y-.095,-.17,.2,0,1);hd(co(.035,.15,6),bone,0,y-.24,-.25,2.8);
    for(const q of[-1,1]){hd(horn([[q*.05,-.03,-.325],[q*.062,-.09,-.34],[q*.055,-.15,-.32]],.024),'#fff8e6',0,y,0);for(let i=0;i<3;i++)hd(co(.014,.055,5),'#fff8e6',q*(.078+.013*i),y-.075,-.27+.055*i,3.14,0,1);hd(horn([[q*.06,-.17,-.24],[q*.085,-.11,-.27],[q*.08,-.04,-.26]],.02),'#fff8e6',0,y,0);
      hd(slab([[-.012,.012],[.014,.004],[.004,-.014]],.01,.002),fire,q*.036,y+.012,-.338,0,0,1);
      // 눈두덩, 볼 가시
      hd(horn([[q*.015,.055,-.25],[q*.09,.1,-.2],[q*.19,.17,-.09],[q*.29,.25,.06]],.042,.008),bone,0,y,0);hd(horn([[q*.12,-.04,-.1],[q*.2,-.06,.02],[q*.3,-.0,.13]],.036),hn,0,y,0);hd(horn([[q*.11,-.11,-.06],[q*.18,-.15,.05],[q*.25,-.14,.15]],.03),hn,0,y,0);
      // 큰 뿔과 작은 뿔
      hd(horn([[q*.1,.13,.05],[q*.22,.23,.15],[q*.35,.31,.12],[q*.42,.46,-.02],[q*.37,.64,-.14]],.075,.006),hn,0,y,0);hd(horn([[q*.06,.16,.06],[q*.1,.27,.14],[q*.12,.4,.12]],.038),hn,0,y,0);
      const p=[[.03,-.004],[.135,.062],[.115,.012],[.06,-.03]].map(v=>[v[0]*q,v[1]]);hd(slab(q>0?p:p.reverse(),.02,.004),h.eye,0,y+.038,-.205,0,0,1)}
    for(let i=0;i<4;i++)hd(horn([[0,.15-.05*i,.0+.07*i],[0,.24-.05*i,.08+.08*i],[0,.33-.075*i,.17+.085*i]],.035),i%2?bone:hn,0,y,0);
    // 뒤통수: 둥근 두개골, 등줄기 볏, 뒤로 눕힌 갈기 뿔
    if(DET===1){hd(eg(.185,.18,.17,14),S,0,y+.045,.13);for(let i=0;i<4;i++)hd(horn([[0,.2-.09*i,.2+.05*Math.min(i,2)],[0,.27-.1*i,.31+.03*i],[0,.3-.13*i,.42+.02*i]],.05-.005*i),i?hn:bone,0,y,0);
      for(const q of[-1,1])for(let i=0;i<3;i++)hd(horn([[q*.085,.15-.1*i,.24],[q*.13,.18-.11*i,.35],[q*.15,.14-.12*i,.44]],.042-.005*i),i%2?bone:hn,0,y,0);
      for(const q of[-1,1])for(let i=0;i<3;i++)hd(horn([[q*.13,.08-.07*i,.12],[q*(.22),.1-.08*i,.24],[q*(.27-.03*i),.17-.12*i,.38]],.04),i%2?bone:hn,0,y,0)}
    if(h.crown){hd(la([[.15,0],[.172,0],[.18,.045],[.16,.05]],1,1),'!#e8c050',0,y+.15,.02);for(let i=0;i<5;i++){const a=-1.571+(i-2)*.55;hd(slab([[-.025,0],[.025,0],[0,.13-.02*Math.abs(i-2)]],.014,.006),'!#e8c050',Math.cos(a)*.17,y+.19,Math.sin(a)*.17+.02);if(i===2)hd(oc(.024,.034,.018),h.eye,0,y+.185,-.175,0,0,1)}}return}
  if(DET===1&&typeof KNIGHT!=='undefined'&&KNIGHT[h.base||h.id])return knight(hd,h,y);
  const plain=h.id==='_s';if(plain)visorLow(hd,h,y);else{ // 얼굴
  hd(la([[0,-.19],[.075,-.18],[.135,-.11],[.17,0],[.17,.09],[.12,.17],[0,.2]],1,1.02),S,0,y,0);hd(la([[.06,0],[.06,.1]],1,1,8),dark(S,.85),0,-.06,.01);
  for(const q of[-1,1])hd(eg(.03,.045,.025,7),S,q*.172,y-.01,.01)}
  const look=()=>{if(plain)return;if(DET===1){face(hd,h,y,S,E,hc);return}for(const q of[-1,1]){const w=[[-.058,.024],[-.015,.03],[.04,.012],[.05,-.008],[.02,-.03],[-.035,-.026]].map(a=>[a[0]*-q,a[1]]);hd(slab(q>0?w:w.reverse(),.008,.003),'#ffffff',q*.077,y+.005,-.168,.06,q*.1,1);hd(eg(.024,.026,.01,9),E,q*.07,y+.002,-.182,0,0,1);hd(eg(.011,.016,.008,6),INK,q*.07,y+.002,-.19,0,0,1);hd(eg(.007,.007,.005,5),'#ffffff',q*.07-.009,y+.011,-.197,0,0,1);{const e=[[-.068,.034],[-.012,.042],[.05,.018],[.056,.0],[.038,.008],[-.015,.027]].map(a=>[a[0]*-q,a[1]]);hd(slab(q>0?e:e.reverse(),.014,.003),INK,q*.077,y+.005,-.176,.06,q*.1,1)}
      const b=[[-.075,.035],[.06,.0],[.055,-.016],[-.06,.012]].map(a=>[a[0]*-q,a[1]]);hd(slab(q>0?b:b.reverse(),.022,.004),dark(hc==='#ffffff'?'#8a93a8':hc,.62),q*.085,y+.062,-.165,0,0,1)}
    hd(la([[0,.035],[.014,0],[.022,-.03],[0,-.036]],1,1,7),mix(S,'#d06a4a',.18),0,y-.045,-.178,.25,0,1);hd(rb(.065,.012,.012,.005),dark(S,.42),0,y-.105,-.15,0,0,1)};
  const hi=DET===1,F=FACE[h.base||h.id]||{};
  const spikes=(n,r,L,z=0,sp=2.6,rx=.35)=>{for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*sp;hd(co(r,L*(1-.25*Math.abs(i/(n-1)-.5)),6),hc,Math.sin(a)*.135,y+.09+Math.cos(a)*.12,z,rx,-a*.85)}};
  const cap=(c=hc,k=1)=>hd(dome(.188*k,1.62).scale(1,1.12,1.04),c,0,y+.035,.018,.28);
  const hood=c=>{hd(la([[.0,.36],[.07,.29],[.17,.2],[.215,.05],[.205,-.1],[.24,-.2],[.2,-.21],[.17,-.08],[.17,.05]],1,1.05),c,0,y,.045,.12);if(DET===1){hd(lock([[0,y+.3,.06],[0,y+.24,.2],[.02,y+.06,.27],[.05,y-.12,.25]],.075),c,0,0,0);hd(oc(.03,.045,.03),T,.055,y-.15,.25)}else hd(co(.09,.24,8),c,0,y+.22,.18,1.25)};
  switch(H){
    case'visor':{hd(la([[0,.23],[.08,.22],[.17,.14],[.2,.02],[.19,-.12],[.13,-.21],[.1,-.2]],1,1.06),M,0,y,0);hd(tap(.3,.2,.14,.12,.14,-.03),M,0,y-.09,-.15);hd(slab([[-.19,.05],[0,-.02],[.19,.05],[.2,.08],[0,.02],[-.2,.08]],.05,.008),dark(M,.7),0,y+.045,-.19);hd(rb(.27,.03,.05,.01),INK,0,y+.015,-.185,0,0,1);glare(h.eye,y+.015,-.226,.95);hd(slab([[-.02,.17],[.02,.17],[.035,-.0],[0,-.19],[-.035,0]],.03),T,0,y,-.205,-.1);for(let i=0;i<3;i++)for(const q of[-1,1])hd(rb(.05,.012,.02,.004),INK,q*.07,y-.06-.035*i,-.18+.012*i,0,q*.2,1);for(const q of[-1,1]){hd(horn([[q*.15,.1,.02],[q*.28,.15,.02],[q*.33,.28,0],[q*.29,.42,-.05]],.05),T,0,y,0)}break}
    case'mask':look();cap(dark(hc,1),1.06);hd(la([[.176,.0],[.185,-.02],[.15,-.13],[.08,-.205],[.07,-.19]],1,1.06),T,0,y-.015,-.004);hd(rb(.37,.05,.37,.02),dark(T,.8),0,y+.1,.005);for(const [a,b] of[[.25,.1],[.3,-.12]])hd(slab([[0,.02],[a,.03+b],[a+.03,b-.03],[0,-.025]],.012),T,.05,y+.09,.2);break;
    case'hood':if(DET===1&&h.r<2)hd(tor(.19,.013).rotateX(1.45),T,0,y-.13,.012);if(h.r>=2){hd(eg(.165,.18,.06,10),'#0c0814',0,y,-.135,0,0,1);glare(h.eye||T,y+.02,-.2)}else look();hood(hc);if(h.r>=2)for(const q of[-1,1])hd(co(.03,.2,6),T,q*.15,y+.25,.0,-.2,-q*.5);break;
    case'spike':look();if(hi){mane(hd,y,hc,h.big?{up:.13,len:.17,back:.03,tip:'#fff9c0'}:{up:.05,len:.055,back:.05});break}cap();spikes(6,.065,h.big?.3:.2,-.03,2.6,.2);spikes(5,.07,h.big?.34:.22,.07,2.3,.75);for(const q of[-1,1])hd(co(.04,.15,6),hc,q*.155,y+.0,-.06,3.0,q*.15);if(h.big)hd(tor(.18,.014).rotateX(1.57),M,0,y+.085,0);break;
    case'flame':look();if(hi){mane(hd,y,hc,{up:.17,len:.2,back:.05,tip:'#ffd04a',bang:0});for(const x of[-.06,.0,.06])hd(lock([[x,y+.17,-.12],[x*1.2,y+.26,-.15],[x*1.6,y+.4-Math.abs(x),-.09]],.04),'#ffe27a',0,0,0,0,0,1);hd(lock([[0,y-.13,-.13],[0,y-.21,-.17],[.01,y-.31,-.15]],.05),hc,0,0,0);break}cap();spikes(6,.07,.28,-.02,2.4,.15);spikes(5,.075,.36,.07,2,.5);for(const [x,L] of[[0,.3],[-.08,.2],[.08,.22]])hd(co(.045,L,6),'#ffcf4a',x,y+.25,-.05,.1,-x*2.5);hd(co(.06,.16,7),hc,0,y-.2,-.12,3.35);break;
    case'storm':look();if(hi)mane(hd,y,hc,{up:.15,len:.22,back:.1,tip:h.trim,bang:0});else{cap();spikes(7,.06,.34,.0,2.7,.25);spikes(6,.065,.36,.08,2.3,.8)}hd(la([[0,-.3],[.05,-.2],[.12,-.05],[.13,.03],[0,.05]],1,.6,10),hc,0,y-.1,-.11);for(const q of[-1,1])hd(co(.025,.18,6),hc,q*.06,y-.09,-.17,2.6,q*1.2);hd(la([[.18,0],[.195,0],[.205,.045],[.185,.045]],1,1.04),M,0,y+.075,0);hd(oc(.03,.06,.02),T,0,y+.12,-.205,0,0,1);break;
    case'hat':look();cap('#6b4226');if(hi){for(let i=0;i<9;i++){const a=(i-4)*.4;hd(lock([[Math.sin(a)*.15,y+.08,.02+Math.cos(a)*.13],[Math.sin(a)*.2,y-.04,.03+Math.cos(a)*.17],[Math.sin(a)*.23,y-.16-.03*(i%2),.03+Math.cos(a)*.2]],.05),i%2?'#8a5230':'#a8683c',0,0,0)}for(const [x,e,z,k] of[[0,.3,.135,1],[-.1,.24,.1,.6],[.1,.35,.085,.7]])for(const p of MARK.star)hd(slab(p.map(v=>[v[0]*.6*k,v[1]*.6*k]),.014,.003),'#ffe27a',x,y+e,z,-.35,0,1);hd(eg(.03,.03,.03,8),'#ffe27a',0,y+.52,.215,0,0,1)}hd(la([[0,.05],[.16,.045],[.3,.0],[.33,-.03],[.3,-.035],[.16,.01]],1,1.05,18),Cl,0,y+.12,0,.1);hd(la([[.165,0],[.15,.12],[.09,.27],[.05,.34],[0,.36]],1,1,14),Cl,0,y+.14,.0,.12);hd(co(.052,.22,8),Cl,0,y+.52,.1,1.0);hd(la([[.165,0],[.178,.0],[.172,.05],[.16,.05]],1,1),T,0,y+.15,.01,.12);hd(rb(.06,.06,.02,.01),M,0,y+.175,-.17,.1);break;
    case'helm':look();if(hi)for(let i=0;i<7;i++)hd(lock([[0,y+.24-.012*i*i*.5,-.08+.05*i],[0,y+.38-.02*i,-.04+.06*i],[0,y+.34-.055*i,.08+.075*i]],.05),i%2?'#d8402e':'#ff6a4a',0,0,0);hd(dome(.2,1.5).scale(1,1.1,1.06),M,0,y+.035,.01,.08);hd(la([[.185,0],[.215,-.005],[.21,.04],[.19,.045]],1,1.05),T,0,y+.045,.005,.08);hd(slab([[-.018,.09],[.018,.09],[.014,-.07],[-.014,-.07]],.02),M,0,y+.0,-.2);for(const q of[-1,1])hd(slab([[-.05,.06],[.05,.06],[.03,-.13],[-.045,-.09]],.02).rotateY(1.571),M,q*.182,y-.02,-.03);hd(co(.03,.1,7),T,0,y+.28,.0);break;
    case'crest':look();hd(dome(.2,1.65).scale(1,1.1,1.06),M,0,y+.03,.015,.12);for(let i=0;i<9;i++)hd(rb(.045,.15,.07,.02),i%2?hc:dark(hc,.8),0,y+.27-.0055*(i-2)*(i-2),-.15+.052*i,-.7+.2*i);for(const q of[-1,1])hd(slab([[-.06,.06],[.05,.07],[.05,-.12],[-.03,-.15]],.02).rotateY(1.571),M,q*.182,y-.03,-.05);break;
    case'cap':look();cap(hc,1.05);if(hi)for(let i=0;i<9;i++){const a=(i-4)*.36;hd(lock([[Math.sin(a)*.15,y+.06,.02+Math.cos(a)*.13],[Math.sin(a)*.2,y-.03,.03+Math.cos(a)*.17],[Math.sin(a)*.2,y-.13-.02*(i%2),.03+Math.cos(a)*.19]],.045),i%2?'#c97a3a':'#e09a52',0,0,0)}hd(la([[.17,.0],[.25,-.03],[.24,-.045],[.16,-.01]],.85,1.1),dark(hc,.75),0,y+.09,-.035);hd(rb(.3,.035,.04,.012),lea0,0,y+.14,-.165,-.2);for(const q of[-1,1]){hd(cy(.05,.05,.05,12),M,q*.065,y+.145,-.18,1.35);hd(cy(.036,.036,.055,12),'#8fe3ff',q*.065,y+.145,-.183,1.35,0,1)}break;
    case'band':look();if(hi)mane(hd,y,hc,{up:.09,len:.13,back:.06,tip:'#6a4048'});else{cap();spikes(6,.06,.2,.0,2.5,.3);spikes(5,.06,.2,.08,2.1,.9)}hd(la([[.176,0],[.19,.0],[.19,.045],[.176,.045]],1,1.04),T==='#26202a'?'#e0442a':T,0,y+.055,0);for(const [a,b] of[[.28,.06],[.34,-.1]])hd(slab([[0,.02],[a,.02+b],[a+.02,b-.03],[0,-.02]],.012),'#e0442a',.02,y+.07,.19);break;
    case'pony':look();if(hi){mane(hd,y,hc,{up:.0,len:.05,back:.02});hd(tor(.045,.02),T,0,y+.21,.17);hd(oc(.03,.04,.03),h.gem||h.fx,0,y+.235,.21,0,0,1);for(let i=0;i<7;i++){const x=(i-3)*.022;hd(lock([[x*.4,y+.21,.17],[x*1.5,y+.24-Math.abs(x),.28],[x*2.8,y+.02,.36],[x*3.2+.02,y-.2-.03*(i%3),.31],[x*2.4+.05,y-.4-.04*(i%2),.35]],.05),i%2?hc:mix(hc,'#ffffff',.16),0,0,0)}for(const q of[-1,1])hd(lock([[q*.14,y+.1,-.1],[q*.18,y+.0,-.13],[q*.17,y-.13,-.13],[q*.14,y-.24,-.13]],.032),hc,0,0,0);break}cap();hd(eg(.06,.055,.06,9),T,0,y+.19,.13);for(let i=0;i<6;i++)hd(eg(.065-.007*i,.075,.055,8),i%2?hc:dark(hc,.88),0,y+.2-.085*i+(i?0:.0),.2+.03*Math.sin(i*.8));for(const q of[-1,1]){hd(co(.038,.24,6),hc,q*.15,y-.0,-.085,3.05,q*.1);hd(co(.045,.14,6),hc,q*.055,y+.125,-.15,2.6,q*.5)}break;
    case'beard':look();if(hi)mane(hd,y,hc,{up:.02,len:.1,back:.02,bang:0});else cap(dark(hc,.9),1.03);hd(la([[0,-.36],[.05,-.27],[.13,-.1],[.165,.0],[.15,.02],[0,.0]],1,.62,12),hc,0,y-.06,-.075);for(const q of[-1,1]){hd(co(.028,.13,6),hc,q*.055,y-.085,-.17,1.9,q*1.4);hd(rk(.05),M,q*.14,y+.19,-.02);hd(co(.03,.13,5),T,q*.1,y+.26,.02,0,-q*.3)}for(let i=0;i<2;i++)hd(tor(.045,.013).rotateX(1.57),T,0,y-.3-.06*i,-.075);break;
    case'halo':look();hood(hc);hd(la([[.17,0],[.215,0],[.215,.035],[.17,.035]],1,1.04),M,0,y+.09,.0);hd(tor(.17,.016).rotateX(1.571),mix(M,'#ffffff',.4),0,y+.4,.03,-.1,0,1);break;
    case'wing':look();if(hi)for(let i=0;i<9;i++){const a=(i-4)*.36;hd(lock([[Math.sin(a)*.15,y+.03,.02+Math.cos(a)*.13],[Math.sin(a)*.2,y-.1,.03+Math.cos(a)*.17],[Math.sin(a)*.21,y-.26,.02+Math.cos(a)*.16],[Math.sin(a)*.26,y-.38-.03*(i%2),.05+Math.cos(a)*.21]],.052),i%2?hc:mix(hc,'#ffffff',.2),0,0,0)}else if(h.r<4)hd(la([[.12,.1],[.19,.0],[.17,-.2],[.1,-.3],[.12,-.1]],1,.6,10),hc,0,y,.1);hd(dome(.2,1.6).scale(1,1.1,1.06),M,0,y+.035,.012,.1);hd(slab([[-.03,.14],[0,.19],[.03,.14],[.022,-.06],[0,-.1],[-.022,-.06]],.02),T,0,y+.04,-.205);hd(oc(.025,.035,.02),h.gem||'#7de8ff',0,y+.12,-.225,0,0,1);for(const q of[-1,1])for(let i=0;i<3;i++){const p=[[0,-.03],[.05,.0],[.17-.03*i,.2-.05*i],[.2-.03*i,.27-.06*i],[.1,.15-.03*i],[0,.05]].map(a=>[a[0]*q,a[1]]);hd(slab(q>0?p:p.reverse(),.014),i%2?mix(h.feather?h.wings:'#ffffff',T,.3):'#ffffff',q*.185,y+.06-.05*i,.02+.022*i)}break;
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
function floats(h,t){if(!h.evo)return;const n=h.evo>1?8:5;for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*3.3,R=.5+.05*(i%2);t(oc(.035,.12+.03*(i%2),.03),i%2?'#ffffff':h.fx,Math.sin(a)*R,.36+Math.cos(a)*R,.24,0,-a,1)}if(h.evo===2)t(tor(.5,.014),h.fx,0,.36,.25,0,0,1)}
const lea0='#4a3324';
// 영웅마다 다른 얼굴. b: 눈썹 기울기, e: 눈 크기, m: 입, x: 얼굴 표시, c: 눈동자 색
const FACE={rookie:{b:.12,e:1.08,m:'grin',x:'tape',c:'#3f8fe0'},hunter:{b:.2,e:1,m:'flat',x:'paint',c:'#5fae3a'},novice:{b:-.05,e:1.18,m:'open',c:'#7a5af0'},guard:{b:.3,e:.95,m:'flat',c:'#a86a2a'},thief:{b:.35,e:.95,m:'',c:'#e0455a'},earth:{b:.1,e:.95,m:'',c:'#7fc03a'},gladi:{b:.4,e:.95,m:'grit',x:'scar',c:'#d88a2a'},bolter:{b:.15,e:1,m:'smirk',c:'#3fb0d0'},fist:{b:.4,e:1.02,m:'grit',x:'tape',c:'#ff7a2a'},lancer:{b:.1,e:1.1,m:'flat',x:'gem',c:'#3fb8f0'},volt:{b:.28,e:1.08,m:'grin',x:'bolt',c:'#2fc8ff'},wind:{b:.25,e:1,m:'flat',c:'#2fd0a8'},pyro:{b:.4,e:1.04,m:'grin',x:'mark',c:'#ffb02a'},priest:{b:.2,e:.98,m:'flat',c:'#5f9fff'},thunder:{b:.25,e:1.05,m:'smirk',c:'#ffc82a'},storm:{b:.4,e:1.05,m:'',x:'gem',c:'#5fe0ff'},hero:{b:.18,e:1.08,m:'smirk',c:'#3f9fff'}};
function face(hd,h,y,S,E,hc){const F=FACE[h.base||h.id]||{b:.2,e:1,m:'flat'},c=F.c||E,k=F.e,ink='#1a1224',lit=mix(c,'#ffffff',.5);
  for(const q of[-1,1]){const P=(l)=>{const p=l.map(a=>[a[0]*-q*k,a[1]*k]);return q>0?p:p.reverse()},X=q*.079,Y=y+.0;
    hd(slab(P([[-.06,.03],[-.02,.046],[.035,.036],[.052,.0],[.03,-.036],[-.03,-.038],[-.055,-.012]]),.008,.003),'#ffffff',X,Y,-.166,.06,q*.05,1);
    hd(eg(.031*k,.038*k,.01,11),dark(c,.62),X-q*.004,Y+.001,-.178,0,0,1);hd(eg(.026*k,.022*k,.009,9),lit,X-q*.004,Y-.012,-.1815,0,0,1);hd(eg(.013*k,.019*k,.006,8),ink,X-q*.004,Y+.002,-.187,0,0,1);hd(eg(.01*k,.012*k,.005,6),'#ffffff',X-q*.004-.011,Y+.016,-.192,0,0,1);hd(eg(.005,.006,.004,5),'#ffffff',X-q*.004+.011,Y-.014,-.191,0,0,1);
    // 속눈썹과 눈썹
    hd(slab(P([[-.078,.03],[-.05,.048],[-.01,.058],[.04,.046],[.06,.008],[.045,.02],[.03,.034],[-.015,.043],[-.05,.033]]),.014,.003),ink,X,Y,-.176,.06,q*.05,1);
    hd(slab(P([[-.075,.006],[-.03,.018],[.05,.006],[.055,-.012],[-.02,-.004],[-.06,-.008]]),.024,.005),dark(/^#(f|e)/.test(hc)?mix(hc,'#a07040',.45):hc,.62),q*.085,y+.076,-.163,0,-q*F.b*.8,1)}
  hd(la([[0,.035],[.012,0],[.02,-.028],[0,-.034]],1,1,7),mix(S,'#d06a4a',.2),0,y-.045,-.176,.25,0,1);
  const lip=dark(S,.38),m=y-.105,z=-.152;
  if(F.m==='flat')hd(rb(.06,.012,.012,.005),lip,0,m,z,0,0,1);
  if(F.m==='smirk')hd(slab([[-.03,-.002],[.008,-.007],[.036,.013],[.034,.004],[.01,-.016],[-.03,-.009]],.01,.002),lip,0,m,z,0,0,1);
  if(F.m==='grin'){hd(slab([[-.05,.016],[.05,.016],[.034,-.018],[0,-.03],[-.034,-.018]],.01,.003),'#5a1a22',0,m,z,.2,0,1);hd(rb(.076,.014,.012,.004),'#ffffff',0,m+.007,z-.007,.2,0,1)}
  if(F.m==='open')hd(eg(.02,.024,.01,8),'#6a2028',0,m-.004,z+.002,0,0,1);
  if(F.m==='grit'){hd(rb(.092,.034,.012,.008),ink,0,m,z,.2,0,1);hd(rb(.08,.023,.014,.004),'#ffffff',0,m,z-.003,.2,0,1);for(let i=-1;i<2;i++)hd(rb(.004,.024,.016,.001),ink,i*.022,m,z-.004,.2,0,1)}
  if(F.x==='scar')for(const [x,a,L] of[[.1,.25,.15],[.085,1.4,.04],[.105,1.4,.04]])hd(rb(.012,L,.01,.003),'#f0a080',x,y-.01+(L<.1?(x-.095)*3:0),-.166,0,a,1);
  if(F.x==='tape'){hd(rb(.062,.024,.012,.005),'#fff2d8',0,y-.03,-.194,.2,0,1);hd(rb(.02,.026,.013,.003),'#e8c89a',0,y-.03,-.195,.2,0,1)}
  if(F.x==='paint')for(const q of[-1,1])for(let i=0;i<2;i++)hd(rb(.05,.012,.01,.003),'#e8f0a0',q*.11,y-.055-.024*i,-.145+.01*i,0,q*.2,1);
  if(F.x==='gem')hd(oc(.018,.028,.012),h.gem||h.fx,0,y+.125,-.17,0,0,1);
  if(F.x==='bolt')hd(slab(MARK.bolt[0].map(v=>[v[0]*.4,v[1]*.4]),.01,.002),'#fff27a',.115,y-.06,-.14,0,0,1);
  if(F.x==='mark')for(const q of[-1,1])hd(slab([[-.012,.05],[.012,.05],[0,-.05]],.01,.002),'#ffb03a',q*.1,y-.065,-.15,0,0,1)}
// 무기: 손(원점)에서 휘두르는 무기는 -z, 겨누는 무기는 -y 방향
function weapon(a,w,h,q){
  const wood='#6b4526',M='!'+h.metal,T='!'+h.trim,g=h.gem||h.fx,st='!'+(h.wpC||'#dbe4ee'),ed='!#f4f8ff',
    // 날: 밝은 날 끝 위에 어두운 몸판을 겹친다
    cutr=(p,c,z,k=.7,d=.03,e=ed,cx=0,cy0=0)=>{a(slab(p,.014,.012),e,0,0,z,F);a(slab(p.map(v=>[cx+(v[0]-cx)*k,cy0+(v[1]-cy0)*(k+.12)]),d,.008),c,0,0,z,F)},
   F=-1.5708,
    blade=(L,wd,tip=.8)=>slab([[-wd*.8,0],[wd*.8,0],[wd*1.05,L*tip],[0,L],[-wd*1.05,L*tip]],.018,.016),core=(L,wd)=>slab([[-wd*.22,0],[wd*.22,0],[wd*.16,L*.7],[0,L*.78],[-wd*.16,L*.7]],.052,.004),
    grip=(z0,z1,c=lea0)=>a(cy(.024,.026,z0+z1,8),c,0,0,(z0-z1)/2,F),orbR=(x,z,r,c)=>a(eg(r,r,r,12),c,x,0,z,0,0,1);
  if(w==='sword'){grip(.1,.08);cutr([[-.045,0],[.045,0],[.05,.2],[.062,.45],[0,.66],[-.062,.45],[-.05,.2]],dark(st,.72),-.1,.5,.03);a(core(.56,.09),T,0,0,-.12,F);a(slab([[-.16,.07],[-.12,.0],[0,-.03],[.12,.0],[.16,.07],[.08,.045],[0,.05],[-.08,.045]],.05),T,0,0,-.08,F);a(oc(.025,.045,.025),g,0,0,-.09,0,0,1);a(eg(.035,.035,.035,8),T,0,0,.11)}
  if(w==='great'){grip(.2,.1);const s2=h.wpS;
    if(s2==='holy'){cutr([[-.075,0],[.075,0],[.085,.5],[.125,.74],[0,1.12],[-.125,.74],[-.085,.5]],'!#f3d98a',-.16,.6,.034);a(slab([[-.02,.02],[.02,.02],[.014,.86],[0,.95],[-.014,.86]],.062,.004),h.fx,0,0,-.17,F,0,1);
      for(const q of[-1,1])for(let i=0;i<3;i++){const p=[[0,-.02],[.1,.02],[.24-.05*i,.14-.03*i],[.28-.05*i,.24-.05*i],[.12,.1],[0,.05]].map(v=>[v[0]*q,v[1]]);a(slab(q>0?p:p.reverse(),.024,.008),i%2?T:'!#fff6dc',0,.02*(1-i),-.1+.035*i,F)}}
    else{const D=s2==='demon',W=D?1.15:1;cutr([[-.08,0],[.08,0],[.1,.18],[.17,.24],[.105,.32],[.12,.5],[.19,.58],[.115,.64],[.13,.8],[.02,1.14],[-.13,.86],[-.1,.66],[-.18,.6],[-.115,.5],[-.1,.32],[-.165,.26],[-.1,.18]].map(v=>[v[0]*W,v[1]*W]),D?'!#2a1a30':'!#3a3f50',-.16,.66,.036,D?st:'!#c9d2e0');
      a(slab([[-.028,.05],[.028,.05],[.02,.5],[.035,.62],[0,.9*W],[-.035,.62],[-.02,.5]],.07,.004),h.fx,0,0,-.17,F,0,1);for(const q of[-1,1])a(horn([[q*.04,0,-.12],[q*.17,0,-.1],[q*.27,0,-.17],[q*.27,0,-.3]],.045),M,0,0,0);a(tap(.17,.1,.12,.08,.12),M,0,0,-.13)}
    a(oc(.05,.05,.06),g,0,0,-.12,0,0,1);a(tor(.06,.014).rotateX(1.571),T,0,.055,-.12);a(oc(.05,.05,.07),T,0,0,.24)}
  if(w==='katana'){grip(.15,.1,'#20242e');a(slab([[-.02,0],[.028,0],[.045,.4],[.12,.92],[.03,.75],[-.012,.4]],.008,.01),'!#f4fbff',0,0,-.12,F);a(slab([[-.018,0],[.006,0],[.02,.4],[.06,.76],[.012,.6],[-.014,.36]],.024,.004),'!#4a5a6a',0,0,-.12,F);a(tor(.05,.016),T,0,0,-.11);a(oc(.03,.03,.04),T,0,0,.17)}
  if(w==='dagger'){grip(.08,.06);cutr([[-.03,0],[.03,0],[.06,.12],[.045,.24],[0,.38],[-.025,.2]],dark(st,.6),-.08,.55,.024);a(rb(.14,.035,.035,.012),T,0,0,-.075)}
  if(w==='titan')return titan(a,h,cutr,grip,F);
  if(w==='axe'){grip(.3,.66,wood);const two=!!h.wpC,z=-.5;for(const q of two?[-1,1]:[1]){const p=[[.03,-.07],[.13,-.1],[.22,-.27],[.3,-.3],[.39,-.13],[.4,.04],[.33,.22],[.22,.3],[.15,.1],[.03,.07]].map(v=>[v[0]*q,v[1]]);cutr(q>0?p:p.reverse(),two?'!#5a1a14':'!#5a636e',z,.66,.036,two?st:ed,q*.12,0);a(slab([[-.05,-.03],[.05,-.03],[.05,.03],[-.05,.03]],.05,.006),two?h.fx:T,q*.19,0,z,F,0,two)}
    a(cy(.055,.055,.24,8),T,0,0,z,F);a(horn([[0,0,-.6],[0,0,-.75],[0,.02,-.88]],.045),M,0,0,0);if(two)a(oc(.045,.045,.07),g,0,.05,z,0,0,1);for(const k of[-.25,.05,.28])a(tor(.032,.011),T,0,0,k);a(oc(.035,.035,.05),T,0,0,.33);if(!two)a(horn([[-.03,0,z],[-.14,0,z],[-.22,0,z-.09]],.04),M,0,0,0)}
  if(w==='mace'){grip(.14,.32,wood);a(cy(.05,.05,.24,8),'!#8d98a4',0,0,-.38,F);for(let i=0;i<6;i++)a(slab([[.03,-.1],[.1,-.07],[.13,0],[.1,.07],[.03,.1]],.02,.008).rotateX(F).rotateZ(i*1.047),'!#c4ced8',0,0,-.38);a(oc(.03,.03,.06),T,0,0,-.53)}
  if(w==='hammer'){grip(.35,.6,wood);a(rb(.34,.22,.22,.03),M,0,0,-.6);for(const s of[-1,1]){a(tap(.24,.24,.3,.3,.1).rotateY(s*1.571),dark(M,.85),s*.21,0,-.6);a(rb(.035,.33,.33,.015),T,s*.265,0,-.6)}for(const s of[-1,1])a(rb(.05,.05,.26,.012),T,s*.09,.1,-.6);a(oc(.07,.05,.07),h.fx,0,.12,-.6,0,0,1);a(tor(.085,.014).rotateX(1.571),T,0,.115,-.6);a(co(.04,.12,7),M,0,0,-.78,F)}
  if(w==='spear'){grip(.6,.75,'#dce9f2');cutr([[-.03,0],[.03,0],[.1,.13],[.06,.24],[0,.5],[-.06,.24],[-.1,.13]],mix(g,'#2a6fc0',.5),-.74,.55,.03,'!'+g);for(const s of[-1,1])a(horn([[s*.02,0,-.72],[s*.12,0,-.74],[s*.17,0,-.88]],.03),'!'+g,0,0,0);a(oc(.03,.04,.05),'#ffffff',0,.0,-.8,0,0,1);a(tor(.035,.015),T,0,0,-.72)}
  if(w==='boltspear'){grip(.6,.7,'#2a4fa8');cutr([[-.04,0],[.12,.02],[.055,.2],[.15,.22],[-.04,.66],[-.005,.31],[-.12,.29]],'!'+dark(g.replace('!',''),.75),-.68,.6,.034,'!'+g);for(const s of[-1,1])a(slab([[0,0],[s*.1,.0],[s*.2,.14],[s*.16,.28],[s*.12,.13],[0,.06]],.022,.01),T,0,0,-.62,F);a(oc(.035,.045,.05),'#ffffff',0,0,-.65,0,0,1);a(tor(.05,.018),T,0,0,-.68);a(oc(.03,.03,.09),T,0,0,.64)}
  if(w==='scythe'){grip(.55,.7,'#3a3048');cutr([[-.05,.05],[.04,.1],[.3,.16],[.6,.08],[.8,-.1],[.92,-.36],[.72,-.17],[.5,-.08],[.28,-.05],[.05,-.06]],'!#2c2440',-.7,.72,.034,st,.36,.03);for(let i=0;i<3;i++)a(horn([[.1+.15*i,0,-.82],[.14+.15*i,0,-.9],[.1+.15*i,0,-.98+.02*i]],.026),M,0,0,0);a(eg(.07,.07,.08,8),'#e9dfc8',0,.0,-.72);for(const q of[-1,1])a(eg(.02,.015,.02,6),h.fx,q*.028,.062,-.735,0,0,1);a(oc(.05,.05,.07),T,0,0,-.72);a(co(.03,.14,6),T,0,0,-.84,F)}
  if(w==='staff'){grip(.52,.55,h.r>2?M:wood);if(h.r<1){a(tor(.075,.02,4.6).rotateY(1.571),wood,0,.0,-.63);orbR(0,-.63,.055,g)}else{for(const s of[-1,1])a(slab((s>0?x=>x:x=>x.reverse())([[0,0],[.07,.03],[.13,.14],[.1,.3],[.07,.16],[.02,.09]].map(p=>[p[0]*s,p[1]])),.03),M,0,0,-.52,F);a(oc(.065,.05,.12),g,0,0,-.68,0,0,1);a(tor(.035,.016),T,0,0,-.5);for(const q of[-1,1])a(horn([[q*.03,0,-.5],[q*.13,0,-.55],[q*.12,0,-.72]],.024),T,0,0,0);if(h.r>2){a(tor(.19,.014).rotateX(1.571),h.fx,0,0,-.68,0,0,1);for(let i=0;i<6;i++)a(oc(.018,.018,.05),h.fx,Math.cos(i*1.047)*.19,0,-.68+Math.sin(i*1.047)*.19,0,0,1);a(horn([[0,0,-.82],[0,0,-.94],[0,0,-1.06]],.04),T,0,0,0)}}}
  if(w==='rockstaff'){grip(.5,.5,'#5a3a20');a(rk(.15),M,0,0,-.58);for(const [x,y,z,r] of[[.12,.03,-.52,.07],[-.11,.05,-.62,.08],[.02,-.11,-.54,.07]])a(rk(r),dark(M,.85),x,y,z);a(oc(.045,.045,.14),g,0,.02,-.74,0,0,1);a(oc(.03,.03,.09),g,.1,.04,-.66,0,0,1)}
  if(w==='bow'){for(const s of[-1,1])a(tor(.36,.02,1.25).rotateZ(s>0?-.05-1.2:3.1416+.05).rotateX(0),wood,0,.3,0);a(rb(.09,.06,.05,.02),T,0,-.06,0);a(cy(.005,.005,.7,4).rotateZ(1.571),'#ffffff',0,.16,0,0,0,1);a(cy(.011,.011,.42,6),'#e8dcc0',0,.0,0,0,0,1);a(co(.028,.08,6),'#dbe4ee',0,-.24,0,3.1416)}
  if(w==='crossbow'){a(rb(.07,.56,.09,.025),wood,0,-.1,0);a(slab([[-.34,.14],[-.2,.03],[0,-.02],[.2,.03],[.34,.14],[.32,.17],[.18,.08],[0,.04],[-.18,.08],[-.32,.17]],.045),M,0,-.32,0);a(cy(.005,.005,.62,4).rotateZ(1.571),'#ffffff',0,-.16,-.05,0,0,1);a(co(.035,.13,7),T,0,-.42,-.03,3.1416);a(rb(.05,.05,.13,.015),M,0,.1,.05)}
  if(w==='fist'){a(rb(.25,.25,.27,.09),M,0,-.03,0);a(la([[.1,.1],[.14,.08],[.16,.16],[.11,.17]],1,1,12),T,0,0,0);for(let i=0;i<4;i++)a(rb(.052,.06,.08,.02),mix(M,'#ffffff',.25),(i-1.5)*.058,-.15,-.05);for(let i=0;i<3;i++)a(co(.035,.15,6),h.fx,(i-1)*.08,.06,.15,1.1,0,1)}
  if(w==='shield'){a(slab([[-.21,.2],[-.1,.25],[0,.22],[.1,.25],[.21,.2],[.2,-.05],[.1,-.23],[0,-.31],[-.1,-.23],[-.2,-.05]],.03,.02),T,0,.02,-.09);a(slab([[-.165,.155],[0,.17],[.165,.155],[.155,-.04],[.08,-.18],[0,-.245],[-.08,-.18],[-.155,-.04]],.03,.01),M,0,.02,-.115);a(slab([[0,.13],[.035,.06],[.11,.09],[.075,.0],[.03,-.02],[0,-.17],[-.03,-.02],[-.075,.0],[-.11,.09],[-.035,.06]],.03,.01),T,0,.02,-.145);a(oc(.035,.045,.025),g,0,.04,-.175,0,0,1);for(const [x,y] of[[-.17,.17],[.17,.17],[0,-.25],[-.17,-.04],[.17,-.04]])a(eg(.018,.018,.018,6),'!#ffffff',x,y+.02,-.12)}
  if(w==='orb'){orbR(0,-.16,.075,'#ffffff');a(new THREE.IcosahedronGeometry(.1,0),h.fx,0,0,-.16,0,0,1);a(tor(.15,.01),h.fx,0,0,-.16,1.1,0,1);a(tor(.15,.01),h.fx,0,0,-.16,1.1,1.2,1)}
}
const kitCache={};
const kit=(h,k,l,hull=.013)=>kitCache[h.id+k]=kitCache[h.id+k]||(o=>(o[1].deleteAttribute('normal'),o[1].deleteAttribute('aM'),o))([merge(l),merge(l,hull)]);
// 쉬는 틈에 한 부위씩 미리 만들어 두어 전투 중 소환해도 멈칫하지 않게 한다
function warmRigs(list){const q=[...list];let cur=null;(function go(){
  if(!cur){const h=q.shift();if(!h)return;if(kitCache[h.id+'torso'])return go();cur=[h,limbs(h),Object.keys(PIV).filter(k=>k!=='torso').concat('torso')]}
  else{const k=cur[2].shift();if(!k)cur=null;else if(cur[1][k].length)kit(cur[0],k,cur[1][k])}setTimeout(go,16)})()}
const bodyCache={};
function skinOf(m){if(m.skin)return m.skin;const s=m.clone();s.onBeforeCompile=m.onBeforeCompile;const k=m.customProgramCacheKey();s.customProgramCacheKey=()=>k+'skin';s.skinning=true;return m.skin=s}
function rig(h,mat,ink,hull=.013){
  const b={root:new THREE.Group()},P=kitCache[h.id+'torso']?null:limbs(h),parts=[];
  for(const k in PIV){const g=b[k]=new THREE.Group();g.position.set(...pivOf(h,k));b[PARENT[k]].add(g);if(k==='head'&&!h.rock)g.scale.setScalar(1.08);if(h.wk&&k.startsWith('wing'))g.scale.setScalar(h.wk);const c=P?P[k].length&&kit(h,k,P[k],hull):kitCache[h.id+k];if(c)parts.push([g,c])}
  // 관절마다 따로 그리지 않고, 뼈대에 붙은 한 덩어리로 합쳐 몸과 외곽선 두 번에 그린다
  const G=bodyCache[h.id]=bodyCache[h.id]||[0,1].map(i=>{const g=new THREE.BufferGeometry(),l=parts.map(p=>p[1][i].attributes);for(const n in l[0]){const w=l[0][n].itemSize,o=new Float32Array(l.reduce((s,a)=>s+a[n].array.length,0));let k=0;for(const a of l){o.set(a[n].array,k);k+=a[n].array.length}g.setAttribute(n,new THREE.BufferAttribute(o,w))}
    const c=g.attributes.position.count,si=new Uint8Array(c*4),sw=new Float32Array(c*4);let v=0;l.forEach((a,j)=>{for(let q=0;q<a.position.count;q++,v++){si[v*4]=j;sw[v*4]=1}});g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));return g}),
    sk=new THREE.Skeleton(parts.map(p=>p[0]),parts.map(()=>new THREE.Matrix4()));
  [mat,ink].forEach((m,i)=>{const o=new THREE.SkinnedMesh(G[i],skinOf(m));o.frustumCulled=false;b.root.add(o);o.bind(sk,new THREE.Matrix4())});
  // 진화한 영웅은 발밑에 마법진과 떠오르는 빛이 돈다
  if(h.evo){const g=b.aura=new THREE.Group(),l=[[tor(.5,.018).rotateX(1.571),h.fx,0,.03,0,0,0,1],[tor(.38,.01).rotateX(1.571),'#ffffff',0,.03,0,0,0,1]];for(let i=0;i<6;i++)l.push([oc(.03,.012,.09).rotateY(-i*1.047+1.571),h.fx,Math.cos(i*1.047)*.5,.03,Math.sin(i*1.047)*.5,0,0,1]);for(let i=0;i<h.evo*4;i++){const a=i*2.4;l.push([oc(.016,.05,.016),i%2?'#ffffff':h.fx,Math.cos(a)*.52,.15+(i%5)*.24,Math.sin(a)*.52,0,0,1])}g.add(new THREE.Mesh(merge(l),mat));b.root.add(g)}
  return b;
}

/* ---------- 모션 ----------
채널: y 뜀, z 전진(-가 앞), sq 눌림, lean 숙임(-가 앞), tw 몸통 비틀기, yaw 회전, flip 앞뒤 구르기,
R/Rz/Ry/Re/W 오른팔 들기/벌리기/안팎/팔꿈치/손목, L/Lz/Le 왼팔, lr/kr ll/kl 다리/무릎, hx 고개, wing 날개 */
const REST=h=>{const o={y:0,z:0,sq:1,lean:-.03,tw:0,yaw:0,flip:0,R:.12,Rz:.22,Ry:-.45,Re:.78,W:0,L:.12,Lz:-.25,Le:.5,lr:.14,kr:-.16,ll:-.12,kl:-.14,hx:0,wing:.1};
  const w=h.wp;
  if(w==='staff'||w==='rockstaff'||w==='scythe')Object.assign(o,{R:.35,Re:.85,W:.32,Ry:-.4});
  if(w==='titan')Object.assign(o,{R:.3,Re:.95,W:1.05,Ry:-.1,Rz:.42,L:.15,Lz:-.38,Le:.4,lr:.2,ll:-.18});
  if(w==='spear'||w==='boltspear')Object.assign(o,{R:.25,Re:.85,W:.3,Ry:-.35});
  if(AIM(h))Object.assign(o,{R:.75,Re:.65,Ry:.12,Rz:.05,L:.8,Le:.75,Lz:.42});
  if(w==='fist')Object.assign(o,h.rock?{R:.2,Re:.35,Ry:0,Rz:.32,L:.2,Le:.35,Lz:-.32}:{R:.55,Re:1.5,Ry:.1,Rz:.12,L:.8,Le:1.45,Lz:-.1});
  if(h.left==='shield')Object.assign(o,{L:.35,Le:.95,Lz:-.12});if(h.left==='orb')Object.assign(o,{L:.45,Le:1.0,Lz:-.3});
  return o};
// [길이(초), 타격 시점, ...[시각, 채널값, 급격히]] 처음과 끝은 기본 자세로 돌아온다
const CLIPS={
 // 가슴을 펴고 포효한 뒤, 뛰어올라 두 손으로 땅을 쪼갠다
 orc:[1.7,.62,[.1,{sq:.84,lean:-.35,R:.3,Re:1.2,L:.3,Le:1.2,lr:.6,kr:-1,ll:.4,kl:-1,hx:-.3}],[.22,{sq:1.12,lean:.38,hx:.5,R:.75,Re:.7,Rz:1.35,Ry:0,L:.75,Le:.7,Lz:-1.35,y:.05,lr:.25,kr:-.3,ll:-.35,kl:-.2},1],[.36,{sq:1.09,lean:.42,hx:.55,R:.8,Re:.65,Rz:1.4,L:.8,Le:.65,Lz:-1.4}],[.52,{y:.75,sq:1.1,R:3.05,Re:.45,Rz:.05,L:2.95,Le:.5,Lz:.2,lean:.45,hx:.2,lr:-.3,kr:-1.2,ll:.3,kl:-1.4}],[.62,{y:-.06,sq:.72,R:.6,Re:0,L:.7,Le:.05,Lz:.35,W:-.5,lean:-.72,z:-.45,hx:.2,lr:1.05,kr:-1.4,ll:-.8,kl:-.6},1],[.84,{y:-.03,sq:.9,R:.6,Re:.05,L:.7,Lz:.35,W:-.5,lean:-.58,z:-.4,lr:.95,kr:-1.3,ll:-.7,kl:-.6}]],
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
const KIND={sword:'slash',katana:'slash',mace:'slash',scythe:'slash',great:'heavy',titan:'heavy',axe:'heavy',hammer:'heavy',spear:'thrust',boltspear:'thrust',staff:'cast',rockstaff:'cast',bow:'bow',crossbow:'gun',dagger:'toss',fist:'jab'};
// name: skill이면 고유 기술, b0/b1이면 기본 공격
const ULT={
 slam:[2.1,.62,[.14,{y:-.12,sq:.82,lean:-.35,lr:.9,kr:-1.5,ll:-.4,kl:-1.1,R:-.4,L:-.4,Rz:.6,Lz:-.6,wing:-.4}],[.32,{y:1.15,sq:1.1,lean:.3,hx:.45,R:.4,Re:.2,Rz:1.3,Ry:0,L:.4,Le:.2,Lz:-1.3,wing:1.1,lr:-.3,kr:-.9,ll:.2,kl:-1.2}],[.5,{y:1.35,R:3.0,Re:.3,Rz:.05,L:2.9,Le:.4,Lz:.2,lean:.42,hx:.3,wing:.9}],[.58,{y:1.38,R:3.05,L:2.95,lean:.46}],[.63,{y:-.08,sq:.76,R:.6,Re:.02,L:.7,Le:.1,Lz:.35,W:-.5,lean:-.65,z:-.4,wing:-.6,lr:1,kr:-1.2,ll:-.7,kl:-.6},1],[.88,{y:-.05,sq:.92,R:.6,Re:.05,L:.7,Lz:.35,W:-.5,lean:-.55,z:-.38,wing:-.2,lr:.95,kr:-1.2,ll:-.65,kl:-.6}]],
 cast:[2.1,.5,[.16,{y:.25,R:.3,Re:1.3,Rz:.2,L:.3,Le:1.4,Lz:-.2,lean:-.25,hx:-.3,lr:.3,kr:-.8,ll:.3,kl:-.8}],[.4,{y:.95,R:1.0,Re:1.6,Ry:.3,L:1.0,Le:1.7,Lz:.3,lean:-.1,yaw:6.283,lr:.8,kr:-1.6,ll:.6,kl:-1.7,wing:-.3}],[.5,{y:1.15,yaw:6.283,R:2.7,Re:.05,Rz:.85,Ry:0,L:2.7,Le:.05,Lz:-.85,lean:.32,hx:.45,sq:1.12,lr:-.3,kr:-.5,ll:.1,kl:-.8,wing:1.1},1],[.82,{y:1.05,yaw:6.283,R:2.6,Re:.1,Rz:.9,L:2.6,Le:.1,Lz:-.9,lean:.26,hx:.4,sq:1.05,wing:.8,lr:-.25,kr:-.6,ll:.1,kl:-.8}],[.999,{yaw:6.283}]]};
// 연계 동작: 전설과 신화가 스킬에서 이어 쓴다
const MOVES={
 swL:[1,.42,[.24,{R:2.2,Re:.6,Rz:1.3,Ry:0,tw:-1,lean:.12,z:.1,sq:.92,L:.9,Lz:-.5,lr:-.3,ll:.35,kl:-.6,wing:.5}],[.42,{R:1,Re:0,Rz:-.65,Ry:.35,W:-.9,tw:1,lean:-.42,z:-.42,sq:1.05,L:-.7,lr:.95,kr:-.7,ll:-.85,wing:-.3},1],[.99,{R:.9,Re:.1,Rz:-.7,Ry:.4,W:-1,tw:.95,lean:-.32,z:-.36,lr:.85,kr:-.7,ll:-.75}]],
 swR:[1,.42,[.22,{R:1,Re:.9,Rz:-.8,Ry:.6,W:-1.1,tw:1,lean:-.3,sq:.88,z:-.2,lr:.6,kr:-.9,ll:-.5}],[.42,{R:1.75,Re:0,Rz:1.35,Ry:-.3,W:-1.1,tw:-1,lean:-.25,z:-.45,sq:1.06,L:.3,Lz:-1.1,lr:-.8,ll:.95,kl:-.7,wing:.4},1],[.99,{R:1.6,Re:.1,Rz:1.3,W:-1.1,tw:-.9,lean:-.18,z:-.38,lr:-.7,ll:.85,kl:-.7}]],
 chop:[1,.48,[.3,{R:3,Re:.6,Rz:.05,Ry:0,L:2.7,Le:.6,Lz:.35,lean:.45,y:.3,sq:1.1,z:.1,lr:-.3,kr:-.8,ll:.3,kl:-.9,wing:.9}],[.48,{R:.6,Re:0,L:.75,Le:.15,Lz:.4,W:-.6,lean:-.7,y:0,sq:.78,z:-.45,lr:1,kr:-1.1,ll:-.8,wing:-.6},1],[.95,{R:.6,Re:.05,L:.75,Le:.2,Lz:.4,W:-.6,lean:-.55,sq:.93,z:-.4,lr:.9,kr:-1,ll:-.7}]],
 thr:[1,.4,[.2,{R:-.4,Re:1.7,Ry:0,W:-1.6,tw:-.9,lean:.1,sq:.92,L:1.3,Le:.1,z:.1}],[.4,{R:1.45,Re:0,Ry:0,Rz:.05,W:-1.45,tw:.8,lean:-.5,z:-.6,sq:1.04,L:-.7,lr:1,kr:-.6,ll:-1},1],[.9,{R:1.35,Re:.1,Ry:0,W:-1.45,tw:.6,lean:-.35,z:-.4,lr:.8,kr:-.6,ll:-.7}]],
 cut:[1,.5,[.15,{R:.4,Re:1,Rz:-.9,Ry:.6,W:-1.5,tw:.95,lean:-.6,sq:.8,lr:.9,kr:-1.3,ll:-.8,kl:-.5,L:-.6,wing:-.5}],[.5,{R:1.35,Re:0,Rz:1.35,Ry:-.3,W:-1.2,tw:-1,lean:-.7,sq:.94,z:-.55,L:-1,lr:1.2,kr:-.6,ll:-1.2,kl:-.1,wing:-.7},1],[.99,{R:1.3,Re:.05,Rz:1.35,W:-1.2,tw:-.85,lean:-.45,sq:.9,z:-.35,L:-.8,lr:1,kr:-.8,ll:-1}]],
 spin:[1,.5,[.14,{R:.8,Re:.5,Rz:1.2,Ry:0,tw:-.9,sq:.82,lean:-.2,lr:.5,kr:-1,ll:-.3,kl:-.8}],[.5,{yaw:9.4,R:1.35,Re:0,Rz:1.35,W:-1.3,L:1.3,Le:0,Lz:-1.35,tw:0,lean:-.12,y:.28,sq:1.04,lr:.5,kr:-1.1,ll:-.4,kl:-1.1,wing:.7}],[.86,{yaw:12.566,R:1.2,Re:.05,Rz:1.1,W:-1.2,L:1,Lz:-1,lean:-.3,y:0,sq:.88,z:-.2,lr:.8,kr:-.9,ll:-.7},1],[.999,{yaw:12.566}]],
 rise:[1,.45,[.2,{R:.2,Re:.2,Rz:.3,Ry:0,W:-.8,tw:-.7,lean:-.45,sq:.74,lr:.9,kr:-1.6,ll:.3,kl:-1.4,wing:.9}],[.45,{R:3,Re:.1,Rz:-.2,W:.3,tw:.6,lean:.35,hx:.35,sq:1.18,y:.45,L:-.6,lr:1.1,kr:-1.7,ll:-.5,kl:-.3,wing:-.7},1],[.99,{R:3,Re:.3,Rz:.1,W:0,L:2.4,Lz:.2,lean:.4,hx:.2,sq:1.06,y:.4,lr:.5,kr:-1.2,ll:.2,kl:-1.2,wing:.7}]],
 slam:[1,.5,[.12,{R:3.05,Re:.4,Rz:.05,Ry:0,L:2.9,Le:.4,Lz:.2,lean:.5,y:.4,sq:1.12,hx:.3,lr:-.2,kr:-1.2,ll:.3,kl:-1.4,wing:1}],[.5,{R:.55,Re:0,L:.65,Le:.05,Lz:.35,W:-.55,lean:-.78,y:-.1,sq:.7,z:-.4,lr:1.1,kr:-1.5,ll:-.8,kl:-.7,wing:-.7},1],[.92,{R:.55,Re:.05,L:.65,Lz:.35,W:-.55,lean:-.62,y:-.05,sq:.9,z:-.36,lr:1,kr:-1.4,ll:-.7,kl:-.7,wing:-.2}]],
 pdL:[1,.48,[.28,{L:2.9,Le:.5,Lz:-.2,tw:.9,lean:.25,y:.15,ll:.6,kl:-1,sq:1.05}],[.48,{L:.85,Le:0,Lz:.1,tw:-.8,lean:-.6,y:0,sq:.82,z:-.35,R:-.5,ll:.9,kl:-.9,lr:-.6},1],[.95,{L:.85,tw:-.6,lean:-.5,sq:.94,z:-.3,ll:.7,kl:-.7,lr:-.5}]],
 pdR:[1,.48,[.28,{R:2.9,Re:.5,Rz:.2,tw:-.9,lean:.25,y:.15,lr:.6,kr:-1,sq:1.05}],[.48,{R:.85,Re:0,Rz:-.1,tw:.8,lean:-.6,y:0,sq:.82,z:-.35,L:-.5,lr:.9,kr:-.9,ll:-.6},1],[.95,{R:.85,tw:.6,lean:-.5,sq:.94,z:-.3,lr:.7,kr:-.7,ll:-.5}]],
 cL:[1,.4,[.2,{L:.6,Le:1.7,Lz:.5,tw:.8,lean:.15,y:.25,R:1,Re:1}],[.4,{L:1.5,Le:0,Lz:-.55,tw:-.8,lean:-.25,y:.3,z:-.2,hx:.1,R:-.4,lr:.4,kr:-1,ll:-.3,kl:-.6},1],[.95,{L:1.45,Le:.05,Lz:-.5,tw:-.6,y:.25,lean:-.15,lr:.3,kr:-.9}]],
 cR:[1,.4,[.2,{R:.7,Re:1.4,Ry:.5,W:.3,tw:-.8,lean:.15,y:.25,L:.8,Le:1}],[.4,{R:1.6,Re:0,Rz:.55,Ry:0,W:-.9,tw:.8,lean:-.25,y:.3,z:-.2,L:-.4,ll:.4,kl:-1,lr:-.3,kr:-.6},1],[.95,{R:1.5,Re:.05,Rz:.5,Ry:0,W:-.8,tw:.6,y:.25,lean:-.15,ll:.3,kl:-.9}]],
 up:[1,.55,[.25,{R:.4,Re:1.4,Rz:.7,L:.4,Le:1.4,Lz:-.7,lean:-.3,sq:.84,hx:-.2,lr:.8,kr:-1.5,ll:.6,kl:-1.5}],[.55,{yaw:6.283,y:.6,R:2.8,Re:0,Rz:.8,Ry:0,L:2.8,Le:0,Lz:-.8,lean:.35,hx:.45,sq:1.14,lr:-.2,kr:-.6,ll:.1,kl:-.9,wing:1},1],[.999,{yaw:6.283,y:.5,R:2.7,Rz:.8,L:2.7,Lz:-.8,lean:.3,hx:.4,wing:.8}]],
 iai:[1,.9,[.3,{R:.5,Re:1,Rz:-.9,Ry:.6,W:-1.5,tw:1,lean:-.5,sq:.8,L:.5,Le:1,Lz:.4,lr:.9,kr:-1.3,ll:-.7,kl:-.6,wing:-.4,z:.15}],[.99,{R:.5,Re:1.05,Rz:-.95,Ry:.6,W:-1.5,tw:1.05,lean:-.55,sq:.76,L:.5,Le:1,Lz:.4,lr:.95,kr:-1.35,ll:-.75,kl:-.6,wing:-.6,z:.2}]]};
const rawClip=(h,name)=>{if(MOVES[name])return MOVES[name];if(name==='ult')return ULT[h.far?'cast':'slam'];if(name==='skill')return CLIPS[h.base||h.id];const l=BASIC[h.rock?'pound':KIND[h.wp]];return l[+name[1]%l.length]};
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
  if(b.aura)b.aura.rotation.y=t*1.4;
  set('cape',-cape);set('wingR',0,-.35-o.wing*.6,o.wing*.5);set('wingL',0,.35+o.wing*.6,-o.wing*.5);
}
/* ---------- 병사와 적 떼: 한 자세로 굳힌 도형 (다리는 따로 그린다) ---------- */
function bake(h,hull,o,skip,extra){h={fx:h.trim,...h};
  DET=.38;const P=limbs(h);if(extra)extra(P);DET=1;const big=l=>l.filter(q=>{q[0].computeBoundingSphere();return q[0].boundingSphere.radius>(hull?.075:.042)}); // 멀리서 안 보이는 작은 조각은 뺀다
  const b={root:new THREE.Group()},p=[],n=[],c=[],mt=[];
  for(const k in PIV){const g=b[k]=new THREE.Group();g.position.set(...pivOf(h,k));b[PARENT[k]].add(g)}
  pose(b,h,'idle',0);for(const k in o)b[k].rotation.set(...o[k]);b.torso.rotation.x=-.12;b.root.updateMatrixWorld(true);
  for(const k in PIV){if(/leg|shin/.test(k)||skip&&skip.test(k)||!P[k].length)continue;const L=big(P[k]);if(!L.length)continue;const g=merge(L,hull).applyMatrix4(b[k].matrixWorld);for(const [a,l] of[['position',p],['normal',n],['color',c],['aM',mt]])for(const v of g.attributes[a].array)l.push(v)}
  return raw(p,n,c,mt);
}
// 병사: 몸통과 팔을 따로 만들어 활시위를 당기고 칼을 휘두르는 동작을 준다. 팔의 원점은 어깨
const SOLDIER={id:'_s',r:0,skin:'#e6b083',cloth:'#2360c4',metal:'#a9bccf',trim:'#f0b93a',head:'helm',pad:.115,wp:''};
const troopGeo={
 archer:hull=>bake({...SOLDIER,metal:'#3f78c8',pad:.1},hull,{},/arm|fore|wp/,P=>{const t=(...x)=>P.torso.push(x); // 등에 멘 화살통
   t(cy(.085,.07,.4,7),'#6b4526',.05,.2,.24,.12,-.35);t(cy(.092,.092,.05,7),'#f0b93a',.118,.38,.262,.12,-.35);for(const [x,z] of[[.1,.25],[.16,.27],[.13,.31]])t(slab([[-.035,0],[.035,0],[.035,.13],[0,.16],[-.035,.13]],.012),x>.12?'#ffffff':'#ff6a5a',x,.42,z,.1,-.35);t(rb(.07,.5,.03),'#8a5a34',0,.2,-.19,0,.6)}),
 foot:hull=>bake({...SOLDIER,left:'shield',pad:.13},hull,{armL:[.55,0,-.1],foreL:[.95,0,0]},/armR|foreR|wpR/),
 bow:hull=>part(hull,a=>{a(cy(.07,.055,.24,7).rotateX(1.571),'#2360c4',.03,0,-.12);a(cy(.058,.05,.17,7).rotateX(1.571),'#8a5a34',.05,0,-.29);a(eg(.055,.055,.055,7),'#e6b083',.06,0,-.4);
   for(const q of[-1,1])a(horn([[.06,0,-.44],[.06,q*.2,-.47],[.06,q*.38,-.36],[.06,q*.5,-.27],[.06,q*.55,-.31]],.034,.012),'#7a4a22',0,0,0);a(rb(.06,.14,.06),'#f0b93a',.06,0,-.44);a(cy(.006,.006,1,4),'#f4f8ff',.06,0,-.275,0,0,1)}),
 draw:hull=>part(hull,a=>{a(cy(.072,.058,.22,7),'#2360c4',.08,-.02,.03,0,1.2);a(eg(.062,.062,.062,6),'#8a5a34',.18,-.05,.04);a(cy(.05,.055,.24,7).rotateX(1.571).rotateY(.75),'#8a5a34',.1,-.02,-.06);a(eg(.052,.052,.052,7),'#e6b083',.01,0,-.15)}),
 blade:hull=>part(hull,a=>{a(cy(.075,.06,.2,7),'#2360c4',0,-.09,0);a(cy(.062,.05,.16,7),'#a9bccf',0,-.25,-.03,.25);a(eg(.055,.055,.055,7),'#e6b083',0,-.34,-.06);a(rb(.18,.05,.05),'#f0b93a',0,-.34,-.13);a(cy(.022,.022,.14,6).rotateX(1.571),'#6b4526',0,-.34,-.06);a(slab([[-.045,0],[.045,0],[.05,.4],[0,.56],[-.05,.4]],.025).rotateX(-1.571),'#e8f0f8',0,-.34,-.15)}),
 arrow:()=>part(0,a=>{a(cy(.02,.02,.8,5).rotateX(1.571),'#c98f4e',0,0,0);a(co(.055,.2,5).rotateX(-1.571),'#ffffff',0,0,-.48);for(const q of[0,1.571])a(rb(.17,.012,.2),'#ffffff',0,0,.34,0,q)})};
function part(hull,f){DET=.38;const l=[];f((...x)=>l.push(x));DET=1;return merge(l,hull||undefined)}


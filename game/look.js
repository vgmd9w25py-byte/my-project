// 영웅 겉모습의 큰 조각: 휜 판, 망토, 날개, 치마 주름, 머리카락, 등 장비. rig.js가 가져다 쓴다
// 두께가 있는 휜 판. f(u,v)가 [x,y,z]를 돌려준다 (u, v는 0~1)
function sheet(f,nu=8,nv=6,th=.014,round){const p=[],ix=[],W=nu+1,N=W*(nv+1);
  for(const s of[-1,1])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=f(i/nu,j/nv);const l=round?-(Math.hypot(a[0],a[2])||1):1;p.push(a[0]+(round?s*th/2*a[0]/l:0),a[1],a[2]+(round?s*th/2*a[2]/l:s*th/2))}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*W+i,b=a+1,c=a+W,d=c+1;ix.push(a,b,c,b,d,c,a+N,c+N,b+N,b+N,c+N,d+N)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
  // 앞판(-z)의 법선이 앞을 보게 맞춘다
  const n=g.attributes.normal;let s=0;for(let i=0;i<N;i++)s+=round?-(n.getX(i)*p[i*3]+n.getZ(i)*p[i*3+2]):n.getZ(i);if(s>0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.setIndex(ix);g.computeVertexNormals()}
  return g}
const lp=(a,b,t)=>a+(b-a)*t;
// 깃털 하나: 뿌리에서 각도 a로 뻗고 끝이 살짝 처진다
const plume=(x,y,z,a,L,w,q=1,sag=.12)=>sheet((u,v)=>{const k=(u-.5)*2,r=Math.pow(Math.sin(Math.PI*Math.min(1,.12+v*.88)),.55)*(v>.98?.05:1)*w*(1-.25*v),d=a-sag*v*v*3,l=L*v;
  return [q*(x+Math.cos(d)*l-Math.sin(d)*k*r),y+Math.sin(d)*l+Math.cos(d)*k*r,z+.05*v*v-.012*k*k]},4,6,.012);
// 새 날개: 긴 깃, 가운데 깃, 덮깃 세 겹과 금속 뼈대
function birdWing(out,q,c,T,fx){const P=[[0,0],[.13,.2],[.3,.33],[.47,.33]],at=t=>{const i=Math.min(2,Math.floor(t*3)),k=t*3-i;return[lp(P[i][0],P[i+1][0],k),lp(P[i][1],P[i+1][1],k)]};
  const lite=mix(c,'#ffffff',.55),row=(n,t0,t1,a0,a1,L0,L1,w,z,f)=>{for(let i=0;i<n;i++){const k=i/(n-1),[x,y]=at(lp(t0,t1,k));out.push([plume(x,y,z+.007*i,lp(a0,a1,k),lp(L0,L1,Math.pow(k,.8)),w,q),f(i),0,0,0])}};
  row(9,.12,1,-1.35,.72,.3,.68,.052,.05,i=>i%2?c:mix(c,T.replace('!',''),.32));
  row(8,.1,.95,-1.2,.62,.2,.44,.05,.02,i=>i%2?lite:c);
  row(7,.08,.92,-1.0,.55,.11,.24,.045,-.005,()=>lite);
  out.push([horn([...P.map(p=>[p[0]*q,p[1],-.02]),[.54*q,.37,-.03]],.028,.008),T,0,0,-.012],[oc(.035,.05,.03),fx,q*.3,.34,-.045,0,0,1])}
// 박쥐 날개: 손가락뼈 사이로 막이 오목하게 휜다
function batWing(out,q,c,M,fx){const S=[.0,.02],W=[.3,.42],F=[[.92,.66],[1.02,.2],[.84,-.16],[.5,-.36],[.1,-.3]],hot=mix(c,fx,.4);
  for(let i=0;i<F.length;i++){const A=F[i],B=F[i+1]||S;out.push([sheet((u,v)=>{const s=Math.sin(Math.PI*u),k=v*(1-(F[i+1]?.24:.0)*s*v);return[q*lp(W[0],lp(A[0],B[0],u),k),lp(W[1],lp(A[1],B[1],u),k),.07*s*v+.05*v*v+.01]},6,6,.012),i%2?c:mix(c,hot,.45),0,0,0]);
    // 막에 비치는 핏줄
    if(F[i+1]){const m=[lp(A[0],B[0],.5),lp(A[1],B[1],.5)];out.push([horn([[q*W[0],W[1],.02],[q*lp(W[0],m[0],.4),lp(W[1],m[1],.4),.03],[q*lp(W[0],m[0],.7),lp(W[1],m[1],.7),.085]],.009,.002),fx,0,0,.012,0,0,1])}}
  out.push([horn([[0,.0,-.01],[q*.1,.24,-.03],[q*W[0],W[1],-.01]],.05,.034),M,0,0,0],[eg(.045,.045,.045,8),M,q*W[0],W[1],-.005]);
  for(const f of F)out.push([horn([[q*W[0],W[1],0],[q*lp(W[0],f[0],.5),lp(W[1],f[1],.5)+.05,.012],[q*f[0]*1.02,f[1]-.02,.06]],.028,.006),M,0,0,0]);
  out.push([horn([[q*W[0],W[1],-.01],[q*(W[0]+.02),W[1]+.12,-.03],[q*(W[0]+.11),W[1]+.22,-.04]],.036),'#f1e2bd',0,0,0]);
  out.push([horn([[q*.92,.66,.05],[q*.99,.73,.05],[q*1.0,.82,.03]],.022),'#f1e2bd',0,0,0])}
// 주름 잡힌 회전체 (치마, 로브 자락)
function pleat(p,sx,sz,n,amp,fr=0){const g=la(p,sx,sz,n*4),a=g.attributes.position;let lo=1e9,hi=-1e9;for(let i=0;i<a.count;i++){lo=Math.min(lo,a.getY(i));hi=Math.max(hi,a.getY(i))}
  for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),t=(hi-y)/(hi-lo),k=1+amp*t*Math.cos(Math.atan2(z,x)*n)+fr*t*(z>0?z*2:0);a.setX(i,x*k);a.setZ(i,z*k)}g.computeVertexNormals();
  // 이음매 법선 맞추기
  return g}
// 문장: 영웅마다 등에 다른 무늬
const MARK={
  sword:[[[-.02,.1],[0,.14],[.02,.1],[.02,-.02],[.07,-.02],[.07,-.05],[.02,-.05],[.02,-.12],[-.02,-.12],[-.02,-.05],[-.07,-.05],[-.07,-.02],[-.02,-.02]]],
  leaf:[[[0,.13],[.07,.05],[.075,-.03],[.015,-.09],[.012,-.14],[-.012,-.14],[-.015,-.09],[-.075,-.03],[-.07,.05]]],
  star:[[...Array(10)].map((_,i)=>{const r=i%2?.045:.115,a=i*.6283+1.571;return[Math.cos(a)*r,Math.sin(a)*r]})],
  bolt:[[[.03,.14],[-.075,-.01],[-.012,-.005],[-.04,-.14],[.075,.03],[.012,.022]]],
  flame:[[[0,.15],[.03,.08],[.075,.03],[.07,-.06],[0,-.12],[-.07,-.06],[-.08,.02],[-.045,.0],[-.035,.07]]],
  moon:[[[.05,.12],[-.03,.11],[-.09,.03],[-.085,-.05],[-.03,-.115],[.05,-.12],[-.005,-.06],[-.02,.0],[-.005,.06]]],
  cross:[[[-.022,.13],[.022,.13],[.022,.05],[.085,.05],[.085,.008],[.022,.008],[.022,-.13],[-.022,-.13],[-.022,.008],[-.085,.008],[-.085,.05],[-.022,.05]]],
  wind:[[[-.1,.05],[.02,.075],[.1,.13],[.06,.04],[-.02,.02]],[[-.06,-.02],[.03,-.0],[.1,.04],[.05,-.045],[0,-.055]],[[-.02,-.085],[.03,-.07],[.075,-.04],[.04,-.115]]],
  claw:[[[-.08,.12],[-.045,.03],[-.06,-.1],[-.09,.02]],[[0,.14],[.025,.02],[0,-.14],[-.025,.02]],[[.08,.12],[.09,.02],[.06,-.1],[.045,.03]]],
  coin:[[[0,.1],[.07,.07],[.1,0],[.07,-.07],[0,-.1],[-.07,-.07],[-.1,0],[-.07,.07]]],
  snow:[0,1,2].map(i=>{const a=i*1.047,c=Math.cos(a),s=Math.sin(a);return[[-.014,.12],[.014,.12],[.014,-.12],[-.014,-.12]].map(([x,y])=>[x*c-y*s,x*s+y*c])})};
const MARKOF={rookie:'sword',hunter:'leaf',novice:'star',guard:'sword',thief:'coin',gladi:'claw',bolter:'star',lancer:'snow',volt:'bolt',black:'claw',wind:'wind',pyro:'flame',priest:'cross',dragon:'flame',shadow:'moon',thunder:'bolt',dking:'claw',orc:'claw',storm:'bolt',hero:'cross',fist:'flame',earth:'leaf'};
// 망토: 세로 주름, 물결치는 밑단, 테두리, 문장
function cloak(out,h,T){const L=h.capeL||.68,torn=/black|shadow|dking|orc/.test(h.base||h.id),W=v=>.17+.17*Math.pow(v,.8),
  P=(u,v,o=0)=>{const k=(u-.5)*2,edge=torn?.075*Math.abs(Math.sin(u*15.7)):.02*Math.cos(u*18.85);return[k*W(v),.04-(L+edge)*v,.03*Math.cos(u*18.85)*v+.05*v*v-.05*k*k*(1-v*.4)+o]};
  out.push([sheet((u,v)=>P(u,v),24,7,.022),h.cape,0,0,0],[sheet((u,v)=>P(lp(.03,.97,u),lp(torn?.8:.88,torn?.87:.97,v),.014),24,2,.012),T,0,0,0]);
  for(const e of[.035,.965])out.push([sheet((u,v)=>P(e+(u-.5)*.05,.06+v*.8,.012),1,7,.014),T,0,0,0]);
  for(const p of MARK[MARKOF[h.base||h.id]]||[])out.push([slab(p.map(v=>[v[0]*1.15,v[1]*1.15]),.02,.004),h.evo?h.fx:T.replace('!',''),0,-.25,.052,-.09,0,1]);
  // 어깨 덮개
  out.push([sheet((u,v)=>{const k=(u-.5)*2;return[k*(.17+.085*v),.075-.17*v-.05*Math.cos(k*4.7)*v*.6,-.045*k*k+.03*v+.012]},12,3,.026),dark(h.cape,.8),0,0,0],[sheet((u,v)=>{const k=(u-.5)*2,w=.88+.12*v;return[k*(.17+.085*w),.075-.17*w-.05*Math.cos(k*4.7)*w*.6,-.045*k*k+.03*w+.028]},12,1,.012),T,0,0,0])}
// 머리카락 한 가닥: 가운데가 도톰하고 끝이 뾰족하다
function lock(pts,r){const n=6,c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(c,n,1,5),a=g.attributes.position,v=new THREE.Vector3(),q=new THREE.Vector3();
  for(let i=0;i<a.count;i++){const t=Math.floor(i/6)/n;c.getPointAt(t,q);v.fromBufferAttribute(a,i).sub(q).multiplyScalar(r*Math.max(.03,(.7+1.3*t)*(1-t*t)*1.02)).add(q);a.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g}
// 머리 전체를 겹겹이 덮는다. up: 위로 뻗침, len: 길이, back: 뒤로 쓸림, tip: 끝 색
function mane(hd,y,c,{up=.1,len=.1,back=0,tip,bang=1}={}){const O=[0,y+.03,.015],pt=(e,a,r)=>[O[0]+Math.sin(e)*Math.sin(a)*r,O[1]+Math.cos(e)*r*1.08,O[2]-Math.sin(e)*Math.cos(a)*r];
  hd(dome(.187,1.9).scale(1,1.1,1.03),dark(c,.75),0,y+.035,.022,.5);
  [[.25,5,.95],[.72,9,1],[1.18,11,1],[1.62,11,.9]].forEach(([e,n,s],j)=>{for(let i=0;i<n;i++){const a=(i+(j%2)*.5)/n*6.283,f=Math.cos(a);if(j>1&&f>.3)continue;if(j===3&&f>.0)continue;
    const l=len*s*(1+.35*Math.sin(i*2.7+j)),z=back*(1-f*.3),p2=pt(e+.38,a,.215+up*.4),p3=pt(e+.55-up*1.4,a,.2+up+l*.75);p2[2]+=z*.3;p3[2]+=z;p3[1]-=j>1?l*.55:0;if(j===1&&f>.3){p2[1]+=.05;p3[1]+=.12;p3[2]+=.05}
    hd(lock([pt(e-.12,a,.165),pt(e+.15,a,.2+up*.12),p2,p3],.047),(i+j)%3?c:tip||mix(c,'#ffffff',.18),0,0,0)}});
  if(bang)for(const [x,l,s] of[[-.12,.12,-.4],[-.055,.1,-.5],[.01,.085,.5],[.07,.1,.6],[.13,.13,.4]])hd(lock([[x*.8,y+.19,-.1],[x*.95,y+.17,-.175],[x+s*.035,y+.17-l*.65,-.2],[x+s*.07,y+.165-l,-.19]],.034),x>0?c:mix(c,'#ffffff',.1),0,0,0)}
// 등과 허리 장비: 영웅마다 다르다. t는 몸통, k는 망토에 붙는다
function gear(h,t,k,M,T){const id=h.base||h.id,g=h.gem||h.fx,lea='#5a3b28',
  strap=(q=1,c=lea)=>{t(rb(.05,.54,.03,.012),c,0,.2,-.245,-.06,.62*q);t(rb(.05,.54,.03,.012),c,0,.2,.2,.06,-.62*q)},
  sheath=(x,rz,L,c,z=.2)=>{t(slab([[-.035,L/2],[.035,L/2],[.03,-L*.4],[0,-L/2],[-.03,-L*.4]],.04,.01),c,x,.12,z,0,rz);t(rb(.09,.04,.065,.012),T,x-Math.sin(rz)*L*.42,.12+Math.cos(rz)*L*.42,z,0,rz);t(rb(.075,.03,.06,.01),T,x+Math.sin(rz)*L*.25,.12-Math.cos(rz)*L*.25,z,0,rz)},
  tails=(c,n=2,L=.5)=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.12;k(sheet((u,v)=>[x+(u-.5)*(.07+.03*v)+x*v*.9+.03*Math.sin(v*5+i*2),.0-L*v*(1-.12*i),.04+.1*v+.025*Math.sin(v*7+i)],3,8,.014),i%2?c:mix(c,'#000000',.12),0,0,0)}},
  crystals=(c,n=5,s=1)=>{for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*2.4;t(oc(.04*s,(.17+.05*((i+1)%2))*s,.04*s),i%2?c:mix(c,'#ffffff',.35),Math.sin(a)*.2,.27+Math.cos(a)*.13,.24,.45,-a*.75)}},
  pouch=(x,z,c=lea)=>{t(rb(.1,.1,.07,.025),c,x,-.03,z);t(rb(.105,.04,.075,.015),dark(c,.75),x,.005,z);t(eg(.012,.012,.01,6),T,x,-.02,z-.04*Math.sign(-z||1))};
  if(id==='rookie'){strap(1);sheath(.02,-.62,.6,'#8a2f2a',.235);t(la([[.11,-.03],[.165,-.02],[.17,.03],[.12,.06]],1.05,1),'#d8402e',0,.42,0);t(eg(.05,.045,.04,8),'#b9301f',-.07,.42,.16);tails('#d8402e',2,.46);pouch(-.17,-.09)}
  if(id==='hunter'){strap(-1);t(la([[0,-.24],[.075,-.22],[.09,.2],[.075,.2],[0,.12]],1,.85,10),'#6b4526',.09,.2,.31,0,-.35);t(tor(.088,.014).rotateX(1.57),T,.155,.375,.31,0,-.35);for(let i=0;i<5;i++){const x=.17+(i-2)*.03,y=.48+.03*(i%2);t(cy(.007,.007,.16,4),'#e8dcc0',x,y-.05,.31+.02*(i%2),0,-.35);for(const a of[0,1.57])t(slab([[0,-.04],[.03,-.02],[.03,.05],[0,.03],[-.03,.05],[-.03,-.02]],.008,.002).rotateY(a),i%2?'#ffffff':'#e8563a',x+.03,y+.035,.31+.02*(i%2),0,-.35)}pouch(.17,-.08)}
  if(id==='novice'){strap(1);t(rb(.2,.24,.08,.02),'#8a4a2a',-.12,-.02,.23,0,.12);t(rb(.175,.2,.095,.01),'#f4e8c8',-.12,-.02,.235,0,.12);t(oc(.04,.04,.02),g,-.12,-.01,.29,0,0,1);for(let i=0;i<3;i++)t(cy(.022,.022,.09,7),['#ff6a8a','#6affc0','#ffd95a'][i],.1+.055*i,-.03,.19-.05*i)}
  if(id==='guard'){t(cy(.08,.08,.42,10).rotateZ(1.571),'#a8583c',0,.38,.23);for(const x of[-.13,.13])t(tor(.084,.014).rotateY(1.571),lea,x,.38,.23);t(tor(.045,.018).rotateY(1.571),'#e8c89a',.215,.38,.23);t(rb(.26,.2,.09,.03),'#7a5a3a',0,.17,.21);t(rb(.27,.08,.1,.02),'#5f4329',0,.235,.215);t(rb(.05,.06,.03,.01),T,0,.2,.27);t(sheet((u,v)=>[(u-.5)*(.17+.05*v),-.02-.34*v,-.2-.03*v+.012*Math.cos(u*12.6)*v],8,4,.014),h.cloth,0,0,0);t(sheet((u,v)=>[(u-.5)*.215,-.33-.03*v,-.232],4,1,.02),T,0,0,0)}
  if(id==='thief'){strap(1);strap(-1);pouch(.17,-.09);t(eg(.085,.095,.075,10),'#b98a4a',-.2,-.06,.05);t(co(.05,.06,8),'#a3763a',-.2,.045,.05,3.14);t(tor(.04,.012).rotateX(1.57),'#ffd23c',-.2,.02,.05);for(const x of[-.05,.05])t(eg(.03,.03,.012,8),'!#ffd23c',-.2+x*.5,-.05+x,.125,0,0,1);for(let i=0;i<3;i++)t(slab([[-.012,.05],[.012,.05],[.014,-.03],[0,-.07],[-.014,-.03]],.014,.004),'!#dfe6ee',-.06+.055*i,.13+.035*i,-.262)}
  if(id==='earth'){t(rk(.21),M,0,.2,.2);t(rk(.13),dark(M,.85),.14,.06,.2);t(rk(.12),dark(M,.9),-.14,.08,.2);t(eg(.17,.07,.13,9),T,0,.36,.2);crystals(g,4,.75);for(const [x,y,s] of[[-.12,.4,1],[.12,.39,.75],[-.03,.05,.7]]){t(cy(.018*s,.022*s,.08*s,6),'#f3e4c8',x,y,.32);t(dome(.06*s,1.5,9).scale(1,.8,1),'#e2503c',x,y+.035*s,.32);t(eg(.014*s,.01,.014*s,5),'#ffffff',x+.02,y+.075*s,.34,0,0,1)}}
  if(id==='gladi'){t(sheet((u,v)=>[(u-.5)*(.34+.02*v),-.0-.27*v+.02*Math.cos(u*25)*v,.15+.03*v+.012*Math.cos(u*25)],16,3,.018),T,0,0,0);for(let i=0;i<5;i++)t(slab([[-.032,.0],[.032,0],[.032,-.15],[0,-.19],[-.032,-.15]],.02,.006),i%2?lea:M,(i-2)*.068,-.02,-.165-.012*(2-Math.abs(i-2)));for(let i=0;i<7;i++){const a=(i/6-.5)*2;t(co(.017,.06,5),'#fff4da',Math.sin(a)*.13,.365-.05*Math.cos(a),-.145-.05*Math.cos(a),3.0,-a*.3)}}
  if(id==='bolter'){strap(-1);t(cy(.15,.15,.08,8).rotateX(1.571),M,0,.24,.29);t(tor(.12,.022),T,0,.24,.335);for(let i=0;i<8;i++){const a=i*.785;t(rb(.05,.05,.06,.01),M,Math.cos(a)*.165,.24+Math.sin(a)*.165,.29,0,a);t(cy(.012,.012,.04,6).rotateX(1.571),'!#ffe9a0',Math.cos(a)*.075,.24+Math.sin(a)*.075,.34)}t(eg(.045,.045,.03,8),'#7fe0ff',0,.24,.34,0,0,1);pouch(-.17,-.09);pouch(.17,-.09)}
  if(id==='fist'){for(let i=0;i<13;i++){const a=i/13*6.283;t(eg(.034,.034,.034,7),i%4?'#7a3418':'#ffc23a',Math.sin(a)*.165,.36-.07*Math.cos(a),-.07-.12*Math.cos(a))}for(const p of MARK.flame)t(slab(p.map(v=>[v[0]*1.5,v[1]*1.5]),.02,.004),'#ff6a1f',0,.24,.165,-.12,0,1);t(slab(MARK.flame[0].map(v=>[v[0]*.75,v[1]*.75]),.024,.003),'#ffd45a',0,.21,.17,-.12,0,1);t(la([[.17,-.03],[.195,-.02],[.195,.04],[.17,.05]],1.05,.88),'#e0442a',0,.02,0);k(sheet((u,v)=>[(u-.5)*(.1+.04*v)-.05-.05*v,-.35-.36*v,.06+.09*v+.02*Math.sin(v*6)],3,7,.016),'#e0442a',0,0,0);k(sheet((u,v)=>[(u-.5)*(.1+.04*v)+.05+.06*v,-.35-.28*v,.06+.12*v+.02*Math.sin(v*6+1)],3,7,.016),'#ff7a2a',0,0,0)}
  if(id==='lancer')crystals(g,5,1);
  if(id==='volt'){for(const q of[-1,1]){t(cy(.022,.03,.34,8),M,q*.17,.42,.24,.1,-q*.35);for(let i=0;i<3;i++)t(tor(.045-.006*i,.013).rotateX(1.57),'!#7fd8ff',q*(.17+.035*i),.42+.07*i,.24,0,-q*.35);t(eg(.05,.05,.05,9),'#fff6a0',q*.235,.62,.255,0,0,1);t(slab([[0,.02],[-q*.09,.055],[-q*.07,.02],[-q*.2,.03],[-q*.08,-.02],[-q*.1,.012]].slice(0,6),.01,.002),g,q*.2,.62,.26,0,0,1)}}
  if(id==='black'){for(let i=0;i<11;i++){const a=(i/10-.5)*3.6;k(horn([[Math.sin(a)*.15,.06,.02-Math.cos(a)*-.02],[Math.sin(a)*.24,.08,.07],[Math.sin(a)*.29,-.03-.03*(i%2),.1]],.05),i%2?'#2a2630':'#443c4e',0,0,0)}for(let i=0;i<6;i++)t(tor(.028,.009).rotateY(i%2?1.571:0),'!#9aa2b4',-.13+.052*i,.21-.018*Math.sin(i*.6)*3,-.262)}
  if(id==='wind'){sheath(-.2,1.15,.62,'#123c3a',.02);tails('#ffffff',2,.62);t(eg(.07,.05,.05,8),'#ffffff',0,.02,.19)}
  if(id==='pyro'){k(sheet((u,v)=>{const a=(u-.5)*2;return[a*(.18+.1*v),.05-.3*v-.03*Math.cos(u*31)*v,.03+.03*v-.05*a*a]},20,3,.02),dark(h.cloth,.8),0,0,0);k(sheet((u,v)=>{const a=(u-.5)*2,w=.88+.14*v;return[a*(.18+.1*w),.05-.3*w-.03*Math.cos(u*31)*w,.046+.03*w-.05*a*a]},20,1,.012),T,0,0,0);for(const p of MARK.flame)k(slab(p,.02,.004),g,0,-.1,.085,0,0,1);for(let i=0;i<3;i++){const a=(i-1)*.95;t(lock([[Math.sin(a)*.36,.42+Math.cos(a)*.1,.32],[Math.sin(a)*.4,.5+Math.cos(a)*.12,.34],[Math.sin(a)*.38+.02,.62+Math.cos(a)*.16,.32]],.055),g,0,0,0,0,0,1);t(eg(.026,.04,.026,7),'#ffe27a',Math.sin(a)*.37,.45+Math.cos(a)*.1,.3,0,0,1)}}
  if(id==='priest'){for(const q of[-1,1]){t(sheet((u,v)=>[q*(.085+.02*v)+(u-.5)*.075,.36-.62*v,-.2-.05*Math.sin(v*2.2)-.03*v],2,8,.016),T,0,0,0);t(slab(MARK.cross[0].map(v=>[v[0]*.36,v[1]*.36]),.014,.003),'#ffe9a0',q*.105,-.16,-.283,0,0,1)}t(rb(.15,.19,.06,.012),'#7a2f3a',-.24,-.06,.03,0,.1);t(rb(.13,.17,.07,.01),'#fff4da',-.245,-.06,.03,0,.1)}}

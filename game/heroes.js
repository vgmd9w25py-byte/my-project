// 캐릭터 모형과 영웅 데이터. index.html보다 먼저 불러온다.
const RAR=[ // 이름, 색, 뽑기 확률(%), 기본 공격 보너스
  {n:'일반',c:'#8b9aab',w:50,atk:.05},{n:'희귀',c:'#2f8fff',w:30,atk:.09},{n:'영웅',c:'#a24df0',w:14,atk:.16},{n:'전설',c:'#ffab12',w:5,atk:.28},{n:'신화',c:'#ff3f66',w:1,atk:.45}];
const SKILL={
  bomb:(h,p)=>`${h.cd}초마다 폭발로 ${p}초치 화력`,bolt:(h,p)=>`${h.cd}초마다 번개로 적 6명에게 ${p}초치 화력`,
  beam:(h,p)=>`${h.cd}초마다 앞줄을 꿰뚫어 ${p}초치 화력`,ice:(h,p)=>`${h.cd}초마다 적을 얼려 느리게 하고 ${p}초치 화력`,
  heal:(h,p,v)=>`${h.cd}초마다 병력 ${Math.round(v*100)}% 증원`,rage:(h,p,v)=>`${h.cd}초마다 3초간 공격력 +${Math.round(v*100)}%`,
  gold:(h,p,v)=>`코인 획득 +${Math.round(v*100)}%`,gate:(h,p,v)=>`+ 게이트가 ${Math.round(v*100)}% 더 빨리 커짐`};
// k: 스킬, f: 세기(부대 화력의 몇 초치인지, 또는 비율), cd: 재사용 시간, m: 공격 모션
const HEROES=[
 // 일반
 {id:'rookie',r:0,n:'신참 전사',job:'전사',k:'rage',f:.25,cd:9,m:'slash',skin:'#f0b98a',cloth:'#4a78b8',metal:'#9aa6b3',trim:'#c98a3a',head:'spike',hairC:'#6b4226',pad:.13,wp:'sword'},
 {id:'hunter',r:0,n:'숲 사냥꾼',job:'궁수',k:'beam',f:.35,cd:5,m:'shoot',skin:'#e0a878',cloth:'#5c7d3a',metal:'#7a5a35',trim:'#3f5a2a',head:'hood',hairC:'#456b2d',pad:.1,wp:'bow',cape:'#456b2d'},
 {id:'novice',r:0,n:'견습 마법사',job:'마법사',k:'bolt',f:.3,cd:6,m:'cast',skin:'#f0c39a',cloth:'#6a5bb0',metal:'#d9b45a',trim:'#d9b45a',head:'hat',hairC:'#4d3f94',robe:1,wp:'staff',gem:'#8fd0ff'},
 {id:'guard',r:0,n:'방패병',job:'수호자',k:'heal',f:.03,cd:9,m:'punch',skin:'#d99a6c',cloth:'#7d4a3a',metal:'#8f9aa5',trim:'#c94f3a',head:'helm',pad:.15,wp:'mace',left:'shield'},
 {id:'thief',r:0,n:'뒷골목 도적',job:'도적',k:'gold',f:.12,cd:0,m:'spin',skin:'#c98d62',cloth:'#3d4250',metal:'#6a4a33',trim:'#b23a3a',head:'mask',hairC:'#2a2d38',pad:.09,wp:'dagger',left:'dagger',cape:'#b23a3a'},
 // 희귀
 {id:'earth',r:1,n:'흙마법사',job:'마법사',k:'bomb',f:.6,cd:5,m:'slam',skin:'#b97a4e',cloth:'#7a5230',metal:'#8c8577',trim:'#6fae3f',head:'beard',hairC:'#5a3a20',robe:1,pad:.19,padC:'#8c8577',rock:1,wp:'rockstaff',gem:'#a5e04f'},
 {id:'gladi',r:1,n:'검투사',job:'전사',k:'rage',f:.4,cd:8,m:'slash',skin:'#c4814f',cloth:'#c4814f',metal:'#c98a2e',trim:'#a32626',head:'crest',hairC:'#c22a2a',pad:.17,bare:1,wp:'axe',left:'shield'},
 {id:'bolter',r:1,n:'강철 석궁병',job:'궁수',k:'beam',f:.55,cd:4.5,m:'shoot',skin:'#e6b48a',cloth:'#2f5d73',metal:'#7f93a3',trim:'#e0a530',head:'cap',hairC:'#2f5d73',pad:.14,wp:'crossbow',cape:'#24495c'},
 {id:'fist',r:1,n:'불주먹 격투가',job:'격투가',k:'bomb',f:.6,cd:4.5,m:'punch',skin:'#d08e5c',cloth:'#d0452a',metal:'#ffb02e',trim:'#26202a',head:'band',hairC:'#26202a',bare:1,pad:0,wp:'fist',left:'fist',fx:'#ff7a1f'},
 {id:'lancer',r:1,n:'얼음 창병',job:'창병',k:'ice',f:.45,cd:7,m:'thrust',skin:'#dfe9f2',cloth:'#2f6fb5',metal:'#a9dcf5',trim:'#e8f7ff',head:'pony',hairC:'#8ccdf0',pad:.14,wp:'spear',gem:'#9be8ff'},
 // 영웅
 {id:'volt',r:2,n:'전기법사',job:'마법사',k:'bolt',f:.9,cd:4.5,m:'cast',skin:'#f0c39a',cloth:'#2c2a6b',metal:'#ffd92e',trim:'#ffd92e',head:'spike',hairC:'#ffe23d',big:1,robe:1,pad:.15,wp:'staff',gem:'#ffee55',eye:'#5fe8ff',cape:'#4a3fc0',fx:'#ffe94a',bolt:1},
 {id:'black',r:2,n:'흑기사',job:'전사',k:'beam',f:.95,cd:5,m:'slash',skin:'#30323d',cloth:'#24262f',metal:'#4a4e5c',trim:'#c8283c',head:'visor',pad:.2,spike:1,wp:'great',wpC:'#5b6072',cape:'#8c1c2c',eye:'#ff3b4b',fx:'#ff3b4b'},
 {id:'wind',r:2,n:'바람 검객',job:'검객',k:'beam',f:1,cd:4,m:'spin',skin:'#ecc09a',cloth:'#1f8a80',metal:'#e6efe9',trim:'#e6efe9',head:'pony',hairC:'#20242e',pad:.09,wp:'katana',cape:'#7de0c4',fx:'#8effdc',robe:.6},
 {id:'pyro',r:2,n:'화염술사',job:'마법사',k:'bomb',f:.95,cd:5,m:'cast',skin:'#c98658',cloth:'#7d1f24',metal:'#ff9a2a',trim:'#ff9a2a',head:'flame',hairC:'#ff6a1a',robe:1,pad:.14,wp:'staff',gem:'#ff7a1f',left:'orb',eye:'#ffcf3a',fx:'#ff7a1f'},
 {id:'priest',r:2,n:'전쟁 사제',job:'사제',k:'heal',f:.07,cd:8,m:'slam',skin:'#a86b45',cloth:'#eee6d2',metal:'#e3b23a',trim:'#3a62b5',head:'halo',hairC:'#f2ead8',robe:1,pad:.18,wp:'hammer',cape:'#3a62b5',fx:'#fff0a0'},
 // 전설
 {id:'dragon',r:3,n:'용족 전사',job:'용족',k:'bomb',f:1.6,cd:5,m:'breath',skin:'#c93a2a',cloth:'#5a1c1c',metal:'#e0a030',trim:'#ffcf5a',head:'dragon',pad:.19,spike:1,bare:1,wp:'axe',wpC:'#ffb648',tail:1,wings:'#8c1f1f',eye:'#ffe04a',fx:'#ff8a2a',size:1.1},
 {id:'golem',r:3,n:'대지의 거신',job:'정령',k:'heal',f:.11,cd:7,m:'slam',skin:'#7d7568',cloth:'#6b6357',metal:'#8f8777',trim:'#78e04a',head:'golem',pad:.24,rock:1,wp:'fist',left:'fist',eye:'#9dff5a',fx:'#8be04f',size:1.18},
 {id:'shadow',r:3,n:'그림자 암살자',job:'암살자',k:'rage',f:.8,cd:7,m:'spin',skin:'#2a2438',cloth:'#241d38',metal:'#6d5a9c',trim:'#a34dff',head:'hood',hairC:'#2d2348',pad:.12,spike:1,wp:'scythe',wpC:'#b57bff',cape:'#3a2a66',eye:'#c77dff',fx:'#a34dff'},
 {id:'thunder',r:3,n:'번개 창기사',job:'창병',k:'bolt',f:1.6,cd:4.5,m:'thrust',skin:'#e9b98d',cloth:'#1f3f8f',metal:'#dfe8f5',trim:'#ffd23c',head:'wing',hairC:'#ffd23c',pad:.19,wp:'boltspear',gem:'#fff06a',cape:'#ffd23c',fx:'#fff06a'},
 // 신화
 {id:'dking',r:4,n:'흑룡왕',job:'용족',k:'bomb',f:2.7,cd:5,m:'breath',skin:'#2b2540',cloth:'#1c172c',metal:'#d9a521',trim:'#ff3f66',head:'dragon',crown:1,pad:.23,spike:1,wp:'great',wpC:'#ff4f7b',tail:1,wings:'#5b1f6e',cape:'#7a1440',eye:'#ff4f7b',fx:'#ff3f8a',size:1.2},
 {id:'storm',r:4,n:'뇌신 대마도사',job:'마법사',k:'bolt',f:2.6,cd:4.5,m:'cast',skin:'#5a78c9',cloth:'#17204d',metal:'#ffe14a',trim:'#6ff0ff',head:'storm',hairC:'#e8f6ff',robe:1,pad:.2,spike:1,wp:'staff',gem:'#6ff0ff',left:'orb',cape:'#2f56d6',eye:'#ffffff',fx:'#7df3ff',ring:1,bolt:1,size:1.15},
 {id:'hero',r:4,n:'태초의 성기사',job:'전사',k:'rage',f:1.2,cd:8,m:'slash',skin:'#e6b083',cloth:'#f4efe2',metal:'#ffd257',trim:'#e0402f',head:'wing',hairC:'#ffd257',pad:.22,wp:'great',wpC:'#fff3b0',left:'shield',cape:'#e0402f',wings:'#fff6d8',ring:1,fx:'#fff0a0',size:1.15}];
const HERO=Object.fromEntries(HEROES.map(h=>[h.id,h]));

/* ---------- 모형 도구: 조각은 [도형, 색, x, y, z, rx, rz, 외곽선 없음] ---------- */
const INK='#15121f';
let DET=1; // 많이 그리는 병사와 적은 면 수를 줄인다
const eg=(x,y,z,q=11)=>new THREE.SphereGeometry(1,Math.max(5,Math.round(q*DET)),Math.max(4,Math.round((q-2)*DET))).scale(x,y,z);
const cy=(a,b,h,q=10)=>new THREE.CylinderGeometry(a,b,h,q);
const co=(r,h,q=7)=>new THREE.ConeGeometry(r,h,q);
const bx=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
const rk=(r)=>new THREE.DodecahedronGeometry(r,0);
const dome=(r,cut=1.6,q=11)=>new THREE.SphereGeometry(r,q,6,0,6.2832,0,cut);
const slab=(pts,d=.05)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,0,-d/2)};
function merge(parts,hull){ // hull이 있으면 조각마다 중심에서 밀어내어 외곽선 껍데기를 만든다
  const p=[],n=[],c=[],v=new THREE.Vector3();
  for(const [geo,col,x=0,y=0,z=0,rx=0,rz=0,bare] of parts){
    if(hull&&bare)continue;
    const g=geo.index?geo.toNonIndexed():geo.clone();
    if(hull){g.computeBoundingBox();const m=g.boundingBox.getCenter(new THREE.Vector3()),a=g.attributes.position;
      for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).sub(m);const l=v.length()||1;v.multiplyScalar((l+hull)/l).add(m);a.setXYZ(i,v.x,v.y,v.z)}}
    if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);
    const a=g.attributes.position.array,b=g.attributes.normal.array,k=new THREE.Color(col);
    for(let i=0;i<a.length;i++){p.push(a[i]);n.push(b[i])}
    for(let i=0;i<a.length;i+=3)c.push(k.r,k.g,k.b);
  }
  return raw(p,n,c);
}
function raw(p,n,c){const g=new THREE.BufferGeometry();for(const [k,d] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new THREE.Float32BufferAttribute(d,3));return g}
const dark=(c,k=.7)=>'#'+new THREE.Color(c).multiplyScalar(k).getHexString();

/* ---------- 사람 모형: 약 2.5등신, 관절별 조각. 앞은 -z ---------- */
const PIV={torso:[0,.36,0],head:[0,.42,0],armR:[.36,.36,0],armL:[-.36,.36,0],legR:[.12,.36,0],legL:[-.12,.36,0]};
function limbs(h){
  const B={torso:[],head:[],armR:[],armL:[],legR:[],legL:[]},t=(...x)=>B.torso.push(x),hd=(...x)=>B.head.push(x),M=h.metal,T=h.trim,S=h.skin,Cl=h.cloth;
  for(const l of[B.legR,B.legL]){l.push([eg(.115,.19,.125,7),h.robe?dark(Cl):dark(Cl,.85),0,-.14,0],[bx(.2,.12,.3),dark(M,.75),0,-.3,-.04]);if(!h.robe)l.push([eg(.085,.08,.07,7),M,0,-.16,-.08])}
  // 몸통
  t(cy(.35,.2,.44,8).scale(1,1,.72),Cl,0,.21,0);t(cy(.215,.225,.08,10).scale(1,1,.8),T,0,.02,0);t(bx(.1,.1,.04),M,0,.02,-.18);
  if(h.bare){for(const q of[-1,1])t(eg(.13,.095,.07,8),S,q*.115,.28,-.155,0,0,1);t(bx(.09,.5,.05),T,0,.19,-.17,-.12,.62)}
  else if(!h.robe||h.robe<1){t(eg(.29,.17,.13,8),M,0,.28,-.13);t(eg(.05,.05,.03,6),T,0,.28,-.262,0,0,1)}
  else{t(bx(.11,.42,.04),T,0,.19,-.2,.08);t(cy(.22,.27,.1,10).scale(1,1,.8),T,0,.37,0)}
  if(h.robe)t(cy(.2,.33*Math.max(.8,h.robe),.34*h.robe,10).scale(1,1,.85),Cl,0,-.16*h.robe,0);
  if(h.cape){t(slab([[-.24,.38],[.24,.38],[.4,-.3],[.2,-.22],[0,-.34],[-.2,-.22],[-.4,-.3]],.05),h.cape,0,0,.22,-.16)}
  if(h.tail)for(let i=0;i<5;i++)t(eg(.12-.02*i,.11-.018*i,.14,7),S,0,-.02-.06*i,.2+.15*i);
  if(h.wings)for(const q of[-1,1])t(slab([[0,0],[q*.35,.5],[q*.95,.62],[q*.78,.3],[q*.8,.02],[q*.52,.08],[q*.4,-.2],[q*.2,.0]],.05),h.wings,q*.1,.22,.24);
  if(h.ring)t(new THREE.TorusGeometry(.5,.03,5,20),T,0,.55,.3,0,0);
  // 팔
  for(const [q,l] of[[1,B.armR],[-1,B.armL]]){const a=(...x)=>l.push(x),R=h.rock;
    if(h.pad){const c=h.padC||M,k=R?1.05:1.32;a(R?rk(h.pad*1.05):eg(h.pad*k,h.pad*k*.82,h.pad*k,7),c,q*.05,.04,0);if(!R)a(cy(h.pad*k*1.03,h.pad*k*1.03,.035,8),T,q*.05,-.04,0);if(h.spike)a(co(.075,.32,5),T,q*.16,.22,0,0,-q*.6)}
    a(eg(.1,.15,.1,7),h.bare?S:Cl,0,-.09,0);a(R?rk(.12):cy(.15,.1,.21,7),R?M:h.bare?T:M,0,-.24,0);
    const w=q>0?h.wp:h.left;if(w!=='fist')a(eg(.125,.115,.125,7),h.robe?S:dark(M,.85),0,-.37,0);if(w)arm(a,w,h,q)}
  // 머리: 중심 높이 .19
  const y=.19,H=h.head,E=h.eye,hc=h.hairC;
  const glare=(c,yy=y,z=-.235)=>{for(const q of[-1,1]){hd(slab([[-.075,.015],[.075,-.025],[.045,-.055],[-.06,-.035]].map(p=>[p[0]*-q,p[1]]),.03),c,q*.105,yy+.015,z,0,0,1)}};
  const look=()=>{if(h.r>=2){hd(bx(.4,.1,.05),dark(S,.45),0,y+.01,-.225,0,0,1);glare(E||h.fx||T,y+.02,-.262);for(const q of[-1,1])hd(bx(.18,.05,.06),hc&&hc!=='#e8f6ff'?dark(hc,.6):INK,q*.11,y+.075,-.25,0,q*.3,1);hd(bx(.12,.025,.03),dark(S,.45),0,y-.13,-.24,0,0,1);return}for(const q of[-1,1]){hd(slab([[-.08,.05],[.07,.01],[.055,-.05],[-.065,-.045]].map(p=>[p[0]*-q,p[1]]),.02),'#ffffff',q*.11,y,-.243,0,0,1);hd(eg(.03,.038,.02,6),E||INK,q*.098,y-.008,-.262,0,0,1);hd(bx(.15,.035,.04),H==='beard'?hc:hc&&hc!=='#e8f6ff'?dark(hc,.6):INK,q*.112,y+.065,-.25,0,q*.32,1)}hd(bx(.04,.06,.05),dark(S,.9),0,y-.05,-.255,0,0,1);hd(bx(.09,.02,.03),dark(S,.45),0,y-.13,-.24,0,0,1)};
  if(H==='golem'){hd(rk(.25),S,0,y,0);hd(bx(.36,.1,.14),dark(S,.8),0,y+.08,-.18);hd(bx(.3,.12,.2),M,0,y-.15,-.1);glare(E,y,-.25);hd(co(.09,.2,5),T,.1,y+.27,0,0,-.3);hd(eg(.12,.05,.12,6),T,-.08,y+.22,.02);return B}
  if(H==='dragon'){hd(eg(.24,.23,.25,11),S,0,y,.02);hd(bx(.24,.12,.26),S,0,y-.05,-.26);hd(bx(.2,.06,.22),dark(S,.75),0,y-.14,-.22);for(const q of[-1,1]){hd(co(.022,.07,4),'#ffffff',q*.09,y-.12,-.35,3.14,0,1);hd(eg(.018,.018,.02,5),INK,q*.05,y,-.395,0,0,1);hd(co(.07,.42,6),h.crown?M:'#f3dfb0',q*.17,y+.3,.12,.55,-q*.35);hd(co(.045,.2,5),S,q*.27,y+.02,.06,.4,-q*1.3)}
    for(let i=0;i<3;i++)hd(co(.05,.16,4),T,0,y+.24-.07*i,.04+.1*i,.4+.4*i);glare(E,y+.07,-.23);if(h.crown){hd(cy(.17,.15,.08,8),M,0,y+.24,-.03);hd(eg(.04,.05,.03,6),T,0,y+.25,-.2,0,0,1)}return B}
  hd(eg(.235,.25,.23,12),S,0,y,0);hd(bx(.22,.1,.16),S,0,y-.17,-.09);
  const spikes=(n,r,len,z=0)=>{for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*2.7;hd(co(r,len,5),hc,Math.sin(a)*.2,y+.12+Math.cos(a)*.15,z,.25,-a*.9)}};
  if(H==='visor'){hd(dome(.285,2.2,12),M,0,y+.02,.01);hd(bx(.34,.055,.06),INK,0,y+.01,-.255,0,0,1);glare(E,y+.015,-.285);hd(bx(.04,.3,.05),T,0,y+.1,-.27);for(const q of[-1,1])hd(co(.06,.36,6),T,q*.25,y+.26,.02,0,-q*.4)}
  else if(H==='mask'){look();hd(dome(.262,1.35,11),hc,0,y+.02,.02);hd(cy(.245,.2,.16,10),T,0,y-.13,-.01);hd(slab([[0,.03],[.3,.1],[.26,-.06],[0,-.04]],.03),T,.1,y+.06,.24)}
  else if(H==='hood'){E?(hd(eg(.2,.2,.03,9),'#0d0a14',0,y,-.215,0,0,1),glare(E,y+.01,-.25)):look();hd(eg(.29,.3,.25,11),hc,0,y+.03,.07);hd(co(.2,.32,7),hc,0,y+.24,.16,.9)}
  else{look();
    if(H==='spike'){hd(dome(.262,1.5,11),hc,0,y+.03,.03,.25);spikes(h.big?7:5,h.big?.1:.09,h.big?.38:.26);if(h.big)spikes(5,.09,.3,.14)}
    if(H==='flame'){hd(dome(.258,1.4,11),hc,0,y+.03,.03,.25);spikes(5,.11,.36);for(const [x,q] of[[0,.4],[-.1,.28],[.1,.3]])hd(co(.07,q,5),'#ffd23c',x,y+.3,-.04,0,-x*2);hd(co(.09,.18,6),hc,0,y-.24,-.17,3.3)}
    if(H==='storm'){hd(dome(.262,1.5,11),hc,0,y+.03,.03,.25);spikes(7,.09,.42);hd(co(.13,.42,7),hc,0,y-.32,-.16,3.3);hd(cy(.27,.27,.05,12),M,0,y+.1,0);hd(new THREE.OctahedronGeometry(.055),T,0,y+.12,-.29,0,0,1)}
    if(H==='hat'){hd(cy(.42,.44,.04,12),Cl,0,y+.13,0,.08);hd(co(.25,.36,9),Cl,0,y+.32,.02);hd(co(.12,.3,7),Cl,0,y+.52,.12,.9);hd(cy(.25,.26,.07,10),T,0,y+.18,0);hd(dome(.25,1.8,10),'#7a4a28',0,y,.04,.3)}
    if(H==='helm'){hd(dome(.275,1.4,12),M,0,y+.04,.01);hd(cy(.3,.3,.045,12),T,0,y+.08,0);hd(bx(.05,.2,.05),M,0,y,-.27);for(const q of[-1,1])hd(bx(.05,.2,.16),M,q*.235,y-.05,-.05)}
    if(H==='crest'){hd(dome(.275,1.55,12),M,0,y+.03,.02);for(let i=0;i<6;i++)hd(bx(.07,.17,.12),hc,0,y+.34-.012*i*i,-.18+.085*i);for(const q of[-1,1])hd(bx(.05,.22,.14),M,q*.235,y-.07,-.07)}
    if(H==='cap'){hd(dome(.265,1.45,11),hc,0,y+.04,.02);hd(bx(.3,.035,.16),dark(hc),0,y+.11,-.28);for(const q of[-1,1])hd(cy(.055,.055,.06,8),M,q*.09,y+.16,-.25,1.57)}
    if(H==='band'){hd(dome(.26,1.3,11),hc,0,y+.04,.03,.2);spikes(5,.08,.24,.05);hd(cy(.25,.25,.06,11),'#d0452a',0,y+.1,0);for(const q of[-1,1])hd(slab([[0,.03],[.32,q*.12],[.3,q*.12-.07],[0,-.03]],.03),'#d0452a',0,y+.08,.24)}
    if(H==='pony'){hd(dome(.262,1.5,11),hc,0,y+.03,.03,.25);hd(eg(.09,.09,.09,7),T,0,y+.22,.16);for(let i=0;i<4;i++)hd(eg(.09-.012*i,.12,.08,7),hc,0,y+.2-.13*i,.26+.03*i);for(const q of[-1,1])hd(co(.06,.24,5),hc,q*.2,y+.02,-.13,3.3,q*.15)}
    if(H==='beard'){hd(eg(.27,.16,.26,10),dark(hc,.85),0,y+.16,.03);for(const q of[-1,1]){hd(co(.06,.2,5),'#8c8577',q*.2,y+.27,0,0,-q*.4)}hd(co(.2,.42,7),hc,0,y-.29,-.14,3.3);hd(bx(.2,.05,.05),hc,0,y-.09,-.26)}
    if(H==='halo'){hd(eg(.27,.27,.22,11),hc,0,y+.05,.09);hd(cy(.265,.265,.06,12),M,0,y+.11,0);hd(new THREE.TorusGeometry(.24,.028,5,16).rotateX(1.57),M,0,y+.42,.02)}
    if(H==='wing'){hd(dome(.27,1.5,12),M,0,y+.04,.02);hd(slab([[-.05,.16],[.05,.16],[.03,-.08],[-.03,-.08]],.04),T,0,y+.08,-.265);for(const q of[-1,1])hd(slab([[0,-.05],[q*.1,.3],[q*.3,.46],[q*.24,.2],[q*.2,.02],[q*.06,-.1]],.04),h.wings||'#ffffff',q*.22,y+.08,.03)}
  }
  return B;
}
// 무기. 손은 (0,-.36,0). 휘두르는 무기는 팔과 직각(-z)으로, 겨누는 무기는 팔 방향(-y)으로 놓인다
function arm(a,w,h,q){
  const y=-.36,wood='#6b4526',st=h.wpC||'#dfe6ee',M=h.metal,T=h.trim,g=h.gem,fwd=-1.5708,blade=(l,wd)=>slab([[-wd,0],[wd,0],[wd*1.1,l*.8],[0,l],[-wd*1.1,l*.8]],.045);
  if(w==='sword'){a(blade(.62,.055),st,0,y,-.1,fwd);a(bx(.26,.06,.07),T,0,y,-.1)}
  if(w==='great'){a(blade(1.05,.105),st,0,y,-.14,fwd);a(slab([[-.02,0],[.02,0],[.02,.75],[-.02,.75]],.06),T,0,y,-.18,fwd,0,1);a(bx(.42,.08,.1),M,0,y,-.12);a(cy(.03,.03,.24,6),wood,0,y,.06,fwd);a(eg(.055,.055,.055,6),T,0,y,.2)}
  if(w==='katana'){a(slab([[-.03,0],[.03,0],[.05,.55],[.1,.95],[-.0,.6]],.03),'#f2f8ff',0,y,-.1,fwd);a(cy(.07,.07,.03,8),T,0,y,-.09,fwd)}
  if(w==='dagger'){a(blade(.36,.045),'#dfe6ee',0,y,-.08,fwd);a(bx(.15,.045,.05),T,0,y,-.08)}
  if(w==='axe'){a(cy(.03,.03,.95,6),wood,0,y,-.22,fwd);for(const s of h.wpC?[-1,1]:[1])a(slab([[0,-.1],[s*.14,-.2],[s*.3,-.24],[s*.34,0],[s*.3,.24],[s*.14,.2],[0,.1]],.06).rotateZ(1.5708),st,0,y,-.58);a(cy(.06,.06,.16,7),M,0,y,-.58,fwd)}
  if(w==='mace'){a(cy(.03,.03,.5,6),wood,0,y,-.15,fwd);a(rk(.13),'#8f9aa5',0,y,-.44)}
  if(w==='hammer'){a(cy(.035,.035,.95,6),wood,0,y,-.2,fwd);a(bx(.46,.28,.26),M,0,y,-.62);for(const s of[-1,1])a(bx(.06,.33,.31),T,s*.23,y,-.62)}
  if(w==='spear'||w==='boltspear'){a(cy(.026,.026,1.5,6),w==='spear'?'#e6f2fa':T,0,y,-.15,fwd);if(w==='spear')a(new THREE.OctahedronGeometry(.13).scale(.6,.8,2),g,0,y,-1);else{a(slab([[-.03,0],[.13,.02],[.05,.22],[.14,.24],[-.06,.62],[-.02,.3],[-.12,.28]],.05),g,0,y,-.82,fwd)}a(cy(.06,.04,.1,7),M,0,y,-.82,fwd)}
  if(w==='scythe'){a(cy(.028,.028,1.35,6),'#3a3048',0,y,-.2,fwd);a(slab([[0,0],[.16,.1],[.42,.1],[.72,-.12],[.42,-.02],[.14,-.05]],.04).rotateY(1.5708),st,0,y,-.84)}
  if(w==='staff'||w==='rockstaff'){a(cy(.03,.036,1.2,6),w==='staff'?wood:'#5a3a20',0,y,-.16,fwd);if(w==='staff'){a(new THREE.OctahedronGeometry(.13),g,0,y,-.86);a(new THREE.TorusGeometry(.17,.03,5,12,4.4).rotateX(1.57).rotateY(2.4),M,0,y,-.84);if(h.bolt)for(const s of[-1,1])a(slab([[0,0],[.09,.06],[.05,.12],[.14,.24],[-.0,.13],[.03,.07]].map(p=>[p[0]*s,p[1]]),.03),h.fx,s*.15,y,-.86,fwd,0,1)}else{a(rk(.2),'#8c8577',0,y,-.8);a(co(.07,.2,5),g,0,y+.02,-1,fwd);a(co(.05,.16,5),g,.15,y,-.86,fwd)}}
  if(w==='bow'){a(new THREE.TorusGeometry(.42,.03,5,12,2.7).rotateZ(3.36).rotateY(0),wood,0,y+.3,0);a(cy(.008,.008,.8,4).rotateZ(1.57),'#ffffff',0,y+.22,0,0,0,1);a(cy(.014,.014,.5,5),'#e8dcc0',0,y-.05,0,0,0,1);a(co(.035,.1,5),'#dfe6ee',0,y-.32,0,3.14)}
  if(w==='crossbow'){a(bx(.09,.62,.11),wood,0,y-.12,0);a(slab([[-.38,.12],[0,-.04],[.38,.12],[.36,.18],[0,.05],[-.36,.18]],.06),M,0,y-.36,0);a(co(.045,.14,5),T,0,y-.5,0,3.14)}
  if(w==='fist'){a(h.rock?rk(.22):eg(.2,.19,.2,7),h.rock?M:h.metal,0,y-.02,0);if(!h.rock){a(cy(.17,.14,.1,7),h.trim,0,y+.15,0);for(let i=-1;i<2;i++)a(co(.045,.13,4),h.fx,i*.1,y-.21,0,3.14)}}
  if(w==='shield'){a(slab([[-.24,.26],[0,.32],[.24,.26],[.22,-.08],[0,-.34],[-.22,-.08]],.07),M,q*.05,y+.1,-.13);a(slab([[-.16,.18],[0,.22],[.16,.18],[.14,-.05],[0,-.23],[-.14,-.05]],.03),T,q*.05,y+.1,-.19,0,0,1);a(eg(.06,.06,.04,7),M,q*.05,y+.11,-.21,0,0,1)}
  if(w==='orb'){a(new THREE.IcosahedronGeometry(.12,1),h.fx,0,y-.16,-.06);a(new THREE.TorusGeometry(.18,.018,4,14).rotateX(1.2),M,0,y-.16,-.06)}
}

/* ---------- 관절과 모션 ---------- */
function rig(h,mat,ink,hull=.024){
  const root=new THREE.Group(),P=limbs(h),b={root};
  for(const k of['torso','legR','legL','head','armR','armL']){const g=b[k]=new THREE.Group();g.position.set(...PIV[k]);if(k==='head')g.scale.setScalar(h.head==='golem'?.95:.86);(k==='torso'||k[0]==='l'?root:b.torso).add(g);
    const c=kitCache[h.id+k]=kitCache[h.id+k]||[merge(P[k]),merge(P[k],hull)];g.add(new THREE.Mesh(c[0],mat),new THREE.Mesh(c[1],ink))}
  return b;
}
const kitCache={};
// 시간 p(0~1)에 맞춰 [시각,값] 목록 사이를 부드럽게 잇는다
const key=(p,...k)=>{for(let i=1;i<k.length;i++)if(p<=k[i][0]){const [a,x]=k[i-1],[b,y]=k[i];let t=(p-a)/(b-a);t=t*t*(3-2*t);return x+(y-x)*t}return k[k.length-1][1]};
const AIM=h=>h.wp==='bow'||h.wp==='crossbow';
const TIME={slash:.75,shoot:.6,cast:.95,punch:.55,spin:.7,slam:.95,thrust:.6,breath:1.1};
// clip: idle | run, atk: 0~1 진행 중이면 공격 모션을 덮어쓴다
function pose(b,h,clip,t,atk=-1){
  const A=AIM(h),run=clip==='run',w=t*(run?11:2.6),s=Math.sin(w),c=Math.cos(w),rest=A?1.35:h.wp==='fist'?1:.75;
  const o={y:run?Math.abs(c)*.09:0,sq:run?1+Math.abs(c)*.05-.02:1+s*.022,lean:run?-.2:-.03,tw:run?s*.16:s*.03,z:0,spin:0,hx:run?.12:s*.03,hz:0,
    R:run&&!A?rest+s*.22:rest+s*.05,Rz:A?.14:.3,Ry:A||h.wp==='fist'?0:-.75,L:run?-s*.7+.25:A?1.1:.3-s*.06,Lz:A?.5:-.2,lr:run?s*.95:.06,ll:run?-s*.95:-.06};
  if(h.left==='shield'){o.L=.55;o.Lz=.1}if(h.left==='orb'){o.L=1.1;o.Lz=-.35}
  if(atk>=0&&atk<=1){const p=atk,k=(...x)=>key(p,...x),m=h.m;
    // 공통: 움츠림 → 폭발 → 버팀 → 복귀
    o.sq=k([0,1],[.28,.84],[.42,1.16],[.56,.9],[.75,1.03],[1,1]);o.lr=k([0,0],[.3,-.35],[.45,.6],[.75,.5],[1,0]);o.ll=-o.lr;o.Ry*=k([0,1],[.28,0],[.78,0],[1,1]);
    if(m==='slash'){o.R=k([0,rest],[.3,3.1],[.44,.1],[.62,.0],[1,rest]);o.Rz=k([0,.1],[.3,-.3],[.44,.35],[1,.14]);o.tw=k([0,0],[.3,-.75],[.44,.75],[.65,.6],[1,0]);o.lean=k([0,0],[.3,.28],[.44,-.5],[.65,-.4],[1,0]);o.z=k([0,0],[.3,.12],[.44,-.42],[.65,-.36],[1,0]);o.y=k([0,0],[.3,.02],[.37,.2],[.45,0],[1,0])}
    if(m==='slam'){o.R=o.L=k([0,rest],[.36,3.05],[.48,.35],[.7,.3],[1,rest]);o.lean=k([0,0],[.36,.38],[.48,-.62],[.7,-.5],[1,0]);o.y=k([0,0],[.2,0],[.38,.5],[.48,0],[1,0]);o.z=k([0,0],[.48,-.3],[.7,-.28],[1,0]);o.lr=k([0,0],[.38,.9],[.48,.3],[1,0]);o.ll=o.lr}
    if(m==='cast'){o.R=k([0,rest],[.3,1.0],[.5,2.5],[.72,2.4],[1,rest]);o.L=k([0,.3],[.3,.4],[.5,2.3],[.72,2.2],[1,.3]);o.Lz=k([0,-.2],[.5,-.6],[1,-.2]);o.lean=k([0,0],[.3,-.35],[.5,.25],[.72,.2],[1,0]);o.y=k([0,0],[.3,0],[.55,.34],[.75,.3],[1,0]);o.hx=k([0,0],[.3,-.3],[.5,.3],[1,0]);o.lr=k([0,0],[.55,-.4],[1,0]);o.ll=k([0,0],[.55,-.15],[1,0])}
    if(m==='shoot'){o.R=k([0,1.35],[.25,1.6],[.38,1.6],[.44,1.95],[.7,1.5],[1,1.35]);o.L=k([0,1.1],[.3,1.25],[.42,.2],[1,1.1]);o.lean=k([0,0],[.3,-.12],[.44,.28],[1,0]);o.z=k([0,0],[.38,0],[.44,.2],[1,0]);o.tw=k([0,0],[.3,.35],[.44,.5],[1,0])}
    if(m==='punch'){o.R=k([0,rest],[.25,.2],[.4,1.75],[.55,1.7],[1,rest]);o.L=k([0,.6],[.4,.1],[.58,1.6],[.72,1.55],[1,.4]);o.tw=k([0,0],[.25,-.8],[.4,.8],[.58,-.5],[1,0]);o.z=k([0,0],[.25,.1],[.4,-.45],[.7,-.5],[1,0]);o.lean=k([0,0],[.25,.1],[.4,-.35],[1,0])}
    if(m==='thrust'){o.R=k([0,rest],[.3,-.35],[.42,1.0],[.6,.95],[1,rest]);o.lean=k([0,0],[.3,.15],[.42,-.55],[.6,-.5],[1,0]);o.z=k([0,0],[.3,.2],[.42,-.6],[.6,-.55],[1,0]);o.tw=k([0,0],[.3,-.6],[.42,.45],[1,0])}
    if(m==='spin'){o.spin=k([0,0],[.25,-.5],[.7,6.283],[1,6.283]);o.R=k([0,rest],[.25,.3],[.35,.25],[.7,.2],[1,rest]);o.Rz=k([0,.1],[.3,1.35],[.65,1.35],[1,.14]);o.L=.2;o.Lz=k([0,-.2],[.3,-1.35],[.65,-1.35],[1,-.2]);o.y=k([0,0],[.25,0],[.45,.28],[.7,0],[1,0]);o.lean=-.15}
    if(m==='breath'){o.lean=k([0,0],[.35,.42],[.48,-.4],[.78,-.36],[1,0]);o.hx=k([0,0],[.35,.45],[.48,.12],[.78,.1],[1,0]);o.R=k([0,rest],[.35,.2],[.48,-.4],[.78,-.4],[1,rest]);o.L=k([0,.3],[.35,.2],[.48,-.6],[.78,-.6],[1,.3]);o.Rz=k([0,.1],[.48,.75],[.78,.75],[1,.14]);o.Lz=-o.Rz;o.z=k([0,0],[.48,-.2],[.78,-.12],[1,0])}
  }
  const iw=1/Math.sqrt(o.sq);
  b.torso.position.set(0,.36*o.sq+o.y,o.z);b.torso.rotation.set(o.lean,o.tw+o.spin,0);b.torso.scale.set(iw,o.sq,iw);
  b.head.rotation.set(o.hx-o.lean*.6,-o.tw*.6,o.hz);b.armR.rotation.set(o.R,o.Ry,o.Rz);b.armL.rotation.set(o.L,0,o.Lz);
  b.legR.position.set(.12,.36+o.y,o.z*.7);b.legL.position.set(-.12,.36+o.y,o.z*.7);b.legR.rotation.x=o.lr;b.legL.rotation.x=o.ll;
}
// 관절 모형을 한 자세로 굳혀 하나의 도형으로 만든다 (병사와 적 떼용, 다리는 제외)
function bake(h,hull,arms){
  DET=.75;const P=limbs(h);DET=1;const p=[],n=[],c=[];
  const b={},root=new THREE.Group();for(const k of['torso','head','armR','armL']){const g=b[k]=new THREE.Group();g.position.set(...PIV[k]);if(k==='head')g.scale.setScalar(.9);(k==='torso'?root:b.torso).add(g)}
  b.armR.rotation.set(arms[0],0,arms[2]||.1);b.armL.rotation.set(arms[1],0,arms[3]??-.1);b.torso.rotation.x=-.1;root.updateMatrixWorld(true);
  for(const k in b){const g=merge(P[k],hull).applyMatrix4(b[k].matrixWorld);for(const [a,l] of[['position',p],['normal',n],['color',c]])for(const v of g.attributes[a].array)l.push(v)}
  return raw(p,n,c);
}
const SOLDIER={skin:'#e6b083',cloth:'#1d66d6',metal:'#5a86c8',trim:'#ffd23c',head:'helm',pad:.13,wp:'crossbow'};
const soldierGeo=hull=>bake(SOLDIER,hull,[1.5,1.25,0,.55]);
const zombieGeo=(t,hull)=>bake({skin:'#7fa858',cloth:t.d,metal:dark(t.d,.8),trim:t.c,head:'mask',hairC:t.c,eye:'#ffdf3a',pad:0},hull,[1.45,1.6,.05,-.05]);

// 챕터마다 다른 적
function foe(kind,col,dark){
  DET=.75;const o=[],a=(...x)=>o.push(x),brow=[-1,1].map(q=>[bx(.17,.045,.03),INK,q*.15,.85,-.34,0,q*.45,1]);
  if(kind==='slime'){a(eg(.42,.4,.38,13),col,0,.42,0);a(eg(.46,.13,.42,12),col,0,.13,0);a(eg(.09,.06,.05,6),'#ffffff',-.2,.7,-.2,0,0,1);
    for(const q of[-1,1]){a(eg(.08,.1,.03,7),'#ffffff',q*.15,.48,-.36,0,0,1);a(eg(.045,.06,.03,6),INK,q*.14,.47,-.39,0,0,1)}a(eg(.11,.05,.03,7),INK,0,.3,-.38,0,0,1);DET=1;return o}
  if(kind==='shroom'){a(eg(.25,.32,.23,10),'#fff0d8',0,.36,0);a(dome(.52,1.6,13),col,0,.62,0);a(eg(.5,.07,.5,12),dark,0,.62,0);
    for(const [x,y,z] of[[-.25,.98,-.28],[.27,.95,-.27],[0,1.12,.05],[.3,.95,.25],[-.3,.95,.22]])a(eg(.09,.06,.09,6),'#ffffff',x,y,z,0,0,1);
    for(const q of[-1,1])a(eg(.05,.075,.03,6),INK,q*.1,.44,-.23,0,0,1);a(eg(.05,.03,.02,6),'#a83a3a',0,.31,-.225,0,0,1);DET=1;return o}
  if(kind==='ghost'){a(eg(.36,.42,.33,12),col,0,.68,0);for(let i=0;i<5;i++)a(eg(.13,.18,.13,7),col,Math.cos(i*1.256)*.22,.32,Math.sin(i*1.256)*.2);
    for(const q of[-1,1]){a(eg(.075,.12,.03,7),INK,q*.14,.74,-.32,0,0,1);a(eg(.09,.09,.09,7),col,q*.38,.6,-.12)}a(eg(.07,.09,.03,7),INK,0,.52,-.32,0,0,1);DET=1;return o}
  if(kind==='skull'){a(eg(.2,.2,.16),dark,0,.25,0);a(eg(.38,.35,.35,13),'#f6f1e2',0,.74,0);a(bx(.32,.16,.22),'#f6f1e2',0,.45,-.14);
    for(const q of[-1,1]){a(eg(.1,.11,.04,8),INK,q*.15,.74,-.325,0,0,1);a(eg(.035,.035,.03,6),col,q*.15,.74,-.365,0,0,1)}for(let i=-1;i<2;i++)a(bx(.02,.12,.02),INK,i*.08,.45,-.26,0,0,1);a(dome(.4,1.1),col,0,.84,.03);DET=1;return o}
  // 도깨비
  a(eg(.23,.23,.2),dark,0,.27,0);a(eg(.39,.35,.35,13),col,0,.74,0);for(const q of[-1,1]){a(new THREE.ConeGeometry(.08,.28,6),'#ffe9b0',q*.2,1.12,0,0,-q*.3);a(new THREE.ConeGeometry(.1,.26,5),col,q*.44,.8,0,0,-q*1.4);a(eg(.085,.1,.03,7),'#ffffff',q*.15,.73,-.33,0,0,1);a(eg(.045,.06,.03,6),INK,q*.13,.72,-.36,0,0,1);a(eg(.085,.085,.085,7),col,q*.27,.3,-.12);a(new THREE.ConeGeometry(.03,.09,5),'#ffffff',q*.07,.57,-.34,0,0,1)}
  a(bx(.24,.04,.03),INK,0,.535,-.335,0,0,1);o.push(...brow);DET=1;return o;
}

/* ---------- 챕터 ---------- */
const CHAPTERS=[
 {name:'햇살 대교',foe:'slime',c:'#ff5d6c',d:'#a3202f',prop:'cone',sky:0x7fd0f7,fog:0xc4ebfb,sea:0x1899d6,deck:0x9aa9b8,line:0xffffff,rail:0xf0563a,p:0x4fb45c,base:0xf1d59a},
 {name:'버섯 숲길',foe:'shroom',c:'#ff5340',d:'#e8c69a',prop:'ball',sky:0xa9e6b4,fog:0xdaf5d2,sea:0x3f9f6a,deck:0xb08a5c,line:0xf6e3b8,rail:0x7a4f2b,p:0xff8fa8,base:0x79c25e},
 {name:'사막 협곡',foe:'imp',c:'#ff8b32',d:'#8e3d13',prop:'cone',sky:0xffc779,fog:0xffe1ae,sea:0xe9a24f,deck:0xa87547,line:0xf7d9a5,rail:0x7d4326,p:0xb8562f,base:0xd8793f},
 {name:'사탕 나라',foe:'slime',c:'#c76bff',d:'#7a2fb0',prop:'ball',sky:0xffc4e4,fog:0xffe6f3,sea:0xff8fc3,deck:0xc79ad6,line:0xffffff,rail:0xf0488f,p:0x7fe0d4,base:0xfff0a8},
 {name:'얼음 해협',foe:'ghost',c:'#e2f3ff',d:'#7fb3d9',prop:'cone',sky:0xa9d9ff,fog:0xe8f6ff,sea:0x4f9fd6,deck:0x9fc0d8,line:0xffffff,rail:0x2e6fb0,p:0xffffff,base:0xb9e0f6},
 {name:'유령 부두',foe:'ghost',c:'#8ff0c8',d:'#2f8f74',prop:'box',sky:0x32507a,fog:0x5f86a3,sea:0x21496b,deck:0x6d7f8c,line:0xcfe8dc,rail:0x2c3850,p:0x46586e,base:0x334257},
 {name:'해골 광산',foe:'skull',c:'#ff9d2e',d:'#6b6476',prop:'box',sky:0xd9b27a,fog:0xecd3a4,sea:0x7d5c40,deck:0x8b7966,line:0xffd76a,rail:0x4a3a30,p:0x9c7b57,base:0x6e553f},
 {name:'벚꽃 다리',foe:'imp',c:'#ff6f9d',d:'#99294f',prop:'ball',sky:0xbfe4ff,fog:0xffe3ee,sea:0x5bb5dc,deck:0xb4a29a,line:0xffffff,rail:0xc2322f,p:0xffb3cd,base:0x8ccf7a},
 {name:'독안개 늪',foe:'shroom',c:'#9be03a',d:'#5c7a35',prop:'ball',sky:0x8fae5f,fog:0xc1d08a,sea:0x5f7f34,deck:0x7f7a5a,line:0xe6f0a8,rail:0x4b3f5e,p:0x7b4f96,base:0x55683a},
 {name:'네온 도시',foe:'skull',c:'#35f0ff',d:'#3a3560',prop:'box',sky:0x2b2459,fog:0x54408f,sea:0x1b1740,deck:0x5a5680,line:0x5ff5ff,rail:0xff3fa0,p:0x3d53c9,base:0x2f2a5c},
 {name:'용암 지대',foe:'imp',c:'#ff3b2b',d:'#5a1216',prop:'cone',sky:0x5a2438,fog:0x8d3a37,sea:0xf0591c,deck:0x6f6470,line:0xc7b6bd,rail:0x2e2630,p:0x3d2f3a,base:0x54404c},
 {name:'하늘 궁전',foe:'slime',c:'#ffd23c',d:'#b98300',prop:'ball',sky:0x8fc6ff,fog:0xffffff,sea:0xe6f4ff,deck:0xc9b98a,line:0xffffff,rail:0xe5a91f,p:0xffffff,base:0xf4e6b8}];
// 좀비 로드: 왼쪽 차선은 좀비 떼, 오른쪽 차선은 보상
const ZONES=[
 {name:'버려진 고속도로',c:'#5b4632',d:'#7c8794',sky:0xe9b98a,fog:0xf0d3ae,sea:0xb08a5f,deck:0x6e7278,line:0xffe08a,rail:0x8d9298,p:0x8f7f70,base:0x9c7a55},
 {name:'무너진 도심',c:'#3c4660',d:'#a85a4a',sky:0x9fb0bd,fog:0xc6d0d6,sea:0x6f7a80,deck:0x5f646c,line:0xf2f2f2,rail:0x474e59,p:0x59636f,base:0x6b7078},
 {name:'오염 구역',c:'#3f5a24',d:'#6d5aa0',sky:0x8fa64c,fog:0xbccc7a,sea:0x5d7a2c,deck:0x62665a,line:0xe5ff7a,rail:0x4a4f3c,p:0x5b6a45,base:0x55632f},
 {name:'눈 덮인 검문소',c:'#7a5a45',d:'#4c7fb0',sky:0xc4d8e8,fog:0xeaf2f8,sea:0xe3edf4,deck:0x7f8a96,line:0xffffff,rail:0x57687a,p:0x93a5b5,base:0xf4f8fb},
 {name:'심야 터미널',c:'#2b2440',d:'#c2543c',sky:0x1f2540,fog:0x3c4668,sea:0x262c44,deck:0x4d5265,line:0xffd84f,rail:0x30364d,p:0x39415c,base:0x2a3048},
 {name:'감염의 근원지',c:'#4a1020',d:'#3a2a3f',sky:0x5c1f2a,fog:0x8c3f3f,sea:0x6b2026,deck:0x554a52,line:0xff8a6a,rail:0x2c2029,p:0x45313a,base:0x532a30}].map(z=>({...z,foe:'zombie',prop:'box',z:1}));
const THEME=CHAPTERS.concat(ZONES),ZLAST=ZONES.length*10;
// 난이도: need는 앞 난이도에서 깨야 하는 스테이지 수, lv는 적 세기, coin은 코인 배율, gem은 다이아 [첫 돌파, 보스 첫 돌파, 반복]
const LEVELS=[
 {need:0,lv:n=>n,coin:1,gem:[40,150,5]},
 {need:50,lv:n=>45+n*1.1,coin:1.6,gem:[60,250,8]},
 {need:50,lv:n=>100+n*1.6,coin:2.5,gem:[100,400,12]}];
const DIFFS=['보통','어려움','지옥'],PER=10,LAST=CHAPTERS.length*PER*DIFFS.length;
const stageInfo=s=>({diff:Math.floor((s-1)/(CHAPTERS.length*PER)),ch:Math.floor((s-1)/PER)%CHAPTERS.length,no:(s-1)%PER+1});
const foeGeo=(t,hull)=>t.foe==='zombie'?zombieGeo(t,hull):merge(foe(t.foe,t.c,t.d),hull);
const DLEN=CHAPTERS.length*PER;

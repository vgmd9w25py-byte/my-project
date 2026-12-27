// 전설과 신화의 고유 스킬. 진화 단계마다 이름, 모양, 효과가 모두 다르다
// b, bf: 기본 공격 이름과 효과 / at: 피해가 들어가는 때(초) / m: 피해 배율 / area: all 전체, lane 한 줄, cone 가까운 앞, rand 여기저기, ring 부대 둘레
// 덤: burn 화상, stun 멈춤, cold 느려짐, pull 끌어모음, push 밀어냄, exec 처형 기준, grow 병력 증가(비율), safe 보호(초), rage 공격 강화
const STAGES={
 dragon:[
  {n:'용의 숨결',t:'앞을 불바다로 만들고 3초 동안 태웁니다',b:'불꽃 내뿜기',bf:'breath',at:[.3,.55],m:1,area:'cone',r:16,burn:.2,snd:'flame'},
  {n:'화염 회오리',t:'불기둥 회오리 세 개가 적을 끌어모으며 길을 휩씁니다',b:'화염구',bf:'meteor',at:[.3,.65,1],m:1.1,area:'all',r:24,burn:.2,pull:1,snd:'wind'},
  {n:'용암 분출',t:'땅이 갈라지며 용암 기둥이 줄줄이 솟아 모두를 띄웁니다',b:'불꽃 돌풍',bf:'tornado',at:[.15,.35,.55,.75,.95],m:1.25,area:'all',r:28,burn:.35,stun:.6,snd:'rock'},
  {n:'화룡 강림',t:'거대한 화룡이 날아들어 길 끝까지 집어삼킵니다',b:'태초의 불길',bf:'doom',at:[.3,.6,.9,1.25],m:1.5,area:'all',r:36,burn:.6,push:2.5,snd:'boom'}],
 golem:[
  {n:'대지 격변',t:'땅을 뒤집어 적을 묶고 병력을 늘립니다',b:'바위 가시',bf:'spikes',at:[.2,.45],m:1,area:'all',r:22,stun:1.5,grow:1,snd:'rock'},
  {n:'수정 감옥',t:'수정이 솟아 적을 3초 동안 가두고, 깨지며 터집니다',b:'수정 파도',bf:'quake',at:[.25,1.25],m:1.15,area:'all',r:24,stun:3,grow:1,snd:'clang'},
  {n:'세계수의 뿌리',t:'거대한 뿌리가 적을 휘감고, 떨어지는 잎이 병력을 두 배로 늘려 줍니다',b:'거목 내려치기',bf:'hammer',at:[.2,.5,.8],m:1.25,area:'all',r:28,stun:2,grow:2,snd:'heal'},
  {n:'창조의 주먹',t:'하늘에서 산만 한 주먹이 세 번 내리꽂힙니다',b:'별 떨구기',bf:'meteor',at:[.4,.8,1.25],m:1.6,area:'all',r:34,stun:2.5,push:2,grow:2.5,snd:'boom'}],
 shadow:[
  {n:'월식 처형',t:'낫을 휘몰아 베고 체력이 적은 적을 처형합니다',b:'낫 던지기',bf:'scythe',at:[.1,.26,.42],m:1,area:'all',r:20,exec:.35,rage:1,snd:'scythe'},
  {n:'그림자 분신',t:'분신 여섯이 적진을 가로지르며 벱니다',b:'쌍월참',bf:'cross',at:[.1,.22,.34,.46,.58,.7],m:1.15,area:'rand',w:3.4,r:26,exec:.4,rage:1,snd:'dash'},
  {n:'핏빛 달',t:'붉은 달이 떠올라 초승달 칼날을 쏟고, 벤 만큼 병력을 되찾습니다',b:'핏빛 검기',bf:'doom',at:[.45,.6,.75,.9,1.05],m:1.3,area:'all',r:30,exec:.45,grow:.07,flat:1,rage:1,snd:'dark'},
  {n:'만월 일섬',t:'화면을 가르는 단 한 번의 낫질. 체력 절반 아래는 모두 처형합니다',b:'달빛 칼날',bf:'swords',at:[.55,.95],m:1.6,area:'all',r:38,exec:.55,rage:1,snd:'heavy'}],
 thunder:[
  {n:'천벌의 창',t:'한 줄을 끝까지 꿰뚫고 꽂힌 자리에 벼락을 내립니다',b:'번개창',bf:'spear',at:[.2,.4],m:1,area:'lane',w:1.4,r:34,snd:'thrust'},
  {n:'폭풍 창진',t:'창 일곱 자루를 부채꼴로 던져 길 전체를 꿰뚫습니다',b:'관통 창',bf:'quarrel',at:[.2,.4],m:1.15,area:'all',r:34,snd:'arrow'},
  {n:'천둥 우리',t:'번개 기둥이 적을 가두고 안에서 계속 터집니다',b:'벼락 창',bf:'skies',at:[.3,.55,.8,1.05,1.3],m:1.3,area:'all',r:28,stun:2.2,pull:.7,snd:'zap'},
  {n:'뇌제의 신창',t:'하늘만 한 창이 꽂히고 벼락 파도가 번져 나갑니다',b:'신창 세례',bf:'swords',at:[.55,.8,1.05],m:1.6,area:'all',r:38,stun:1.6,push:2.5,snd:'boom'}],
 dking:[
  {n:'흑염 강림',t:'거대한 흑염 검기로 화면 끝까지 베고 바닥을 태웁니다',b:'흑염 베기',bf:'wave',at:[.25,.5],m:1,area:'all',r:32,burn:.15,snd:'dark'},
  {n:'흑염 장벽',t:'길을 꽉 채운 불의 벽이 적을 태우며 밀어냅니다',b:'흑염참',bf:'cross',at:[.25,.5,.75,1],m:1.1,area:'all',r:32,burn:.25,push:1.2,snd:'flame'},
  {n:'암흑성',t:'검은 별이 모든 적을 빨아들인 뒤 터집니다',b:'용제의 포효',bf:'doom',at:[.4,.7,1,1.4],m:1.25,area:'all',r:32,pull:1.6,stun:.8,snd:'charge'},
  {n:'멸세의 쌍룡',t:'흑룡과 적룡이 얽혀 날아가 길 끝에서 대폭발을 일으킵니다',b:'멸세의 운석',bf:'meteor',at:[.3,.6,.9,1.35],m:1.5,area:'all',r:38,burn:.4,push:2.5,snd:'boom'}],
 storm:[
  {n:'천뢰진',t:'하늘에서 벼락 여덟 줄기가 연달아 떨어집니다',b:'연쇄 번개',bf:'chain',at:[0,.13,.26,.39,.52,.65,.78,.91],m:1,area:'rand',w:2.2,r:28,snd:'bolt'},
  {n:'뇌전 그물',t:'번개 그물이 길 전체를 덮어 적을 멈춰 세웁니다',b:'낙뢰',bf:'sky',at:[.1,.35,.6],m:1.1,area:'all',r:28,stun:1.8,snd:'zap'},
  {n:'하늘 폭풍',t:'거대한 폭풍이 적을 빨아올리며 벼락을 쏟습니다',b:'번개 돌풍',bf:'tornado',at:[.3,.5,.7,.9,1.1,1.3],m:1.25,area:'all',r:32,pull:1.4,cold:3,snd:'wind'},
  {n:'신의 뇌광',t:'구름을 뚫은 빛줄기가 길을 좌우로 지져 버립니다',b:'삼중 낙뢰',bf:'skies',at:[.3,.5,.7,.9,1.1,1.3],m:1.55,area:'all',r:38,burn:.4,stun:.8,snd:'boom'}],
 hero:[
  {n:'천상의 심판',t:'빛의 검을 쏟아붓고 3초 동안 부대를 지킵니다',b:'빛의 검기',bf:'hwave',at:[.35,.55],m:1,area:'all',r:26,safe:3,rage:1,snd:'holy'},
  {n:'성광 십자참',t:'길만 한 십자 검기가 끝까지 뻗어 나갑니다',b:'빛의 검',bf:'swords',at:[.25,.5,.75],m:1.15,area:'all',r:34,safe:3,rage:1,push:1,snd:'heavy'},
  {n:'수호 성진',t:'황금 마법진과 회전하는 검이 다가온 적을 갈아 버리고 부대를 지킵니다',b:'십자 검기',bf:'cross',at:[.2,.4,.6,.8,1,1.2,1.4],m:1.3,area:'cone',r:22,safe:5,rage:1,stun:.5,grow:.05,flat:1,snd:'heal'},
  {n:'천군의 빛',t:'하늘 문이 열리며 빛기둥이 줄지어 행진합니다',b:'창세의 망치',bf:'hammer',at:[.25,.5,.75,1,1.25],m:1.55,area:'all',r:38,safe:5,rage:1,grow:.1,flat:1,stun:.8,snd:'evo'}]};
// 3차 진화 궁극기 이름
const ULT3={dragon:'태초의 불',golem:'천지 창조',shadow:'영원한 밤',thunder:'신들의 천둥',dking:'세계의 끝',storm:'하늘의 문',hero:'새 세상의 새벽'};

// 효과 그림. fx.js가 가진 도구를 받아 쓴다. a 시작점, D 깊이, X 좌우 폭, s 크기
function makeSkills({T,G,K,get,run,hit,L,W,after}){
  // 거대한 주먹: 손등과 팔 한 덩어리, 손가락 한 덩어리
  function fist(){const join=l=>{const p=[];for(const [w,h,d,x,y,z] of l)p.push(...new T.BoxGeometry(w,h,d).translate(x,y,z).toNonIndexed().attributes.position.array);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return g};
    return {palm:join([[1.2,.75,.8,0,.62,0],[.62,.8,.6,0,1.35,0]]),fing:join([...[-1.5,-.5,.5,1.5].map(i=>[.26,.62,.5,i*.31,.3,.36]),[.3,.55,.3,.62,.45,.3],[.95,.3,.85,0,1.75,0]])}}
  Object.assign(G,{col:new T.CylinderGeometry(.5,.5,1,14,1,true).translate(0,.5,0),big:new T.IcosahedronGeometry(1,2),cone:new T.ConeGeometry(.5,1,7).translate(0,.5,0),tri:new T.RingGeometry(.87,.93,3).rotateX(-1.5708),tri2:new T.RingGeometry(.87,.93,3,1,3.1416).rotateX(-1.5708),circ:new T.RingGeometry(.94,1,44).rotateX(-1.5708),
    arch:new T.TorusGeometry(1,.13,6,16,3.1416),half:new T.CircleGeometry(1,28),...fist()});
  const {sin,cos,PI,min,max,random:R}=Math,cl=v=>max(0,min(1,v)),wait=(t,f)=>after(f,t*1000),out=t=>1-(1-t)**3;
  const P=(a,D,X)=>(x,t,y=.1)=>({x:a.x*.3+x*X,y,z:a.z-.8-t*D});
  const ring=(p,c,r,d=.6)=>{const m=get('circ',c),k=get('disc',c);run(d,[m,k],t=>{const e=out(t);m.position.set(p.x,.09,p.z);m.scale.setScalar(.3+e*r);m.material.opacity=1-t;k.position.set(p.x,.05,p.z);k.scale.setScalar((.3+e*r)*1.9);k.material.opacity=.4*(1-t)})};
  const pillar=(p,c,r,h,d=.7)=>{const m=get('col',c),w=get('col',W),k=get('disc',c);run(d,[m,w,k],t=>{const q=t<.18?t/.18:cl((1-t)*2.2);m.position.set(p.x,0,p.z);w.position.copy(m.position);m.scale.set(r*q+.001,h,r*q+.001);w.scale.set(r*q*.5+.001,h,r*q*.5+.001);m.material.opacity=.55;w.material.opacity=.9;k.position.set(p.x,.06,p.z);k.scale.setScalar(r*(2+t*1.5));k.material.opacity=.7*(1-t)})};
  // 솟는 기둥: 위로 갈수록 뾰족한 불길, 수정
  const erupt=(p,c,r,h,d=.6,geo='cone')=>{const m=get(geo,c),w=get(geo,W),y0=geo==='lance'?0:0;run(d,[m,w],t=>{const q=out(cl(t*3.5))*cl((1-t)*3.5);m.position.set(p.x,y0,p.z);w.position.set(p.x,y0,p.z);m.rotation.y=w.rotation.y=t*5;m.scale.set(r*(1+t*.4),h*q+.001,r*(1+t*.4));w.scale.set(r*.5,h*q*.75+.001,r*.5);m.material.opacity=.9;w.material.opacity=.75})};
  const sigil=(p,c,r,d,sp=2)=>{const l=[get('circ',c),get('circ',W),get('tri',c),get('tri2',W),get('disc',c)];run(d,l,t=>{const q=out(cl(t*4))*r,o=cl((1-t)*4);l.forEach((m,i)=>{m.position.set(p.x,.07+i*.012,p.z);m.rotation.y=(i%2?-1:1)*t*sp;m.scale.setScalar(i===4?q*1.9:q*[1,.76,.92,.92][i]);m.material.opacity=o*(i===4?.28:1)})})};
  // 용: 머리, 뿔, 턱, 마디로 된 몸이 길을 따라 난다
  const serpent=(path,c,c2,s,d)=>{const n=17,b=[];for(let i=0;i<n;i++)b.push(get('big',i%3===1?c2:c));const hs=[get('cone','#fff2c0'),get('cone','#fff2c0'),get('cone',c),get('ball',W),get('ball',W)],fin=[0,1,2,3].map(()=>get('cone',c2));
    run(d,[...b,...hs,...fin],t=>{const o=cl((1-t)*5),u=t*1.32,h=path(min(u,1.3)),q=path(u-.03),a=Math.atan2(q.x-h.x,q.z-h.z);
      b.forEach((m,i)=>{const p=path(u-i*.021);m.position.set(p.x,p.y,p.z);const k=s*(i?(.36-.017*i)*(i<3?1.05:1):.46);m.scale.set(k,k*(i?1:.86),i?k:k*1.45);m.rotation.y=a;m.material.opacity=u-i*.021<0?0:o*.95});
      const sx=cos(a),sz=-sin(a),bx=sin(a),bz=cos(a);[-1,1].forEach((g,i)=>{const m=hs[i];m.position.set(h.x+sx*g*s*.26+bx*s*.2,h.y+s*.24,h.z+sz*g*s*.26+bz*s*.2);m.rotation.set(1.1,0,0);m.rotation.y=a;m.rotation.z=-g*.5;m.scale.set(s*.2,s*.95,s*.2);const e=hs[3+i];e.position.set(h.x+sx*g*s*.24-bx*s*.42,h.y+s*.16,h.z+sz*g*s*.24-bz*s*.42);e.scale.setScalar(s*.75);m.material.opacity=e.material.opacity=o});
      hs[2].position.set(h.x-bx*s*.45,h.y-s*.3,h.z-bz*s*.45);hs[2].rotation.set(-1.25,a,0);hs[2].scale.set(s*.55,s*.55,s*.3);hs[2].material.opacity=o;
      fin.forEach((m,i)=>{const p=path(u-.05-i*.055);m.position.set(p.x,p.y+s*.2,p.z);m.rotation.set(.6,a,0);m.scale.set(s*.16,s*(.6-.08*i),s*.3);m.material.opacity=u-.05-i*.055<0?0:o})})};
  const twister=(path,c,s,d,h=7)=>{const l=[];for(let i=0;i<h;i++)l.push(get('swirl',i%2?W:c),get('ring',c));run(d,l,t=>{const p=path(t),o=min(cl(t*6),cl((1-t)*5));l.forEach((m,i)=>{const j=i>>1;m.position.set(p.x+sin(t*14+j*.7)*.12*s,.12+j*.42*s,p.z);m.rotation.y=-t*30-j;m.scale.setScalar(s*(.7+j*.42)*(i%2?.6:1));m.material.opacity=o*(i%2?.45:.9)})})};
  // 납작한 초승달 하나를 크게
  const slash=(p,c,r,d,ry,tilt=0,drift=0)=>{const m=get('moon',c),w=get('moon',W);run(d,[m,w],t=>{const e=out(t);[m,w].forEach((q,k)=>{q.position.set(p.x,p.y||.8,p.z-drift*e);q.rotation.order='YXZ';q.rotation.set(tilt,ry+(k?.05:0),0);q.scale.set(r*(k?.94:1.08)*(.5+e*.5),1,r*(k?.6:1.2)*(.5+e*.5));q.material.opacity=1-t*t})})};
  const bolt=(p,c,s)=>K.sky(p,p,c,s),beam=(a,b,c,w)=>{const m=get('bar',c),q=get('bar',W);run(.3,[m,q],t=>[m,q].forEach((o,k)=>{o.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);o.lookAt(b.x,b.y,b.z);o.scale.set(w*(k?.4:1)*(1-t*.6),w*(k?.4:1)*(1-t*.6),Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z));o.material.opacity=1-t}))};
  const V={
   dragon:[
    (a,D,X,c,s)=>{const p=P(a,D,X);for(let j=0;j<3;j++)wait(j*.13,()=>K.breath(a,p((j-1)*.55,.5,.5),c,s*1.5));wait(.3,()=>ring(p(0,.35),c,X*1.3))},
    (a,D,X,c,s)=>{const p=P(a,D,X);[-1,0,1].forEach((q,i)=>wait(i*.14,()=>twister(t=>p(q*.62+sin(t*8+q)*.28,t*.85),i%2?'#ffe27a':c,s*(i===1?1.05:.8),1.15)))},
    (a,D,X,c,s)=>{const p=P(a,D,X);for(let j=0;j<6;j++)wait(j*.15,()=>{for(let i=-2;i<3;i++)erupt(p(i*.42+(R()-.5)*.2,.05+j*.14+R()*.05),i%2?'#ffd23c':'#ff4a1a',s*(.55+R()*.35),s*(1.5+R()*1.5),.6);ring(p(0,.08+j*.14),'#ff7a1a',X*1.1,.45)})},
    (a,D,X,c,s)=>{const p=P(a,D,X);sigil(p(0,.02),c,X*.9,.9,3);serpent(t=>{const q=p(sin(t*7)*.55*cl(t*3),t*1.05);q.y=s*(1.7+.6*sin(t*9));return q},'#ff4a1a','#ffd23c',s*2.3,1.6);for(let j=0;j<7;j++)wait(.18+j*.14,()=>K.meteor(a,p(R()*1.8-.9,.1+j*.13),c,s*.9));wait(1.25,()=>{ring(p(0,.8),W,X*2.6,.7);ring(p(0,.8),c,X*2,.8)})}],
   golem:[
    (a,D,X,c,s)=>{const p=P(a,D,X);for(let i=0;i<4;i++)wait(.09*i,()=>K.spikes(p((i-1.5)*.4,0),p((i-1.5)*.5,.55),c,s*.95));ring(p(0,.05),'#d8c39a',X*2)},
    (a,D,X,c,s)=>{const p=P(a,D,X),l=[];for(let i=0;i<16;i++)l.push([p(sin(i*2.4)*.95,.12+.75*((i*.618)%1)),s*(.75+R()*.5)]);l.forEach(([q,z],i)=>wait(i*.02,()=>{const m=get('shard',c),w=get('shard',W),tz=(R()-.5)*.5;run(1.25,[m,w],t=>{const u=out(cl(t*5)),br=t>.88?(1-t)/.12:1;[m,w].forEach((o,k)=>{o.position.set(q.x+(k?.08*z:0),z*.9*u-.1,q.z);o.rotation.set(1.571,0,tz);o.scale.set(z*(k?2.4:5),z*(k?2.4:5),z*(k?3.2:5.5)*u+.001);o.material.opacity=(k?.9:.72)*br})},()=>{if(i%3===0)hit(q,c,s*.9)})}));wait(1.2,()=>ring(p(0,.4),W,X*2.4,.6))},
    (a,D,X,c,s)=>{const p=P(a,D,X);sigil(p(0,.35),'#7be04a',X*1.15,1.5,1.2);for(let j=0;j<8;j++)wait(j*.09,()=>{const q=p((j%2?1:-1)*(.2+R()*.45),.05+j*.1,0),r=s*(.8+R()*.6),m=get('arch','#7a5230'),w=get('arch','#5fae3a'),y=R()*2;run(1.05,[m,w],t=>{const u=out(cl(t*4)),o=cl((1-t)*5);[m,w].forEach((g,k)=>{g.position.set(q.x,-(1-u)*r*1.2,q.z);g.rotation.y=y+k*.9;g.scale.set(r*(k?.7:1),r*(k?.9:1.25)*u+.001,r);g.material.opacity=o})})});
      for(let i=0;i<20;i++)wait(R()*.7,()=>{const q=p(R()*2-1,R()*.6-.1),m=get('disc',i%2?'#b6ff6a':c),f=R()*6;run(.9,[m],t=>{m.position.set(q.x+sin(t*5+f)*.3*s,s*3*(1-t)+.1,q.z);m.rotation.set(sin(t*9+f),f,0);m.scale.set(s*.45,1,s*.22);m.material.opacity=cl((1-t)*4)})})},
    (a,D,X,c,s)=>{const p=P(a,D,X);[[-.4,.25,1],[.4,.45,1],[0,.35,1.7]].forEach(([x,t0,z],i)=>wait(i*.4,()=>{const q=p(x,t0),m=get('palm','#8a7ad0'),w=get('fing','#fff0b8'),b=get('col',c),r=s*z*1.15;ring(q,c,X*.5*z,.45);run(.85,[m,w,b],t=>{const u=cl(t/.44)**3,y=L(s*9,0,u),o=cl((1-t)*6);m.position.set(q.x,y,q.z);m.position.y=w.position.y=y+r*.1;m.scale.setScalar(r);w.position.x=q.x;w.position.z=q.z+.06;w.scale.setScalar(r);b.position.set(q.x,y+r*1.8,q.z);b.scale.set(r*.5,s*7,r*.5);m.material.opacity=w.material.opacity=o;b.material.opacity=.35*o});wait(.38,()=>{ring(q,W,X*1.3*z,.6);ring(q,'#ffd84a',X*z,.7);for(let k=0;k<7;k++){const g=k*.9;erupt({x:q.x+cos(g)*r,z:q.z+sin(g)*r},'#ffd84a',s*.35,s*(.5+R()*.4),.5)}})}))}],
   shadow:[
    (a,D,X,c,s)=>{const p=P(a,D,X);[-.6,.6,0].forEach((x,i)=>wait(i*.16,()=>K.scythe(a,p(x,.42,.7),c,s*1.5)))},
    (a,D,X,c,s)=>{const p=P(a,D,X);for(let i=0;i<6;i++)wait(i*.12,()=>{const g=i%2?1:-1,z=.08+i*.1,u=p(-g*1.15,z,.7*s),v=p(g*1.15,z+.12,.7*s),b=get('big','#1a1436'),e=get('ball',c),q=get('big','#1a1436');beam(u,v,c,.13*s);run(.3,[b,q,e],t=>{const w=out(t);b.position.set(L(u.x,v.x,w),u.y,L(u.z,v.z,w));q.position.set(b.position.x,u.y+s*.5,b.position.z);b.scale.set(s*.3,s*.5,s*.25);q.scale.setScalar(s*.26);e.position.set(b.position.x,u.y+s*.52,b.position.z+s*.24);e.scale.set(s*1.3,s*.35,s*.4);b.material.opacity=q.material.opacity=.9*(1-t*t);e.material.opacity=1-t*t});slash(p(0,z+.06,.8),c,s*2.6,.34,g*.5,.5)})},
    (a,D,X,c,s)=>{const p=P(a,D,X),o=p(0,1.02),m=get('half','#ff2f55'),h=get('half','#ffb0b8');run(1.7,[h,m],t=>{const u=out(cl(t*3)),q=cl((1-t)*5),y=L(-1,s*3.7,u);h.position.set(o.x,y,o.z-.05);m.position.set(o.x,y,o.z);h.scale.setScalar(X*.86);m.scale.setScalar(X*.78);h.material.opacity=q*.6;m.material.opacity=q});
      for(let i=0;i<15;i++)wait(.38+i*.05,()=>{const q=p(R()*2-1,.08+R()*.7),b=get('arc',c),w=get('arc',W),g=R()*2-1;run(.34,[b,w],t=>{const u=t*t;[b,w].forEach((e,k)=>{e.position.set(L(o.x,q.x,u),L(s*3.7,.1,u),L(o.z,q.z,u));e.rotation.set(0,g,-.8+u);e.scale.setScalar(s*(k?1:1.5));e.material.opacity=k?.7:.95})},()=>hit({x:q.x,y:.5,z:q.z},c,s*.7))})},
    (a,D,X,c,s)=>{const p=P(a,D,X),o=p(0,1.05),mo=get('half','#f4ecff');run(1.35,[mo],t=>{mo.position.set(o.x,s*3.6*out(cl(t*4)),o.z);mo.scale.setScalar(X*.95);mo.material.opacity=.85*cl((1-t)*4)});sigil(p(0,.02),c,X*.7,.7,5);
      wait(.45,()=>{const l=[0,1,2,3,4].map(i=>get('moon',i===1?W:i%2?'#8a5aff':c));run(.5,l,t=>{const e=out(t);l.forEach((m,i)=>{const w=2.2-e*4.4+i*.16;m.position.set(a.x*.4+sin(-w)*D*.16,.8+i*.05,a.z-1-cos(w)*D*.2);m.rotation.set(0,w,0);m.scale.set(X*2.1,1,X*(i===1?1.1:2));m.material.opacity=(1-t**3)*(i>1?.38:1)})})});
      wait(.92,()=>{for(let i=0;i<5;i++)beam(p(-1.5,.12+i*.17,.7),p(1.5,.2+i*.17,.9),i%2?c:W,.1*s);ring(p(0,.4),W,X*2.4,.5)})}],
   thunder:[
    (a,D,X,c,s)=>{const p=P(a,D,X),b=p(a.x/X*.7,.95,.5);K.lance(a,b,c,s*2);wait(.22,()=>{bolt(p(a.x/X*.7,.5),c,s*1.4);ring(p(a.x/X*.7,.5),c,X*.8)})},
    (a,D,X,c,s)=>{const p=P(a,D,X);for(let i=0;i<7;i++)wait(Math.abs(i-3)*.05,()=>{const b=p((i-3)*.42,.95,.5);K.lance({x:a.x+(i-3)*.16*s,y:a.y+.3,z:a.z},b,i%2?W:c,s*1.7);beam(a,b,c,.05*s)});wait(.3,()=>ring(p(0,.5),c,X*2))},
    (a,D,X,c,s)=>{const p=P(a,D,X),q=[];for(let i=0;i<7;i++){const g=i/7*6.283;q.push({x:p(0,.4).x+cos(g)*X*.95,y:.1,z:p(0,.4).z+sin(g)*min(D*.32,X*1.5)})}sigil(p(0,.4),c,X*.95,1.6,2);q.forEach((o,i)=>wait(i*.04,()=>pillar(o,c,s*.42,s*4.2,1.45)));for(let j=0;j<6;j++)wait(.28+j*.2,()=>{for(let i=0;i<7;i+=2){const u=q[(i+j)%7],v=q[(i+j+3)%7];K.chain({x:u.x,y:.5+j%3*s*.5,z:u.z},{x:v.x,y:.5+j%3*s*.5,z:v.z},i%4?W:c,s*.9)}})},
    (a,D,X,c,s)=>{const p=P(a,D,X),o=p(0,.42),m=get('lance',c),w=get('lance',W),b=get('col',c);sigil(o,c,X*1.1,1.4,-3);run(1.25,[m,w,b],t=>{const u=cl(t/.42)**4,y=L(s*13,s*1.7,u),q=cl((1-t)*4);[m,w].forEach((g,k)=>{g.position.set(o.x,y,o.z);g.rotation.set(1.571,0,.785);g.scale.set(s*(k?5:9),s*(k?5:9),s*3.6);g.material.opacity=q*(k?1:.85)});b.position.set(o.x,0,o.z);b.scale.set(s*1.5*u+.01,s*14,s*1.5*u+.01);b.material.opacity=.4*q});
      wait(.54,()=>{[0,1,2].forEach(i=>wait(i*.16,()=>{ring(o,i%2?W:c,X*(1.6+i*.7),.6);for(let k=0;k<7;k++){const g=k*.9+i;bolt({x:o.x+cos(g)*X*(.4+i*.3),y:.3,z:o.z+sin(g)*X*(.5+i*.5)},i%2?W:c,s*.8)}}))})}],
   dking:[
    (a,D,X,c,s)=>{const p=P(a,D,X);[-.7,0,.7].forEach((x,i)=>K.wave(a,p(x,.95,.7),i%2?'#7b2bd6':c,s*(i===1?2.6:1.7)));K.breath({x:a.x,y:a.y*.7,z:a.z},p(0,.5,.5),'#7b2bd6',s*1.3)},
    (a,D,X,c,s)=>{const p=P(a,D,X),l=[];for(let i=0;i<9;i++)l.push(get('cone',i%2?'#5a1fae':c),get('cone',i%2?c:'#1c0f2e'));const f=get('disc',c);run(1.25,[...l,f],t=>{const o=min(cl(t*8),cl((1-t)*5));l.forEach((m,i)=>{const j=i>>1,q=p((j-4)*.26,t*.95+(i%2?.02:0)),fl=1+.35*sin(t*40+i*1.9);m.position.set(q.x,0,q.z);m.rotation.set(.25,i+t*6,0);m.scale.set(s*1.15,s*(i%2?2.1:3)*fl,s*1.1);m.material.opacity=o*.92});const q=p(0,t*.95-.07);f.position.set(q.x,.05,q.z);f.scale.set(X*2.4,1,X*1.1);f.material.opacity=o*.5})},
    (a,D,X,c,s)=>{const p=P(a,D,X),o=p(0,.45),y=s*1.35,b=get('big','#0d0618'),h=get('big',c),l=[0,1,2].map(i=>get('circ',i===1?W:c)),sw=[0,1,2,3].map(i=>get('swirl',i%2?'#7b2bd6':c));
      run(1.4,[h,b,...l,...sw],t=>{const g=t<.88?out(cl(t*2.4)):cl((1-t)/.12),z=s*1.15*g;b.position.set(o.x,y,o.z);b.scale.setScalar(z);h.position.set(o.x,y,o.z);h.scale.setScalar(z*(1.18+.05*sin(t*50)));h.material.opacity=.45;l.forEach((m,i)=>{m.position.set(o.x,y,o.z);m.rotation.set(.5+i*.25,t*5,.3*i);m.scale.setScalar(z*(1.7+i*.4))});sw.forEach((m,i)=>{const e=(t*2+i/4)%1;m.position.set(o.x,.1+y*e*.7,o.z);m.rotation.y=t*18+i;m.scale.setScalar(X*2.6*(1-e)+.1);m.material.opacity=e*g})});
      for(let i=0;i<22;i++)wait(R()*.9,()=>{const g=R()*6.3,m=get('shard',i%2?c:W);run(.4,[m],t=>{const e=(1-t)*X*1.5;m.position.set(o.x+cos(g+t*2)*e,L(.3,y,t),o.z+sin(g+t*2)*e);m.scale.setScalar(s*1.6*(1-t*.6));m.lookAt(o.x,y,o.z)})});wait(1.38,()=>{ring(o,W,X*2.8,.6);ring(o,c,X*2.2,.8);hit({x:o.x,y,z:o.z},c,s*3);for(let k=0;k<8;k++)erupt({x:o.x+cos(k*.785)*X*.6,z:o.z+sin(k*.785)*X*.6},k%2?c:'#5a1fae',s*.7,s*2.4,.55)})},
    (a,D,X,c,s)=>{const p=P(a,D,X);[1,-1].forEach((g,i)=>serpent(t=>{const q=p(g*sin(t*9)*.62*cl(t*3),t*1.02);q.y=s*(1.8+.8*cos(t*9)*g);return q},i?'#ff2a3f':'#241436',i?'#ffb04a':'#a04aff',s*2.1,1.55));sigil(p(0,.02),c,X*.95,.8,4);for(let j=0;j<5;j++)wait(.2+j*.2,()=>{for(const x of[-.8,.8])erupt(p(x,.12+j*.17),j%2?'#7b2bd6':c,s*.7,s*2.4,.5)});wait(1.3,()=>{const o=p(0,.8);pillar(o,c,X*1.1,s*9,.7);ring(o,W,X*3,.7);ring(o,c,X*2.4,.9);for(let k=0;k<6;k++)K.meteor(a,p(R()*1.8-.9,.2+R()*.7),k%2?'#7b2bd6':c,s)})}],
   storm:[
    (a,D,X,c,s)=>{const p=P(a,D,X);for(let i=0;i<8;i++)wait(i*.13,()=>bolt(p(sin(i*2.4)*.85,.1+.75*((i*.618)%1)),i%3?c:W,s*1.15))},
    (a,D,X,c,s)=>{const p=P(a,D,X);for(let k=0;k<3;k++)wait(k*.25,()=>{for(let j=0;j<5;j++){const z=.06+j*.17;for(const [x,y] of[[-1,0],[0,1],[1,0]])if(x<1)K.chain(p(x,z,.5),p(x+1,z+.17,.5),j%2?W:c,s*1.1);K.chain(p(1,z,.5),p(0,z+.17,.5),c,s*.9);K.chain(p(0,z,.5),p(-1,z+.17,.5),c,s*.9)}});wait(.1,()=>sigil(p(0,.4),c,X*1.05,.9,2))},
    (a,D,X,c,s)=>{const p=P(a,D,X),o=t=>p(sin(t*4)*.3,.15+t*.45);twister(o,c,s*1.9,1.55,8);const cd=[0,1,2].map(i=>get('big',i===1?'#dfeaff':'#8fa4d8'));run(1.55,cd,t=>cd.forEach((m,i)=>{const q=o(t);m.position.set(q.x+(i-1)*s*1.5,s*6.2,q.z);m.scale.set(s*2,s*.6,s*1.4);m.material.opacity=.75*min(cl(t*5),cl((1-t)*5))}));for(let i=0;i<9;i++)wait(.25+i*.13,()=>{const q=o(.25+i*.08);bolt({x:q.x+(R()-.5)*X*1.4,y:.3,z:q.z+(R()-.5)*X},i%2?W:c,s*1.1)})},
    (a,D,X,c,s)=>{const p=P(a,D,X),l=[get('col',c),get('col',W),get('col',c),get('circ',W),get('disc',c)];sigil(p(0,.02),c,X*.8,1.6,4);run(1.5,l,t=>{const q=p(sin(t*9.4)*.72,.12+t*.7),o=min(cl(t*8),cl((1-t)*6)),f=1+.12*sin(t*70);l.forEach((m,i)=>{m.position.set(q.x,i>2?.08:0,q.z);if(i<3)m.scale.set(s*[1.5,.75,2.3][i]*f*o+.01,s*12,s*[1.5,.75,2.3][i]*f*o+.01);else m.scale.setScalar(s*(i===3?1.9:4.2)*f);m.material.opacity=o*[.6,.95,.28,1,.6][i]})});for(let i=0;i<9;i++)wait(.15+i*.14,()=>{const t=.1+i*.093,q=p(sin(t*9.4)*.72,.12+t*.7);erupt(q,i%2?c:W,s*.8,s*2,.45);bolt({x:q.x+(R()-.5)*X,y:.3,z:q.z},c,s*.7)})}],
   hero:[
    (a,D,X,c,s)=>{const p=P(a,D,X);[-.6,.6,0].forEach((x,i)=>wait(i*.12,()=>K.swords(a,p(x,.3+i*.1,.5),c,s*.95)))},
    (a,D,X,c,s)=>{const p=P(a,D,X),l=[];for(let i=0;i<4;i++)l.push(get('bar',i>1?W:c));sigil(p(0,.02),c,X*.6,.6,3);run(.95,l,t=>{const e=t*.95,q=p(0,e,s*1.5),o=min(cl(t*9),cl((1-t)*4)),k=.7+t*.6;l.forEach((m,i)=>{m.position.set(q.x,q.y,q.z+(i>1?.06:0));m.rotation.set(0,0,(i%2?1:-1)*.62);m.scale.set(X*2.3*k,s*(i>1?.18:.5),.08);m.material.opacity=o})});for(let j=0;j<5;j++)wait(.1+j*.15,()=>{ring(p(0,j*.19),j%2?W:c,X*1.1,.45);for(const x of[-.8,.8])erupt(p(x,j*.19),c,s*.4,s*1.8,.45)})},
    (a,D,X,c,s)=>{const o={x:a.x*.3,y:.1,z:a.z-D*.12},r=X*1.15;sigil(o,c,r,1.75,3);sigil({...o,x:o.x+.001},W,r*.55,1.75,-5);const l=[];for(let i=0;i<9;i++)l.push(get('blade',c),get('blade',W));run(1.7,l,t=>{const q=min(cl(t*5),cl((1-t)*5));l.forEach((m,i)=>{const j=i>>1,g=j/9*6.283+t*9;m.position.set(o.x+cos(g)*r,s*1.05,o.z+sin(g)*r);m.rotation.set(0,-g,-.35);m.scale.setScalar(s*(i%2?.85:1.6)*q+.001);m.material.opacity=q})});for(let j=0;j<7;j++)wait(.2+j*.2,()=>ring(o,j%2?W:c,r*1.5,.4))},
    (a,D,X,c,s)=>{const p=P(a,D,X),g=p(0,1);[0,1].forEach(i=>{const m=get('half',i?W:c);run(1.7,[m],t=>{m.position.set(g.x,s*4.6,g.z+i*.05);m.scale.setScalar(X*(i?.75:1)*out(cl(t*3)));m.material.opacity=(i?.75:.5)*cl((1-t)*4)})});for(let j=0;j<6;j++)wait(.12+j*.2,()=>{for(let i=-1;i<2;i++)pillar(p(i*.68+(j%2?.2:-.2),.06+j*.15),i?c:W,s*.8,s*9,.55);ring(p(0,.06+j*.15),c,X*1.3,.5)});for(let i=0;i<16;i++)wait(R(),()=>{const q=p(R()*2-1,R()*.8),m=get('star',W);run(.8,[m],t=>{m.position.set(q.x,s*3.5*(1-t),q.z);m.rotation.set(t*4,t*6,0);m.scale.setScalar(s*1.4*sin(t*3.14))})})}]};
  // 3차 궁극기의 마지막 한 방
  function finale(a,D,X,c,s){const p=P(a,D,X),o=p(0,.45);sigil(o,c,X*1.5,2,2.5);wait(1.15,()=>{pillar(o,c,X*1.7,s*12,.9);ring(o,W,X*3.4,.8);ring(o,c,X*2.6,1);for(let k=0;k<10;k++)erupt({x:o.x+cos(k*.63)*X*.8,z:o.z+sin(k*.63)*X*.9},k%2?W:c,s*.8,s*3,.7)})}
  return {finale,skill:(id,e,a,D,X,c,s)=>V[id][e](a,D,X,c,s)};
}

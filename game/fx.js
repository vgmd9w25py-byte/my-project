// 영웅별 원거리 공격 효과. play(종류, 시작점, 목표점, 색, 크기, 맞았을 때)
function makeFx(parent){
  const T=THREE,pool=[],live=[],W='#ffffff';
  // 예약한 효과도 게임 시간으로 흘러야 배속과 일시정지에서 어긋나지 않는다
  let due=[];const after=(f,ms)=>due.push({t:ms/1000,f});
  const moon=(R,w,a)=>{const s=new T.Shape(),n=14;for(let i=0;i<=n;i++){const t=(i/n-.5)*a;s[i?'lineTo':'moveTo'](Math.sin(t)*R,Math.cos(t)*R-R)}for(let i=n;i>=0;i--){const u=(i/n-.5),t=u*a,q=R-w*(1-4*u*u);s.lineTo(Math.sin(t)*q,Math.cos(t)*q-R)}return new T.ShapeGeometry(s)};
  const G={moon:moon(.6,.3,2.7).rotateX(-1.5708),arc:moon(.95,.34,2.9).translate(0,.95,0),ball:new T.IcosahedronGeometry(.16,1),ring:new T.TorusGeometry(.5,.045,5,28).rotateX(1.5708),disc:new T.CircleGeometry(.5,24).rotateX(-1.5708),dart:new T.ConeGeometry(.05,.7,6).rotateX(-1.5708),
    shard:new T.OctahedronGeometry(.1).scale(.5,.5,2),lance:new T.OctahedronGeometry(.16).scale(.55,.55,5),spike:new T.ConeGeometry(.17,.9,5).translate(0,.45,0),rock:new T.DodecahedronGeometry(.2,0),bar:new T.BoxGeometry(1,1,1),blade:new T.OctahedronGeometry(.13).scale(1,5,.35),
    star:new T.OctahedronGeometry(.3).scale(.16,1,.16),shield:new T.CylinderGeometry(.27,.27,.06,16),hammer:new T.BoxGeometry(.8,.45,.45),haft:new T.CylinderGeometry(.05,.05,1.1,6).translate(0,.7,0),fist:new T.BoxGeometry(.34,.32,.4),swirl:new T.TorusGeometry(.3,.035,4,18,4.6).rotateX(1.5708)};
  // 효과 조각은 모양별로 묶어 한 번에 그린다. 조각은 위치와 색만 가진 빈 물체이고, 매 프레임 묶음에 옮겨 적는다
  const act=new Set(),batch={},basic=()=>{const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aO;varying float vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=aO;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vO;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vO;')};m.customProgramCacheKey=()=>'fx';return m},plainM=basic(),addM=basic();addM.blending=T.AdditiveBlending;
  function room(k,n){let b=batch[k];if(b&&b.max>=n)return b;const max=Math.max(48,n*2),add=k[0]==='+';if(b){parent.remove(b.o);b.o.geometry.dispose();b.o.dispose()}
    const g=new T.BufferGeometry(),q=G[add?k.slice(1):k];g.index=q.index;g.setAttribute('position',q.attributes.position);const o=new T.InstancedMesh(g,add?addM:plainM,max),d=T.DynamicDrawUsage;o.frustumCulled=false;o.renderOrder=4;o.count=0;o.instanceMatrix.setUsage(d);o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(d);const a=new T.InstancedBufferAttribute(new Float32Array(max),1).setUsage(d);g.setAttribute('aO',a);parent.add(o);
    return batch[k]={o,a,max,n:0}}
  function flush(){const c={};for(const m of act)c[m.key]=(c[m.key]||0)+1;for(const k in c)room(k,c[k]);for(const k in batch)batch[k].n=0;
    for(const m of act){const o=m.material.opacity;if(o<=.004)continue;const b=batch[m.key],i=b.n++;m.updateMatrix();m.matrix.toArray(b.o.instanceMatrix.array,i*16);m.material.color.toArray(b.o.instanceColor.array,i*3);b.a.array[i]=Math.min(1,o)}
    for(const k in batch){const {o,a,n}=batch[k];o.count=n;o.visible=n>0;if(n)for(const [t,w] of[[o.instanceMatrix,16],[o.instanceColor,3],[a,1]]){t.updateRange.count=n*w;t.needsUpdate=true}}}
  function get(geo,col,add=true){
    let m=pool.pop();if(!m){m=new T.Object3D();m.material={color:new T.Color(),opacity:1}}
    m.key=(add&&(geo==='bar'||geo==='star')?'+':'')+geo;m.material.color.set(col);m.material.opacity=1;m.rotation.order='XYZ';m.rotation.set(0,0,0);m.scale.setScalar(1);m.visible=true;act.add(m);return m}
  const L=(a,b,t)=>a+(b-a)*t,at=(m,a,b,t,h=0)=>m.position.set(L(a.x,b.x,t),L(a.y,b.y,t)+Math.sin(t*Math.PI)*h,L(a.z,b.z,t));
  // dur 동안 step(0~1)을 부르고 끝나면 end
  function run(dur,ms,step,end){if(live.length>130){ms.forEach(free);end&&end();return}live.push({t:0,dur,ms,step,end});step(0)}
  const free=m=>{if(act.delete(m))pool.push(m)};
  function hit(p,col,s=1){
    if(s<.9){const r=get('ring',col),f=get('star',W);run(.24,[r,f],t=>{r.position.set(p.x,p.y,p.z);r.rotation.x=1.2;r.scale.setScalar(.2+t*1.5*s);r.material.opacity=1-t;f.position.set(p.x,p.y,p.z);f.rotation.set(.3,0,.78);f.scale.setScalar(Math.sin(t*3.1416)*2.2*s)});return}
    const r=get('ring',col),f=get('ball',W),d=[0,1,2,3,4,5].map(()=>get('shard',col)),st=[0,1].map(()=>get('star',W));
    run(.36,[r,f,...d,...st],t=>{const e=1-(1-t)**3;r.position.set(p.x,p.y*.5,p.z);r.scale.setScalar(.2+e*2.1*s);r.material.opacity=1-t;f.position.set(p.x,p.y,p.z);f.scale.setScalar((1-t)*2*s);f.material.opacity=1-t;
      d.forEach((m,i)=>{const a=i*1.047;m.position.set(p.x+Math.cos(a)*e*.9*s,p.y+Math.sin(a*1.7)*e*.5*s,p.z+Math.sin(a)*e*.9*s);m.lookAt(p.x,p.y,p.z);m.scale.setScalar((1-t)*1.6*s)});st.forEach((m,i)=>{m.position.set(p.x,p.y,p.z);m.rotation.set(.3,0,.78+i*1.571);m.scale.setScalar(Math.sin(t*3.1416)*2*s)})})}
  const face=(m,a,b)=>m.rotation.set(0,Math.atan2(a.x-b.x,a.z-b.z),0);
  const fly=(a,b,v)=>Math.max(.12,Math.hypot(a.x-b.x,a.z-b.z)/v);
  // 날아가는 것들의 공통 틀: 본체 + 흰 심 + 잔상
  function proj(geo,a,b,c,s,o={},end){const m=get(geo,c,!o.solid),w=get(geo,W),tr=[0,1,2].map(()=>get(geo,c)),d=fly(a,b,o.v||17);
    run(d,[m,w,...tr],t=>{[m,w,...tr].forEach((q,i)=>{const u=Math.max(0,t-(i>1?(i-1)*.055:0));at(q,a,b,u,o.arc||0);face(q,a,b);if(o.roll)q.rotation.z=o.roll;if(o.spin)q.rotation[o.axis||'x']+=u*d*o.spin;q.scale.setScalar(s*(i===1?.42:1-(i>1?i*.13:0))*(o.grow?.6+u*o.grow:1));q.material.opacity=i>1?.42-.11*(i-2):1})},()=>{hit(b,c,s*.9);end&&end()})}
  const zig=(a,b,c,w,n=7)=>{const ms=[];let p=a;for(let i=1;i<=n;i++){const t=i/n,j=i<n?.32:0,q={x:L(a.x,b.x,t)+(Math.random()-.5)*j*2,y:L(a.y,b.y,t)+(Math.random()-.5)*j,z:L(a.z,b.z,t)+(Math.random()-.5)*j*2};for(const [k,col] of[[1,c],[.4,W]]){const m=get('bar',col);m.position.set((p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2);m.lookAt(q.x,q.y,q.z);m.scale.set(w*k,w*k,Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z));ms.push(m)}p=q}return ms};
  const K={
    wave:(a,b,c,s,e)=>proj('moon',a,b,c,s*1.25,{v:15,roll:1.35,grow:.7},e),
    hwave:(a,b,c,s,e)=>proj('moon',a,b,c,s*1.6,{v:21,grow:.9},e),
    cross:(a,b,c,s,e)=>{proj('moon',a,b,c,s*1.5,{v:15,roll:.8,grow:.8},e);proj('moon',a,b,c,s*1.5,{v:15,roll:-.8,grow:.8})},
    arrow:(a,b,c,s,e)=>proj('dart',a,b,c,s*1.2,{v:24,arc:.25},e),
    quarrel:(a,b,c,s,e)=>{proj('lance',a,b,c,s*.9,{v:30},e);const r=get('ring',c);run(.25,[r],t=>{r.position.set(a.x,a.y,a.z);r.rotation.x=1.571;r.scale.setScalar(.3+t);r.material.opacity=1-t})},
    orb:(a,b,c,s,e)=>proj('ball',a,b,c,s*1.4,{v:13,arc:.35},e),
    shield:(a,b,c,s,e)=>proj('shield',a,b,c,s*1.2,{v:15,spin:16,axis:'y'},e),
    axe:(a,b,c,s,e)=>proj('moon',a,b,c,s*.95,{v:13,arc:.7,spin:-20},e),
    scythe:(a,b,c,s,e)=>proj('moon',a,b,c,s*1.5,{v:11,spin:22,axis:'y'},e),
    fist:(a,b,c,s,e)=>{proj('fist',a,b,c,s*1.3,{v:16},e);proj('ball',a,b,c,s*1.6,{v:15})},
    lance:(a,b,c,s,e)=>proj('lance',a,b,c,s*1.15,{v:25,arc:.12},e),
    knives:(a,b,c,s,e)=>[-1,0,1].forEach(i=>proj('shard',a,{x:b.x+i*.45,y:b.y,z:b.z},c,s*1.5,{v:21,spin:24},i?null:e)),
    spikes(a,b,c,s,e){const n=7;for(let i=0;i<n;i++){const t=(i+1)/n,m=get('spike',i%2?'#8a6a48':'#a88a62',false),r=get('rock',c);run(.75,[m,r],p=>{const q=Math.max(0,Math.min(1,p*5-t*2.4)),o=p>.8?(1-p)*5:1;m.position.set(L(a.x,b.x,t)+(i%2?.16:-.16),0,L(a.z,b.z,t));m.rotation.set(0,i*2,(i%2?-.2:.2));m.scale.set(s*(.7+t*.6),q*o*s*(.7+t*.7)+.001,s*(.7+t*.6));r.position.set(m.position.x,q*.9*s,m.position.z);r.scale.setScalar(o*q*(1-q)*3+.001);r.material.opacity=.8})}after(()=>{hit(b,c,s*1.2);e&&e()},380)},
    quake(a,b,c,s,e){[0,1].forEach(i=>{const r=get('ring',i?c:'#d8c39a');run(.6+i*.15,[r],t=>{r.position.set(a.x,.08,a.z);r.scale.setScalar(.4+(1-(1-t)**2)*7*s);r.material.opacity=1-t})});K.spikes(a,b,c,s*1.25,e)},
    meteor(a,b,c,s,e){const f={x:b.x+1.6,y:5.5,z:b.z+2.4},m=get('rock','#5b2f20',false),g=get('ball',c),tr=[0,1,2,3].map(()=>get('ball',c)),k=get('disc',c);run(.45,[m,g,...tr,k],t=>{const u=t*t;at(m,f,b,u);m.rotation.set(t*9,t*7,0);m.scale.setScalar(s*2);at(g,f,b,u);g.scale.setScalar(s*3.1);g.material.opacity=.75;tr.forEach((q,i)=>{at(q,f,b,Math.max(0,u-.09*(i+1)));q.scale.setScalar(s*(2.6-i*.5));q.material.opacity=.5-.1*i});k.position.set(b.x,.05,b.z);k.scale.setScalar(s*2.4*t);k.material.opacity=.45},()=>{hit(b,c,s*2);e&&e()})},
    chain(a,b,c,s,e){const ms=[...zig(a,b,c,.09*s),...zig(a,b,c,.05*s)];run(.24,ms,t=>ms.forEach((m,i)=>m.material.opacity=(1-t)*(Math.random()>.25?1:.3)));hit(b,c,s);e&&e()},
    sky(a,b,c,s,e){const ms=zig({x:b.x+.5,y:8,z:b.z+.4},{x:b.x,y:0,z:b.z},c,.15*s,9),k=get('disc',c);ms.push(k);run(.32,ms,t=>{ms.forEach(m=>m.material.opacity=(1-t)*(Math.random()>.2?1:.35));k.position.set(b.x,.05,b.z);k.scale.setScalar(s*3*(.5+t));k.material.opacity=.6*(1-t)});hit(b,c,s*1.3);e&&e()},
    skies(a,b,c,s,e){[0,1,2].forEach(i=>after(()=>K.sky(a,{x:b.x+[0,-1.2,1.1][i],y:b.y,z:b.z+[0,-.8,-1.6][i]},c,s*(i?.8:1.2),i?null:e),i*110))},
    spear(a,b,c,s,e){proj('lance',a,b,c,s*1.4,{v:26},()=>K.sky(a,b,c,s,e))},
    tornado(a,b,c,s,e){const ms=[0,1,2,3,4].map(i=>get('swirl',i%2?W:c));K.hwave(a,b,c,s*.8);run(fly(a,b,9)+.25,ms,t=>ms.forEach((m,i)=>{const u=Math.min(1,t*1.15);m.position.set(L(a.x,b.x,u),.15+i*.32*s,L(a.z,b.z,u));m.rotation.y=-t*26-i;m.scale.setScalar(s*(.6+i*.34));m.material.opacity=t>.8?(1-t)*5:.85}),()=>{hit(b,c,s);e&&e()})},
    hammer(a,b,c,s,e){const m=get('hammer',c),w=get('haft',W),k=get('disc',c);run(.42,[m,w,k],t=>{const u=t**3,y=4.6*(1-u)+.25;for(const q of[m,w]){q.position.set(b.x,y,b.z);q.scale.setScalar(s*1.35)}k.position.set(b.x,.05,b.z);k.scale.setScalar(s*2.8*t);k.material.opacity=.4},()=>{hit(b,c,s*1.7);e&&e()})},
    swords(a,b,c,s,e){for(let i=0;i<7;i++){const x=b.x+Math.cos(i*2.4)*(.25+i*.13),z=b.z+Math.sin(i*2.4)*(.25+i*.13),m=get('blade',c),w=get('blade',W);run(.42+i*.06,[m,w],t=>{const u=Math.max(0,Math.min(1,(t-.35)*2.6));for(const q of[m,w]){q.position.set(x,L(3.6,.6,u*u),z);q.scale.setScalar(s*(q===w?.6:1.15)*Math.min(1,t*4))}m.material.opacity=t>.85?(1-t)*6:1},()=>{if(!i){hit(b,c,s*1.7);e&&e()}else if(i%3===0)hit({x,y:.4,z},c,s*.6)})}},
    breath(a,b,c,s,e){for(let i=0;i<16;i++)after(()=>{const m=get('ball',i%3?c:'#ffe27a'),j=(Math.random()-.5)*1.3,h=Math.random()*.5;run(.42,[m],t=>{m.position.set(L(a.x,b.x+j,t),L(a.y,b.y+h,t),L(a.z,b.z,t));m.rotation.set(t*6,i,0);m.scale.setScalar(s*(.7+t*3.4));m.material.opacity=t<.6?.85:(1-t)*2.1})},i*26);after(()=>{hit(b,c,s*1.5);e&&e()},400)},
    doom(a,b,c,s,e){K.wave(a,b,c,s*1.7,e);K.breath({x:a.x,y:a.y*.7,z:a.z},b,'#7b2bd6',s*.9)},
    swing(a,b,c,s){const m=get('arc',c),w=get('arc',W);run(.22,[m,w],t=>{for(const q of[m,w]){q.position.set(a.x,.75,a.z);q.rotation.order='YXZ';q.rotation.set(0,Math.atan2(a.x-b.x,a.z-b.z)+1.571,.3+t*1.3);q.scale.setScalar(s*(q===w?.86:1)*(.9+t*.15));q.material.opacity=(1-t)*(q===w?.6:.85)}})},
    // 전설, 신화 전용: 몸을 돌려 길 전체를 휩쓰는 검기, 땅을 훑는 충격파, 돌진 잔상
    sweep(a,b,c,s){const l=[get('moon',c),get('moon',W),get('moon',c)],y=Math.atan2(a.x-b.x,a.z-b.z);run(.34,l,t=>{const e=1-(1-t)**2;l.forEach((q,i)=>{const w=y+2.1-e*4.2-i*.28;q.position.set(a.x-Math.sin(w)*s*.55,.7+i*.12,a.z-Math.cos(w)*s*.55);q.rotation.set(0,w,0);q.scale.set(s*(i===1?1.15:1.45)*(.7+e*.5),1,s*(i===1?.55:.95)*(.7+e*.5));q.material.opacity=(1-t**2)*(i>1?.4:.95)})})},
    nova(a,b,c,s){const l=[get('ring',c),get('ring',W),get('disc',c)];run(.55,l,t=>{const e=1-(1-t)**3;l.forEach((q,i)=>{q.position.set(a.x,.08+i*.02,a.z);q.scale.setScalar(.3+e*s*(i===1?3.2:4));q.material.opacity=(1-t)*(i>1?.14:1)})})},
    dash(a,b,c,s){const l=[0,1,2,3].map(i=>get('bar',i%2?W:c)),n=Math.hypot(a.x-b.x,a.z-b.z);run(.3,l,t=>l.forEach((q,i)=>{q.position.set((a.x+b.x)/2+(i-1.5)*.24*s,.35+(i%3)*.4*s,(a.z+b.z)/2);q.rotation.set(0,Math.atan2(a.x-b.x,a.z-b.z),0);q.scale.set(.05*s,.05*s,n*(1-t));q.material.opacity=(1-t)*.9}))},
    charge(a,b,c,s){const r=get('ring',c),g=get('ball',c);run(.4,[r,g],t=>{r.position.set(a.x,.06,a.z);r.rotation.y=t*4;r.scale.setScalar(s*(1.9-t*1.1));r.material.opacity=t;g.position.set(a.x,a.y+.6,a.z);g.scale.setScalar(t*1.5*s);g.material.opacity=t*.7})}
  };
  // 궁극기: 화면 전체를 덮는다. D 깊이, X 좌우 폭
  let SK;
  function ult(id,a,D,X,c,s){
    const at2=(x,t)=>({x:a.x*.3+x*X,y:.4,z:a.z-.8-t*D}),rnd=()=>at2(Math.random()*2-1,Math.random()),wait=(ms,f)=>after(f,ms),ring=(p,col,R,d)=>{const r=get('ring',col),k=get('disc',col);run(d,[r,k],t=>{const e=1-(1-t)**3;r.position.set(p.x,.1,p.z);r.scale.set(.4+e*R,3,.4+e*R);r.material.opacity=1-t;k.position.set(p.x,.04,p.z);k.scale.setScalar(.4+e*R*.9);k.material.opacity=.35*(1-t)})};
    const mid=at2(0,.45);ring({x:a.x,z:a.z},c,D*1.1,.9);wait(120,()=>ring({x:a.x,z:a.z},W,D*1.3,.9));
    if(id==='dragon'){for(let i=0;i<11;i++)wait(i*70,()=>K.meteor(a,rnd(),c,s*1.1));wait(620,()=>K.meteor(a,mid,'#ffd23c',s*3,()=>ring(mid,'#ff8a2a',D,.8)))}
    if(id==='golem'){for(let j=0;j<6;j++)wait(j*110,()=>{for(let i=-1;i<2;i++)K.spikes(at2(i*.8,j/6-.1),at2(i*.8,j/6+.14),c,s*1.5);ring(at2(0,j/6),'#d8c39a',X*1.6,.5)})}
    if(id==='shadow'){for(let i=0;i<14;i++)wait(i*55,()=>{const p=rnd(),m=get('moon',c),w=get('moon',W),r=Math.random()*6;run(.3,[m,w],t=>[m,w].forEach((q,k)=>{q.position.set(p.x,.9,p.z);q.rotation.set(.9,r+t*1.5,0);q.scale.setScalar(s*(k?1.7:2.4)*(.5+t));q.material.opacity=1-t}))});wait(800,()=>{const m=get('disc','#f4ecff');run(.7,[m],t=>{m.position.set(mid.x,3.2,mid.z-2);m.rotation.x=1.2;m.scale.setScalar(X*1.4*Math.min(1,t*5));m.material.opacity=t>.6?(1-t)*2:.8});K.cross(a,at2(0,1),c,s*2.6)})}
    if(id==='thunder'){for(let i=0;i<12;i++)wait(i*70,()=>{const p=rnd();K.swords(a,p,c,s*.8);K.sky(a,p,c,s*1.2)})}
    if(id==='orc'){SK.skill('orc',0,a,14,3.6,c,s*.8);wait(500,()=>SK.skill('orc',e>1?3:1,a,18,4,c,s*.62));for(let i=0;i<6;i++)wait(300+i*110,()=>K.quake(a,rnd(),i%2?W:c,s*1.3))}
    if(id==='dking'){for(let j=0;j<3;j++)wait(j*230,()=>{for(let i=-2;i<3;i++)K.wave(a,at2(i*.5,1),j%2?'#7b2bd6':c,s*1.9)});for(let i=0;i<6;i++)wait(300+i*80,()=>K.meteor(a,rnd(),i%2?'#7b2bd6':c,s*1.2))}
    if(id==='storm'){for(let i=0;i<20;i++)wait(i*45,()=>K.sky(a,rnd(),i%3?c:W,s*(1+Math.random())));wait(500,()=>K.tornado(a,mid,c,s*1.8))}
    if(id==='hero'){const m=get('blade',c),w=get('blade',W);run(1.05,[m,w],t=>{const u=Math.max(0,Math.min(1,(t-.35)*3));[m,w].forEach((q,k)=>{q.position.set(mid.x,L(9,3.2,u*u*u),mid.z);q.scale.setScalar(s*(k?3.2:5)*Math.min(1,t*4));q.material.opacity=t>.85?(1-t)*6:.95})});wait(660,()=>{ring(mid,c,D*1.2,.7);hit(mid,c,s*3)});for(let i=0;i<6;i++)wait(500+i*80,()=>K.swords(a,rnd(),c,s*.9))}
  }
  const X=SK=makeSkills({T,G,K,get,run,hit,L,W,after});
  return {ult(id,a,D,x,c,s,e){ult(id,a,D,x,c,s);if(e>2)X.finale(a,D,x,c,s)},skill:X.skill,beat:X.beat,impact:X.impact,zone:X.zone,play:(k,a,b,c,s=1,e)=>K[k](a,b,c||'#fff2b0',s,e),
    update(dt){if(due.length){const q=due;due=[];for(const o of q)(o.t-=dt)<=0?o.f():due.push(o)}for(let i=live.length-1;i>=0;i--){const f=live[i];f.t+=dt;const p=Math.min(1,f.t/f.dur);f.step(p);if(p>=1){live.splice(i,1);f.ms.forEach(free);f.end&&f.end()}}flush()},
    clear(){due=[];for(const f of live)f.ms.forEach(free);live.length=0;flush()}};
}

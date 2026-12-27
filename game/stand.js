// 전시대: 영웅 한 명을 받침대에 세우고 공격, 스킬을 되풀이해 보여 준다. 영웅 화면과 시안 페이지가 함께 쓴다
function makeStand(ren,mat,ink){
  const T=THREE,sc=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,30),sun=new T.DirectionalLight(0xfff2d8,.6),back=new T.DirectionalLight(0x9fc4ff,.35),FAR=2.9;
  sun.position.set(-3,5,-5);back.position.set(3,2,5);sc.add(new T.HemisphereLight(0xffffff,0x8f9cc0,.72),sun,back);
  const stage=new T.Group(),fx=makeFx(stage),dummy=new T.Group(),base=new T.Group(),rigs={};sc.add(stage);stage.add(dummy,base);
  const solid=(p,g)=>g.add(new T.Mesh(merge(p),mat),new T.Mesh(merge(p,.013),ink));
  solid([[cy(.04,.05,.6,8),'#6b4526',0,.3,0],[rb(.42,.5,.26,.1),'#d9b36a',0,.72,0],[eg(.19,.2,.18),'#e6c47e',0,1.14,0],[cy(.035,.035,.9,8),'#6b4526',0,.82,0,0,1.571],[tor(.12,.02),'#c23a2e',0,.72,.14,0,0,1],[eg(.05,.05,.02,8),'#c23a2e',0,.72,.14,0,0,1],[cy(.24,.28,.06,12),'#5a3a24',0,.03,0]],dummy);dummy.position.z=-FAR;
  const ped=RAR.map(r=>{const g=new T.Group(),c=dark(r.c,.45);solid([[la([[0,-.16],[.72,-.16],[.76,-.12],[.7,-.08],[.64,-.03],[.62,0],[0,0]],1,1,28),'!'+c,0,0,0],[tor(.69,.022).rotateX(1.571),'!'+r.c,0,-.085,0,0,0,1],[tor(.5,.012).rotateX(1.571),r.c,0,.004,0,0,0,1]],g);g.visible=false;base.add(g);return g});
  let h=null,clip='idle',t0=0,fired=-1,shake=0,prev=0,plain=0;
  const sound0=(k,u)=>{u?sound.play('u_'+k):sound.hero(h,clip==='skill')};
  // 연계 미리보기: 동작 → 마무리 → 지속을 되풀이한다
  let off=null,cbN=-1,cbI=-1,cbH=-1,last=null;
  function chain(t){const id=h.base||h.id,e=h.evo||0,l=combo(id,e),zn=ZONE[id][e],m=MATTER[id],tail=.7+(zn?Math.min(zn[2],3.4)*.62:.3),len=l.reduce((a,b)=>a+b.s,0)+tail,n=Math.floor(t/len);let u=t-n*len,i=0;if(n!==cbN){cbN=n;cbI=cbH=-1;last={x:0,y:0,z:0}}
    const at=b=>({x:b.fin?0:(b.x??Math.sin(b.i*2)*.3)*.8,y:b.y*.34,z:b.fin?0:-Math.min(FAR-.75,b.d*.24)}),z=.62*(h.size||1)**.5;
    while(i<l.length&&u>=l[i].s){u-=l[i].s;i++}const b=l[i];if(!b){off=null;return [-1,'skill']}
    if(cbI!==i){if(cbI>=0)last=at(l[i-1]);cbI=i;sound.play(b.p==='iai'?'dash':b.y?'leap':'whoosh',1+.05*i)}
    const g=at(b),p=u/b.s,q=1-(1-Math.min(1,p/b.h))**3,ar=b.p==='cut'||b.fin?0:.12;off={x:last.x+(g.x-last.x)*q,y:last.y+(g.y-last.y)*q+Math.sin(q*3.14)*ar,z:last.z+(g.z-last.z)*q};
    if(p>=b.h&&cbH!==i){cbH=i;const a={x:g.x+.05,y:.7,z:g.z-.1},d={x:0,y:.75,z:-FAR};if(b.fin){shake=1.4;sound.hero(h,true);sound.play('f_'+m,1-.05*e);a.z=-.55;fx.skill(id,e,a,FAR*1.25,1,h.fx,z*.58);fx.impact(d,m,h.fx,.75);if(zn){const w=Math.min(zn[2],3.4)*.62+.2;fx.zone(zn[1],()=>zn[3].follow?{x:0,z:-.1}:{x:0,z:-FAR+.2},zn[3].follow?1.05:.95,3,h.fx,z*.62,w);sound.play('z_'+m,1,w)}}
      else{fx.beat(b.p,last,a,h.fx,z,i%2?1:-1);if(b.w){shake=.55;sound.play('i_'+m,1+.055*i);fx.impact({x:(i%3-1)*.15,y:.65+(i%2)*.3,z:-FAR+.15},m,h.fx,.5);if(b.a==='far')fx.play(i%2?'chain':'sky',{x:g.x,y:1,z:g.z},d,h.fx,.7)}}}
    return [Math.min(.999,p),b.p]}
  const S={fx,fighting:()=>clip!=='idle'&&clip!=='run',
    show(hero,c){h=hero;clip=c;t0=performance.now();fired=-1;shake=0;off=null;cbN=-1;fx.clear()},
    snap(hero,cv,w,ry,t){plain=1;S.draw(hero,cv,w,w,ry,t,'idle',-1,'skill',false);plain=0},
    draw(H,cv,w,ht,ry,t,c,atk,name,main){
      const b=rigs[H.id]=rigs[H.id]||rig(H,mat,ink),asp=w/ht,show=main&&S.fighting(),z=H.size||1;stage.add(b.root);b.root.scale.setScalar(z);const o=main&&off;b.root.position.set(o?o.x:0,o?o.y:0,o?o.z:0);pose(b,H,c,t,atk,name);
      dummy.visible=show;ped.forEach((p,i)=>{p.visible=main&&i===H.r;p.scale.setScalar(z)});const hid=[];if(!main)for(const m of stage.children)if(m.isMesh&&m.visible){m.visible=false;hid.push(m)}
      stage.rotation.y=ry;stage.position.set(show?Math.sin(ry)*FAR*.5:0,0,show?Math.cos(ry)*FAR*.5:0);
      cam.aspect=asp;const d=main?(show?Math.max(6.4,9.2/asp):4.5*Math.max(1,1/asp)*(z>1?1.12:1)):H.r<3?3.7:(H.wings||H.head==='storm'?4.75:4.35)*z**.6*(H.wk?1+(H.wk-1)*.3:1);cam.position.set(0,main?1.4:1.15,-d);cam.lookAt(0,main?.74+(z-1)*.6:.72+(z-1)*.5,0);cam.updateProjectionMatrix();
      if(ren.domElement.width!==w||ren.domElement.height!==ht){ren.setPixelRatio(1);ren.setSize(w,ht,false)}
      ren.setClearColor(0,0);ren.render(sc,cam);stage.remove(b.root);hid.forEach(m=>m.visible=true);
      const q=cv.getContext('2d');if(cv.width!==w||cv.height!==ht){cv.width=w;cv.height=ht}q.clearRect(0,0,w,ht);q.drawImage(ren.domElement,0,0);
      // 작은 그림에서 날개나 뿔이 칸을 넘으면 네모로 잘리지 않고 스르르 사라지게 한다
      if(plain){q.globalCompositeOperation='destination-in';for(const v of[0,1]){const g=q.createLinearGradient(0,0,v?0:w,v?ht:0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.09,'#000');g.addColorStop(v?1:.91,'#000');if(!v)g.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=g;q.fillRect(0,0,w,ht)}q.globalCompositeOperation='source-over'}},
    // 매 프레임: 모션이 타격 시점에 닿으면 효과를 쏜다
    tick(cv,w,ht,ry,now){
      const dt=Math.min(.05,(now-prev)/1000||0),t=(now-t0)/1000;prev=now;let atk=-1,name='skill';
      const cb=clip==='skill'&&COMBO[h.base||h.id];if(!cb)off=null;
      if(cb)[atk,name]=chain(t);else if(S.fighting()){const big=clip!=='atk',gap=big?1:.25,cs=big?[clipOf(h,clip),clipOf(h,clip)]:[clipOf(h,'b0'),clipOf(h,'b1')],len=cs[0].dur+cs[1].dur+gap*2,n=Math.floor(t/len);let u=t-n*len,i=0;if(u>cs[0].dur+gap){u-=cs[0].dur+gap;i=1}
        name=big?clip:'b'+i;const c=cs[i],p=u/c.dur,id=n*2+i,z=h.size||1;
        if(p>=c.hit&&fired!==id){fired=id;const a={x:.1,y:.8*z,z:-.55},b={x:0,y:.7,z:-FAR};if(clip==='ult'){shake=1.4;sound0(h.base||h.id,1);fx.ult(h.base||h.id,a,FAR*1.25,1.1,h.fx,.62,h.evo)}else{sound0(h.a[big?1:0]);if(!h.far)fx.play('swing',{x:0,y:.8,z:-.1},b,h.fx,z);fx.play(h.a[big?1:0],a,b,h.fx,(big?1.15:.7)*z**.5,()=>shake=big?1:.5)}}
        if(p<1)atk=p}
      fx.update(dt);shake=Math.max(0,shake-dt*3);dummy.rotation.x=-shake*.35;dummy.position.x=Math.sin(shake*40)*shake*.05;
      S.draw(h,cv,w,ht,ry,t,clip==='run'?'run':'idle',atk,name,true)}};
  return S;
}

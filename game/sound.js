// 소리: 파일 없이 WebAudio로 바로 만든다. 첫 터치 뒤부터 난다
const sound=(()=>{
  let ac,out,mus,noise,off=()=>false,timer=0,beat=0,next=0,mood='menu',tagEl,tagOK=false,master,altEl,altOn=false,wantAlt=false,tries=0;const last={};
  // 아이폰은 무음 스위치가 켜져 있으면 웹 소리를 끈다. 재생용 소리로 등록하면 난다
  function unlock(){
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
    try{
      // 여러 번 눌러도 켜지지 않는 소리 장치는 버리고 새로 만든다
      if(ac&&ac.state!=='running'&&++tries>4){ac.close().catch(()=>{});clearInterval(timer);ac=null;altOn=false;tries=0;next=0;for(const k in last)delete last[k]}
      if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();
        const c=ac.createDynamicsCompressor();out=ac.createGain();out.gain.value=2.6;c.threshold.value=-16;c.ratio.value=9;c.attack.value=.002;c.release.value=.12;const o2=master=ac.createGain();o2.gain.value=1.25;out.connect(c).connect(o2).connect(ac.destination);mus=ac.createGain();mus.gain.value=.42;mus.connect(out);
        noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
        timer=setInterval(music,60)}
      if(ac.state!=='running')ac.resume().catch(()=>{});
      // 재생용 소리로 등록한다. 터치가 인정되지 않아 거절되면 다음 터치에 다시 한다
      if(!tagOK&&/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent)&&'ontouchend' in document){tagEl=tagEl||Object.assign(new Audio(silence()),{loop:true});tagEl.setAttribute('playsinline','');tagEl.play().then(()=>tagOK=true,()=>{})}else tagOK=true;
      if(wantAlt&&!altOn)alt(true);
    }catch{}
  }
  // 다른 방식: 소리를 영상처럼 재생기로 내보낸다. 무음 스위치나 앱이 막는 기기에서 쓴다
  function alt(v){wantAlt=v;if(!ac)return;
    if(!v){if(altOn){altEl.pause();master.disconnect();master.connect(ac.destination);altOn=false}return}
    try{const d=ac.createMediaStreamDestination();altEl=new Audio();altEl.setAttribute('playsinline','');altEl.srcObject=d.stream;master.connect(d);altEl.play().then(()=>{master.disconnect(ac.destination);altOn=true},()=>master.disconnect(d))}catch{}}
  // 실제로 신호가 나가는지 잰다
  async function probe(){if(!ac||ac.state!=='running')return 0;const a=ac.createAnalyser(),d=new Float32Array(1024);master.connect(a);let m=0;for(let i=0;i<14;i++){await new Promise(r=>setTimeout(r,30));a.getFloatTimeDomainData(d);for(const v of d)m=Math.max(m,Math.abs(v))}master.disconnect(a);return m}
  function silence(){const n=4000,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);return 'data:audio/wav;base64,'+btoa(String.fromCharCode(...b))}
  for(const e of['pointerup','touchend','click','keydown'])addEventListener(e,()=>{if(!ac||ac.state!=='running'||!tagOK||wantAlt&&!altOn)unlock()},{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend().catch(()=>{}):ac.resume().catch(()=>{})});
  const on=()=>ac&&ac.state==='running'&&!off();
  const gate=(id,gap)=>{if(!on()||ac.currentTime-(last[id]||-9)<gap)return false;last[id]=ac.currentTime;return true};
  let P=1; // 음 높이 배율: 같은 소리도 영웅마다 다르게 들린다
  function env(g,t,len,vol){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len)}
  function tone(f,f2,len,vol,type='square',at=0,dst=out){const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;f*=P;f2*=P;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+len);env(g,t,len,vol);o.connect(g).connect(dst);o.start(t);o.stop(t+len+.02)}
  function hiss(f,f2,q,len,vol,type='bandpass',at=0,dst=out){const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;b.type=type;b.Q.value=q;f=Math.min(16000,f*P);f2=Math.min(16000,f2*P);b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+len);env(g,t,len,vol);s.connect(b).connect(g).connect(dst);s.start(t,Math.random()*.8);s.stop(t+len+.02)}
  const S={
    shot:[.07,()=>{const k=.9+Math.random()*.25;hiss(3400*k,1500,2.5,.07,.09);tone(420*k,250,.06,.07,'triangle')}],
    kill:[.05,()=>{tone(300,80,.09,.11,'triangle');hiss(900,300,1,.05,.07)}],
    grow:[.07,()=>tone(900+Math.random()*300,1500,.05,.045,'sine')],
    good:[.05,()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,.16,.13,'triangle',i*.055))],
    bad:[.1,()=>{tone(300,90,.32,.16,'sawtooth');tone(212,70,.32,.1,'square')}],
    boom:[.1,()=>{hiss(900,60,.4,.6,.5,'lowpass');tone(120,30,.5,.4,'sine')}],
    wall:[.09,()=>{hiss(700,150,.8,.12,.25);tone(150,60,.12,.18)}],
    slash:[.05,()=>{hiss(1200,5200,1.6,.13,.24);tone(1900,900,.05,.03,'triangle')}],
    heavy:[.06,()=>{hiss(500,2600,1.1,.2,.34);tone(170,60,.18,.16,'sine',.05)}],
    arrow:[.05,()=>{hiss(3800,1500,3,.12,.2);tone(760,240,.08,.12,'triangle')}],
    bow:[.05,()=>{tone(330,190,.12,.2,'triangle');hiss(2600,6500,2,.16,.2,'bandpass',.03)}],
    knife:[.05,()=>{for(let i=0;i<3;i++){hiss(5200,2600,4,.06,.2,'bandpass',i*.045);tone(2300,1500,.05,.05,'triangle',i*.045)}}],
    thrust:[.05,()=>{hiss(900,5200,2,.13,.3);tone(380,1500,.12,.12,'sawtooth');tone(2100,1700,.18,.06,'triangle',.08)}],
    clang:[.06,()=>{[620,930,1490,2210].forEach((f,i)=>tone(f,f*.985,.3-.04*i,.11,'triangle'));hiss(3000,900,1,.07,.3);tone(240,90,.12,.2,'square')}],
    axe:[.06,()=>{hiss(700,3200,1.2,.17,.36);tone(260,85,.2,.26,'sawtooth',.04)}],
    scythe:[.05,()=>{hiss(2400,7200,3,.22,.26);tone(1250,420,.24,.1,'sawtooth');tone(1880,630,.24,.05,'triangle')}],
    magic:[.05,()=>{tone(620,1250,.16,.15,'sine');tone(930,1900,.18,.1,'triangle',.03);tone(1860,2500,.12,.05,'sine',.08)}],
    zap:[.05,()=>{for(let i=0;i<4;i++)tone(900+Math.random()*1800,300,.05,.13,'sawtooth',i*.035);hiss(6500,2500,.8,.16,.24)}],
    bolt:[.06,()=>{hiss(5200,700,.7,.26,.42);tone(1500,120,.18,.18,'sawtooth');tone(210,60,.35,.26,'square',.03)}],
    fire:[.08,()=>{hiss(420,2100,.5,.5,.42);tone(230,90,.4,.24,'sawtooth');hiss(1200,300,.6,.35,.3,'lowpass',.18)}],
    flame:[.08,()=>{hiss(600,2600,.4,.75,.4);tone(180,320,.6,.16,'sawtooth');for(let i=0;i<5;i++)hiss(3000,1500,5,.05,.18,'bandpass',i*.1)}],
    dark:[.08,()=>{tone(420,105,.55,.24,'sawtooth');tone(444,111,.55,.16,'square');hiss(3000,300,.7,.5,.34)}],
    wind:[.08,()=>{hiss(500,2400,2.5,.4,.34);hiss(1800,500,2.5,.4,.26,'bandpass',.2)}],
    rock:[.08,()=>{hiss(900,160,.6,.35,.5,'lowpass');tone(260,60,.28,.36,'triangle');for(let i=0;i<4;i++)hiss(1300,500,2,.06,.2,'bandpass',.06+i*.06)}],
    punch:[.05,()=>{hiss(1800,300,.8,.08,.34);tone(330,85,.11,.34,'triangle')}],
    holy:[.1,()=>{[784,988,1175,1568].forEach((f,i)=>tone(f,f*1.003,.45,.13,'sine',i*.05));hiss(6000,3000,2,.3,.1)}],
    bite:[.13,()=>{hiss(1500,500,2,.08,.26);tone(300,140,.1,.16,'square')}],
    heal:[.1,()=>[523,784,1047].forEach((f,i)=>tone(f,f*1.01,.35,.13,'sine',i*.09))],
    charge:[.2,()=>{tone(160,900,1.05,.16,'sawtooth');hiss(400,6000,2,1.05,.2);for(let i=0;i<9;i++)tone(500+i*70,560+i*70,.07,.11,'square',i*.11)}],
    fail:[.2,()=>{[440,392,330,220].forEach((f,i)=>tone(f,f*.94,.3,.17,'triangle',i*.15));hiss(2600,300,.8,.5,.34)}],
    rain:[.3,()=>{hiss(900,5200,1.5,.5,.4);tone(260,520,.3,.12,'triangle');for(let i=0;i<16;i++){const t=.5+i*.07;hiss(5200-Math.random()*2500,1300,3,.09,.22,'bandpass',t);tone(260+Math.random()*120,110,.07,.14,'triangle',t+.05)}}],
    test:[.2,()=>[659,880,1319].forEach((f,i)=>tone(f,f,.22,.24,'triangle',i*.1))],
    // 궁극기: 영웅마다 시작, 폭발, 여운이 다르다
    u_dragon:[.3,()=>{tone(140,60,.6,.3,'sawtooth');hiss(300,2600,.5,.9,.45);for(let i=0;i<7;i++)hiss(1600,200,.6,.25,.4,'lowpass',.2+i*.09);tone(330,50,1,.45,'sawtooth',.85);hiss(2400,120,.4,1.2,.7,'lowpass',.85)}],
    u_golem:[.3,()=>{for(let i=0;i<6;i++){hiss(1100,150,.6,.28,.55,'lowpass',i*.12);tone(240-i*18,50,.26,.38,'triangle',i*.12)}hiss(1800,90,.4,1,.6,'lowpass',.75)}],
    u_shadow:[.3,()=>{for(let i=0;i<12;i++){hiss(2600,7600,3,.12,.3,'bandpass',i*.06);tone(1500-i*40,500,.1,.08,'sawtooth',i*.06)}tone(880,110,.9,.26,'sawtooth',.82);hiss(6000,500,1,.8,.5,'bandpass',.82)}],
    u_thunder:[.3,()=>{tone(200,1600,.3,.22,'sawtooth');for(let i=0;i<8;i++){hiss(6000,600,.7,.18,.42,'bandpass',.15+i*.1);tone(1700,150,.14,.16,'square',.15+i*.1)}tone(250,55,.9,.36,'square',.95)}],
    u_dking:[.3,()=>{tone(90,360,.45,.3,'sawtooth');tone(95,380,.45,.3,'square');for(let i=0;i<3;i++){hiss(700,5000,.6,.35,.5,'bandpass',.2+i*.23);tone(520,70,.45,.34,'sawtooth',.25+i*.23)}hiss(2600,100,.4,1.2,.7,'lowpass',.95)}],
    u_storm:[.3,()=>{for(let i=0;i<14;i++)hiss(7000-Math.random()*3000,500,.7,.2,.4,'bandpass',i*.07+Math.random()*.04);for(let i=0;i<7;i++)tone(1400+Math.random()*900,160,.14,.17,'sawtooth',i*.13);tone(270,55,1.2,.38,'sawtooth',.6)}],
    u_hero:[.3,()=>{[392,523,659,784,1047,1319].forEach((f,i)=>tone(f,f,1.3-.1*i,.15,'triangle',i*.07));hiss(900,8000,1,.65,.3);tone(300,50,.9,.42,'square',.68);hiss(3000,150,.4,1.1,.65,'lowpass',.68)}],
    ult:[.2,()=>{tone(110,440,.45,.2,'sawtooth');hiss(300,6000,.8,.5,.24);[392,523,784].forEach((f,i)=>tone(f,f,.3,.1,'square',.4+i*.04))}],
    evo:[.2,()=>{tone(130,1040,.9,.2,'sawtooth');[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,f,.5,.12,'triangle',.8+i*.08));hiss(400,8000,.6,1.1,.2)}],
    tap:[.03,()=>tone(700,980,.05,.07,'triangle')],
    card:[.03,()=>{tone(500,900,.09,.09,'triangle');hiss(3000,5000,2,.05,.06)}]
  };
  // 배경음: 네 마디를 되풀이한다. 전투와 보스에서는 북과 속도가 붙는다
  const CH=[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]],hz=n=>440*2**((n-69)/12);
  function music(){
    if(!on()){next=0;return}if(!next||next<ac.currentTime-.3)next=ac.currentTime+.05;
    const sp=mood==='boss'?.135:mood==='run'?.15:.21;
    while(next<ac.currentTime+.16){const at=next-ac.currentTime,c=CH[Math.floor(beat/16)%4],i=beat%16,fight=mood!=='menu';
      if(i%2===0||fight)tone(hz(c[[0,2,1,3,2,1,3,2][i%8]]+12),hz(c[[0,2,1,3,2,1,3,2][i%8]]+12),sp*1.3,.055,'triangle',at,mus);
      if(i%4===0)tone(hz(c[0]-24),hz(c[0]-24),sp*3,.16,'triangle',at,mus);
      if(fight){if(i%4===0)tone(140,42,.13,.32,'sine',at,mus);if(i%8===4)hiss(1900,1200,.7,.11,.16,'bandpass',at,mus);if(i%2===1)hiss(8000,7000,1,.03,.07,'highpass',at,mus);if(mood==='boss'&&i%4===2)tone(hz(c[0]-12),hz(c[0]-13),sp*1.4,.07,'sawtooth',at,mus)}
      next+=sp;beat++}
  }
  return {unlock,alt,probe,get altOn(){return altOn},play:(k,p=1)=>{const s=S[k];if(s&&gate(k,s[0])){P=p;try{s[1]()}finally{P=1}}},mood:m=>mood=m,muteIf:f=>off=f,get state(){return ac?ac.state:'none'},get ctx(){return ac},get out(){return out}};
})();
// 효과 종류마다 나는 소리
const FXSND={wave:'slash',hwave:'wind',cross:'heavy',arrow:'bow',quarrel:'arrow',lance:'thrust',spear:'thrust',orb:'magic',shield:'clang',axe:'axe',scythe:'scythe',fist:'punch',knives:'knife',spikes:'rock',quake:'rock',meteor:'fire',chain:'zap',sky:'bolt',skies:'bolt',tornado:'wind',hammer:'clang',swords:'holy',breath:'flame',doom:'dark',swing:'slash'};
// 영웅마다 다른 음 높이
const voice=h=>{let n=0;for(const c of h.base||h.id)n=(n*31+c.charCodeAt(0))%97;return (.82+n/97*.4)/(1+.05*(h.evo||0))};

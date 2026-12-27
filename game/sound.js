// 소리: 파일 없이 WebAudio로 바로 만든다. 첫 터치 뒤부터 난다
const sound=(()=>{
  let ac,out,bus,wet,low,strings={},mus,noise,off=()=>false,timer=0,beat=0,next=0,mood='menu',tagEl,tagOK=false,master,altEl,altOn=false,wantAlt=false,tries=0;const last={};
  // 아이폰은 무음 스위치가 켜져 있으면 웹 소리를 끈다. 재생용 소리로 등록하면 난다
  function unlock(){
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
    try{
      // 여러 번 눌러도 켜지지 않는 소리 장치는 버리고 새로 만든다
      if(ac&&ac.state!=='running'&&++tries>4){ac.close().catch(()=>{});clearInterval(timer);ac=null;altOn=false;tries=0;next=0;for(const k in last)delete last[k]}
      if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();
        master=build();mus=ac.createGain();mus.gain.value=.36;mus.connect(out);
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
  // 소리 길: 묶음(out) → 압축 → 마지막 음량. 울림(wet)은 짧은 공간감을 더한다
  function build(){const c=ac.createDynamicsCompressor(),end=ac.createGain(),sr=ac.sampleRate;out=bus=ac.createGain();out.gain.value=2.6;c.threshold.value=-16;c.ratio.value=9;c.attack.value=.002;c.release.value=.12;end.gain.value=1.25;out.connect(c).connect(end).connect(ac.destination);
    noise=ac.createBuffer(1,sr,sr);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const ir=ac.createBuffer(2,sr*1.1|0,sr);for(let k=0;k<2;k++){const q=ir.getChannelData(k);let l=0;for(let i=0;i<q.length;i++){const u=i/q.length;l+=(Math.random()*2-1-l)*(.75-.6*u);q[i]=l*(1-u)**3.2}}
    low=ac.createGain();low.gain.value=1;low.connect(out);wet=ac.createConvolver();wet.buffer=ir;const w=ac.createGain();w.gain.value=.55;wet.connect(w).connect(out);strings={};return end}
  function silence(){const n=4000,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);return 'data:audio/wav;base64,'+btoa(String.fromCharCode(...b))}
  for(const e of['pointerup','touchend','click','keydown'])addEventListener(e,()=>{if(!ac||ac.state!=='running'||!tagOK||wantAlt&&!altOn)unlock()},{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend().catch(()=>{}):ac.resume().catch(()=>{})});
  const on=()=>ac&&ac.state==='running'&&!off();
  const gate=(id,gap)=>{if(!on()||ac.currentTime-(last[id]||-9)<gap)return false;last[id]=ac.currentTime;return true};
  let P=1; // 음 높이 배율: 같은 소리도 영웅마다 다르게 들린다
  function env(g,t,len,vol){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len)}
  function tone(f,f2,len,vol,type='square',at=0,dst=bus){const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;f*=P;f2*=P;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+len);env(g,t,len,vol);o.connect(g).connect(dst);o.start(t);o.stop(t+len+.02)}
  function hiss(f,f2,q,len,vol,type='bandpass',at=0,dst=bus){const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;b.type=type;b.Q.value=q;f=Math.min(16000,f*P);f2=Math.min(16000,f2*P);b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+len);env(g,t,len,vol);s.connect(b).connect(g).connect(dst);s.start(t,Math.random()*.8);s.stop(t+len+.02)}
  /* 무기 소리의 재료 */
  // 휘두르는 바람: 커졌다가 작아진다
  function air(f,peak,f2,q,len,vol,at=0){const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),F=b.frequency;s.buffer=noise;s.loop=true;b.type='bandpass';b.Q.value=q;F.setValueAtTime(f*P,t);F.exponentialRampToValueAtTime(Math.min(15000,peak*P),t+len*.45);F.exponentialRampToValueAtTime(f2*P,t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+len*.42);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(g).connect(bus);s.start(t,Math.random()*.8);s.stop(t+len+.02)}
  // 활시위: 실제 줄이 떨리는 방식으로 계산한다. br이 크면 팽팽하고 밝다
  function pluck(f,len,vol,br=.5,at=0){const sr=ac.sampleRate,k=f+'_'+br+'_'+len;let b=strings[k];
    if(!b){const n=Math.ceil(sr*len),N=Math.max(2,Math.round(sr/f)),d=(b=strings[k]=ac.createBuffer(1,n,sr)).getChannelData(0);let l=0;for(let i=0;i<N;i++){l+=(Math.random()*2-1-l)*br;d[i]=l}for(let i=N;i<n;i++)d[i]=(d[i-N]*(.5+br*.3)+d[i-N+1]*(.5-br*.3))*.985;let m=0;for(const v of d)m=Math.max(m,Math.abs(v));for(let i=0;i<n;i++)d[i]*=Math.min(1,(n-i)/(sr*.04))/m}
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=P;g.gain.value=vol;s.connect(g).connect(bus);s.start(ac.currentTime+at)}
  // 쇠 울림: 칼날, 방패, 종은 배음 구성이 다르다
  const MET={blade:[1,2.32,4.25,6.63],plate:[1,1.47,2.09,2.56,3.6],bell:[1,2,2.4,3,4.5],ice:[1,2.76,5.4,8.9]};
  function ring(f,len,vol,kind='blade',at=0){MET[kind].forEach((m,i)=>{if(f*m*P<15000)tone(f*m,f*m*.996,len/(1+i*.45),vol*1.9/(1+i*.55),'sine',at)})}
  const thud=(f,len,vol,at=0)=>{tone(f*2.4,f,len,vol,'sine',at);hiss(1400,160,.7,len*.5,vol*.7,'lowpass',at)};
  const bits=(n,f,vol,gap,at=0,len=.035)=>{for(let i=0;i<n;i++)hiss(f*(.6+Math.random()*.9),f*.5,4,len,vol*(.6+Math.random()*.6),'bandpass',at+i*gap*(.7+Math.random()*.6))};
  // 으르렁거림: 낮은 음을 빠르게 떨어 목소리처럼 만든다
  function growl(f,f2,len,vol,at=0,rate=27){const t=ac.currentTime+at,o=ac.createOscillator(),b=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain(),h=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*P,t);o.frequency.exponentialRampToValueAtTime(f2*P,t+len);b.type='lowpass';b.Q.value=5;b.frequency.setValueAtTime(500*P,t);b.frequency.exponentialRampToValueAtTime(1500*P,t+len*.3);b.frequency.exponentialRampToValueAtTime(260*P,t+len);l.frequency.value=rate;lg.gain.value=.5;h.gain.value=.5;l.connect(lg).connect(h.gain);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+len*.18);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(b).connect(h).connect(g).connect(bus);for(const x of[o,l]){x.start(t);x.stop(t+len+.02)}}
  const arc=(n,vol,at=0,gap=.03)=>{for(let i=0;i<n;i++){tone(700+Math.random()*2400,180,.045,vol,'sawtooth',at+i*gap);hiss(7000,2500,.8,.04,vol*1.1,'bandpass',at+i*gap)}};
  const chord=(l,len,vol,type='sine',at=0,gap=0)=>l.forEach((f,i)=>tone(f,f*1.002,len,vol,type,at+i*gap));
  // 영웅마다 [기본 공격, 스킬]. 무기 재질과 속성에 맞춰 따로 만든다
  const HS={
    rookie:[()=>{air(700,3200,1100,1.4,.17,.4);ring(1250,.16,.05,'blade',.07)},()=>{air(600,3000,900,1.3,.18,.4);air(800,3900,1200,1.3,.2,.45,.16);ring(1250,.35,.09,'blade',.24);thud(95,.2,.25,.26)}],
    hunter:[()=>{pluck(147,.32,.5,.45);air(2600,5200,1900,3,.2,.18,.03)},()=>{for(let i=0;i<3;i++){pluck(147+i*18,.3,.42,.5,i*.08);air(2600,6000,1800,3,.2,.18,i*.08+.03)}hiss(1500,400,1,.09,.3,'bandpass',.36)}],
    novice:[()=>{tone(660,1180,.16,.16,'sine');tone(1320,2100,.14,.06,'sine',.04)},()=>{chord([660,880,1109],.3,.1,'sine',0,.05);arc(6,.08,.16)}],
    guard:[()=>{ring(310,.26,.17,'plate');thud(120,.14,.3)},()=>{ring(310,.6,.17,'plate');thud(90,.25,.4);chord([392,494,587],.6,.09,'triangle',.12,.06)}],
    thief:[()=>{for(let i=0;i<2;i++){air(3200,7800,4200,4,.08,.34,i*.07);ring(3300,.06,.05,'blade',i*.07+.03)}},()=>{for(let i=0;i<5;i++){air(3000,8200,4200,4,.08,.32,i*.055);ring(2900+i*150,.07,.05,'blade',i*.055)}ring(2350,.35,.07,'bell',.3);ring(3100,.35,.06,'bell',.37)}],
    earth:[()=>{thud(82,.2,.36);bits(6,1300,.3,.03,.03,.05)},()=>{hiss(240,90,.6,.7,.5,'lowpass');for(let i=0;i<4;i++)thud(100-i*13,.26,.4,i*.12);bits(12,1100,.3,.045,.1,.06)}],
    gladi:[()=>{air(330,1200,420,1.3,.17,.34);hiss(2600,420,1.4,.06,.5,'bandpass',.13);tone(170,75,.12,.36,'triangle',.13);ring(520,.3,.13,'plate',.13)},()=>{growl(190,120,.42,.42,0,19);for(let i=0;i<3;i++)air(360,1700,480,1.1,.2,.48,.1+i*.15);ring(520,.3,.13,'plate',.46);thud(85,.25,.4,.46)}],
    bolter:[()=>{hiss(2600,2100,5,.025,.4);pluck(82,.22,.6,.85,.035);hiss(1700,500,1,.06,.38,'bandpass',.035);air(4200,2400,1300,3,.18,.16,.05)},()=>{for(let i=0;i<5;i++){hiss(2300+i*180,1900,6,.022,.42,'bandpass',i*.05);ring(1700+i*120,.03,.05,'plate',i*.05)}pluck(65,.4,.7,.9,.3);thud(70,.3,.45,.3);air(5000,2600,900,2.5,.32,.3,.32)}],
    fist:[()=>{air(500,1500,700,1,.08,.26);hiss(1500,260,.9,.07,.5,'bandpass',.05);tone(210,70,.1,.42,'triangle',.05)},()=>{for(let i=0;i<4;i++){hiss(1500,260,.9,.06,.45,'bandpass',i*.075);tone(230-i*15,70,.09,.36,'triangle',i*.075)}air(320,1900,260,.6,.45,.5,.28);thud(65,.35,.5,.32)}],
    lancer:[()=>{air(1500,6200,3200,3.5,.12,.3);ring(1900,.34,.09,'ice',.05);bits(4,6600,.16,.024,.07)},()=>{air(1200,7000,2600,3,.16,.36);bits(11,6200,.2,.026,.1,.04);[1900,2380,2850,3560].forEach((f,i)=>ring(f,.5,.05,'ice',.1+i*.055));hiss(7500,3500,1.5,.6,.14,'bandpass',.15)}],
    volt:[()=>arc(5,.17,0,.026),()=>{tone(180,1500,.13,.16,'sawtooth');hiss(6500,350,.5,.4,.6,'bandpass',.13);arc(9,.15,.14,.035);tone(130,42,.45,.4,'triangle',.13)}],
    black:[()=>{air(210,900,260,1.1,.28,.62);ring(230,.32,.12,'blade',.13);tone(110,48,.26,.36,'triangle',.12)},()=>{chord([92,97.5],.8,.16,'sawtooth');air(180,1000,200,1,.32,.6,.1);air(190,1200,180,1,.34,.62,.28);ring(196,.7,.15,'blade',.42);thud(50,.5,.55,.42)}],
    wind:[()=>{ring(2650,.2,.045,'blade');air(1900,6800,2600,2.2,.13,.44,.02)},()=>{ring(2650,.45,.08,'blade');for(let i=0;i<5;i++)air(700+i*90,2400+i*500,800,4,.3,.36,.08+i*.1)}],
    pyro:[()=>{air(260,1500,420,.7,.3,.56);bits(4,2600,.2,.05,.05)},()=>{air(1900,900,300,1.4,.36,.36);tone(620,120,.36,.12,'sine');hiss(950,70,.4,.7,.7,'lowpass',.34);thud(55,.5,.5,.34);bits(9,2300,.22,.055,.4)}],
    priest:[()=>{thud(100,.18,.42);ring(587,.42,.1,'bell',.02)},()=>{ring(440,1.1,.13,'bell');ring(660,1,.09,'bell',.14);chord([440,554,659,880],1,.06,'triangle',.1,.05)}],
    dragon:[()=>{growl(130,85,.3,.4);air(300,1900,500,.6,.38,.55)},()=>{growl(150,58,.95,.62,0,23);air(260,2300,320,.5,.95,.62,.12);bits(12,2400,.2,.06,.2)}],
    golem:[()=>{hiss(330,120,1.2,.18,.6,'lowpass');thud(48,.32,.62,.07);bits(5,750,.4,.035,.09,.07)},()=>{growl(62,38,.9,.55,0,11);for(let i=0;i<5;i++)thud(62-i*4,.36,.55,i*.13);bits(18,800,.36,.045,.08,.08);chord([294,370,440],.7,.05,'sine',.5)}],
    shadow:[()=>{air(5200,1300,6800,3,.2,.44);tone(740,185,.2,.08,'triangle')},()=>{hiss(500,7000,2.5,.22,.3);for(let i=0;i<3;i++){air(5600,1400,7400,3,.17,.46,.18+i*.1);ring(1480-i*210,.25,.06,'blade',.2+i*.1)}chord([139,147],.8,.13,'sawtooth',.2)}],
    thunder:[()=>{air(1100,5200,2100,2.4,.15,.42);ring(980,.16,.07,'blade',.05);arc(3,.12,.09)},()=>{tone(240,1900,.2,.16,'sawtooth');air(900,7000,1800,2,.2,.5,.12);hiss(5200,160,.45,.65,.72,'bandpass',.26);tone(105,36,.6,.5,'triangle',.26);arc(7,.14,.3,.05);ring(980,.6,.09,'blade',.26)}],
    orc:[()=>{air(130,850,170,.9,.34,.62);growl(82,52,.26,.4,0,17);thud(46,.36,.6,.16);ring(205,.4,.12,'blade',.17)},()=>{growl(74,46,.75,.75,0,13);growl(148,96,.6,.3,.02,19);air(140,1300,120,.8,.4,.6,.62);thud(38,.8,.75,.95);ring(165,1,.14,'blade',.96);bits(16,700,.34,.045,1,.08)}],
    dking:[()=>{air(170,1100,210,.9,.3,.66);growl(98,62,.34,.46,0,31);ring(277,.3,.1,'blade',.13)},()=>{growl(110,41,1.15,.7,0,29);chord([69,73.5,104],1,.12,'sawtooth',.05);air(150,1700,130,.7,.5,.68,.2);thud(40,.7,.65,.42);air(300,1500,190,.5,.7,.45,.45)}],
    storm:[()=>{arc(4,.12,0,.02);chord([1175,1568],.26,.07,'sine',.02,.03);hiss(5200,900,.7,.16,.4,'bandpass',.05)},()=>{chord([294,440,587,880],.9,.06,'triangle',0,.04);for(let i=0;i<3;i++){hiss(6000,220,.45,.4,.58,'bandpass',.12+i*.17);tone(125-i*14,38,.45,.36,'triangle',.12+i*.17)}arc(12,.1,.12,.05);hiss(170,60,.5,1.1,.55,'lowpass',.35)}],
    hero:[()=>{air(620,4200,1500,1.4,.2,.46);ring(1047,.42,.08,'bell',.06)},()=>{chord([523,659,784,1047],1,.08,'triangle',0,.05);air(500,6200,900,1.2,.34,.52,.16);ring(1047,1,.12,'bell',.3);ring(1568,.9,.07,'bell',.36);thud(58,.5,.5,.34)}]
  };
  // 진화할수록 낮은 울림과 반짝임이 겹쳐 묵직해진다
  function hero(f,big){const id=f.base||f.id,e=f.evo||0,q=HS[id];if(!q||!gate('h_'+id+(big?1:0),.05))return;blow(id,big,e,f.r>=3)}
  // 병사 소리는 따로 묶어, 전설과 신화 영웅이 칠 때 잠깐 낮춘다
  const TROOP=/^(bow\d|foot|kill|grow|wall|bite)$/;
  function duck(v,len){const t=ac.currentTime,q=low.gain;q.cancelScheduledValues(t);q.setTargetAtTime(v,t,.015);q.setTargetAtTime(1,t+len,.18)}
  function blow(id,big,e,star){if(star)duck(big?.18:.45,big?1:.28);const g=ac.createGain(),lv=(LV[id]||[1,1])[big?1:0];g.gain.value=lv*(1+.08*e)*(star?big?1.5:1.35:1);g.connect(out);const w=ac.createGain();w.gain.value=(big?.5:.16)+.08*e;g.connect(w).connect(wet);bus=g;P=(big?1:.96+Math.random()*.08)*(1-.03*e);
    try{HS[id][big?1:0]();if(e){tone(120-e*14,45,.2+.08*e,.1+.05*e,'sine',.05);if(e>1)ring(1800+e*250,.35,.02*e,'ice',.06)}}finally{bus=out;P=1}}
  // 확인용: 소리 하나를 파형으로 뽑는다
  async function bake(id,big,e=0){const keep=[ac,out,bus,wet,noise,strings,low];ac=new OfflineAudioContext(1,48000*2.4,48000);build();try{HS[id]?blow(id,big,e):S[id][1]();const c=ac;return (await(([ac,out,bus,wet,noise,strings,low]=keep),c.startRendering())).getChannelData(0)}finally{[ac,out,bus,wet,noise,strings,low]=keep}}
  let zlen=3;
  const BOWS=[0,1,2,3,4,5];
  // 영웅끼리 크기를 맞추는 값 (재서 정함)
  const LV={rookie:[0.93,0.63], hunter:[0.41,0.51], novice:[1.43,1.09], guard:[0.83,0.79], thief:[1.41,1.23], earth:[0.8,0.48], gladi:[0.42,0.5], bolter:[0.31,0.35], fist:[0.52,0.39], lancer:[0.96,1.14], volt:[0.84,0.5], black:[0.35,0.36], wind:[1.01,1.65], pyro:[0.62,0.37], priest:[0.69,0.68], dragon:[0.53,0.51], golem:[0.24,0.37], shadow:[1.65,0.77], thunder:[0.86,0.4], dking:[0.52,0.32], orc:[0.4,0.32], storm:[0.63,0.47], hero:[0.61,0.36]};
  const S={
    // 궁수 부대: 작게 휙휙. 활이 좋아지면 조금 높아진다
    ...Object.fromEntries(BOWS.map((_,n)=>['bow'+n,[.17,()=>{const k=.85+Math.random()*.3+n*.05;air(1500*k,3600*k,1300*k,1.6,.13,.075)}]])),
    // 졸병: 짧은 칼이 부딪치는 소리
    foot:[.24,()=>{const k=.85+Math.random()*.4;air(1100*k,2900*k,1200,1.6,.1,.06)}],
    kill:[.09,()=>{tone(300,80,.09,.11,'triangle');hiss(900,300,1,.05,.07)}],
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
    dash:[.12,()=>{air(300,3600,700,.9,.3,.5);thud(70,.16,.3,.16)}],
    test:[.2,()=>[659,880,1319].forEach((f,i)=>tone(f,f,.22,.24,'triangle',i*.1))],
    // 궁극기: 영웅마다 시작, 폭발, 여운이 다르다
    u_dragon:[.3,()=>{tone(140,60,.6,.3,'sawtooth');hiss(300,2600,.5,.9,.45);for(let i=0;i<7;i++)hiss(1600,200,.6,.25,.4,'lowpass',.2+i*.09);tone(330,50,1,.45,'sawtooth',.85);hiss(2400,120,.4,1.2,.7,'lowpass',.85)}],
    u_golem:[.3,()=>{for(let i=0;i<6;i++){hiss(1100,150,.6,.28,.55,'lowpass',i*.12);tone(240-i*18,50,.26,.38,'triangle',i*.12)}hiss(1800,90,.4,1,.6,'lowpass',.75)}],
    u_shadow:[.3,()=>{for(let i=0;i<12;i++){hiss(2600,7600,3,.12,.3,'bandpass',i*.06);tone(1500-i*40,500,.1,.08,'sawtooth',i*.06)}tone(880,110,.9,.26,'sawtooth',.82);hiss(6000,500,1,.8,.5,'bandpass',.82)}],
    u_thunder:[.3,()=>{tone(200,1600,.3,.22,'sawtooth');for(let i=0;i<8;i++){hiss(6000,600,.7,.18,.42,'bandpass',.15+i*.1);tone(1700,150,.14,.16,'square',.15+i*.1)}tone(250,55,.9,.36,'square',.95)}],
    u_orc:[.3,()=>{growl(70,44,1,.8,0,12);growl(140,88,.9,.35,.03,18);for(let i=0;i<4;i++)thud(60-i*4,.35,.6,.15+i*.16);hiss(2200,70,.4,1.3,.7,'lowpass',.95);thud(34,1,.8,.95);ring(150,1.3,.16,'blade',.96)}],
    u_dking:[.3,()=>{tone(90,360,.45,.3,'sawtooth');tone(95,380,.45,.3,'square');for(let i=0;i<3;i++){hiss(700,5000,.6,.35,.5,'bandpass',.2+i*.23);tone(520,70,.45,.34,'sawtooth',.25+i*.23)}hiss(2600,100,.4,1.2,.7,'lowpass',.95)}],
    u_storm:[.3,()=>{for(let i=0;i<14;i++)hiss(7000-Math.random()*3000,500,.7,.2,.4,'bandpass',i*.07+Math.random()*.04);for(let i=0;i<7;i++)tone(1400+Math.random()*900,160,.14,.17,'sawtooth',i*.13);tone(270,55,1.2,.38,'sawtooth',.6)}],
    u_hero:[.3,()=>{[392,523,659,784,1047,1319].forEach((f,i)=>tone(f,f,1.3-.1*i,.15,'triangle',i*.07));hiss(900,8000,1,.65,.3);tone(300,50,.9,.42,'square',.68);hiss(3000,150,.4,1.1,.65,'lowpass',.68)}],
    ult:[.2,()=>{tone(110,440,.45,.2,'sawtooth');hiss(300,6000,.8,.5,.24);[392,523,784].forEach((f,i)=>tone(f,f,.3,.1,'square',.4+i*.04))}],
    evo:[.2,()=>{tone(130,1040,.9,.2,'sawtooth');[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,f,.5,.12,'triangle',.8+i*.08));hiss(400,8000,.6,1.1,.2)}],
    // 연계 타격음: 날카로운 첫소리, 몸통, 재질의 여운을 겹친다. i_ 연타, f_ 마무리, z_ 지속
    ...Object.fromEntries(Object.entries({
      fire:[()=>{air(500,2600,500,.7,.2,.4);hiss(1500,300,.6,.22,.32,'lowpass',.02);bits(4,2600,.16,.03,.03)},()=>{air(180,2200,200,.45,1.3,.55,.05);growl(120,48,.9,.4,.03,21);bits(16,2300,.16,.06,.1)},n=>{air(300,900,260,.5,n,.2);bits(n*9|0,2100,.12,.11,0)}],
      iron:[()=>{ring(310,.26,.13,'blade');thud(66,.24,.5);bits(4,1100,.25,.024,.02,.05)},()=>{thud(40,.8,.8);ring(150,1.4,.18,'blade',.02);ring(224,1,.1,'blade',.05);growl(72,40,1,.45,0,13);bits(18,760,.32,.05,.08,.08)},n=>{for(let i=0;i<n*2;i++){thud(i%4?74:52,.2,i%4?.2:.34,i*.5);if(i%2)ring(330,.2,.03,'blade',i*.5)}}],
      rock:[()=>{bits(6,900,.32,.026,.02,.06);thud(72,.22,.4)},()=>{for(let i=0;i<5;i++)thud(70-i*6,.34,.42,.05+i*.09);bits(20,820,.32,.05,.08,.08)},n=>{hiss(160,90,.6,n,.26,'lowpass');bits(n*4|0,900,.14,.24,0,.06)}],
      dark:[()=>{air(5600,1500,7200,3,.14,.36);ring(1320,.2,.05,'blade',.02);tone(210,80,.14,.22,'triangle')},()=>{air(700,9000,1200,1.6,.5,.5);ring(740,1.2,.09,'blade',.05);chord([69,73.5],1.2,.13,'sawtooth',.05)},n=>{chord([92,97.5],n,.05,'sawtooth');for(let i=0;i<n*3;i++)air(5200,1500,6800,3,.14,.12,i*.33)}],
      doom:[()=>{air(190,1300,220,.9,.24,.46);ring(250,.28,.09,'blade',.03);growl(110,70,.2,.24)},()=>{growl(96,34,1.4,.6,0,27);air(140,1900,120,.5,1.3,.55,.05);ring(196,1.2,.12,'blade',.04);chord([55,58.3],1.3,.14,'sawtooth')},n=>{growl(58,50,n,.16,0,12);air(200,700,180,.5,n,.2)}],
      bolt:[()=>{hiss(7500,1200,.6,.1,.42);arc(4,.13,.01,.022);tone(190,60,.16,.3,'triangle')},()=>{hiss(8000,130,.4,.9,.62);arc(14,.12,.05,.05);tone(130,34,.8,.45,'triangle')},n=>{for(let i=0;i<n*5;i++)arc(2,.05,i*.2+Math.random()*.08,.03);tone(100,100,n,.05,'sawtooth')}],
      holy:[()=>{ring(1175,.4,.08,'bell');air(900,5600,1800,1.6,.14,.34)},()=>{chord([523,659,784,1047,1319],1.6,.09,'triangle',0,.03);ring(1047,1.6,.12,'bell',.03);air(400,7000,700,1,.7,.42)},n=>{chord([523,659,784],n,.035,'triangle');for(let i=0;i<n*2;i++)ring(1568+(i%3)*260,.4,.025,'bell',i*.5)}]
    }).flatMap(([k,[a,b,z]])=>[
      ['i_'+k,[.05,()=>{hiss(5200,1800,.9,.03,.5);tone(230,58,.13,.5,'sine');a()}]],
      ['f_'+k,[.2,()=>{hiss(6500,900,.7,.06,.62);tone(150,30,1,.72,'sine');hiss(1000,70,.4,.8,.5,'lowpass');b()}]],
      ['z_'+k,[.3,()=>z(zlen)]]])),
    whoosh:[.05,()=>air(420,2500,600,1,.17,.36)],
    leap:[.1,()=>{air(300,2600,1500,1,.26,.36);tone(160,420,.18,.1,'sine')}],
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
  return {unlock,hero,bake,ids:Object.keys(HS),alt,probe,get altOn(){return altOn},play:(k,p=1,len=3)=>{const s=S[k];if(s&&gate(k,s[0])){P=p;zlen=len;let g;if(TROOP.test(k))bus=low;
      if(/^[ifz]_/.test(k)){const f=k[0];g=ac.createGain();g.gain.value=(f==='f'?.8:f==='i'?1.1:.6)*(k.endsWith('iron')?f==='z'?.35:.75:1);g.connect(out);const w=ac.createGain();w.gain.value=f==='f'?.6:.22;g.connect(w).connect(wet);bus=g;if(f!=='z')duck(f==='f'?.12:.35,f==='f'?.9:.3)}
      try{s[1]()}finally{P=1;bus=out}}},mood:m=>mood=m,muteIf:f=>off=f,get state(){return ac?ac.state:'none'},get ctx(){return ac},get out(){return out}};
})();
// 보스 공격 소리: 효과 종류에 따라 고른다
const FXSND={wave:'slash',hwave:'wind',cross:'heavy',arrow:'bow',quarrel:'arrow',lance:'thrust',spear:'thrust',orb:'magic',shield:'clang',axe:'axe',scythe:'scythe',fist:'punch',knives:'knife',spikes:'rock',quake:'rock',meteor:'fire',chain:'zap',sky:'bolt',skies:'bolt',tornado:'wind',hammer:'clang',swords:'holy',breath:'flame',doom:'dark',swing:'slash'};

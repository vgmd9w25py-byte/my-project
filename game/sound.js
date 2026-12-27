// 소리: 파일 없이 WebAudio로 바로 만든다. 첫 터치 뒤부터 난다
const sound=(()=>{
  let ac,out,mus,noise,off=()=>false,timer=0,beat=0,next=0,mood='menu',tagEl;const last={};
  // 아이폰은 무음 스위치가 켜져 있으면 웹 소리를 끈다. 재생용 소리로 등록하면 난다
  function unlock(){
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
    try{
      if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();
        const c=ac.createDynamicsCompressor();out=ac.createGain();out.gain.value=.9;out.connect(c).connect(ac.destination);mus=ac.createGain();mus.gain.value=.5;mus.connect(out);
        noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
        timer=setInterval(music,60)}
      if(ac.state!=='running')ac.resume().catch(()=>{});
      if(!navigator.audioSession&&!tagEl&&/iP(hone|ad|od)/.test(navigator.userAgent)){tagEl=new Audio(silence());tagEl.loop=true;tagEl.setAttribute('playsinline','');tagEl.play().catch(()=>{tagEl=null})}
    }catch{}
  }
  function silence(){const n=8000,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}
  for(const e of['pointerdown','pointerup','touchend','click','keydown'])addEventListener(e,()=>{if(!ac||ac.state!=='running')unlock()},{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend().catch(()=>{}):ac.resume().catch(()=>{})});
  const on=()=>ac&&ac.state==='running'&&!off();
  const gate=(id,gap)=>{if(!on()||ac.currentTime-(last[id]||-9)<gap)return false;last[id]=ac.currentTime;return true};
  function env(g,t,len,vol){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len)}
  function tone(f,f2,len,vol,type='square',at=0,dst=out){const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+len);env(g,t,len,vol);o.connect(g).connect(dst);o.start(t);o.stop(t+len+.02)}
  function hiss(f,f2,q,len,vol,type='bandpass',at=0,dst=out){const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+len);env(g,t,len,vol);s.connect(b).connect(g).connect(dst);s.start(t,Math.random()*.8);s.stop(t+len+.02)}
  const S={
    shot:[.075,()=>{hiss(2600,700,.8,.06,.12);tone(420,130,.05,.05)}],
    kill:[.05,()=>{tone(300,80,.09,.11,'triangle');hiss(900,300,1,.05,.07)}],
    grow:[.07,()=>tone(900+Math.random()*300,1500,.05,.045,'sine')],
    good:[.05,()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,.16,.13,'triangle',i*.055))],
    bad:[.1,()=>{tone(300,90,.32,.16,'sawtooth');tone(212,70,.32,.1,'square')}],
    boom:[.1,()=>{hiss(900,60,.4,.6,.5,'lowpass');tone(120,30,.5,.4,'sine')}],
    wall:[.09,()=>{hiss(700,150,.8,.12,.25);tone(150,60,.12,.18)}],
    slash:[.05,()=>{hiss(1200,5200,1.6,.13,.24);tone(1900,900,.05,.03,'triangle')}],
    heavy:[.06,()=>{hiss(500,2600,1.1,.2,.34);tone(170,60,.18,.16,'sine',.05)}],
    arrow:[.05,()=>{hiss(3800,1500,3,.12,.18);tone(700,260,.07,.06,'triangle')}],
    magic:[.05,()=>{tone(620,1250,.16,.09,'sine');tone(930,1900,.16,.05,'triangle',.03)}],
    bolt:[.06,()=>{hiss(5200,900,.7,.2,.28);tone(1500,120,.16,.1,'sawtooth')}],
    fire:[.08,()=>{hiss(400,1700,.5,.5,.32);tone(95,48,.4,.16,'sine')}],
    rock:[.08,()=>{hiss(420,90,.6,.35,.42,'lowpass');tone(90,34,.3,.32,'sine')}],
    punch:[.05,()=>{hiss(1500,240,.8,.08,.26);tone(200,60,.1,.24,'sine')}],
    holy:[.1,()=>{[784,988,1175,1568].forEach((f,i)=>tone(f,f*1.003,.45,.07,'sine',i*.05));hiss(6000,3000,2,.3,.06)}],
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
  return {unlock,play:k=>{const s=S[k];if(s&&gate(k,s[0]))s[1]()},mood:m=>mood=m,muteIf:f=>off=f,get state(){return ac?ac.state:'none'},get ctx(){return ac},get out(){return out}};
})();
// 효과 종류마다 나는 소리
const FXSND={wave:'slash',hwave:'slash',cross:'heavy',arrow:'arrow',quarrel:'arrow',lance:'heavy',spear:'bolt',orb:'magic',shield:'heavy',axe:'heavy',scythe:'slash',fist:'punch',knives:'arrow',spikes:'rock',quake:'rock',meteor:'fire',chain:'bolt',sky:'bolt',skies:'bolt',tornado:'slash',hammer:'holy',swords:'holy',breath:'fire',doom:'fire'};

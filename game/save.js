// 세이브. 원칙: 바뀔 때마다 기기에 바로 쓰고, 계정 저장소에도 올린다.
// 계정 저장소를 읽기 전에는 절대 올리지 않고, 양쪽이 갈라졌으면 더 앞선 쪽 값을 항목마다 골라 합친다.
const SAVE_V=2;
const saveBox=(()=>{
  const MAIN='gate-squad-2',BAK='gate-squad-2-bak',OLD='gate-squad-1';
  const num=(v,d=0,min=0)=>Number.isFinite(+v)&&v!==null?Math.max(min,Math.floor(+v)):d;
  // 어떤 입력이 와도 쓸 수 있는 세이브로 만든다. 모르는 항목은 지우지 않는다.
  function clean(o){
    o=o&&typeof o==='object'?JSON.parse(JSON.stringify(o)):{};
    const lv={},heroes={},src=o.heroes&&typeof o.heroes==='object'?o.heroes:{};
    for(const k of['men','dmg','rate','gold','luck'])lv[k]=num(o.lv?.[k]);
    for(const id in src)if(/^[a-z0-9]{1,20}$/.test(id)){heroes[id]={lv:num(src[id]?.lv,1,1),n:num(src[id]?.n)};const e=Math.min(3,num(src[id]?.evo)),f=num(src[id]?.ef);if(e)heroes[id].evo=e;if(f)heroes[id].ef=f}
    if(!heroes.rookie)heroes.rookie={lv:1,n:0};
    const team=(Array.isArray(o.team)?o.team:['rookie']).filter((id,i,a)=>HERO[id]&&heroes[id]&&a.indexOf(id)===i).slice(0,3),s=o.shop||{};
    // 난이도별로 다음에 깰 스테이지(1~101). 예전 기록은 이어진 번호 하나라서 나눠 담는다
    const st=num(o.stage,1,1),prog=[0,1,2].map(d=>Math.min(101,num(Array.isArray(o.prog)?o.prog[d]:st-d*120,1,1)));
    const frag={};for(const k in o.frag||{})if(HERO[k])frag[k]=num(o.frag[k]);
    return {...o,frag,want:HERO[o.want]?o.want:'',prog,coins:num(o.coins),gems:num(o.gems,500),stage:num(o.stage,1,1),z:num(o.z,1,1),best:num(o.best),pity:num(o.pity),pulls:num(o.pulls),mute:!!o.mute,lv,heroes,team,
      shop:{day:typeof s.day==='string'?s.day.slice(0,12):'',roll:num(s.roll),got:Array.isArray(s.got)?s.got.map(String).slice(0,200):[]}};
  }
  function mergeSave(a,b){
    const far=a.stage+a.z+a.pulls>=b.stage+b.z+b.pulls?a:b,m=clean({...a,...b,...far});
    for(const k of['coins','gems','stage','z','best','pulls'])m[k]=Math.max(a[k],b[k]);
    m.prog=a.prog.map((x,i)=>Math.max(x,b.prog[i]));
    for(const k in m.lv)m.lv[k]=Math.max(a.lv[k],b.lv[k]);
    for(const id of new Set([...Object.keys(a.heroes),...Object.keys(b.heroes)])){const x=a.heroes[id]||{lv:0,n:0},y=b.heroes[id]||{lv:0,n:0};m.heroes[id]=x.lv!==y.lv?{...(x.lv>y.lv?x:y)}:{lv:x.lv,n:Math.max(x.n,y.n)};const e=Math.max(x.evo||0,y.evo||0);if(e)m.heroes[id].evo=e;const f=(x.evo||0)===e?x.ef:y.ef;if(f)m.heroes[id].ef=f;else delete m.heroes[id].ef}
    for(const k in{...a.frag,...b.frag})m.frag[k]=Math.max(a.frag[k]||0,b.frag[k]||0);
    if(a.shop.day===b.shop.day)m.shop={day:a.shop.day,roll:Math.max(a.shop.roll,b.shop.roll),got:[...new Set([...a.shop.got,...b.shop.got])]};
    return m;
  }
  const read=k=>{try{const o=JSON.parse(localStorage.getItem(k));return o&&o.d&&typeof o.d==='object'?o:null}catch{return null}};
  const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
  let rec=read(MAIN)||read(BAK);
  if(!rec){let old=null;try{old=JSON.parse(localStorage.getItem(OLD))}catch{}rec=old?{base:null,dirty:true,d:old}:{base:null,dirty:false,d:null}}
  const save=clean(rec.d);let base=rec.base||null,dirty=!!rec.dirty,edits=0,localOK=true;
  let ref=null,colRef=null,ready=false,busy=false,sending=null,timer=0,wait=4000,state='local',lastAt=0,cb=()=>{};
  const set=s=>{state=s;cb('state')};
  function writeLocal(){
    try{const cur=localStorage.getItem(MAIN);if(read(MAIN))localStorage.setItem(BAK,cur);
      localStorage.setItem(MAIN,JSON.stringify({v:SAVE_V,base,dirty,d:save}));localOK=true;window.host?.saved()}catch{localOK=false}
  }
  function adopt(d){const c=clean(d);for(const k in save)delete save[k];Object.assign(save,c);cb('data')}
  function store(){edits++;dirty=true;writeLocal();plan(1200)}
  function plan(ms){if(!ready)return;clearTimeout(timer);timer=setTimeout(push,ms)}
  function meet(r){ // 계정 저장소에서 확인된 값과 맞춘다
    if(r&&r.v>SAVE_V){ready=false;return set('old')}
    ready=true;
    if(r&&r.rev!==base&&r.rev!==sending){
      if(dirty)adopt(mergeSave(clean(save),clean(r.d)));else adopt(r.d);
      base=r.rev;writeLocal();
    }
    if(r)lastAt=r.at||0;
    if(dirty||!r)plan(200);else set('ok');
  }
  async function push(){
    if(!ref||!ready)return;if(busy){plan(800);return}
    busy=true;set('saving');
    try{
      const s=await ref.get();if(s.metadata?.fromCache)throw{code:'unavailable'};
      const r=s.exists?s.data():null;
      if(r&&r.rev!==base){meet(r);if(!ready)return}
      const n=edits,rev=uid(),at=Date.now();sending=rev;
      await ref.set({v:SAVE_V,rev,at,d:clean(save)});
      base=rev;lastAt=at;if(n===edits)dirty=false;writeLocal();wait=4000;set('ok');
      if(dirty)plan(800);
    }catch(e){
      sending=null;
      if(['invalid_argument','quota_exceeded','revoked','not_granted'].includes(e?.code)){ready=false;set('fail')}
      else{set('retry');plan(wait);wait=Math.min(60000,wait*2)}
    }finally{busy=false}
  }
  async function connect(){
    try{
      if(!window.claude?.use)return;set('link');
      const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]),id=db&&user?await user.id():null;
      if(!id)return set('local');
      colRef=db.collection('data/users/'+id);ref=colRef.doc('save');let first=true;
      ref.onSnapshot(s=>{
        if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
        const r=s.exists?s.data():null;
        if(first&&r){first=false;colRef.doc('backup-'+new Date().getDay()).set(JSON.parse(JSON.stringify(r))).catch(()=>{})} // 요일별 백업 7개
        first=false;meet(r);
      },()=>{ready=false;set('fail')});
    }catch{set('local')}
  }
  // 같은 기기의 다른 탭이 저장하면 그 값을 그대로 따른다
  addEventListener('storage',e=>{if(e.key!==MAIN)return;const o=read(MAIN);if(o){base=o.base;dirty=o.dirty;adopt(o.d)}});
  const flush=()=>{if(dirty&&ready){clearTimeout(timer);push()}};
  document.addEventListener('visibilitychange',()=>document.hidden&&flush());addEventListener('pagehide',flush);addEventListener('online',()=>dirty&&plan(300));
  const sum=t=>{let h=7;for(const c of t)h=Math.imul(h,31)+c.charCodeAt(0)>>>0;return h.toString(36)};
  return {save,store,connect,clean,mergeSave,on:f=>cb=f,
    reset(){adopt({});store()},
    code(){const b=btoa(unescape(encodeURIComponent(JSON.stringify(clean(save)))));return `GS2.${sum(b)}.${b}`},
    load(t){const m=/^GS2\.([a-z0-9]+)\.([A-Za-z0-9+/=]+)$/.exec(t.replace(/\s/g,''));if(!m||sum(m[2])!==m[1])return false;try{const d=JSON.parse(decodeURIComponent(escape(atob(m[2]))));adopt(d);store();return true}catch{return false}},
    get status(){return {state,lastAt,localOK,dirty}}};
})();

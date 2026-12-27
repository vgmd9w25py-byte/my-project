// node tests/test_save.js : 세이브 유실 시나리오 검사 (가짜 기기와 가짜 계정 저장소)
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'../game/save.js'),'utf8');
const HERO={rookie:1,volt:1,dking:1},sleep=ms=>new Promise(r=>setTimeout(r,ms));
function cloud(){const docs={},subs=[];return {docs,down:false,
  api(){const me=this;return {use:async n=>n==='user'?{id:async()=>'u1'}:{collection:c=>({doc:id=>{const k=c+'/'+id,snap=()=>({exists:k in docs,data:()=>docs[k]&&JSON.parse(docs[k]),metadata:{fromCache:false,hasPendingWrites:false}});return {
    get:async()=>{if(me.down)throw{code:'unavailable'};return snap()},
    set:async d=>{if(me.down)throw{code:'unavailable'};docs[k]=JSON.stringify(d);subs.filter(s=>s.k===k).forEach(s=>setTimeout(()=>s.f(s.snap()),5))},
    onSnapshot:f=>{subs.push({k,f,snap});const go=()=>me.down?setTimeout(go,50):f(snap());setTimeout(go,10)}}}})}}}}}
function device(store,c){
  const win={claude:c?c.api():undefined},ls={getItem:k=>k in store?store[k]:null,setItem(k,v){if(store.__full)throw Error('quota');store[k]=String(v)}};
  const fn=new Function('localStorage','window','claude','document','addEventListener','HERO',src.replace('plan(1200)','plan(20)').replace(/wait=4000/g,'wait=40')+';return saveBox');
  return fn(ls,win,win.claude,{addEventListener(){},hidden:false},()=>{},HERO);
}
const main=c=>JSON.parse(c.docs['data/users/u1/save']).d;
const T={
 async '껐다 켜도 그대로'(){const s={};let a=device(s);a.save.coins=777;a.save.heroes.volt={lv:3,n:1};a.store();a=device(s);assert.equal(a.save.coins,777);assert.equal(a.save.heroes.volt.lv,3)},
 async '주 저장이 깨지면 직전 저장으로 복구'(){const s={};let a=device(s);a.save.stage=9;a.store();a.save.stage=10;a.store();s['gate-squad-2']='{"v":2,"d":{"sta';a=device(s);assert.equal(a.save.stage,9)},
 async '첫 버전 기록을 이어받음'(){const a=device({'gate-squad-1':JSON.stringify({coins:50,stage:7,best:300,lv:{men:4}})});assert.equal(a.save.stage,7);assert.equal(a.save.lv.men,4);assert.equal(a.save.gems,500)},
 async '기기 저장이 사라져도 계정에서 복구'(){const c=cloud(),a=device({},c);await a.connect();await sleep(80);a.save.stage=42;a.store();await sleep(120);const b=device({},c);await b.connect();await sleep(80);assert.equal(b.save.stage,42)},
 async '새 기기가 계정 기록을 빈 기록으로 덮지 않음'(){const c=cloud(),a=device({},c);await a.connect();await sleep(60);a.save.stage=42;a.save.gems=900;a.store();await sleep(120);
   c.down=true;const b=device({},c);await b.connect();b.save.stage=2;b.store();await sleep(150);assert.equal(main(c).stage,42);c.down=false;await sleep(300);assert.equal(b.save.stage,42);assert.equal(main(c).stage,42);assert.equal(main(c).gems,900)},
 async '난이도별 진행: 예전 기록 변환과 합치기'(){const a=device({});assert.deepEqual(a.clean({stage:7}).prog,[7,1,1]);assert.deepEqual(a.clean({stage:136}).prog,[101,16,1]);assert.deepEqual(a.mergeSave(a.clean({prog:[60,5,1]}),a.clean({prog:[52,9,1]})).prog,[60,9,1])},
 async '오프라인에서 한 것도 나중에 올라감'(){const c=cloud(),s={},a=device(s,c);await a.connect();await sleep(60);c.down=true;a.save.coins=5000;a.store();await sleep(100);assert.equal(a.status.state,'retry');c.down=false;await sleep(400);assert.equal(main(c).coins,5000);assert.equal(a.status.state,'ok')},
 async '두 기기가 갈라지면 앞선 쪽을 합침'(){const c=cloud(),a=device({},c),b=device({},c);await a.connect();await sleep(60);await b.connect();await sleep(60);
   a.save.stage=20;a.save.heroes.volt={lv:5,n:0};b.save.best=900;b.save.heroes.dking={lv:1,n:0};a.store();b.store();await sleep(500);
   for(const d of[a.save,b.save,main(c)]){assert.equal(d.stage,20);assert.equal(d.best,900);assert.equal(d.heroes.volt.lv,5);assert.ok(d.heroes.dking)}},
 async '쓴 재화가 되살아나지 않음'(){const c=cloud(),s={};let a=device(s,c);await a.connect();await sleep(60);a.save.gems=450;a.store();await sleep(100);a.save.gems=0;a.store();await sleep(100);a=device(s,c);await a.connect();await sleep(100);assert.equal(a.save.gems,0);assert.equal(main(c).gems,0)},
 async '백업 코드 왕복, 틀린 코드는 거절'(){const a=device({});a.save.stage=33;const k=a.code(),b=device({});assert.ok(b.load(' '+k+'\n'));assert.equal(b.save.stage,33);assert.ok(!b.load(k.slice(0,-3)));assert.ok(!b.load('hello'));assert.equal(b.save.stage,33)},
 async '처음부터 시작하면 다른 기기에서도 새 기록이고, 코드로 되돌아감'(){const c=cloud(),a=device({},c);await a.connect();await sleep(60);a.save.stage=30;a.save.coins=99;a.save.heroes.dking={lv:9,n:0};a.store();await sleep(120);const k=a.code();a.reset();await sleep(120);
   assert.equal(main(c).stage,1);const b=device({},c);await b.connect();await sleep(80);assert.equal(b.save.stage,1);assert.ok(!b.save.heroes.dking);assert.equal(b.save.gems,500);assert.ok(a.load(k));assert.equal(a.save.heroes.dking.lv,9)},
 async '저장이 막힌 브라우저에서도 게임은 됨'(){const a=device({__full:true});a.save.coins=1;a.store();assert.equal(a.status.localOK,false)},
 async '이상한 값이 와도 망가지지 않음'(){const a=device({});const d=a.clean({coins:'x',gems:-5,stage:null,heroes:{volt:{lv:NaN},'<b>':{lv:1}},team:['zzz','volt','volt'],lv:7});assert.deepEqual([d.coins,d.gems,d.stage,d.team],[0,0,1,['volt']]);assert.ok(!d.heroes['<b>'])},
};
(async()=>{let bad=0;await Promise.all(Object.entries(T).map(([n,f])=>f().then(()=>console.log('통과',n),e=>{bad++;console.log('실패',n,e.message)})));process.exit(bad?1:0)})();

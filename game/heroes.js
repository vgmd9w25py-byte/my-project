// 캐릭터 모형과 영웅 데이터. rig.js 다음, index.html보다 먼저 불러온다.
const RAR=[ // 이름, 색, 뽑기 확률(%), 기본 공격 보너스
  {n:'일반',c:'#8b9aab',w:50,atk:.05},{n:'희귀',c:'#2f8fff',w:30,atk:.09},{n:'영웅',c:'#a24df0',w:14,atk:.16},{n:'전설',c:'#ffab12',w:5,atk:.28},{n:'신화',c:'#ff3f66',w:1,atk:.45}];
const SKILL={
  bomb:(h,p)=>`${h.cd}초마다 폭발로 ${p}초치 화력`,bolt:(h,p)=>`${h.cd}초마다 번개로 적 6명에게 ${p}초치 화력`,
  beam:(h,p)=>`${h.cd}초마다 앞줄을 꿰뚫어 ${p}초치 화력`,ice:(h,p)=>`${h.cd}초마다 적을 얼려 느리게 하고 ${p}초치 화력`,
  heal:(h,p,v)=>`${h.cd}초마다 병력 ${Math.round(v*100)}% 증원`,rage:(h,p,v)=>`${h.cd}초마다 3초간 공격력 +${Math.round(v*100)}%`,
  gold:(h,p,v)=>`코인 획득 +${Math.round(v*100)}%`,gate:(h,p,v)=>`+ 게이트가 ${Math.round(v*100)}% 더 빨리 커짐`};
// k: 스킬, f: 세기(부대 화력의 몇 초치인지, 또는 비율), cd: 재사용 시간, a: [기본 공격, 스킬] 효과
const HEROES=[
 // 일반
 {id:'rookie',far:0,rg:7,as:1.3,hit:4,r:0,n:'신참 전사',job:'전사',k:'rage',f:.25,cd:9,a:['wave','cross'],skin:'#f0b98a',cloth:'#3c68a8',metal:'#b4c0cc',trim:'#b8783a',head:'spike',hairC:'#6b4226',pad:.13,wp:'sword',fx:'#bfe4ff'},
 {id:'hunter',far:1,rg:26,as:1.3,hit:1,r:0,n:'숲 사냥꾼',job:'궁수',k:'beam',f:.35,cd:5,a:['arrow','knives'],skin:'#e0a878',cloth:'#4f6e35',metal:'#7d6140',trim:'#c9a45c',head:'hood',hairC:'#456b2d',pad:.1,wp:'bow',cape:'#456b2d',fx:'#d8ff9a'},
 {id:'novice',cape:'#3f3590',capeL:.44,far:1,rg:20,as:0.9,hit:3,r:0,n:'견습 마법사',job:'마법사',k:'bolt',f:.3,cd:6,a:['orb','chain'],skin:'#f0c39a',cloth:'#5a4aa0',metal:'#c9a24a',trim:'#d8b25a',head:'hat',hairC:'#4d3f94',robe:1,wp:'staff',gem:'#8fd0ff',fx:'#9fd8ff'},
 {id:'guard',far:0,rg:6,as:0.9,hit:5,r:0,n:'방패병',job:'수호자',k:'heal',f:.03,cd:9,a:['shield','shield'],skin:'#d99a6c',cloth:'#8a3b32',metal:'#96a2ae',trim:'#d29a3c',head:'helm',pad:.15,wp:'mace',left:'shield',fx:'#ffd9a0'},
 {id:'thief',far:1,rg:16,as:2.2,hit:1,r:0,n:'뒷골목 도적',job:'도적',k:'gold',f:.12,cd:0,a:['knives','knives'],skin:'#c98d62',cloth:'#343a4a',metal:'#59606e',trim:'#a93340',head:'mask',hairC:'#2a2d38',pad:.09,wp:'dagger',left:'dagger',cape:'#b23a3a',fx:'#ff9aa8'},
 // 희귀
 {id:'earth',far:1,rg:18,as:0.7,hit:5,r:1,n:'흙마법사',job:'마법사',k:'bomb',f:.6,cd:5,a:['spikes','quake'],skin:'#b97a4e',cloth:'#6d4a2e',metal:'#8f8674',trim:'#7fae3f',head:'beard',hairC:'#5a3a20',robe:1,pad:.19,padC:'#8c8577',stone:1,wp:'rockstaff',gem:'#a5e04f',fx:'#b8f05a'},
 {id:'gladi',cape:'#a82a22',far:0,rg:8,as:1,hit:6,r:1,n:'검투사',job:'전사',k:'rage',f:.4,cd:8,a:['axe','axe'],skin:'#c4814f',cloth:'#c4814f',metal:'#b9822f',trim:'#8f2424',head:'crest',hairC:'#c22a2a',pad:.17,bare:1,wp:'axe',left:'shield',fx:'#ffc36a'},
 {id:'bolter',far:1,rg:34,as:0.7,hit:3,r:1,n:'강철 석궁병',job:'궁수',k:'beam',f:.55,cd:4.5,a:['quarrel','quarrel'],skin:'#e6b48a',cloth:'#2a5468',metal:'#8ea0b0',trim:'#d9a23a',head:'cap',hairC:'#2f5d73',pad:.14,wp:'crossbow',cape:'#24495c',fx:'#ffe08a'},
 {id:'fist',far:0,rg:6,as:1.9,hit:4,r:1,n:'불주먹 격투가',job:'격투가',k:'bomb',f:.6,cd:4.5,a:['fist','fist'],skin:'#d08e5c',cloth:'#b83a26',metal:'#8f3a20',trim:'#e0a030',head:'band',hairC:'#26202a',bare:1,pad:0,wp:'fist',left:'fist',fx:'#ff7a1f'},
 {id:'lancer',cape:'#4f9fe0',far:0,rg:10,as:1.1,hit:5,r:1,n:'얼음 창병',job:'창병',k:'ice',f:.45,cd:7,a:['lance','lance'],skin:'#dfe9f2',cloth:'#2a5f9e',metal:'#b8dcee',trim:'#eef9ff',head:'pony',hairC:'#8ccdf0',pad:.14,wp:'spear',gem:'#9be8ff',fx:'#9be8ff',fur:'#eef6fb'},
 // 영웅
 {id:'volt',far:1,rg:22,as:1.2,hit:3,r:2,n:'전기법사',job:'마법사',k:'bolt',f:.9,cd:4.5,a:['chain','sky'],skin:'#f0c39a',cloth:'#28266a',metal:'#d8b02e',trim:'#e8c43a',head:'spike',hairC:'#ffe23d',big:1,robe:1,pad:.15,wp:'staff',gem:'#ffee55',eye:'#5fe8ff',cape:'#4a3fc0',fx:'#ffee6a',bolt:1},
 {id:'black',far:0,rg:8,as:0.8,hit:8,r:2,n:'흑기사',job:'전사',k:'beam',f:.95,cd:5,a:['cross','cross'],skin:'#30323d',cloth:'#1f212a',metal:'#454a5a',trim:'#b3243a',head:'visor',pad:.2,spike:1,wp:'great',wpC:'#5b6072',cape:'#8c1c2c',eye:'#ff3b4b',fx:'#ff3b4b'},
 {id:'wind',far:0,rg:10,as:1.6,hit:6,r:2,n:'바람 검객',job:'검객',k:'beam',f:1,cd:4,a:['hwave','tornado'],skin:'#ecc09a',cloth:'#17756e',metal:'#dfe9e6',trim:'#bfe9dc',head:'pony',hairC:'#20242e',pad:.09,wp:'katana',cape:'#7de0c4',fx:'#8effdc',robe:.6},
 {id:'pyro',far:1,rg:20,as:0.8,hit:5,r:2,n:'화염술사',job:'마법사',k:'bomb',f:.95,cd:5,a:['orb','meteor'],skin:'#c98658',cloth:'#6b1b22',metal:'#c9812e',trim:'#e09a3a',head:'flame',hairC:'#ff6a1a',robe:1,pad:.14,wp:'staff',gem:'#ff7a1f',left:'orb',eye:'#ffcf3a',fx:'#ff7a1f'},
 {id:'priest',far:0,rg:8,as:0.7,hit:7,r:2,n:'전쟁 사제',job:'사제',k:'heal',f:.07,cd:8,a:['hammer','hammer'],skin:'#a86b45',cloth:'#e6ddc8',metal:'#d0a040',trim:'#3a5fa8',head:'halo',hairC:'#f2ead8',robe:1,pad:.18,wp:'hammer',cape:'#3a62b5',fx:'#fff0a0'},
 // 전설
 {id:'dragon',far:0,rg:9,as:0.9,hit:10,r:3,n:'용족 전사',job:'용족',k:'bomb',f:1.6,cd:5,a:['breath','breath'],skin:'#b83226',cloth:'#4a1818',metal:'#8a2f22',trim:'#ffcf6a',head:'dragon',pad:.19,spike:1,wp:'axe',wpC:'#ffb648',tail:1,wings:'#8c1f1f',eye:'#ffe04a',fx:'#ff8a2a',size:1.1},
 {id:'golem',far:0,rg:8,as:0.6,hit:12,r:3,n:'대지의 거신',job:'정령',k:'heal',f:.11,cd:7,a:['spikes','quake'],skin:'#7d7568',cloth:'#6b6357',metal:'#8f8777',trim:'#78e04a',head:'golem',pad:.24,rock:1,wp:'fist',left:'fist',eye:'#9dff5a',fx:'#9df05a',size:1.18},
 {id:'shadow',far:0,rg:10,as:1.5,hit:7,r:3,n:'그림자 암살자',job:'암살자',k:'rage',f:.8,cd:7,a:['scythe','scythe'],skin:'#2a2438',cloth:'#221b36',metal:'#51457a',trim:'#9a4dff',head:'hood',hairC:'#2d2348',pad:.12,spike:1,wp:'scythe',wpC:'#b57bff',cape:'#3a2a66',eye:'#c77dff',fx:'#b06aff'},
 {id:'thunder',far:1,rg:30,as:1,hit:4,r:3,n:'번개 창기사',job:'창병',k:'bolt',f:1.6,cd:4.5,a:['spear','spear'],skin:'#e9b98d',cloth:'#1f3f8f',metal:'#d3deec',trim:'#e6b83a',head:'wing',hairC:'#e8c45a',pad:.19,wp:'boltspear',gem:'#fff06a',cape:'#ffd23c',fx:'#fff06a'},
 // 신화
 {id:'dking',far:0,rg:11,as:0.8,hit:14,r:4,n:'흑룡왕',job:'용족',k:'bomb',f:2.7,cd:5,a:['wave','doom'],skin:'#2b2540',cloth:'#1c172c',metal:'#c0922a',trim:'#d93a5c',head:'dragon',crown:1,pad:.23,spike:1,wp:'great',wpS:'demon',wpC:'#ff4f7b',tail:1,wings:'#5b1f6e',cape:'#7a1440',eye:'#ff4f7b',fx:'#ff3f8a',size:1.2},
 {id:'storm',far:1,rg:28,as:1.3,hit:6,r:4,n:'뇌신 대마도사',job:'마법사',k:'bolt',f:2.6,cd:4.5,a:['chain','skies'],skin:'#8fa8e0',cloth:'#17204d',metal:'#d9bc4a',trim:'#6ff0ff',head:'storm',hairC:'#e8f6ff',robe:1,pad:.2,spike:1,wp:'staff',gem:'#6ff0ff',left:'orb',cape:'#2f56d6',eye:'#ffffff',fx:'#7df3ff',ring:1,bolt:1,size:1.15},
 {id:'hero',far:0,rg:11,as:1.1,hit:10,r:4,n:'태초의 성기사',job:'전사',k:'rage',f:1.2,cd:8,a:['hwave','swords'],skin:'#e6b083',cloth:'#efe8d6',metal:'#e3c065',trim:'#c93a2e',head:'wing',hairC:'#ffd257',pad:.22,wp:'great',wpS:'holy',wpC:'#fff3b0',left:'shield',cape:'#e0402f',wings:'#fff6d8',ring:1,fx:'#fff0a0',size:1.15,feather:1,gem:'#7de8ff'},
 {id:'orc',brute:1,far:0,rg:11,as:0.6,hit:16,r:4,n:'오크 대군주',job:'전사',k:'bomb',f:2.8,cd:5.5,a:['axe','quake'],skin:'#5f9440',cloth:'#7a2018',metal:'#5a6170',trim:'#d8a03a',head:'orc',hairC:'#1c1620',furC:'#4a3426',pad:.23,spike:1,wp:'titan',cape:'#8a1f1a',capeL:.62,eye:'#ffcf3a',fx:'#ffc02a',size:1.36}];
const HERO=Object.fromEntries(HEROES.map(h=>[h.id,h]));
// 한 번 때릴 때 한 마리가 받는 피해 배율. 근접은 세고 여럿을 베고, 원거리는 멀리서 자주 쏜다
const hitMul=h=>(h.far?1.5:2.5)/Math.sqrt(h.hit)/h.as;

/* ---------- 전설과 신화: 고유 스킬과 진화 ---------- */
// uf: 고유 스킬 피해(부대 화력의 몇 초치)
const UNIQ={
 dragon:{ult:'태양 낙하',uf:1.7},
 golem:{ult:'세계 붕괴',uf:1.3},
 shadow:{ult:'만월참',uf:1.6},
 thunder:{ult:'천둥 심판',uf:1.8},
 dking:{ult:'종말의 불길',uf:2.9},
 storm:{ult:'하늘 붕괴',uf:2.8},
 hero:{ult:'창세의 검',uf:2.5},
 orc:{ult:'대륙 가르기',uf:2.9}};
// 진화: 단계마다 필요한 레벨, 비용, 성공 확률(%), 능력 배율. 실패하면 비용은 사라지고 다음 확률이 조금 오른다
const EVO_LV=[2,4,6],EVO_COIN=[3000,9000,25000],EVO_GEM=[80,160,300],EVO_P=[50,20,7],EVO_MUL=[1,1.7,3,5.5],EVO_MAX=3;
const evoChance=(e,fail)=>Math.min(100,Math.round(EVO_P[e]*(1+.2*(fail||0))*10)/10);
const EVO={
 dragon:[{n:'폭염룡 장군',metal:'#d8a03a',cloth:'#3a0f12',skin:'#a81f1a',wings:'#d9480f',wk:1.15,fx:'#ffb02a'},{n:'태양룡 군주',metal:'#f0c860',skin:'#e0561a',cloth:'#6b1410',trim:'#fff0b0',wings:'#ffb020',wk:1.3,crown:1,fx:'#ffe04a',cape:'#a81818'},{n:'태초의 용신',metal:'#ffe9a0',skin:'#7a0f1a',cloth:'#2a0508',trim:'#ff5a2a',wings:'#ff3a1a',wk:1.5,crown:1,fx:'#ff6a2a',eye:'#fff27a',cape:'#ff8a1a',wpC:'#fff0a0'}],
 golem:[{n:'수정 거신',metal:'#5a8f9e',skin:'#5d6b78',trim:'#4fe0d0',fx:'#6ffff0',eye:'#8ffff2'},{n:'세계수 거신',metal:'#7a5a34',skin:'#5b4630',trim:'#62c93a',fx:'#ffe36a',eye:'#ffe36a'},{n:'창조의 거신',metal:'#e8d9a0',skin:'#8a7ad0',trim:'#ffd84a',fx:'#ff9af0',eye:'#ffffff',wings:'#ffd0fa',feather:1,wk:1.3}],
 shadow:[{n:'심연의 암살자',metal:'#3d3a6e',trim:'#4fd8ff',fx:'#5fe0ff',eye:'#7fe8ff',wpC:'#7fe8ff',cape:'#1d2a5c',hairC:'#1e2246'},{n:'월식의 사신',metal:'#2a2233',cloth:'#15101f',trim:'#ff3f6a',fx:'#ff4f7a',eye:'#ff4f6a',wpC:'#ff5f86',cape:'#5a1030',hairC:'#1a1422',wings:'#3a1430',feather:1},{n:'만월의 사신왕',metal:'#d8dcf0',cloth:'#0d0a18',trim:'#8a5aff',fx:'#c8b0ff',eye:'#ffffff',wpC:'#f0eaff',cape:'#2a1a7a',hairC:'#0f0b1e',wings:'#5a3ad6',feather:1,wk:1.3}],
 thunder:[{n:'폭풍 창기사',metal:'#8fb8e8',cloth:'#142a6b',trim:'#ffe15a',cape:'#2f6fe0',fx:'#7de8ff',gem:'#7de8ff'},{n:'천둥의 군주',metal:'#f0cf6a',cloth:'#2a1a6b',trim:'#8fe8ff',cape:'#5a35d6',fx:'#fff08a',gem:'#ffffff',wings:'#9fe4ff',feather:1},{n:'뇌제',metal:'#2a2f4a',cloth:'#0f1020',trim:'#ffe04a',cape:'#ffd21a',fx:'#ffe84a',gem:'#ffffff',wings:'#ffd83a',feather:1,wk:1.35,spike:1}],
 dking:[{n:'흑염룡왕',metal:'#3a3248',trim:'#ff4a8a',cloth:'#120c1c',wings:'#8a1f6e',wk:1.15,cape:'#a01450'},{n:'종말의 용제',metal:'#e8d08a',skin:'#1a1428',trim:'#b04aff',fx:'#c45aff',wpC:'#c45aff',wings:'#6a25d6',wk:1.32,cape:'#4a1a9a',eye:'#e08aff'},{n:'멸세의 용황',metal:'#1c1626',skin:'#0f0b16',cloth:'#0a0710',trim:'#ff2a4a',fx:'#ff2f3f',wpC:'#ff5a4a',wings:'#c0102a',wk:1.55,cape:'#8a0418',eye:'#ffe04a'}],
 storm:[{n:'천뢰의 현자',metal:'#e8d070',cloth:'#2a1f7a',trim:'#a08aff',fx:'#b89aff',gem:'#c8b0ff',cape:'#6a3fe0'},{n:'천공의 지배자',metal:'#fff0b8',cloth:'#e8eefc',skin:'#a8c4f0',trim:'#3fc8ff',fx:'#6fe8ff',cape:'#2f8fff',wings:'#bfeaff',feather:1},{n:'천공신',metal:'#ffffff',cloth:'#101a5a',skin:'#dfeaff',trim:'#ffd84a',fx:'#fff08a',gem:'#ffffff',cape:'#ffcf3a',wings:'#fff0b0',feather:1,wk:1.35,hairC:'#fff6d0'}],
 hero:[{n:'빛의 성기사',metal:'#f4d98a',cloth:'#ffffff',trim:'#2f7fe0',cape:'#2f6fe0',fx:'#a8e8ff',wk:1.15},{n:'창세의 수호신',metal:'#fff4d0',cloth:'#f4e8ff',trim:'#ffb020',cape:'#ffcf4a',fx:'#fff3a0',wings:'#ffe9a0',wk:1.32,gem:'#ff6a9a'},{n:'창세신',metal:'#ffffff',cloth:'#2a1a6a',trim:'#ffcf3a',cape:'#ff5fa8',fx:'#ffc8f0',wings:'#ffffff',wk:1.55,gem:'#6affff',wpC:'#ffffff'}],
 orc:[{n:'강철 전쟁군주',skin:'#4f7f4a',metal:'#8c98ab',trim:'#e0563a',cloth:'#2a2f3f',cape:'#30405f',furC:'#d8dce4',fx:'#5fd0ff',eye:'#8fe4ff'},{n:'화산의 파괴자',skin:'#7a3a2a',metal:'#2f2830',trim:'#ff9a2a',cloth:'#3a0f0c',cape:'#c4380f',furC:'#2a1a1a',fx:'#ff6a1a',eye:'#ffd23a',wpC:'#ffb45a'},{n:'태초의 전쟁신',skin:'#2f5a4a',metal:'#f0cf6a',trim:'#fff4cf',cloth:'#0f2a24',cape:'#0fae84',furC:'#f6efd8',fx:'#5affc0',eye:'#eafff6',wpC:'#d8fff0',hairC:'#f4f4ea'}]};
const formCache={};
// 진화 단계에 맞는 모습. 0이면 원래 모습
function form(h,e){if(!e||!EVO[h.id])return h;const id=h.id+'_'+e;return formCache[id]=formCache[id]||{...h,...EVO[h.id][e-1],id,base:h.id,evo:e,a:[STAGES[h.id][e].bf,h.a[1]],hit:Math.ceil(h.hit*(1+.5*e)),rg:h.rg+(h.far?3:2)*e,size:(h.size||1)*(1+.06*e)}}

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
// 한 난이도는 100스테이지가 끊기지 않고 이어진다. BLOCK 스테이지마다 보스가 나온다
const THEME=CHAPTERS.concat(ZONES),DLEN=100,BLOCK=5;
// 난이도: need는 앞 난이도에서 깨야 하는 스테이지 수, lv는 적 세기, coin은 코인 배율, gem은 다이아 [첫 돌파, 보스 첫 돌파, 보스 반복]
const LEVELS=[
 {need:0,lv:n=>n,coin:1,gem:[35,150,5]},
 {need:50,lv:n=>45+n*1.1,coin:1.6,gem:[50,220,8]},
 {need:50,lv:n=>100+n*1.6,coin:2.5,gem:[70,350,12]}];
const DIFFS=['보통','어려움','지옥'],LAST=DLEN*DIFFS.length;
const stageInfo=s=>{const no=(s-1)%DLEN+1;return {diff:Math.floor((s-1)/DLEN),no,ch:Math.floor((no-1)*CHAPTERS.length/DLEN)}};
const zoneOf=s=>Math.floor((Math.min(DLEN,s)-1)*ZONES.length/DLEN);


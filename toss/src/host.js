// 토스 앱과 게임을 잇는다. 게임은 window.host의 네 함수만 알고, 토스 밖에서는 이 파일이 없다.
import { Ads, SafeArea, Screen, Storage, User, graniteEvent } from '@apps-in-toss/web-framework';

const KEYS = ['gate-squad-2', 'gate-squad-2-bak', 'gate-pref', 'gate-before-reset'];
const AT = 'host-at', OWNER = 'host-owner';
const NAV = 48; // 토스의 뒤로, 더보기, 닫기 버튼이 놓이는 높이
const ls = localStorage, $ = id => document.getElementById(id);
const quiet = f => { try { return Promise.resolve(f()).catch(() => {}) } catch { return Promise.resolve() } };
const limit = (p, ms = 4000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('timeout')), ms))]);

/* 화면 여백 */
const inset = v => {
  const s = document.documentElement.style;
  s.setProperty('--st', (v?.top || 0) + NAV + 'px');
  s.setProperty('--sb', (v?.bottom || 0) + 'px');
};

/* 저장: 기기에 바로 쓰는 localStorage를 토스 저장소에 그대로 복사해 둔다.
   토스 저장소를 읽기 전에는 절대 쓰지 않는다. 빈 기록으로 덮어쓰면 안 되기 때문이다. */
let owner = '', safe = false, timer = 0, writing = false, again = false;
const slot = () => 'save-' + (owner || 'device');
async function mirror() {
  clearTimeout(timer); timer = 0;
  if (!safe) return;
  if (writing) { again = true; return }
  writing = true;
  const o = { at: +ls.getItem(AT) || 0, keys: {} };
  for (const k of KEYS) { const v = ls.getItem(k); if (v !== null) o.keys[k] = v }
  let ok = false;
  try { await limit(Storage.setItem(slot(), JSON.stringify(o)), 8000); ok = true } catch { timer = setTimeout(mirror, 5000) }
  writing = false;
  if (ok && again) { again = false; mirror() }
}
async function restore() {
  const known = ls.getItem(OWNER);
  try { owner = (await limit(User.getAnonymousKey())).hash || known || '' } catch { owner = known || '' }
  // 같은 기기에서 토스 계정이 바뀌면 앞사람 기록을 이어받지 않는다. 앞사람 것은 토스 저장소에 따로 남아 있다
  const other = known !== null && known !== owner && known !== '';
  const here = !other && ls.getItem(KEYS[0]) !== null;
  let raw = null, read = true;
  try {
    raw = await limit(Storage.getItem(slot()));
    if (!raw && owner) raw = await limit(Storage.getItem('save-device')); // 계정을 모른 채 저장했던 기록
  } catch { read = false }
  if (!read && !here) throw Error('no save');
  let o = null; try { o = raw && JSON.parse(raw) } catch {}
  if (other || o?.keys && (!here || o.at > (+ls.getItem(AT) || 0))) {
    for (const k of KEYS) { const v = o?.keys?.[k]; v == null ? ls.removeItem(k) : ls.setItem(k, v) }
    ls.setItem(AT, o?.at || 0);
  }
  ls.setItem(OWNER, owner);
  safe = true;
  if (here && (!o || (+ls.getItem(AT) || 0) > o.at)) mirror();
}

let back = null, up = false, lit = false;
const awake = on => { up = on; const want = on && !document.hidden; if (want !== lit) { lit = want; quiet(() => Screen.setAwakeMode({ enabled: want })) } };
window.host = {
  saved() { ls.setItem(AT, Date.now()); if (!timer) timer = setTimeout(mirror, 400) },
  awake,
  async close() { await mirror(); quiet(() => Screen.close()) },
  ready(o) { back = o.back; $('boot')?.remove() },
};

/* 보상형 광고: 미리 하나 받아 두고, 다 보면 다음 것을 받는다. 광고 ID가 없으면 게임에 광고가 보이지 않는다 */
const AD = REWARD_AD; let adReady = false, adLoading = false, adWait = 5000;
function loadAd() {
  if (adReady || adLoading) return; adLoading = true;
  const fail = () => { if (!adLoading) return; adLoading = false; setTimeout(loadAd, adWait); adWait = Math.min(adWait * 2, 120000) };
  try { Ads.loadFullScreenAd({ options: { adGroupId: AD }, onEvent: e => { if (e.type === 'loaded') { adReady = true; adLoading = false; adWait = 5000 } }, onError: fail }) } catch { fail() }
}
// 보상은 userEarnedReward가 왔을 때만 준다. 결과는 ok(받음), skip(끝까지 안 봄), none(광고 없음)
const showAd = ({ start, reward }) => new Promise(done => {
  if (!adReady) { loadAd(); return done('none') }
  adReady = false; let got = false, over = false;
  const end = r => { if (over) return; over = true; done(r); loadAd() };
  start();
  try {
    Ads.showFullScreenAd({ options: { adGroupId: AD }, onError: () => end(got ? 'ok' : 'none'), onEvent: e => {
      if (e.type === 'userEarnedReward' && !got) { got = true; reward() }
      if (e.type === 'dismissed') setTimeout(() => end(got ? 'ok' : 'skip'), 300);
      if (e.type === 'failedToShow') end('none');
    } });
  } catch { end('none') }
});
try { if (AD && Ads.loadFullScreenAd.isSupported() && Ads.showFullScreenAd.isSupported()) { window.host.ad = showAd; loadAd() } } catch {}
document.addEventListener('visibilitychange', () => { if (document.hidden) mirror(); awake(up) });
addEventListener('pagehide', mirror);

const script = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => no(Error(src)); document.body.append(e) });
let loaded = false;
async function boot() {
  $('bootT').textContent = '불러오는 중입니다'; $('bootB').hidden = true;
  try { await restore() } catch { $('bootT').textContent = '저장된 기록을 읽지 못했습니다'; $('bootB').hidden = false; return }
  if (loaded) return; loaded = true;
  try { await script('three.min.js'); await script('game.js') } catch { $('bootT').textContent = '게임을 불러오지 못했습니다. 앱을 닫고 다시 열어 주세요' }
}
quiet(() => inset(SafeArea.get()));
quiet(() => SafeArea.subscribe({ onEvent: v => { inset(v); dispatchEvent(new Event('resize')) } }));
quiet(() => graniteEvent.addEventListener('backEvent', { onEvent: () => back ? back() : quiet(() => Screen.close()), onError() {} }));
quiet(() => Screen.setIosSwipeBack({ isEnabled: false }));
quiet(() => Screen.setOrientation.isSupported() && Screen.setOrientation({ type: 'portrait' }));
$('bootB').onclick = boot;
boot();

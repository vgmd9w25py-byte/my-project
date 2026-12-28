// 두 시장의 같은 이벤트와 같은 결과를 찾습니다. 확실하지 않으면 묶지 않습니다.

const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const STOP = new Set(
  'the a an of in on at to for by be is will who what which when how many much and or this next new do does get have has with from it its as market markets winner win wins won us u.s vs v than before after end during any'.split(
    ' ',
  ),
);
const SAME = {
  presidential: 'president',
  presidency: 'president',
  election: 'elect',
  elections: 'elect',
  electoral: 'elect',
  nominee: 'nominate',
  nomination: 'nominate',
  nominees: 'nominate',
  nominations: 'nominate',
  primary: 'nominate',
  oscars: 'oscar',
  globes: 'globe',
  grammys: 'grammy',
  mayoral: 'mayor',
  vp: 'vice',
  democratic: 'dem',
  democrats: 'dem',
  democrat: 'dem',
  republican: 'rep',
  republicans: 'rep',
  gop: 'rep',
  championship: 'champion',
  champions: 'champion',
  champ: 'champion',
  football: 'nfl',
  governor: 'gov',
  gubernatorial: 'gov',
  governorship: 'gov',
  senator: 'senate',
  french: 'france',
  german: 'germany',
  british: 'uk',
  brazilian: 'brazil',
  bitcoin: 'btc',
  ethereum: 'eth',
  january: 'jan',
  february: 'feb',
  march: 'mar',
  april: 'apr',
  june: 'jun',
  july: 'jul',
  august: 'aug',
  september: 'sep',
  october: 'oct',
  november: 'nov',
  december: 'dec',
};
const clean = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/(\d),(\d)/g, '$1$2')
    .replace(/[’']s\b/g, '')
    .replace(/[’'.]/g, (c, i, s) => (c === '.' && /\d/.test(s[i + 1] ?? '') ? '.' : ''))
    .replace(/[^a-z0-9.%<>=+$ -]/g, ' ')
    .replace(/-/g, ' ');
export const words = (text) =>
  new Set(
    clean(text)
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => SAME[w] ?? w)
      .filter((w) => !STOP.has(w)),
  );

/** 결과 이름을 비교할 수 있는 한 가지 모양으로 바꿉니다. */
export function outcomeKey(name) {
  let s = clean(name).replace(/\s+/g, ' ').trim();
  if (/^(no change|fed maintains rate|unchanged|hold)$/.test(s)) return 'hold';
  const step = s.match(
    /^(cut|hike|decrease|increase)? ?(>|>=)? ?(\d+)(\+)? ?bps ?(decrease|increase|cut|hike)?$/,
  );
  if (step) {
    const dir = /cut|decrease/.test(`${step[1]}${step[5]}`) ? 'cut' : 'hike';
    const more = step[2] === '>' || (step[4] && Number(step[3]) === 50);
    return more ? `${dir}>25` : `${dir}${step[3]}`;
  }
  s = s
    .replace(/\b(the|fc|cf|afc|sc|party|jr|sr)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (/^(tie|draw)\b/.test(s)) return 'draw';
  if (/^(dem|democrat|democrats|democratic)$/.test(s)) return 'dem';
  if (/^(rep|republican|republicans|gop)$/.test(s)) return 'rep';
  return s;
}

const mid = (q) => (q.yes === null ? null : q.no === null ? q.yes : (q.yes + 100 - q.no) / 2);
const flip = (q) => ({
  ...q,
  yes: q.no,
  no: q.yes,
  yesSize: q.noSize,
  noSize: q.yesSize,
  inv: !q.inv,
});

const LEAGUES = {
  nba: 'NBA',
  nfl: 'NFL',
  nhl: 'NHL',
  cbb: 'NCAAMB',
  cwbb: 'NCAAWB',
  cfb: 'NCAAF',
  epl: 'EPL',
  sea: 'SERIEA',
  lal: 'LALIGA',
  por: 'LIGAPORTUGAL',
  el1: 'EFLL1',
  el2: 'EFLL2',
  elc: 'EFLCHAMPIONSHIP',
  khl: 'KHL',
  ahl: 'AHL',
  shl: 'SHL',
  bkcba: 'CBA',
  enl: 'ENGNL',
  wnba: 'WNBA',
  mlb: 'MLB',
  bun: 'BUNDESLIGA',
};

/** 두 시장이 다르게 쓰는 팀 약자 */
const CODES = {
  jac: 'jax',
  jax: 'jac',
  was: 'wsh',
  wsh: 'was',
  lar: 'la',
  la: 'lar',
  gsw: 'gs',
  nyk: 'ny',
  sas: 'sa',
  nop: 'no',
};

/** 경기: 리그와 날짜가 같고 두 팀이 모두 맞을 때만 묶습니다. */
function games(k, p) {
  const index = new Map();
  for (const e of p) {
    const m = e.slug.match(/^([a-z0-9]+)-([a-z0-9]+)-([a-z0-9]+)-(\d{4}-\d\d-\d\d)$/);
    if (!m || !LEAGUES[m[1]]) continue;
    const key = `${LEAGUES[m[1]]}:${m[4]}`;
    index.set(key, [...(index.get(key) ?? []), { e, codes: [m[2], m[3]] }]);
  }
  const pairs = [];
  for (const e of k) {
    const m = e.id.match(/^KX([A-Z0-9]+)GAME-(\d\d)([A-Z]{3})(\d\d)/);
    if (!m) continue;
    const day = `20${m[2]}-${String(MONTHS.indexOf(m[3].toLowerCase()) + 1).padStart(2, '0')}-${m[4]}`;
    const teams = e.markets.filter((x) => !/-(TIE|DRAW)$/.test(x.id));
    if (teams.length !== 2) continue;
    const hits = (index.get(`${m[1]}:${day}`) ?? []).flatMap(({ e: other, codes }) => {
      const line = other.markets.find((x) => x.type === 'moneyline' && x.sides);
      const sideNames = line
        ? line.sides
        : other.title.split(/ vs\.? /).map((x) => x.replace(/ - .*/, ''));
      if (sideNames.length !== 2) return [];
      const same = (team, i) => {
        const code = team.id.split('-').at(-1).toLowerCase();
        const a = words(team.name);
        const b = words(sideNames[i]);
        const all = (x, y) => x.size > 0 && [...x].every((w) => y.has(w));
        return code === codes[i] || CODES[code] === codes[i] || all(a, b) || all(b, a);
      };
      const order =
        same(teams[0], 0) && same(teams[1], 1)
          ? [0, 1]
          : same(teams[0], 1) && same(teams[1], 0)
            ? [1, 0]
            : null;
      if (!order) return [];
      const links = [];
      teams.forEach((team, i) => {
        if (line) links.push([team.id, line.id, order[i] === 1]);
        else {
          const target = other.markets.find(
            (x) => x.type === 'moneyline' && outcomeKey(x.name) === outcomeKey(sideNames[order[i]]),
          );
          if (target) links.push([team.id, target.id, false]);
        }
      });
      const draw = [e.markets, other.markets].map((ms) =>
        ms.find((x) => outcomeKey(x.name) === 'draw' && (!('type' in x) || x.type === 'moneyline')),
      );
      if (draw[0] && draw[1]) links.push([draw[0].id, draw[1].id, false]);
      return links.length >= 2 ? [{ k: e, p: other, links }] : [];
    });
    if (hits.length === 1) pairs.push(hits[0]);
  }
  return pairs;
}

const ORDINALS = { first: '1', second: '2', third: '3', fourth: '4', fifth: '5' };
/** 연도와 시즌을 뺀 숫자. '3순위'와 '1순위'처럼 숫자만 다른 질문을 가려냅니다. */
const figures = (text) =>
  new Set(
    clean(text.replace(/\b20\d\d\s*[-–/]\s*(20)?\d\d\b/g, ' '))
      .split(/\s+/)
      .map((w) => ORDINALS[w] ?? w.replace(/^[$#]|(st|nd|rd|th)$|[+%]$/g, ''))
      .filter((w) => /\d/.test(w) && !/^20\d\d$/.test(w)),
  );
/** 한쪽 제목에만 있으면 다른 질문이라는 뜻인 말 */
const KEYS = new Set(
  'coding math scrimmage purpose women womens men mens dem rep senate house gov president runoff popular margin leader last least most fewest worst second combined regular playoff playoffs conference division supporting lead animated drama comedy musical limited original adapted album song record country rap pop rock touchdowns receptions yards longest highest lowest attend perform say mention resign out inflation unemployment critics oscar grammy grammys bafta globe globes boot player goal differential minutes efficiency sheets vice ballot municipal regional council congress livebench end announce halftime nominate recognize song spread total district special'.split(
    ' ',
  ),
);
const keys = (set) =>
  [...set]
    .map((w) => (w === 'womens' ? 'women' : w === 'mens' ? 'men' : w))
    .filter((w) => KEYS.has(w))
    .sort()
    .join();
/** 문장 속 고유명사(대문자로 시작하는 말) */
const proper = (text) => words((text.match(/(?<=\s)\p{Lu}[\p{L}\d’'.-]*/gu) ?? []).join(' '));
const within = (a, b) => [...a].every((w) => b.has(w));
const month = (set) =>
  [...set]
    .filter((w) => MONTHS.includes(w))
    .sort()
    .join();
const overlap = (a, b) => [...a].filter((w) => b.has(w)).length;

/** 그 밖의 이벤트: 제목, 시기, 결과 이름이 함께 맞아야 합니다. */
function topics(k, p, used) {
  const info = (e, venue) => {
    const title = words(e.title);
    const full = words(`${e.title} ${e.sub ?? ''}`);
    const outcomes = new Map();
    for (const m of e.markets) if (!m.sides && m.name) outcomes.set(outcomeKey(m.name), m);
    return { e, venue, title, full, outcomes, ends: Date.parse(e.ends) };
  };
  const live = (e) => e.markets.some((m) => m.volume > 0);
  const ps = p
    .filter(
      (e) =>
        !used.has(e.id) && live(e) && !/-\d{4}-\d\d-\d\d$/.test(e.slug) && !/ vs\.? /.test(e.title),
    )
    .map((e) => info(e, 'p'));
  const ks = k
    .filter((e) => !used.has(e.id) && live(e) && !/ vs\.? /.test(e.title))
    .map((e) => info(e, 'k'));
  const byWord = new Map();
  ps.forEach((x, i) => x.title.forEach((w) => byWord.set(w, [...(byWord.get(w) ?? []), i])));
  const found = [];
  for (const a of ks) {
    const seen = new Map();
    for (const w of a.title) {
      const hit = byWord.get(w);
      if (hit && hit.length < 900)
        for (const i of hit) seen.set(i, (seen.get(i) ?? 0) + 1 / Math.log(2 + hit.length));
    }
    for (const [i] of [...seen].sort((x, y) => y[1] - x[1]).slice(0, 25)) {
      const b = ps[i];
      const common = overlap(a.full, b.title);
      const score =
        common /
        Math.max(1, Math.min(a.title.size, b.title.size), (a.title.size + b.title.size) / 2 - 0.5);
      if (score < 0.5) continue;
      // 제목에 적힌 달이 서로 다르거나, 끝나는 때가 멀면 다른 이벤트입니다.
      const [ma, mb] = [month(a.full), month(b.title)];
      if (ma && mb && ma !== mb) continue;
      const na = [...a.full].filter((w) => /^20\d\d$/.test(w));
      const nb = [...b.title].filter((w) => /^20\d\d$/.test(w));
      if (na.length && nb.length && !nb.some((y) => na.includes(y))) continue;
      const [fa, fb] = [figures(a.e.title), figures(b.e.title)];
      if (!within(fa, fb) || !within(fb, new Set([...fa, ...figures(a.e.sub)]))) continue;
      if (keys(a.title) !== keys(b.title)) continue;
      const gap = Math.abs(a.ends - b.ends) / 864e5;
      if (gap > (na.length && nb.length ? 200 : 45)) continue;
      const single = a.e.markets.length === 1 && b.e.markets.length === 1;
      const links = [];
      if (single) {
        const qa = words(`${a.e.markets[0].question}`);
        const qb = words(`${b.e.markets[0].question}`);
        const s = overlap(qa, qb) / Math.max(qa.size, qb.size);
        const [ta, tb] = [a.e.markets[0].question, b.e.markets[0].question];
        if (s < 0.7 || !within(proper(ta), qb) || !within(proper(tb), qa)) continue;
        if ([...figures(ta)].sort().join() !== [...figures(tb)].sort().join()) continue;
        links.push([a.e.markets[0].id, b.e.markets[0].id, false]);
      } else
        for (const [key, m] of a.outcomes) {
          const other = b.outcomes.get(key);
          if (key && other) links.push([m.id, other.id, false]);
        }
      const share = links.length / Math.min(a.e.markets.length, b.e.markets.length);
      if (!single && (links.length < 2 || share < 0.4)) continue;
      found.push({ k: a.e, p: b.e, links, score: score + share / 2 - gap / 1000 });
    }
  }
  const pairs = [];
  const taken = new Set();
  for (const x of found.sort((a, b) => b.score - a.score)) {
    if (taken.has(x.k.id) || taken.has(x.p.id)) continue;
    taken.add(x.k.id).add(x.p.id);
    pairs.push(x);
  }
  return pairs;
}

/** 같은 결과라면 두 시장의 가격이 크게 다를 수 없습니다. 크게 다르면 다른 이벤트로 봅니다. */
function priceGap({ k, p, links }) {
  const ks = new Map(k.markets.map((m) => [m.id, m]));
  const ps = new Map(p.markets.map((m) => [m.id, m]));
  const gaps = links.flatMap(([a, b, inv]) => {
    const x = ks.get(a);
    const y = inv ? flip(ps.get(b)) : ps.get(b);
    // 호가가 벌어진 곳은 가격이라고 보기 어려워 비교에서 뺍니다.
    const wide = (q) => q.yes === null || q.no === null || q.yes + q.no - 100 > 12;
    return wide(x) || wide(y) ? [] : [Math.abs(mid(x) - mid(y))];
  });
  return gaps.length ? Math.max(...gaps) : null;
}

export function match(k, p) {
  const g = games(k, p).map((x) => ({ ...x, kind: 'game' }));
  const used = new Set(g.flatMap((x) => [x.k.id, x.p.id]));
  const all = [...g, ...topics(k, p, used).map((x) => ({ ...x, kind: 'topic' }))].map((x) => ({
    ...x,
    gap: priceGap(x),
  }));
  // 경기는 리그, 날짜, 두 팀이 모두 같아야 묶이므로 진행 중에 가격이 벌어져도 유지합니다.
  const fits = (x) => x.kind === 'game' || (x.gap !== null && x.gap <= 12);
  return { kept: all.filter(fits), dropped: all.filter((x) => !fits(x)) };
}

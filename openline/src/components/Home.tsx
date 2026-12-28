import { daysLeft, pct, releaseText, seriesName, type Side } from '../check';
import { lastChange, opinion } from '../desk';
import { date, t, tr } from '../i18n';
import { questions, type Question } from '../questions';
import { actuals, latest, nowcast, nowcastMonth, nowcasts, type Series } from '../stats';
import { topics, upcoming, type Topic, type Upcoming } from '../upcoming';
import { Icon, Spark, TopicIcon } from './Icon';
import { Outcomes } from './Outcomes';

export type Filter = 'all' | Topic;

interface Actions {
  watched: string[];
  onWatch: (id: string) => void;
  onPick: (question: string, outcome: string, side: Side) => void;
}

const topicName = (topic: Topic) => tr(topics.find(([id]) => id === topic)![1]);

/** 두 언어의 제목, 섹터, 결과 이름에서 찾습니다. */
function matches(q: Question | Upcoming, query: string) {
  const outcomes = q.outcomes.map((o) => ('label' in o ? o.label : o));
  const topic = topics.find(([id]) => id === q.topic)![1];
  const text = [q.title, topic, ...outcomes].map((x) => `${x.en} ${x.ko}`).join(' ');
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.toLowerCase().includes(word));
}

export function Home({
  filter,
  onFilter,
  query,
  ...actions
}: { filter: Filter; onFilter: (filter: Filter) => void; query: string } & Actions) {
  const search = query.trim();
  const browsing = !search && filter === 'all';
  const match = (q: Question | Upcoming) =>
    search ? matches(q, search) : filter === 'all' || q.topic === filter;
  const covered = questions.filter(match);
  const later = upcoming.filter(match);
  const featured = questions.find((q) => q.desk)!;

  return (
    <main className="home">
      <h1 className="hidden">{t('Check it before you trade it', '거래하기 전에 점검하세요')}</h1>
      {!search && (
        <div className="tabs" role="group" aria-label={t('Sectors', '섹터')}>
          {[['all', { en: 'All', ko: '전체' }] as const, ...topics].map(([id, label]) => (
            <button key={id} aria-pressed={filter === id} onClick={() => onFilter(id)}>
              {tr(label)}
            </button>
          ))}
        </div>
      )}
      {browsing && (
        <div className="lead-row">
          <Featured question={featured} {...actions} />
          <div className="aside">
            <Moved />
            <Soon />
          </div>
        </div>
      )}
      {search && (
        <h2 className="results">{t(`Results for “${search}”`, `‘${search}’ 검색 결과`)}</h2>
      )}
      <Lists
        covered={browsing ? covered.filter((q) => q !== featured) : covered}
        later={later}
        titled={browsing}
        empty={t(
          'No matching questions. Try another word.',
          '맞는 질문이 없어요. 다른 말로 찾아보세요.',
        )}
        {...actions}
      />
      <footer className="about">
        <p>
          {t(
            'Percent ranges are our own experimental calculation. Month counts show how often each result would have happened if past misses or moves repeated. Neither is a market price.',
            '퍼센트 범위는 저희가 실험 중인 계산이에요. 개월 수는 과거의 오차나 변화가 되풀이됐다면 그 결과가 나왔을 달의 수예요. 둘 다 시장 가격이 아니에요.',
          )}
        </p>
        <p>
          {t(
            'Openline takes no orders. Research only, not investment advice.',
            'Openline은 주문을 받지 않아요. 조사용이며 투자 조언이 아니에요.',
          )}
        </p>
      </footer>
    </main>
  );
}

export function Watchlist(actions: Actions) {
  const match = (q: { id: string }) => actions.watched.includes(q.id);
  return (
    <main className="home">
      <h1>{t('Watchlist', '관심')}</h1>
      <Lists
        covered={questions.filter(match)}
        later={upcoming.filter(match)}
        titled={false}
        empty={t(
          'Nothing here yet. Star a question to keep it here.',
          '아직 없어요. 별표를 누르면 여기에 모여요.',
        )}
        {...actions}
      />
    </main>
  );
}

function Featured({ question, watched, onWatch, onPick }: { question: Question } & Actions) {
  const view = opinion(question);
  return (
    <article className="featured">
      <header>
        <TopicIcon topic={question.topic} />
        <p>
          {topicName(question.topic)} · {releaseText(question)}
        </p>
        <Star on={watched.includes(question.id)} onClick={() => onWatch(question.id)} />
      </header>
      <a className="cover" href={`#${question.id}`}>
        <h2>{tr(question.title)}</h2>
        <p>{view.headline}</p>
      </a>
      <div className="split">
        <div className="trend">
          <Spark
            values={[
              ...actuals(question.series)
                .slice(-24)
                .map((p) => p.value),
              nowcast(question.series),
            ]}
          />
          <Stats question={question} />
        </div>
        <Outcomes
          question={question}
          outcomes={nearest(question)}
          onPick={(outcome, side) => onPick(question.id, outcome, side)}
        />
      </div>
    </article>
  );
}

const home: Record<Series, string> = {
  cpi: 'cpi-dec-2026',
  core: 'core-dec-2026',
  corePce: 'fed-jan-2027',
};

/** 추정치가 마지막으로 어떻게 바뀌었는지 */
function Moved() {
  return (
    <section>
      <h2>{t('Latest changes', '최근 바뀐 추정치')}</h2>
      <ul className="rows">
        {(Object.keys(home) as Series[]).map((series) => {
          const change = lastChange(series);
          if (!change) return null;
          const day = date(`${nowcastMonth.slice(0, 4)}-${change.day.replace('/', '-')}`);
          return (
            <li key={series}>
              <a href={`#${home[series]}`}>
                <span className="grow">
                  <strong>{seriesName(series)}</strong>
                  <small>
                    {day}, {pct(change.from, 2)} → {pct(change.to, 2)}
                  </small>
                </span>
                <Spark values={nowcasts(series).map((n) => n.value)} />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Soon() {
  const next = [...questions, ...upcoming]
    .filter((q) => daysLeft(q) > 0)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .slice(0, 3);
  return (
    <section>
      <h2>{t('Coming up', '곧 결과가 나와요')}</h2>
      <ul className="rows">
        {next.map((q) => (
          <li key={q.id}>
            <a href={`#${q.id}`}>
              <TopicIcon topic={q.topic} />
              <span className="grow">
                <strong>{tr(q.title)}</strong>
                <small>{date(q.at.slice(0, 10))}</small>
              </span>
              <span className="left">{releaseText(q)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Lists({
  covered,
  later,
  titled,
  empty,
  watched,
  onWatch,
  onPick,
}: { covered: Question[]; later: Upcoming[]; titled: boolean; empty: string } & Actions) {
  if (covered.length + later.length === 0) return <p className="empty">{empty}</p>;
  return (
    <>
      {covered.length > 0 && (
        <section>
          {titled && <h2>{t('Ready to check', '지금 점검할 수 있어요')}</h2>}
          <div className="cards">
            {covered.map((question) => (
              <article key={question.id} className="card">
                <header>
                  <TopicIcon topic={question.topic} />
                  <a href={`#${question.id}`}>
                    <h3>{tr(question.title)}</h3>
                    <small>
                      {date(question.at.slice(0, 10))} · {releaseText(question)}
                    </small>
                  </a>
                  <Star on={watched.includes(question.id)} onClick={() => onWatch(question.id)} />
                </header>
                <Outcomes
                  question={question}
                  outcomes={nearest(question)}
                  onPick={(outcome, side) => onPick(question.id, outcome, side)}
                />
              </article>
            ))}
          </div>
        </section>
      )}
      {later.length > 0 && (
        <section>
          {(titled || covered.length > 0) && <h2>{t('In preparation', '준비 중이에요')}</h2>}
          <ul className="rows wide">
            {later.map((q) => (
              <li key={q.id}>
                <a href={`#${q.id}`}>
                  <TopicIcon topic={q.topic} />
                  <span className="grow">
                    <strong>{tr(q.title)}</strong>
                    <small>
                      {topicName(q.topic)} · {date(q.at.slice(0, 10))}
                    </small>
                  </span>
                </a>
                <Star on={watched.includes(q.id)} onClick={() => onWatch(q.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** 카드에는 기본 선택과 이웃한 결과까지 세 개만 보여 줍니다. */
function nearest({ outcomes, start }: Question) {
  const at = outcomes.findIndex((o) => o.id === start);
  const from = Math.max(0, Math.min(at - 1, outcomes.length - 3));
  return outcomes.slice(from, from + 3);
}

export function Stats({ question }: { question: Question }) {
  const last = latest(question.series);
  return (
    <dl className="stats">
      <div>
        <dt>
          {question.series === 'corePce' ? t('Core PCE', '근원 PCE') : t('Official', '공식')},{' '}
          {date(last.month)}
        </dt>
        <dd>{pct(last.value)}</dd>
      </div>
      <div>
        <dt>
          {t('Estimate', '추정')}, {date(nowcastMonth)}
        </dt>
        <dd>{pct(nowcast(question.series), 2)}</dd>
      </div>
    </dl>
  );
}

export function Star({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      className="star"
      aria-pressed={on}
      aria-label={t('Watch this question', '관심 질문')}
      onClick={onClick}
    >
      <Icon name="star" />
    </button>
  );
}

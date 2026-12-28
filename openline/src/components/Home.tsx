import { pct, releaseText, type Side } from '../check';
import { opinion } from '../desk';
import { date, t, tr } from '../i18n';
import { questions, type Question } from '../questions';
import { latest, nowcast, nowcastMonth } from '../stats';
import { topics, upcoming, type Topic } from '../upcoming';
import { Outcomes } from './Outcomes';

export type Filter = 'all' | 'watch' | Topic;

export function Home({
  filter,
  onFilter,
  watched,
  onWatch,
  onPick,
}: {
  filter: Filter;
  onFilter: (filter: Filter) => void;
  watched: string[];
  onWatch: (id: string) => void;
  onPick: (question: string, outcome: string, side: Side) => void;
}) {
  const filters: [Filter, string][] = [
    ['all', t('All', '전체')],
    ['watch', t('Watchlist', '관심')],
    ...topics.map(([id, label]): [Filter, string] => [id, tr(label)]),
  ];
  const match = (q: { id: string; topic: Topic }) =>
    filter === 'all' || (filter === 'watch' ? watched.includes(q.id) : q.topic === filter);
  const shown = questions.filter(match);
  const later = upcoming.filter(match);

  return (
    <main className="home">
      <h1>{t('Check it before you trade it', '거래하기 전에 점검하세요')}</h1>
      <div className="filters" role="group" aria-label={t('Topics', '주제')}>
        {filters.map(([id, label]) => (
          <button key={id} aria-pressed={filter === id} onClick={() => onFilter(id)}>
            {label}
          </button>
        ))}
      </div>
      {shown.length + later.length === 0 && (
        <p className="empty">
          {t(
            'Nothing here yet. Star a question to keep it here.',
            '아직 없어요. 별표를 누르면 여기에 모여요.',
          )}
        </p>
      )}
      <div className="cards">
        {shown.map((question) => (
          <article key={question.id} className="card">
            <header>
              <a href={`#${question.id}`}>
                <h2>{tr(question.title)}</h2>
              </a>
              <Star on={watched.includes(question.id)} onClick={() => onWatch(question.id)} />
            </header>
            <Stats question={question} />
            {question.desk && (
              <p className="hint">
                {t('Our view: ', '저희 의견: ')}
                {opinion(question).headline}
              </p>
            )}
            <Outcomes
              question={question}
              outcomes={nearest(question)}
              onPick={(outcome, side) => onPick(question.id, outcome, side)}
            />
            <footer>
              <span>{date(question.at.slice(0, 10))}</span>
              <span>{releaseText(question)}</span>
            </footer>
          </article>
        ))}
        {later.map((question) => (
          <article key={question.id} className="card">
            <header>
              <a href={`#${question.id}`}>
                <h2>{tr(question.title)}</h2>
              </a>
              <Star on={watched.includes(question.id)} onClick={() => onWatch(question.id)} />
            </header>
            <p className="hint soon">{t('Desk coming later', '담당 준비 중')}</p>
            <ul className="plain-outcomes">
              {question.outcomes.map((outcome) => (
                <li key={outcome.en}>{tr(outcome)}</li>
              ))}
            </ul>
            <footer>
              <span>{date(question.at.slice(0, 10))}</span>
              <span>{releaseText(question)}</span>
            </footer>
          </article>
        ))}
      </div>
      {shown.length > 0 && (
        <p className="fine">
          {t(
            'Percent ranges are our own experimental calculation. Month counts show how often each result would have happened if past misses or moves repeated. Neither is a market price.',
            '퍼센트 범위는 저희가 실험 중인 계산이에요. 개월 수는 과거의 오차나 변화가 되풀이됐다면 그 결과가 나왔을 달의 수예요. 둘 다 시장 가격이 아니에요.',
          )}
        </p>
      )}
    </main>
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
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.600 9.700l5.800-.8z" />
      </svg>
    </button>
  );
}

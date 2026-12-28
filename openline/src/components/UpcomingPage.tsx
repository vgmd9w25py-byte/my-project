import { useState } from 'react';
import { releaseText } from '../check';
import { date, t, tr } from '../i18n';
import type { Upcoming } from '../upcoming';
import { Star } from './Home';
import { RuleCards } from './Info';

/** 담당이 없는 질문. 규칙과 지원 요청만 보여 줍니다. */
export function UpcomingPage({
  question,
  watched,
  onWatch,
}: {
  question: Upcoming;
  watched: boolean;
  onWatch: () => void;
}) {
  const [asked, setAsked] = useState(false);
  return (
    <main className="upcoming">
      <a className="back" href="#research">
        {t('All questions', '전체 질문')}
      </a>
      <header className="title">
        <div>
          <h1>{tr(question.title)}</h1>
          <p>
            {date(question.at.slice(0, 10), true)} · {releaseText(question)}
          </p>
        </div>
        <Star on={watched} onClick={onWatch} />
      </header>
      <ul className="plain-outcomes">
        {question.outcomes.map((outcome) => (
          <li key={outcome.en}>{tr(outcome)}</li>
        ))}
      </ul>
      <section>
        <h2>{t('How it’s decided', '결과가 정해지는 방식')}</h2>
        <RuleCards question={question} />
      </section>
      <section className="request">
        <h2>{t('No desk for this yet', '아직 담당이 없어요')}</h2>
        <p>
          {t(
            'We don’t have tested data here, so we show no numbers.',
            '시험을 거친 자료가 없어서 숫자를 보여 드리지 않아요.',
          )}
        </p>
        {asked ? (
          <p role="status">
            {t(
              'Design preview: the request would be sent here.',
              '화면 시안이에요. 실제로는 여기서 요청이 전달돼요.',
            )}
          </p>
        ) : (
          <button className="primary" onClick={() => setAsked(true)}>
            {t('Request a desk', '담당 요청하기')}
          </button>
        )}
      </section>
    </main>
  );
}

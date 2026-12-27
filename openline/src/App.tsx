import { useEffect, useState } from 'react';
import { Home } from './components/Home';
import { Positions } from './components/Positions';
import { QuestionPage } from './components/QuestionPage';
import { emptyDraft, priceOf, type Draft } from './components/Ticket';
import { saveLang, savedLang, setLang, t, type Lang } from './i18n';
import { usePositions } from './positions';
import { questions } from './questions';
import { nowcast } from './stats';
import { useWatched } from './watched';

/** 화면을 다시 불러와도 쓰던 내용을 잃지 않게 넘기는 값 */
export interface Saved {
  drafts?: Record<string, Draft>;
  sheet?: boolean;
}

const pageFromHash = () => location.hash.slice(1) || 'home';

export function App({ saved }: { saved: Saved }) {
  const [lang, chooseLang] = useState<Lang>(savedLang);
  setLang(lang);
  const [page, setPage] = useState(pageFromHash);
  const [drafts, setDrafts] = useState(saved.drafts ?? {});
  const [sheet, setSheet] = useState(saved.sheet ?? false);
  const [positions, setPositions] = usePositions();
  const [watched, watch] = useWatched();

  useEffect(() => {
    const go = () => {
      setPage(pageFromHash());
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
  useEffect(() => {
    window.claude?.hot?.snapshot?.(() => ({ drafts, sheet }));
  }, [drafts, sheet]);

  const question = questions.find((q) => q.id === page);
  const draftOf = (id: string) =>
    drafts[id] ?? emptyDraft(questions.find((q) => q.id === id)!.start);
  const change = (id: string, part: Partial<Draft>) =>
    setDrafts((all) => ({
      ...all,
      [id]: { ...(all[id] ?? emptyDraft(questions.find((q) => q.id === id)!.start)), ...part },
    }));
  const open = (id: string) => {
    location.hash = id;
  };

  return (
    <>
      <header className="top">
        <a className="logo" href="#home" onClick={() => setSheet(false)}>
          Openline
        </a>
        <nav>
          <a
            href="#home"
            aria-current={page !== 'positions' ? 'page' : undefined}
            onClick={() => setSheet(false)}
          >
            {t('Questions', '질문')}
          </a>
          <a
            href="#positions"
            aria-current={page === 'positions' ? 'page' : undefined}
            onClick={() => setSheet(false)}
          >
            {t('Positions', '포지션')}
            {positions.length > 0 && ` ${positions.length}`}
          </a>
        </nav>
        <button
          className="lang"
          lang={lang === 'en' ? 'ko' : 'en'}
          onClick={() => {
            const next = lang === 'en' ? 'ko' : 'en';
            saveLang(next);
            chooseLang(next);
          }}
        >
          {lang === 'en' ? '한국어' : 'English'}
        </button>
      </header>
      {question ? (
        <QuestionPage
          key={question.id}
          question={question}
          draft={draftOf(question.id)}
          sheet={sheet}
          watched={watched.includes(question.id)}
          onSheet={setSheet}
          onDraft={(part) => change(question.id, part)}
          onWatch={(on) => watch(question.id, on)}
          onSave={() => {
            const draft = draftOf(question.id);
            const price = priceOf(draft);
            if (!draft.side || price === null) return;
            const now = new Date();
            setPositions([
              {
                id: String(now.getTime()),
                question: question.id,
                outcome: draft.outcome,
                side: draft.side,
                price,
                reason: draft.reason.trim(),
                savedAt: now.toISOString(),
                nowcast: nowcast(question.series),
              },
              ...positions,
            ]);
            change(question.id, emptyDraft(question.start));
            setSheet(false);
            open('positions');
          }}
        />
      ) : page === 'positions' ? (
        <Positions
          positions={positions}
          onRemove={(id) => setPositions(positions.filter((p) => p.id !== id))}
        />
      ) : (
        <Home
          watched={watched}
          onWatch={(id) => watch(id)}
          onPick={(id, outcome, side) => {
            const same = draftOf(id).outcome === outcome;
            change(id, {
              outcome,
              side,
              decision: null,
              ...(!same && { price: '', checked: false }),
            });
            setSheet(true);
            open(id);
          }}
        />
      )}
    </>
  );
}

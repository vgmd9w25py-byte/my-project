import { useEffect, useState } from 'react';
import type { Side } from './check';
import { Home, Watchlist, type Filter } from './components/Home';
import { Icon } from './components/Icon';
import { Positions } from './components/Positions';
import { QuestionPage } from './components/QuestionPage';
import { emptyDraft, priceOf, type Draft } from './components/Ticket';
import { saveLang, savedLang, setLang, t, type Lang } from './i18n';
import { usePositions, type Position } from './positions';
import { questions } from './questions';
import { nowcast } from './stats';
import { UpcomingPage } from './components/UpcomingPage';
import { upcoming } from './upcoming';
import { loadResults, useListing } from './market';
import { useAccount } from './account';
import { replay } from './trade';
import { Markets } from './components/Markets';
import { EventPage } from './components/EventPage';
import { Portfolio } from './components/Portfolio';
import { DuetPage } from './components/DuetPage';
import { WalletPage } from './components/WalletPage';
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

  const listing = useListing();
  const account = useAccount();
  const [sector, setSector] = useState('all');
  useEffect(() => {
    if (account.place === 'db' || account.place === 'browser')
      loadResults().then((results) =>
        account
          .settle(replay(account.fills).holdings, results, new Date().toISOString())
          .catch(() => {}),
      );
    // 저장소가 정해진 뒤 한 번만 확인합니다.
  }, [account.place]);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const question = questions.find((q) => q.id === page);
  const later = upcoming.find((q) => q.id === page);
  const start = (id: string) => emptyDraft(questions.find((q) => q.id === id)!.start);
  const draftOf = (id: string): Draft => ({ ...start(id), ...drafts[id] });
  const change = (id: string, part: Partial<Draft>) =>
    setDrafts((all) => ({ ...all, [id]: { ...start(id), ...all[id], ...part } }));
  /** 저장한 포지션을 오늘 자료로 다시 점검합니다. */
  const recheck = (position: Position) => {
    change(position.question, {
      ...start(position.question),
      need: 'hold',
      outcome: position.outcome,
      side: position.side,
      price: String(position.price),
      reason: position.reason,
      position: position.id,
      checked: true,
    });
    setSheet(true);
    open(position.question);
  };
  const open = (id: string) => {
    location.hash = id;
  };

  const goHome = () => {
    setSheet(false);
    setQuery('');
    setFilter('all');
    setSector('all');
  };
  const [event, eventMarket, eventSide] = page.startsWith('m-') ? page.slice(2).split('/') : [];
  const duet = page === 'duet' || page.startsWith('duet/');
  const research = question || later || ['research', 'watch', 'positions'].includes(page);
  const places = [
    { id: 'home', icon: 'home', label: t('Markets', '마켓') },
    { id: 'portfolio', icon: 'chart', label: t('Portfolio', '투자내역') },
    { id: 'wallet', icon: 'wallet', label: t('Wallet', '지갑') },
    { id: 'research', icon: 'check', label: t('Research', '점검') },
  ] as const;
  const pick = (id: string, outcome: string, side: Side) => {
    const same = draftOf(id).outcome === outcome;
    change(id, {
      outcome,
      side,
      decision: null,
      need: 'price',
      position: null,
      ...(!same && { price: '', checked: false }),
    });
    setSheet(true);
    open(id);
  };

  return (
    <>
      <header className="top">
        <a className="logo" href="#home" onClick={goHome}>
          Openline
        </a>
        <label className="search">
          <Icon name="search" />
          <input
            id="search"
            type="search"
            autoComplete="off"
            value={query}
            placeholder={t('Search', '검색')}
            aria-label={t('Search questions', '질문 검색')}
            onChange={(e) => {
              setQuery(e.target.value);
              setSheet(false);
              if (page !== (research ? 'research' : 'home')) open(research ? 'research' : 'home');
            }}
          />
        </label>
        <nav className={question ? 'inner' : undefined}>
          {places.map(({ id, icon, label }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={
                (
                  research
                    ? id === 'research'
                    : event
                      ? id === 'home'
                      : duet
                        ? id === 'portfolio'
                        : page.split('/')[0] === id
                )
                  ? 'page'
                  : undefined
              }
              onClick={id === 'home' ? goHome : () => setSheet(false)}
            >
              <Icon name={icon} />
              {label}
            </a>
          ))}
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
          positions={positions.filter(
            (p) => p.question === question.id && question.outcomes.some((o) => o.id === p.outcome),
          )}
          onRecheck={recheck}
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
      ) : later ? (
        <UpcomingPage
          key={later.id}
          question={later}
          watched={watched.includes(later.id)}
          onWatch={() => watch(later.id)}
        />
      ) : page === 'positions' ? (
        <Positions
          positions={positions}
          onRecheck={recheck}
          onRemove={(id) => setPositions(positions.filter((p) => p.id !== id))}
        />
      ) : page === 'watch' ? (
        <Watchlist watched={watched} onWatch={(id) => watch(id)} onPick={pick} />
      ) : page === 'research' ? (
        <>
          <nav className="sub">
            <a href="#watch">{t('Watched questions', '관심 질문')}</a>
            <a href="#positions">{t('My notes', '기록한 포지션')}</a>
          </nav>
          <Home
            filter={filter}
            onFilter={setFilter}
            query={query}
            watched={watched}
            onWatch={(id) => watch(id)}
            onPick={pick}
          />
        </>
      ) : event ? (
        <EventPage
          key={page}
          id={event}
          start={
            eventMarket ? { market: eventMarket, side: eventSide === 'no' ? 'no' : 'yes' } : null
          }
          account={account}
          watched={watched.includes(event)}
          onWatch={() => watch(event)}
        />
      ) : page === 'portfolio' ? (
        <Portfolio account={account} />
      ) : duet ? (
        <DuetPage trade={page.slice(5) || null} />
      ) : page.split('/')[0] === 'wallet' ? (
        <WalletPage
          key={page}
          account={account}
          view={page === 'wallet/duet' ? 'duet' : page === 'wallet/mine' ? 'mine' : 'all'}
        />
      ) : (
        <Markets
          listing={listing}
          sector={sector}
          onSector={setSector}
          query={query}
          watched={watched}
          onWatch={(id) => watch(id)}
        />
      )}
    </>
  );
}

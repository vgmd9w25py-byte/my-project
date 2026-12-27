import { useState } from 'react';
import { MarketCard } from './components/MarketCard';
import { ResearchSheet } from './components/ResearchSheet';
import { markets, venues } from './data/markets';
import { savedLang, saveLang, setLang, t } from './i18n';
import { priceGap } from './pricing';
import { useTracked } from './tracking';
import type { Market, StepId } from './types';

const categories = [
  'All',
  'AI research',
  'Tracking',
  'Economy',
  'Politics',
  'Sports',
  'Crypto',
  'Tech',
  'Weather',
];
const venueFilters = ['Both venues', ...venues] as const;

export function App() {
  const [lang, changeLang] = useState(savedLang);
  setLang(lang);

  const [category, setCategory] = useState('All');
  const [venue, setVenue] = useState<(typeof venueFilters)[number]>('Both venues');
  const [sort, setSort] = useState('volume');
  const [query, setQuery] = useState('');
  const [tracked, toggleTracked] = useTracked();
  const [requested, setRequested] = useState<string[]>([]);
  const [open, setOpen] = useState<{ market: Market; start?: StepId } | null>(null);

  const inCategory = (market: Market) => {
    if (category === 'All') return true;
    if (category === 'Tracking') return tracked.includes(market.id);
    if (category === 'AI research') return market.covered;
    return market.category === category;
  };
  const visible = markets
    .filter(inCategory)
    .filter((market) => venue === 'Both venues' || market.prices[venue] !== null)
    .filter((market) => t(market.question).toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) =>
      sort === 'gap' ? (priceGap(b) ?? -1) - (priceGap(a) ?? -1) : b.volume - a.volume,
    );
  const otherLang = lang === 'ko' ? 'en' : 'ko';

  return (
    <>
      <header className="top">
        <div className="wrap">
          <strong className="brand">Openline</strong>
          <input
            id="search"
            type="search"
            aria-label={t('Search questions')}
            placeholder={t('Search every question')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            className="lang"
            lang={otherLang}
            onClick={() => {
              changeLang(otherLang);
              saveLang(otherLang);
            }}
          >
            {otherLang === 'en' ? 'English' : '한국어'}
          </button>
        </div>
      </header>

      <nav className="cats" aria-label={t('Categories')}>
        <div className="wrap">
          {categories.map((name) => (
            <button key={name} aria-pressed={name === category} onClick={() => setCategory(name)}>
              {t(name)}
              {name === 'Tracking' && tracked.length > 0 ? ` ${tracked.length}` : ''}
            </button>
          ))}
        </div>
      </nav>

      <main className="wrap">
        <div className="intro">
          <div>
            <h1>{t('Polymarket and Kalshi, side by side')}</h1>
            <p>{t('Open any question to research it before you decide. Sample data.')}</p>
          </div>
          <div className="tools">
            <div className="seg" role="group" aria-label={t('Venue')}>
              {venueFilters.map((name) => (
                <button key={name} aria-pressed={name === venue} onClick={() => setVenue(name)}>
                  {t(name)}
                </button>
              ))}
            </div>
            <select
              id="sort"
              aria-label={t('Sort by')}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="volume">{t('Most traded')}</option>
              <option value="gap">{t('Biggest price gap')}</option>
            </select>
          </div>
        </div>

        {visible.length > 0 ? (
          <section className="grid" aria-label={t('Questions')}>
            {visible.map((market) => (
              <MarketCard
                key={market.id}
                market={market}
                tracked={tracked.includes(market.id)}
                onOpen={(start) => setOpen({ market, start })}
                onTrack={() => toggleTracked(market.id)}
              />
            ))}
          </section>
        ) : (
          <p className="empty">
            {t(
              category === 'Tracking' && tracked.length === 0
                ? 'Nothing tracked yet. Tap the star on a question to follow it here.'
                : 'No questions match. Try another search or category.',
            )}
          </p>
        )}
      </main>

      {open && (
        <ResearchSheet
          key={open.market.id}
          market={open.market}
          start={open.start}
          tracked={tracked.includes(open.market.id)}
          requested={requested.includes(open.market.id)}
          onTrack={() => toggleTracked(open.market.id)}
          onRequest={() => setRequested([...requested, open.market.id])}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

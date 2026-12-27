import { useEffect, useRef, useState, type ReactNode } from 'react';
import { check, facts } from '../check';
import { advice, answer, deskRange, forSide, opinion, rangeText } from '../desk';
import { t, tr } from '../i18n';
import type { Position } from '../positions';
import type { Question } from '../questions';
import {
  badPrice,
  Decide,
  Facts,
  Lines,
  NotAnOrder,
  PriceField,
  priceOf,
  ReasonField,
  SaveButton,
  sideName,
  SideToggle,
  type Draft,
  type Need,
} from './Ticket';

export const needs = (): { id: Need; title: string; text: string }[] => [
  {
    id: 'decide',
    title: t('I’m still deciding', '아직 고민 중이에요'),
    text: t('Walk me through it step by step', '하나씩 같이 살펴봐요'),
  },
  {
    id: 'price',
    title: t('I have a price in mind', '보고 있는 가격이 있어요'),
    text: t('Check it against the data', '자료와 비교해 봐요'),
  },
  {
    id: 'hold',
    title: t('I already hold a position', '이미 들고 있어요'),
    text: t('See if my reason still stands', '내 이유가 아직 맞는지 봐요'),
  },
];

export function Needs({ onPick }: { onPick: (need: Need) => void }) {
  return (
    <ul className="needs">
      {needs().map((need) => (
        <li key={need.id}>
          <button onClick={() => onPick(need.id)}>
            <strong>{need.title}</strong>
            <span>{need.text}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * 담당이 이용자의 상황을 묻고 끝까지 이끄는 창.
 * 한 번에 하나만 묻고, 앞에서 고른 것은 위쪽 한 줄로 남겨 언제든 바꿀 수 있습니다.
 */
export function Help({
  question,
  draft,
  positions,
  onChange,
  onNeed,
  onOpenPosition,
  onSave,
  onWatch,
}: {
  question: Question;
  draft: Draft;
  /** 이 질문에 저장해 둔 포지션 */
  positions: Position[];
  onChange: (change: Partial<Draft>) => void;
  onNeed: (need: Need | null) => void;
  onOpenPosition: (position: Position) => void;
  onSave: () => void;
  onWatch: () => void;
}) {
  const { need, step, side } = draft;
  const outcome = question.outcomes.find((o) => o.id === draft.outcome)!;
  const price = priceOf(draft);
  const result = draft.checked && side !== null;
  const stage = result ? 'result' : need === 'decide' ? step : (need ?? 'start');

  // 단계가 바뀌면 담당의 새 말로 초점을 옮깁니다. 처음 그릴 때는 옮기지 않습니다.
  const said = useRef<HTMLHeadingElement>(null);
  const previous = useRef(stage);
  useEffect(() => {
    if (previous.current === stage) return;
    previous.current = stage;
    said.current?.focus({ preventScroll: true });
    said.current?.closest('aside')?.scrollTo(0, 0);
  }, [stage]);

  const picked = [
    (result || (need === 'decide' && step !== 'line')) && tr(outcome.label),
    (result || (need === 'decide' && step === 'price')) && side && sideName(side),
    result && price !== null && `${price}¢`,
  ].filter(Boolean);
  const back = () => {
    if (result) onChange({ checked: false, decision: null, position: null });
    else if (need === 'decide' && step !== 'line')
      onChange({ step: step === 'price' ? 'side' : 'line' });
    else onNeed(null);
  };

  const say = (title: string, body?: ReactNode) => (
    <div className="say">
      <h2 ref={said} tabIndex={-1}>
        {title}
      </h2>
      {body && <p>{body}</p>}
    </div>
  );
  const submit = (label: string) => (
    <button
      className="primary"
      disabled={!side || badPrice(draft)}
      onClick={() => onChange({ checked: true })}
    >
      {side ? label : t('Pick Yes or No', '예나 아니오를 고르세요')}
    </button>
  );
  const lineChoices = (onPick: (id: string) => void, current?: string) => (
    <div className="choices" role="group" aria-label={t('Line', '기준선')}>
      {question.outcomes.map((o) => (
        <button
          key={o.id}
          aria-pressed={current === undefined ? undefined : current === o.id}
          onClick={() => onPick(o.id)}
        >
          {tr(o.label)}
          <small>{rangeText(deskRange(question, o)!)}</small>
        </button>
      ))}
    </div>
  );

  let content: ReactNode;
  if (result) {
    const lines = check(question, outcome, side, price, draft.rulesRead);
    const view = advice(question, outcome, side, lines, need === 'hold');
    const saved = positions.some((p) => p.id === draft.position);
    content = (
      <>
        {say(view.headline, view.next)}
        {need === 'hold' && draft.reason && (
          <blockquote>
            <small>{t('Your reason', '적어 둔 이유')}</small>
            {draft.reason}
          </blockquote>
        )}
        {need === 'hold' && 'above' in outcome && (
          <p className="turn">
            <strong>{t('What would change this', '이러면 달라져요')}</strong>
            {answer('flip', question, outcome.above, side, price).text}
          </p>
        )}
        <Lines
          lines={lines}
          question={question}
          outcome={outcome}
          draft={draft}
          onChange={onChange}
        />
        <AskBox />
        {need !== 'hold' ? (
          <Decide draft={draft} onChange={onChange} onSave={onSave} onWatch={onWatch} />
        ) : saved ? (
          <p className="done">
            {t(
              'Saved. Positions shows how far the estimate has moved since.',
              '저장돼 있어요. 그 뒤 추정치가 얼마나 바뀌었는지는 포지션에서 볼 수 있어요.',
            )}
          </p>
        ) : (
          <SaveButton draft={draft} onSave={onSave} />
        )}
      </>
    );
  } else if (need === null) {
    content = (
      <>
        {say(t('How can I help?', '무엇을 도와드릴까요?'), opinion(question).detail)}
        {positions.length > 0 && (
          <ul className="needs">
            {positions.map((position) => (
              <li key={position.id}>
                <button onClick={() => onOpenPosition(position)}>
                  <strong>
                    {tr(question.outcomes.find((o) => o.id === position.outcome)!.label)}:{' '}
                    {sideName(position.side)} {position.price}¢
                  </strong>
                  <span>{t('Check my saved position', '저장한 포지션 다시 점검하기')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <Needs onPick={onNeed} />
      </>
    );
  } else if (need === 'decide' && step === 'line') {
    content = (
      <>
        {say(
          t('Which line are you looking at?', '어느 기준선을 보고 있어요?'),
          t(
            `${opinion(question).headline} The percentages are my range for Yes.`,
            `${opinion(question).headline} 퍼센트는 ‘예’가 될 범위예요.`,
          ),
        )}
        {lineChoices((id) => onChange({ outcome: id, step: 'side' }))}
      </>
    );
  } else if (need === 'decide' && step === 'side') {
    const all = facts(question, outcome);
    const yes = deskRange(question, outcome)!;
    content = (
      <>
        {say(
          t('Which way do you lean?', '어느 쪽으로 기울어요?'),
          t(
            `I put Yes at ${rangeText(yes)} and No at ${rangeText(forSide(yes, 'no'))}. Here is the case for each.`,
            `저는 ‘예’를 ${rangeText(yes)}, ‘아니오’를 ${rangeText(forSide(yes, 'no'))}로 봐요. 양쪽 근거는 이래요.`,
          ),
        )}
        {(['yes', 'no'] as const).map((s) => {
          const list = all.filter((fact) => fact.favours === s);
          return (
            <div key={s} className="case">
              {list.length ? (
                <Facts facts={list} />
              ) : (
                <p>{t('Nothing in our sources', '저희 자료에는 없어요')}</p>
              )}
              <button className={`side ${s}`} onClick={() => onChange({ side: s, step: 'price' })}>
                {s === 'yes'
                  ? t('I lean Yes', '‘예’ 쪽이에요')
                  : t('I lean No', '‘아니오’ 쪽이에요')}
              </button>
            </div>
          );
        })}
        <button
          onClick={() => {
            onWatch();
            onNeed(null);
          }}
        >
          {t('Not sure yet, add to watchlist', '아직 모르겠어요, 관심에 넣을게요')}
        </button>
      </>
    );
  } else if (need === 'decide') {
    const mine = forSide(deskRange(question, outcome)!, side!);
    content = (
      <>
        {say(
          t(`What does ${sideName(side!)} cost now?`, `지금 ‘${sideName(side!)}’가 얼마예요?`),
          t(
            `Being likely isn’t enough. Above ${mine.high}¢ the price is more than my range supports.`,
            `가능성이 높아도 비싸면 불리해요. ${mine.high}¢보다 비싸면 제 범위를 넘는 가격이에요.`,
          ),
        )}
        <PriceField
          draft={draft}
          label={t('Price you see', '보고 있는 가격')}
          onChange={onChange}
        />
        {submit(
          price === null
            ? t('Continue without a price', '가격 없이 계속하기')
            : t('Check it', '점검하기'),
        )}
      </>
    );
  } else {
    const hold = need === 'hold';
    content = (
      <>
        {say(
          hold
            ? t('What are you holding?', '무엇을 들고 있어요?')
            : t('What are you looking at?', '무엇을 보고 있어요?'),
          hold
            ? t(
                'I’ll check whether the data still supports it.',
                '지금 자료로도 여전히 맞는지 볼게요.',
              )
            : t(
                'I’ll compare it with my range and check the rules.',
                '제 범위와 비교하고 규칙까지 볼게요.',
              ),
        )}
        {lineChoices((id) => onChange({ outcome: id }), draft.outcome)}
        <SideToggle side={side} onPick={(s) => onChange({ side: s })} />
        <PriceField
          draft={draft}
          label={hold ? t('Price you paid', '들어간 가격') : t('Price you see', '보고 있는 가격')}
          onChange={onChange}
        />
        {hold && (
          <ReasonField
            draft={draft}
            onChange={onChange}
            label={t('Why did you take it?', '왜 들어갔어요?')}
          />
        )}
        {submit(hold ? t('Check my position', '내 포지션 점검하기') : t('Check it', '점검하기'))}
      </>
    );
  }

  return (
    <div className="ticket help">
      <header>
        {need === null && !result ? (
          <span className="who">{t('Inflation desk', '물가 담당')}</span>
        ) : (
          <button className="undo" onClick={back}>
            {t('Back', '뒤로')}
          </button>
        )}
        {picked.length > 0 && <span className="picked">{picked.join(' · ')}</span>}
      </header>
      {content}
      <NotAnOrder />
    </div>
  );
}

/** 직접 묻는 칸. 화면 시안이라 답 대신 agent의 답이 놓일 자리를 보여 줍니다. */
function AskBox() {
  const [text, setText] = useState('');
  const [asked, setAsked] = useState('');
  return (
    <form
      className="ask-box"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setAsked(text.trim());
        setText('');
      }}
    >
      <label htmlFor="ask">{t('Ask something else', '직접 물어보기')}</label>
      <div>
        <input
          id="ask"
          autoComplete="off"
          value={text}
          placeholder={t('What if fuel prices drop again?', '휘발유 가격이 더 내리면?')}
          onChange={(e) => setText(e.target.value)}
        />
        <button>{t('Ask', '묻기')}</button>
      </div>
      {asked && (
        <div role="status" className="slot-answer">
          <strong>{asked}</strong>
          <p>
            {t(
              'Design preview: the agent’s answer goes here, with its source and date.',
              '화면 시안이에요. agent의 답이 출처, 날짜와 함께 여기에 들어가요.',
            )}
          </p>
        </div>
      )}
    </form>
  );
}

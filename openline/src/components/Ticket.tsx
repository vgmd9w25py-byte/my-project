import { check, type Fact, type Line, type Side, type Status } from '../check';
import { date, t, tr } from '../i18n';
import type { Outcome, Question } from '../questions';
import { Asks } from './Desk';

/** 담당에게 도움받는 상황: 고민 중, 가격이 있음, 이미 들고 있음 */
export type Need = 'decide' | 'price' | 'hold';

export interface Draft {
  need: Need | null;
  /** 고민 중일 때의 단계 */
  step: 'line' | 'side' | 'price';
  outcome: string;
  side: Side | null;
  /** 입력한 그대로의 문자열 */
  price: string;
  checked: boolean;
  rulesRead: boolean;
  decision: 'confident' | 'explore' | 'pass' | null;
  reason: string;
  /** 저장된 포지션을 다시 점검하는 중이면 그 id */
  position: string | null;
}

export const emptyDraft = (outcome: string): Draft => ({
  need: null,
  step: 'line',
  outcome,
  side: null,
  price: '',
  checked: false,
  rulesRead: false,
  decision: null,
  reason: '',
  position: null,
});

export const priceOf = (draft: Draft) => {
  const price = Number(draft.price);
  return draft.price && price >= 1 && price <= 99 ? price : null;
};

export const badPrice = (draft: Draft) => draft.price !== '' && priceOf(draft) === null;

export const sideName = (side: Side) => (side === 'yes' ? t('Yes', '예') : t('No', '아니오'));

type Change = (change: Partial<Draft>) => void;

export function Facts({ facts }: { facts: Fact[] }) {
  return (
    <ul className="facts">
      {facts.map((fact) => (
        <li key={fact.text}>
          {fact.text}
          <small>
            {fact.source}, {date(fact.date, true)}
          </small>
        </li>
      ))}
    </ul>
  );
}

export function SideToggle({ side, onPick }: { side: Side | null; onPick: (side: Side) => void }) {
  return (
    <div className="toggle" role="group" aria-label={t('Your side', '내 쪽')}>
      {(['yes', 'no'] as const).map((s) => (
        <button key={s} className={`side ${s}`} aria-pressed={side === s} onClick={() => onPick(s)}>
          {sideName(s)}
        </button>
      ))}
    </div>
  );
}

export function PriceField({
  draft,
  label,
  onChange,
}: {
  draft: Draft;
  label: string;
  onChange: Change;
}) {
  const invalid = badPrice(draft);
  const step = (by: number) =>
    onChange({ price: String(Math.max(1, Math.min(99, (priceOf(draft) ?? 50) + by))) });
  return (
    <>
      <div className="price">
        <label htmlFor="price">
          {label}
          <small>{t('Optional', '선택 사항')}</small>
        </label>
        <div className="stepper">
          <button aria-label={t('Lower price', '가격 내리기')} onClick={() => step(-1)}>
            −
          </button>
          <input
            id="price"
            inputMode="numeric"
            autoComplete="off"
            placeholder="50"
            value={draft.price}
            aria-invalid={invalid}
            aria-describedby={invalid ? 'price-error' : undefined}
            onChange={(e) => onChange({ price: e.target.value.replace(/\D/g, '').slice(0, 2) })}
          />
          <span>¢</span>
          <button aria-label={t('Raise price', '가격 올리기')} onClick={() => step(1)}>
            +
          </button>
        </div>
      </div>
      {invalid && (
        <p id="price-error" className="error">
          {t('Enter a price from 1 to 99.', '1에서 99 사이로 입력하세요.')}
        </p>
      )}
    </>
  );
}

export function ReasonField({
  draft,
  label,
  onChange,
}: {
  draft: Draft;
  label: string;
  onChange: Change;
}) {
  return (
    <div className="save">
      <label htmlFor="reason">{label}</label>
      <textarea
        id="reason"
        rows={2}
        value={draft.reason}
        onChange={(e) => onChange({ reason: e.target.value })}
      />
    </div>
  );
}

const statusLabel = (status: Status) =>
  status === 'checked'
    ? t('Checked', '확인됨')
    : status === 'caution'
      ? t('Caution', '주의')
      : t('Unknown', '모름');

/** 다섯 줄 점검. 줄을 열면 자세한 설명과 이어지는 질문이 나옵니다. */
export function Lines({
  lines,
  question,
  outcome,
  draft,
  onChange,
}: {
  lines: Line[];
  question: Question;
  outcome: Outcome;
  draft: Draft;
  onChange: Change;
}) {
  return (
    <div className="lines">
      {lines.map((line) => (
        <details key={line.id} name="line">
          <summary>
            <span className="name">{line.label}</span>
            <span className={`status ${line.status}`}>{statusLabel(line.status)}</span>
            <span className="summary">{line.summary}</span>
          </summary>
          <p>{line.detail}</p>
          {line.facts.length > 0 && <Facts facts={line.facts} />}
          <Asks
            line={line.id}
            question={question}
            outcome={outcome}
            side={draft.side!}
            price={priceOf(draft)}
          />
          {line.id === 'rules' && (
            <label className="confirm">
              <input
                id="rules-read"
                type="checkbox"
                checked={draft.rulesRead}
                onChange={(e) => onChange({ rulesRead: e.target.checked })}
              />
              {t('I read the rules on my contract', '내 계약의 규칙을 읽었어요')}
            </label>
          )}
        </details>
      ))}
    </div>
  );
}

export function Decide({
  draft,
  onChange,
  onSave,
  onWatch,
}: {
  draft: Draft;
  onChange: Change;
  onSave: () => void;
  onWatch: () => void;
}) {
  if (draft.decision === null)
    return (
      <div className="decide">
        <p>{t('Where do you stand?', '어떻게 할까요?')}</p>
        <button onClick={() => onChange({ decision: 'confident' })}>
          {t('I’m confident', '확신이 들어요')}
        </button>
        <button
          onClick={() => {
            onWatch();
            onChange({ decision: 'explore' });
          }}
        >
          {t('Look further', '더 알아볼래요')}
        </button>
        <button onClick={() => onChange({ decision: 'pass' })}>{t('Pass', '넘길래요')}</button>
      </div>
    );
  if (draft.decision === 'confident')
    return (
      <>
        <ReasonField
          draft={draft}
          onChange={onChange}
          label={t(
            'Why? You’ll see this if the data changes.',
            '이유를 남겨 두면 자료가 바뀔 때 다시 볼 수 있어요.',
          )}
        />
        <SaveButton draft={draft} onSave={onSave} />
      </>
    );
  return (
    <p className="done" role="status">
      {draft.decision === 'explore'
        ? t(
            'Added to your watchlist. The evidence and past figures are on this page.',
            '관심 목록에 넣었어요. 근거와 과거 수치는 이 화면에 있어요.',
          )
        : t(
            'Passed. Skipping a trade is a decision too.',
            '넘겼어요. 거래하지 않는 것도 결정이에요.',
          )}
    </p>
  );
}

export function SaveButton({ draft, onSave }: { draft: Draft; onSave: () => void }) {
  const ready = priceOf(draft) !== null;
  return (
    <button className="primary" disabled={!ready} onClick={onSave}>
      {ready
        ? t('Save to my positions', '내 포지션에 저장')
        : t('Enter your price to save', '저장하려면 가격을 입력하세요')}
    </button>
  );
}

export const NotAnOrder = () => (
  <p className="fine">
    {t(
      'This isn’t an order. Research only, not investment advice.',
      '주문이 아니에요. 조사용이며 투자 조언이 아니에요.',
    )}
  </p>
);

/** 담당이 없는 질문의 점검창. 주문을 받지 않고, 거래 전에 볼 다섯 가지를 점검합니다. */
export function Ticket({
  question,
  draft,
  onChange,
  onSave,
  onWatch,
}: {
  question: Question;
  draft: Draft;
  onChange: Change;
  onSave: () => void;
  onWatch: () => void;
}) {
  const outcome = question.outcomes.find((o) => o.id === draft.outcome)!;
  const lines =
    draft.checked && draft.side
      ? check(question, outcome, draft.side, priceOf(draft), draft.rulesRead)
      : null;
  const cautions = lines?.filter((line) => line.status === 'caution').length ?? 0;

  return (
    <div className="ticket">
      <header>
        <small>{tr(question.title)}</small>
        <h2>{tr(outcome.label)}</h2>
      </header>
      <SideToggle side={draft.side} onPick={(side) => onChange({ side, decision: null })} />
      <PriceField draft={draft} label={t('Price you see', '보고 있는 가격')} onChange={onChange} />
      {!lines && (
        <button
          className="primary"
          disabled={!draft.side || badPrice(draft)}
          onClick={() => onChange({ checked: true })}
        >
          {draft.side
            ? t('Check before you trade', '거래 전에 점검하기')
            : t('Pick Yes or No', '예나 아니오를 고르세요')}
        </button>
      )}
      {lines && (
        <>
          <p className="verdict">
            {cautions
              ? t(
                  cautions === 1 ? '1 thing to look at' : `${cautions} things to look at`,
                  `살펴볼 점 ${cautions}개`,
                )
              : t('Nothing stands out', '특별히 걸리는 점이 없어요')}
          </p>
          <Lines
            lines={lines}
            question={question}
            outcome={outcome}
            draft={draft}
            onChange={onChange}
          />
          <Decide draft={draft} onChange={onChange} onSave={onSave} onWatch={onWatch} />
        </>
      )}
      <NotAnOrder />
    </div>
  );
}

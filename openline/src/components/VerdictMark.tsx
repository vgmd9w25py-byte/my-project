import { t } from '../i18n';
import type { Verdict } from '../types';

export function VerdictMark({ verdict }: { verdict: Verdict }) {
  return <b className={`mark ${verdict}`}>{t(verdict === 'caution' ? 'Caution' : 'Checked')}</b>;
}

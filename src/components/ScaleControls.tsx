import { translate } from '../i18n';
import type { Language, MessageKey } from '../i18n';
import { BOARD_SCALE_MIN, BOARD_SCALE_MAX, TEXT_SCALE_MIN, TEXT_SCALE_MAX, SCALE_STEP } from '../scale';

interface Props {
  lang: Language;
  kind: 'board' | 'text';
  value: number;
  onChange: (value: number) => void;
}

/** Buttons rather than a drag-only slider: usable with touch, keyboard and screen readers. */
export function ScaleControls({ lang, kind, value, onChange }: Props) {
  const t = (key: MessageKey) => translate(lang, key);
  const title = kind === 'board' ? t('scale.board') : t('scale.text');
  const min = kind === 'board' ? BOARD_SCALE_MIN : TEXT_SCALE_MIN;
  const max = kind === 'board' ? BOARD_SCALE_MAX : TEXT_SCALE_MAX;
  return (
    <div className="scale-controls" role="group" aria-label={title}>
      <button type="button" className="ctrl-btn scale-step" onClick={() => onChange(Math.max(min, value - SCALE_STEP))}
        disabled={value <= min} aria-label={title + ': ' + t('scale.decrease')} title={t('scale.decrease')}>−</button>
      <button type="button" className="ctrl-btn scale-value" onClick={() => onChange(100)}
        aria-label={title + ': ' + t('scale.reset') + ' (' + value + '%)'} title={t('scale.reset')}>{value}%</button>
      <button type="button" className="ctrl-btn scale-step" onClick={() => onChange(Math.min(max, value + SCALE_STEP))}
        disabled={value >= max} aria-label={title + ': ' + t('scale.increase')} title={t('scale.increase')}>+</button>
    </div>
  );
}

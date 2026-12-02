import { performanceReport } from '../performance';
import type { PerformanceRow } from '../performance';
import { describeContext, contextTheme } from '../playContext';
import { translate } from '../i18n';
import type { Language, MessageKey } from '../i18n';
import type { GameRecord } from '../stats';

export function PerformancePanel({ history, lang }: { history: readonly GameRecord[]; lang: Language }) {
  const t = (k: MessageKey, p?: Record<string, string | number>) => translate(lang, k, p);
  const fmt = (v: number | null, digits = 1) => v === null ? '—' : new Intl.NumberFormat(lang, { maximumFractionDigits: digits }).format(v);
  const group = (g: PerformanceRow) => t('perf.group', { n: g.games, m: fmt(g.median), q: fmt(g.q1) + '–' + fmt(g.q3), e: fmt(g.pointsPerMove, 2) });
  return <>
    <h3 className="stats-subtitle">{t('perf.title')}</h3>
    <p className="modal-text">{t('perf.note')}</p>
    {performanceReport(history).map((p) => <section key={p.mode}>
      <h4>{t(`mode.${p.mode}` as MessageKey)}</h4>
      <p className="modal-text">{t('perf.sample', { n: p.all.games, a: p.abandoned, k: p.known })}</p>
      {p.all.games > 0 && <dl className="stats-grid">
        {([
          ['perf.median', fmt(p.all.median)], ['perf.range', fmt(p.all.q1) + '–' + fmt(p.all.q3)],
          ['perf.best', fmt(p.all.best)], ['perf.efficiency', fmt(p.all.pointsPerMove, 2)],
          ['perf.minute', fmt(p.all.pointsPerMinute)], ['perf.coverage', p.all.timedCoverage === null ? '—' : fmt(p.all.timedCoverage) + '%'],
        ] as [MessageKey, string][]).map(([k, v]) => <div className="stats-card" key={k}><dt>{t(k)}</dt><dd>{v}</dd></div>)}
      </dl>}
      {p.recent && <p className="modal-text">{t('perf.recent', { n: p.recent.n })}: {fmt(p.recent.previous)} → {fmt(p.recent.latest)}</p>}
      {p.known === 0 ? <p className="modal-text">{t('perf.unknown')}</p> : <>
        <h4>{t('perf.themes')}</h4>
        {p.themes.map((g) => <p className="modal-text" key={g.key}><strong>{t(`theme.${g.key}` as MessageKey)}</strong> · {group(g)}{g.games < 10 ? ' · ' + t('perf.small') : ''}</p>)}
        <details><summary>{t('perf.configurations')}</summary>
          {p.configurations.map((g) => <p className="modal-text" key={g.key}><strong>{t(`theme.${contextTheme(g.key)}` as MessageKey)}</strong> · {describeContext(g.key)} · {group(g)}{g.games < 10 ? ' · ' + t('perf.small') : ''}</p>)}
        </details>
      </>}
    </section>)}
  </>;
}

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import {
  PROHIBITION_TYPE_META,
  RULE_LEVEL_META,
  type DisplayFiqhRule,
} from '../../lib/fiqhConstants';

export interface RuleCardProps {
  rule: DisplayFiqhRule;
  highlighted?: boolean;
}

function levelBadgeClass(tone: 'accent' | 'danger' | 'neutral'): string {
  switch (tone) {
    case 'danger':
      return 'border-danger/40 bg-danger/10 text-danger';
    case 'accent':
      return 'border-accent/40 bg-accent-soft text-accent';
    case 'neutral':
      return 'border-line bg-surface-2 text-muted';
  }
}

/**
 * Expandable Mazhab Syafi'i ruling card with level badge, optional Itlaf /
 * Taroffuh penalty badge, penalty summary, and official source link.
 */
export function RuleCard({ rule, highlighted = false }: RuleCardProps) {
  const [expanded, setExpanded] = useState(highlighted);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!highlighted) return;
    setExpanded(true);
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlighted]);

  const levelMeta = RULE_LEVEL_META[rule.level];
  const prohibMeta = rule.prohibitionType ? PROHIBITION_TYPE_META[rule.prohibitionType] : null;

  return (
    <article
      ref={cardRef}
      id={`rule-${rule.id}`}
      className={[
        'rounded-2xl border bg-surface transition-colors',
        highlighted ? 'border-accent ring-2 ring-accent/30' : 'border-line',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="tap-target flex w-full items-start justify-between gap-3 p-4 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${levelBadgeClass(levelMeta.tone)}`}
            >
              {levelMeta.shortLabel}
            </span>
            {prohibMeta && (
              <span
                className={[
                  'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide',
                  rule.prohibitionType === 'ITLAF'
                    ? 'border-danger/50 bg-danger/15 text-danger'
                    : rule.prohibitionType === 'TAROFFUH'
                      ? 'border-accent/50 bg-accent-soft text-accent'
                      : 'border-line bg-surface-2 text-fg',
                ].join(' ')}
              >
                {prohibMeta.shortLabel}
              </span>
            )}
            {rule.isPlaceholder && (
              <span className="inline-flex items-center rounded-full border border-dashed border-line px-2 py-0.5 text-[10px] font-semibold text-muted">
                Phase 5 entry
              </span>
            )}
          </div>

          <h3 className="text-sm font-bold leading-snug text-fg break-words">{rule.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">{rule.summary}</p>
          {rule.titleMs && (
            <p className="mt-1.5 text-[11px] leading-snug text-muted/85">
              <span className="font-semibold">BM:</span> {rule.titleMs}
            </p>
          )}
        </div>

        <span
          aria-hidden="true"
          className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted"
        >
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </span>
      </button>

      {expanded && (
        <div className="space-y-2.5 border-t border-line px-4 pb-4 pt-3">
          {prohibMeta && (
            <div className="rounded-xl border border-line bg-bg px-3 py-2.5 text-xs leading-relaxed">
              <p className="font-bold text-fg">{prohibMeta.label}</p>
              <p className="mt-0.5 text-muted">{prohibMeta.forgetRule}</p>
            </div>
          )}

          {rule.details ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-fg/90">{rule.details}</p>
          ) : (
            <p className="rounded-xl border border-dashed border-line bg-bg px-3 py-2.5 text-xs leading-relaxed text-muted">
              Full vetted ruling text is awaiting manual entry in{' '}
              <span className="font-mono">src/data/fiqhRules.json</span> (id:{' '}
              <span className="font-mono">{rule.id}</span>). Open the official Malaysian source
              below to verify &amp; transcribe in Phase 5.
            </p>
          )}

          {rule.penaltyIfViolated && (
            <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs leading-relaxed text-fg">
              <span className="font-bold">If violated:</span> {rule.penaltyIfViolated}
            </p>
          )}

          {(rule.titleMs || rule.summaryMs) && (
            <div className="rounded-xl border border-line bg-bg px-3 py-2.5 text-xs leading-relaxed">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                Bahasa Melayu
              </p>
              {rule.titleMs && <p className="mt-0.5 font-semibold text-fg">{rule.titleMs}</p>}
              {rule.summaryMs && <p className="mt-0.5 text-muted">{rule.summaryMs}</p>}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <span className="text-muted">Source: {rule.sourceCitation}</span>
            {rule.sourceUrl && (
              <a
                href={rule.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-accent underline underline-offset-2 hover:opacity-80"
              >
                Official reference
                <ExternalLink aria-hidden="true" size={13} />
              </a>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

export default RuleCard;

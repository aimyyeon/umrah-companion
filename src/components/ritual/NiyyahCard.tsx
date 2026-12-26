import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Info, Sparkles } from 'lucide-react';
import verifiedDuasRaw from '../../data/verifiedDuas.json';
import verifiedDuasMsRaw from '../../data/verifiedDuasMs.json';
import { useT } from '../../lib/i18n';
import { ArabicText } from '../ArabicText';

interface RawDuaEntry {
  id: string;
  title: string;
  arabic?: string;
  transliteration?: string;
  translation?: string;
  body?: string;
  sourceCitation?: string;
  sourceUrl?: string;
  placementReason?: string;
}

interface DuaMsEntry {
  title?: string;
  translation?: string;
  body?: string;
  placementReason?: string;
}

const DUAS_BY_ID = new Map<string, RawDuaEntry>(
  (verifiedDuasRaw as RawDuaEntry[]).map((d) => [d.id, d]),
);
const DUAS_MS = verifiedDuasMsRaw as Record<string, DuaMsEntry>;

export interface NiyyahCardProps {
  duaId: 'dua-tawaf-niat' | 'dua-sai-niat' | 'dua-tawaf-wada-niat';
  /** Legal status badge in Mazhab Syafi'i. */
  statusBadge: string;
  statusBadgeMs: string;
  statusTone?: 'required' | 'recommended';
  /** Short location/timing cue shown next to the badge. */
  whereCue: string;
  whereCueMs: string;
  /** Whether the full card starts expanded (e.g. true on Lap 1, false on Laps 2..7). */
  defaultExpanded?: boolean;
}

/**
 * Prominent Mazhab Syafi'i Niyyah card rendered directly inside Tawaf, Sa'ie,
 * and Tawaf Wada' ritual stages — includes verified Arabic, transliteration,
 * translation, "Why placed here?" explanation, and official citation + link.
 */
export function NiyyahCard({
  duaId,
  statusBadge,
  statusBadgeMs,
  statusTone = 'recommended',
  whereCue,
  whereCueMs,
  defaultExpanded = true,
}: NiyyahCardProps) {
  const { isMs, t } = useT();
  const [expanded, setExpanded] = useState(defaultExpanded);

  useEffect(() => {
    setExpanded(defaultExpanded);
  }, [defaultExpanded]);

  const base = DUAS_BY_ID.get(duaId);
  if (!base) return null;
  const ms = isMs ? DUAS_MS[duaId] : undefined;

  const title = ms?.title ?? base.title;
  const translation = ms?.translation ?? base.translation;
  const placementReason = ms?.placementReason ?? base.placementReason;
  const badgeText = isMs ? statusBadgeMs : statusBadge;
  const cueText = isMs ? whereCueMs : whereCue;

  return (
    <section
      aria-label={title}
      className={[
        'rounded-2xl border p-4',
        statusTone === 'required'
          ? 'border-accent/60 bg-accent-soft/45'
          : 'border-accent/40 bg-surface',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-start justify-between gap-2 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={[
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide',
                statusTone === 'required'
                  ? 'border-accent bg-accent text-accent-fg'
                  : 'border-accent/40 bg-accent-soft text-accent',
              ].join(' ')}
            >
              <Sparkles aria-hidden="true" size={10} />
              {badgeText}
            </span>
            <span className="text-[11px] font-semibold text-muted">{cueText}</span>
          </div>
          <h3 className="mt-1.5 text-sm font-bold leading-snug text-fg">{title}</h3>
        </div>
        <span
          aria-hidden="true"
          className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted"
        >
          {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 space-y-2.5 border-t border-line/80 pt-3">
          {base.arabic && (
            <div className="rounded-xl border border-line bg-bg px-3.5 py-3">
              <ArabicText as="p" className="text-right text-fg">
                {base.arabic}
              </ArabicText>
              {base.transliteration && (
                <p className="mt-2 text-[13px] italic leading-relaxed text-muted">
                  {base.transliteration}
                </p>
              )}
              {translation && (
                <p className="mt-2 text-sm leading-relaxed text-fg/95">{translation}</p>
              )}
            </div>
          )}

          {placementReason && (
            <div className="flex items-start gap-2 rounded-xl border border-line bg-bg/80 px-3 py-2.5 text-xs leading-relaxed text-fg/90">
              <Info aria-hidden="true" size={14} className="mt-0.5 shrink-0 text-accent" />
              <p>
                <span className="font-bold text-fg">
                  {t('Why placed here:', 'Mengapa diletakkan di sini:')}
                </span>{' '}
                {placementReason}
              </p>
            </div>
          )}

          {(base.sourceCitation || base.sourceUrl) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] leading-relaxed text-muted">
              {base.sourceCitation && (
                <span>
                  <span className="font-semibold text-fg/80">{t('Source:', 'Sumber:')}</span>{' '}
                  {base.sourceCitation}
                </span>
              )}
              {base.sourceUrl && (
                <a
                  href={base.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-accent underline underline-offset-2 hover:opacity-80"
                >
                  {t('Official reference', 'Rujukan rasmi')}
                  <ExternalLink aria-hidden="true" size={12} />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default NiyyahCard;

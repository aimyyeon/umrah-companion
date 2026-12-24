import { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  MapPin,
  Pencil,
} from 'lucide-react';
import { ArabicText } from '../ArabicText';
import {
  PRIORITY_THEMES,
  WHEN_FLAG_BADGE_CLASS,
  WHERE_FLAG_BADGE_CLASS,
  getPriorityLabel,
  getSolatStageLabel,
  getWhenLabel,
  getWhereLabel,
  localizeSolatForDisplay,
} from '../../lib/solatSunatConstants';
import { useT } from '../../lib/i18n';
import type { SolatSunatItem } from '../../types/umrah';

export interface SolatSunatCardProps {
  item: SolatSunatItem;
  reorderMode: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onEdit: (item: SolatSunatItem) => void;
  onToggleCompleted: (item: SolatSunatItem) => void;
  onMoveUp: (item: SolatSunatItem) => void;
  onMoveDown: (item: SolatSunatItem) => void;
}

export function SolatSunatCard({
  item,
  reorderMode,
  canMoveUp,
  canMoveDown,
  onEdit,
  onToggleCompleted,
  onMoveUp,
  onMoveDown,
}: SolatSunatCardProps) {
  const { lang, t } = useT();
  const [expanded, setExpanded] = useState(false);

  const display = localizeSolatForDisplay(item, lang);
  const title = display.title.trim() || t('Untitled Solat Sunat', 'Solat Sunat tanpa tajuk');
  const priorityTheme = PRIORITY_THEMES[item.priority];
  const isCompleted = item.isCompleted;

  const hasExtraDetails = Boolean(
    item.niatArabic ||
      item.niatTransliteration ||
      display.niatMeaning ||
      display.recommendedSurahs ||
      display.notes ||
      item.sourceCitation,
  );

  return (
    <article
      className={[
        'rounded-2xl border border-l-4 p-3.5 transition-colors',
        priorityTheme.borderLeftClass,
        isCompleted ? 'border-accent/50 bg-accent-soft/35' : 'border-line bg-surface',
      ].join(' ')}
    >
      {/* Top row: done checkbox + title + raka'at + edit/reorder */}
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          role="checkbox"
          aria-checked={isCompleted}
          aria-label={`${
            isCompleted
              ? t('Mark as not yet prayed', 'Tanda belum ditunaikan')
              : t('Mark as prayed', 'Tanda sudah ditunaikan')
          }: ${title}`}
          onClick={() => onToggleCompleted(item)}
          className={[
            'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
            isCompleted
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-line bg-bg text-transparent hover:border-accent',
          ].join(' ')}
        >
          <Check aria-hidden="true" size={13} strokeWidth={3} />
        </button>

        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3
              className={[
                'text-sm font-bold leading-snug break-words',
                isCompleted ? 'text-muted line-through decoration-muted/60' : 'text-fg',
              ].join(' ')}
            >
              {title}
            </h3>
            {display.rakaat && (
              <span className="inline-flex shrink-0 items-center rounded-full border border-line bg-bg px-2 py-0.5 text-[10px] font-bold text-fg/85">
                {display.rakaat}
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${priorityTheme.badgeClass}`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${priorityTheme.dotClass}`}
              />
              {getPriorityLabel(item.priority, lang)}
            </span>
            {item.isCustom && (
              <span className="inline-flex items-center rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-muted">
                {t('Personal', 'Peribadi')}
              </span>
            )}
            {isCompleted && (
              <span className="inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-fg">
                {t('Done', 'Selesai')}
              </span>
            )}
          </div>
        </div>

        {reorderMode ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onMoveUp(item)}
              disabled={!canMoveUp}
              aria-label={`${t('Move up', 'Naikkan')}: ${title}`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-bg text-fg transition-colors hover:border-accent disabled:opacity-30"
            >
              <ChevronUp aria-hidden="true" size={18} />
            </button>
            <button
              type="button"
              onClick={() => onMoveDown(item)}
              disabled={!canMoveDown}
              aria-label={`${t('Move down', 'Turunkan')}: ${title}`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-bg text-fg transition-colors hover:border-accent disabled:opacity-30"
            >
              <ChevronDown aria-hidden="true" size={18} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onEdit(item)}
            aria-label={`${t('Edit Solat Sunat', 'Sunting Solat Sunat')}: ${title}`}
            title={t('Edit', 'Sunting')}
            className="flex h-7 shrink-0 items-center gap-1 rounded-lg border border-line bg-bg px-2 text-[11px] font-semibold text-muted transition-colors hover:border-accent hover:text-fg"
          >
            <Pencil aria-hidden="true" size={12} />
            <span>{t('Edit', 'Sunting')}</span>
          </button>
        )}
      </div>

      {/* Prominent WHEN & WHERE Flags */}
      <div className="mt-3 grid gap-2 rounded-xl border border-line/80 bg-bg p-3">
        {/* WHEN Flag */}
        <div className="flex items-start gap-2">
          <span
            className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${WHEN_FLAG_BADGE_CLASS}`}
          >
            <Clock aria-hidden="true" size={11} />
            {t('When', 'Bila')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold leading-snug text-fg">
              {getWhenLabel(item.whenFlag, lang)}
            </p>
            {display.whenNote && (
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{display.whenNote}</p>
            )}
          </div>
        </div>

        <div className="h-px bg-line/60" aria-hidden="true" />

        {/* WHERE Flag */}
        <div className="flex items-start gap-2">
          <span
            className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${WHERE_FLAG_BADGE_CLASS}`}
          >
            <MapPin aria-hidden="true" size={11} />
            {t('Where', 'Di Mana')}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-1">
              {item.whereFlags.map((w) => (
                <span
                  key={w}
                  className="inline-flex items-center rounded-md bg-surface-2 px-1.5 py-0.5 text-xs font-bold leading-snug text-fg"
                >
                  {getWhereLabel(w, lang)}
                </span>
              ))}
            </div>
            {display.whereNote && (
              <p className="mt-1 text-xs leading-relaxed text-muted">{display.whereNote}</p>
            )}
          </div>
        </div>

        {/* Optional pinned ritual stage indicators */}
        {item.pinnedStages.length > 0 && (
          <>
            <div className="h-px bg-line/60" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-accent">
                <Flag aria-hidden="true" size={11} />
                {t('Flagged on stage:', 'Ditanda pada tahap:')}
              </span>
              {item.pinnedStages.map((stage) => (
                <span
                  key={stage}
                  className="inline-flex items-center rounded-full border border-accent/40 bg-accent-soft/60 px-2 py-0.5 text-[10px] font-bold text-accent"
                >
                  {getSolatStageLabel(stage, lang)}
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Expandable Niat, Surahs & Notes */}
      {hasExtraDetails && (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border border-line/80 bg-bg px-3 py-1.5 text-xs font-bold text-accent transition-colors hover:border-accent"
          >
            <span className="inline-flex items-center gap-1.5">
              <BookOpen aria-hidden="true" size={14} />
              {expanded
                ? t('Hide niat & guide', 'Sembunyikan niat & panduan')
                : t('View niat, surahs & guide', 'Lihat niat, surah & panduan')}
            </span>
            {expanded ? (
              <ChevronUp aria-hidden="true" size={15} />
            ) : (
              <ChevronDown aria-hidden="true" size={15} />
            )}
          </button>

          {expanded && (
            <div className="mt-2 space-y-2.5 rounded-xl border border-line/80 bg-bg p-3.5">
              {(item.niatArabic || item.niatTransliteration || display.niatMeaning) && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    {t('Niat (Intention)', 'Lafaz Niat')}
                  </p>
                  {item.niatArabic && (
                    <ArabicText as="p" className="mt-1">
                      {item.niatArabic}
                    </ArabicText>
                  )}
                  {item.niatTransliteration && (
                    <p className="mt-1 text-xs italic leading-relaxed text-muted">
                      {item.niatTransliteration}
                    </p>
                  )}
                  {display.niatMeaning && (
                    <p className="mt-1 text-sm leading-relaxed text-fg/90">
                      {display.niatMeaning}
                    </p>
                  )}
                </div>
              )}

              {display.recommendedSurahs && (
                <div className="rounded-lg bg-surface-2 px-3 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                    {t('Recommended Surahs', 'Surah Digalakkan')}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold leading-relaxed text-fg">
                    {display.recommendedSurahs}
                  </p>
                </div>
              )}

              {display.notes && (
                <p className="whitespace-pre-line text-xs leading-relaxed text-fg/90">
                  {display.notes}
                </p>
              )}

              {item.sourceCitation && (
                <p className="text-[11px] text-muted">
                  {t('Source:', 'Sumber:')} {item.sourceCitation}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export default SolatSunatCard;

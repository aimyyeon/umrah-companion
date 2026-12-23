import { Check, ChevronDown, ChevronUp, LockKeyhole, MapPin, Pencil } from 'lucide-react';
import { ArabicText } from '../ArabicText';
import {
  getCategoryFlagTheme,
  getCategoryLabel,
  getLocationLabel,
  localizeDuaForDisplay,
} from '../../lib/duaConstants';
import { useT } from '../../lib/i18n';
import type { UnifiedDuaItem } from '../../types/umrah';

export interface DuaCardProps {
  dua: UnifiedDuaItem;
  reorderMode: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onPreview: (dua: UnifiedDuaItem) => void;
  onEdit: (dua: UnifiedDuaItem) => void;
  onToggleCompleted: (dua: UnifiedDuaItem) => void;
  onMoveUp: (dua: UnifiedDuaItem) => void;
  onMoveDown: (dua: UnifiedDuaItem) => void;
}

export function DuaCard({
  dua,
  reorderMode,
  canMoveUp,
  canMoveDown,
  onPreview,
  onEdit,
  onToggleCompleted,
  onMoveUp,
  onMoveDown,
}: DuaCardProps) {
  const { lang, t } = useT();
  const display = localizeDuaForDisplay(dua, lang);
  const title = display.title.trim() || t('Untitled dua', 'Doa tanpa tajuk');
  const bodyText =
    display.body?.trim() ||
    display.translation?.trim() ||
    display.personalNotes?.trim() ||
    '';
  const isSeeded = !dua.isCustom;
  const isCompleted = dua.isCompleted;
  const extraPins = Math.max(0, dua.pinnedLocations.length - 2);
  const flag = getCategoryFlagTheme(dua.category);

  return (
    <article
      className={[
        'rounded-2xl border border-l-4 p-3.5 transition-colors',
        flag.borderLeftClass,
        isCompleted ? 'border-accent/50 bg-accent-soft/40' : 'border-line bg-surface',
      ].join(' ')}
    >
      {/* Top row: Prayed checkbox + compact title/badges + Edit (or reorder) button */}
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          role="checkbox"
          aria-checked={isCompleted}
          aria-label={`${
            isCompleted
              ? t('Mark as not yet prayed', 'Tanda belum dibaca')
              : t('Mark as prayed', 'Tanda sudah dibaca')
          }: ${title}`}
          onClick={() => onToggleCompleted(dua)}
          className={[
            'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
            isCompleted
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-line bg-bg text-transparent hover:border-accent',
          ].join(' ')}
        >
          <Check aria-hidden="true" size={13} strokeWidth={3} />
        </button>

        {reorderMode ? (
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3
                className={[
                  'text-sm font-bold leading-snug break-words',
                  isCompleted ? 'text-muted' : 'text-fg',
                ].join(' ')}
              >
                {title}
              </h3>
              {isSeeded && (
                <span
                  title={t(
                    'Verified dua — original Arabic is protected',
                    'Doa sahih — teks Arab asal dilindungi',
                  )}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent"
                >
                  <LockKeyhole aria-hidden="true" size={10} />
                  {t('Verified', 'Sahih')}
                </span>
              )}
            </div>
            {display.requesterName && (
              <p className="mt-0.5 text-[11px] font-medium text-accent">
                {t('From', 'Daripada')} {display.requesterName}
              </p>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onPreview(dua)}
            aria-label={`${t('Read dua in large view', 'Baca doa dalam paparan besar')}: ${title}`}
            className="min-w-0 flex-1 rounded-lg pt-0.5 text-left"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <h3
                className={[
                  'text-sm font-bold leading-snug break-words',
                  isCompleted ? 'text-muted' : 'text-fg',
                ].join(' ')}
              >
                {title}
              </h3>
              {isSeeded && (
                <span
                  title={t(
                    'Verified dua — original Arabic is protected',
                    'Doa sahih — teks Arab asal dilindungi',
                  )}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent"
                >
                  <LockKeyhole aria-hidden="true" size={10} />
                  {t('Verified', 'Sahih')}
                </span>
              )}
            </div>
            {display.requesterName && (
              <p className="mt-0.5 text-[11px] font-medium text-accent">
                {t('From', 'Daripada')} {display.requesterName}
              </p>
            )}
          </button>
        )}

        {reorderMode ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onMoveUp(dua)}
              disabled={!canMoveUp}
              aria-label={`${t('Move up', 'Naikkan')}: ${title}`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-bg text-fg transition-colors hover:border-accent disabled:opacity-30"
            >
              <ChevronUp aria-hidden="true" size={18} />
            </button>
            <button
              type="button"
              onClick={() => onMoveDown(dua)}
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
            onClick={() => onEdit(dua)}
            aria-label={`${t('Edit dua', 'Sunting doa')}: ${title}`}
            title={t('Edit dua', 'Sunting doa')}
            className="flex h-7 shrink-0 items-center gap-1 rounded-lg border border-line bg-bg px-2 text-[11px] font-semibold text-muted transition-colors hover:border-accent hover:text-fg"
          >
            <Pencil aria-hidden="true" size={12} />
            <span>{t('Edit', 'Sunting')}</span>
          </button>
        )}
      </div>

      {/* Prominent, full-width reading area: Arabic on top, larger Dua text/body directly below.
          Tapping opens the larger reading preview sheet. */}
      {(display.arabic || bodyText) && (
        reorderMode ? (
          <div className="mt-2.5 space-y-2 rounded-xl border border-line/70 bg-bg px-3.5 py-3">
            <DuaReadingBlock arabic={display.arabic} bodyText={bodyText} />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onPreview(dua)}
            aria-label={`${t('Read dua in large view', 'Baca doa dalam paparan besar')}: ${title}`}
            className="mt-2.5 block w-full space-y-2 rounded-xl border border-line/80 bg-bg px-3.5 py-3 text-left transition-colors hover:border-accent/60 active:bg-surface-2/60"
          >
            <DuaReadingBlock arabic={display.arabic} bodyText={bodyText} />
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-accent/80">
              {t('Tap to read larger', 'Ketik untuk baca lebih besar')}
            </span>
          </button>
        )
      )}

      {/* Compact metadata chips */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${flag.badgeClass}`}
        >
          <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${flag.dotClass}`} />
          {getCategoryLabel(dua.category, lang)}
        </span>
        {dua.pinnedLocations.slice(0, 2).map((loc) => (
          <span
            key={loc}
            className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[10px] font-medium text-muted"
          >
            <MapPin aria-hidden="true" size={10} />
            {getLocationLabel(loc, lang)}
          </span>
        ))}
        {extraPins > 0 && (
          <span className="text-[10px] font-medium text-muted">
            +{extraPins} {t('more', 'lagi')}
          </span>
        )}
        {isCompleted && (
          <span className="inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-fg">
            {t('Prayed', 'Dibaca')}
          </span>
        )}
      </div>
    </article>
  );
}

function DuaReadingBlock({
  arabic,
  bodyText,
}: {
  arabic?: string;
  bodyText: string;
}) {
  return (
    <>
      {arabic && (
        <ArabicText
          as="p"
          className="line-clamp-2 overflow-hidden text-right text-fg/85"
          style={{ fontSize: 'calc(18px * var(--arabic-scale))', lineHeight: 1.75 }}
        >
          {arabic}
        </ArabicText>
      )}

      {bodyText && (
        <p className="line-clamp-5 whitespace-pre-line text-base font-medium leading-relaxed text-fg sm:text-[17px]">
          {bodyText}
        </p>
      )}
    </>
  );
}

export default DuaCard;

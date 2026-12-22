import { Check, ChevronDown, ChevronUp, LockKeyhole, MapPin } from 'lucide-react';
import { ArabicText } from '../ArabicText';
import {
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
  onEdit,
  onToggleCompleted,
  onMoveUp,
  onMoveDown,
}: DuaCardProps) {
  const { lang, t } = useT();
  const display = localizeDuaForDisplay(dua, lang);
  const title = display.title.trim() || t('Untitled dua', 'Doa tanpa tajuk');
  const preview =
    display.translation || display.body || display.personalNotes || display.transliteration || '';
  const isSeeded = !dua.isCustom;
  const isCompleted = dua.isCompleted;
  const extraPins = Math.max(0, dua.pinnedLocations.length - 2);

  return (
    <article
      className={[
        'flex gap-3 rounded-2xl border p-3.5 transition-colors',
        isCompleted ? 'border-accent/50 bg-accent-soft/40' : 'border-line bg-surface',
      ].join(' ')}
    >
      {/* Prayed checkbox */}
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
          'tap-target flex shrink-0 items-center justify-center self-start rounded-full border-2 transition-colors',
          isCompleted
            ? 'border-accent bg-accent text-accent-fg'
            : 'border-line bg-bg text-transparent hover:border-accent',
        ].join(' ')}
      >
        <Check aria-hidden="true" size={22} strokeWidth={3} />
      </button>

      {/* Card body opens the editor */}
      {reorderMode ? (
        <div className="min-w-0 flex-1 py-1">
          <DuaSummary
            dua={display}
            title={title}
            preview={preview}
            isSeeded={isSeeded}
            isCompleted={isCompleted}
            extraPins={extraPins}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onEdit(dua)}
          aria-label={`${t('Edit dua', 'Sunting doa')}: ${title}`}
          className="min-w-0 flex-1 rounded-xl py-1 text-left"
        >
          <DuaSummary
            dua={display}
            title={title}
            preview={preview}
            isSeeded={isSeeded}
            isCompleted={isCompleted}
            extraPins={extraPins}
          />
        </button>
      )}

      {/* Reorder controls */}
      {reorderMode && (
        <div className="flex shrink-0 flex-col justify-center gap-1">
          <button
            type="button"
            onClick={() => onMoveUp(dua)}
            disabled={!canMoveUp}
            aria-label={`${t('Move up', 'Naikkan')}: ${title}`}
            className="tap-target flex items-center justify-center rounded-xl border border-line bg-bg text-fg transition-colors hover:border-accent disabled:opacity-30"
          >
            <ChevronUp aria-hidden="true" size={20} />
          </button>
          <button
            type="button"
            onClick={() => onMoveDown(dua)}
            disabled={!canMoveDown}
            aria-label={`${t('Move down', 'Turunkan')}: ${title}`}
            className="tap-target flex items-center justify-center rounded-xl border border-line bg-bg text-fg transition-colors hover:border-accent disabled:opacity-30"
          >
            <ChevronDown aria-hidden="true" size={20} />
          </button>
        </div>
      )}
    </article>
  );
}

function DuaSummary({
  dua,
  title,
  preview,
  isSeeded,
  isCompleted,
  extraPins,
}: {
  dua: UnifiedDuaItem;
  title: string;
  preview: string;
  isSeeded: boolean;
  isCompleted: boolean;
  extraPins: number;
}) {
  const { lang, t } = useT();

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <h3
          className={[
            'text-base font-bold leading-snug break-words',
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
            className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent"
          >
            <LockKeyhole aria-hidden="true" size={11} />
            {t('Verified', 'Sahih')}
          </span>
        )}
      </div>

      {dua.arabic && (
        <ArabicText
          as="p"
          className="mt-1 line-clamp-2 overflow-hidden"
          style={{ fontSize: 'calc(21px * var(--arabic-scale))', lineHeight: 1.9 }}
        >
          {dua.arabic}
        </ArabicText>
      )}

      {preview && (
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{preview}</p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">
          {getCategoryLabel(dua.category, lang)}
        </span>
        {dua.pinnedLocations.slice(0, 2).map((loc) => (
          <span
            key={loc}
            className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-muted"
          >
            <MapPin aria-hidden="true" size={11} />
            {getLocationLabel(loc, lang)}
          </span>
        ))}
        {extraPins > 0 && (
          <span className="text-[11px] font-medium text-muted">
            +{extraPins} {t('more', 'lagi')}
          </span>
        )}
        {isCompleted && (
          <span className="inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-fg">
            {t('Prayed', 'Dibaca')}
          </span>
        )}
      </div>
    </>
  );
}

export default DuaCard;

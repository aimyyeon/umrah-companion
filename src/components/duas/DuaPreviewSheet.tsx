import { Check, LockKeyhole, MapPin, Pencil } from 'lucide-react';
import { ArabicText } from '../ArabicText';
import { Sheet } from '../Sheet';
import { TextSizeButton } from '../TextSizeButton';
import {
  getCategoryLabel,
  getLocationLabel,
  localizeDuaForDisplay,
} from '../../lib/duaConstants';
import { useT } from '../../lib/i18n';
import type { UnifiedDuaItem } from '../../types/umrah';

export interface DuaPreviewSheetProps {
  dua: UnifiedDuaItem | null;
  onClose: () => void;
  onEdit: (dua: UnifiedDuaItem) => void;
  onToggleCompleted: (dua: UnifiedDuaItem) => void;
}

export function DuaPreviewSheet({
  dua,
  onClose,
  onEdit,
  onToggleCompleted,
}: DuaPreviewSheetProps) {
  const { lang, t } = useT();

  if (!dua) return null;

  const display = localizeDuaForDisplay(dua, lang);
  const title = display.title.trim() || t('Untitled dua', 'Doa tanpa tajuk');
  const isSeeded = !dua.isCustom;
  const isCompleted = dua.isCompleted;

  // Primary readable text shown directly below the Arabic script
  const mainBody = display.body?.trim() || '';
  const translation = display.translation?.trim() || '';
  const showSeparateBody = Boolean(mainBody && mainBody !== translation);

  const subtitle = display.requesterName
    ? `${t('Requested by', 'Kiriman daripada')} ${display.requesterName}`
    : getCategoryLabel(dua.category, lang);

  return (
    <Sheet
      open={Boolean(dua)}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      footer={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleCompleted(dua)}
            className={[
              'flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-bold transition-colors',
              isCompleted
                ? 'border-accent bg-accent text-accent-fg'
                : 'border-line bg-bg text-fg hover:border-accent',
            ].join(' ')}
          >
            <Check aria-hidden="true" size={17} strokeWidth={2.75} />
            {isCompleted
              ? t('Marked as prayed', 'Ditanda sudah dibaca')
              : t('Mark as prayed', 'Tanda sudah dibaca')}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(dua);
            }}
            className="flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line bg-bg px-3.5 text-sm font-bold text-fg transition-colors hover:border-accent"
          >
            <Pencil aria-hidden="true" size={16} />
            {t('Edit', 'Sunting')}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Top bar: Badges + quick text-size button */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {isSeeded && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent">
                <LockKeyhole aria-hidden="true" size={11} />
                {t('Verified', 'Sahih')}
              </span>
            )}
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">
              {getCategoryLabel(dua.category, lang)}
            </span>
            {dua.pinnedLocations.map((loc) => (
              <span
                key={loc}
                className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-muted"
              >
                <MapPin aria-hidden="true" size={11} />
                {getLocationLabel(loc, lang)}
              </span>
            ))}
          </div>
          <TextSizeButton compact showArabic={Boolean(display.arabic)} />
        </div>

        {/* Main reading container: Arabic first, then large Dua text/body right below */}
        <div className="space-y-4 rounded-2xl border border-line bg-bg p-4 sm:p-5">
          {display.arabic && (
            <ArabicText
              as="p"
              className="text-right text-fg"
              style={{ fontSize: 'calc(28px * var(--arabic-scale))', lineHeight: 2.15 }}
            >
              {display.arabic}
            </ArabicText>
          )}

          {display.transliteration && (
            <p className="text-base italic leading-relaxed text-fg/80">
              {display.transliteration}
            </p>
          )}

          {translation && (
            <p className="whitespace-pre-line text-lg font-medium leading-relaxed text-fg sm:text-xl">
              {translation}
            </p>
          )}

          {showSeparateBody && (
            <p className="whitespace-pre-line text-lg font-medium leading-relaxed text-fg sm:text-xl">
              {mainBody}
            </p>
          )}

          {!display.arabic && !translation && !showSeparateBody && !display.transliteration && (
            <p className="text-sm italic text-muted">
              {t('No dua text added yet. Tap Edit to write it.', 'Tiada teks doa lagi. Ketik Sunting untuk menulisnya.')}
            </p>
          )}
        </div>

        {display.personalNotes && (
          <div className="rounded-xl border border-line bg-bg/70 px-3.5 py-2.5 text-sm leading-relaxed text-muted">
            <span className="font-semibold text-fg">{t('Personal note:', 'Nota peribadi:')}</span>{' '}
            {display.personalNotes}
          </div>
        )}

        {isSeeded && display.sourceCitation && (
          <p className="text-xs leading-relaxed text-muted">
            {t('Source:', 'Sumber:')} {display.sourceCitation}
          </p>
        )}
      </div>
    </Sheet>
  );
}

export default DuaPreviewSheet;

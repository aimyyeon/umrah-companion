import { Check, ExternalLink, Info, LockKeyhole, MapPin, Pencil } from 'lucide-react';
import { ArabicText } from '../ArabicText';
import { Sheet } from '../Sheet';
import { TextSizeButton } from '../TextSizeButton';
import {
  getCategoryFlagTheme,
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
  const flag = getCategoryFlagTheme(dua.category);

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
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${flag.badgeClass}`}
            >
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${flag.dotClass}`} />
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

        {/* Main reading container: compact Arabic on top, large Dua text/body right below */}
        <div className="space-y-4 rounded-2xl border border-line bg-bg p-4 sm:p-5">
          {display.arabic && (
            <ArabicText
              as="p"
              className="text-right text-fg/90"
              style={{ fontSize: 'calc(20px * var(--arabic-scale))', lineHeight: 1.85 }}
            >
              {display.arabic}
            </ArabicText>
          )}

          {showSeparateBody && (
            <p className="whitespace-pre-line text-lg font-medium leading-relaxed text-fg sm:text-xl">
              {mainBody}
            </p>
          )}

          {translation && (
            <p className="whitespace-pre-line text-lg font-medium leading-relaxed text-fg sm:text-xl">
              {translation}
            </p>
          )}

          {!display.arabic && !translation && !showSeparateBody && (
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

        {isSeeded && display.placementReason && (
          <div className="flex items-start gap-2 rounded-xl border border-line bg-bg/80 px-3.5 py-2.5 text-xs leading-relaxed text-fg/90">
            <Info aria-hidden="true" size={14} className="mt-0.5 shrink-0 text-accent" />
            <p>
              <span className="font-semibold text-fg">
                {t('Why placed here:', 'Mengapa diletakkan di sini:')}
              </span>{' '}
              {display.placementReason}
            </p>
          </div>
        )}

        {isSeeded && (display.sourceCitation || display.sourceUrl) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs leading-relaxed text-muted">
            {display.sourceCitation && (
              <span>
                {t('Source:', 'Sumber:')} {display.sourceCitation}
              </span>
            )}
            {display.sourceUrl && (
              <a
                href={display.sourceUrl}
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
    </Sheet>
  );
}

export default DuaPreviewSheet;

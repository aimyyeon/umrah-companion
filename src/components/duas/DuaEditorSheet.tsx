import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ExternalLink, Info, LockKeyhole, LockKeyholeOpen, RotateCcw, Trash2 } from 'lucide-react';
import { Sheet } from '../Sheet';
import { ArabicText } from '../ArabicText';
import {
  ALL_LOCATIONS,
  PERSONAL_CATEGORIES,
  getCategoryLabel,
  getLocationLabel,
  hasDuaContent,
  isPersonalCategory,
  localizeDuaForDisplay,
} from '../../lib/duaConstants';
import { useT } from '../../lib/i18n';
import { uid } from '../../lib/id';
import { deleteDua, restoreOriginalArabic, saveDua } from '../../db/duaRepository';
import type { DuaCategory } from '../../lib/duaConstants';
import type { LocationPin, UnifiedDuaItem } from '../../types/umrah';

function createNewDua(sortOrder: number, pinnedLocations: LocationPin[] = []): UnifiedDuaItem {
  const now = Date.now();
  return {
    id: uid(),
    title: '',
    category: 'self_akhirah',
    pinnedLocations: [...pinnedLocations],
    isCustom: true,
    isCompleted: false,
    sortOrder,
    createdAt: now,
    updatedAt: now,
  };
}

const inputClass =
  'w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-semibold';

function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

function DuaEditorBody({
  initial,
  sortOrder,
  defaultPinnedLocations,
  onClose,
}: {
  initial: UnifiedDuaItem | null;
  sortOrder: number;
  defaultPinnedLocations?: LocationPin[];
  onClose: () => void;
}) {
  const { lang, t } = useT();
  const [draft, setDraft] = useState<UnifiedDuaItem>(
    () => initial ?? createNewDua(sortOrder, defaultPinnedLocations),
  );
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [unlocked, setUnlocked] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const draftRef = useRef(draft);
  const timerRef = useRef<number | null>(null);
  const dirtyRef = useRef(false);
  const mountedRef = useRef(true);
  const existingRef = useRef<boolean>(initial !== null);

  const persistNow = useCallback(async (item: UnifiedDuaItem) => {
    if (!hasDuaContent(item)) return;
    if (mountedRef.current) setStatus('saving');
    try {
      await saveDua(item);
      if (mountedRef.current) setStatus('saved');
    } catch (error) {
      console.error('[dua] auto-save failed:', error);
      if (mountedRef.current) setStatus('error');
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (dirtyRef.current) {
        const item = draftRef.current;
        if (hasDuaContent(item)) {
          void saveDua(item).catch((error) => console.error('[dua] final save failed:', error));
        }
      }
    };
  }, []);

  const patch = useCallback(
    (changes: Partial<UnifiedDuaItem>) => {
      dirtyRef.current = true;
      setDraft((prev) => {
        const next: UnifiedDuaItem = { ...prev, ...changes, updatedAt: Date.now() };
        draftRef.current = next;
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          void persistNow(next);
        }, 400);
        return next;
      });
    },
    [persistNow],
  );

  const toggleLocation = (loc: LocationPin) => {
    const has = draftRef.current.pinnedLocations.includes(loc);
    patch({
      pinnedLocations: has
        ? draftRef.current.pinnedLocations.filter((l) => l !== loc)
        : [...draftRef.current.pinnedLocations, loc],
    });
  };

  const isSeeded = !draft.isCustom;
  const localizedDraft = localizeDuaForDisplay(draft, lang);
  const hasOriginal =
    isSeeded &&
    typeof draft.originalArabicBackup === 'string' &&
    draft.originalArabicBackup.length > 0;
  const arabicLocked = hasOriginal && !unlocked;
  const arabicChanged = hasOriginal && draft.arabic !== draft.originalArabicBackup;

  const categoryOptions: DuaCategory[] = isPersonalCategory(draft.category)
    ? PERSONAL_CATEGORIES
    : [draft.category, ...PERSONAL_CATEGORIES.filter((c) => c !== draft.category)];

  const handleUnlock = () => setUnlocked(true);

  const handleRestore = async () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const restored = await restoreOriginalArabic(draftRef.current.id);
    if (restored !== null) {
      dirtyRef.current = false;
      draftRef.current = { ...draftRef.current, arabic: restored, updatedAt: Date.now() };
      setDraft((prev) => ({ ...prev, arabic: restored, updatedAt: Date.now() }));
      setUnlocked(false);
      setStatus('saved');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    dirtyRef.current = false;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    try {
      await deleteDua(draft.id);
      onClose();
    } catch (error) {
      console.error('[dua] delete failed:', error);
      setStatus('error');
    }
  };

  const statusText =
    status === 'saving'
      ? t('Saving…', 'Menyimpan…')
      : status === 'saved'
        ? t('Saved on this device', 'Disimpan di peranti ini')
        : status === 'error'
          ? t('Could not save. Storage may be full.', 'Gagal disimpan. Storan mungkin penuh.')
          : existingRef.current
            ? t('Changes save automatically as you type', 'Perubahan disimpan secara automatik semasa menaip')
            : t('Start typing — your draft is saved automatically', 'Mula menaip — draf anda disimpan secara automatik');

  return (
    <div className="space-y-5">
      <Field label={t('Title', 'Tajuk')} htmlFor="dua-title">
        <input
          id="dua-title"
          type="text"
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
          placeholder={t('e.g. Dua for my parents', 'cth. Doa untuk kedua ibu bapa')}
          autoComplete="off"
          className={inputClass}
        />
      </Field>

      <Field
        label={t('Category', 'Kategori')}
        htmlFor="dua-category"
        hint={
          isSeeded
            ? t(
                'Verified Sunnah duas keep their source category.',
                'Doa Sunnah sahih mengekalkan kategori asalnya.',
              )
            : undefined
        }
      >
        <select
          id="dua-category"
          value={draft.category}
          onChange={(e) => patch({ category: e.target.value as DuaCategory })}
          disabled={isSeeded}
          className={`${inputClass} disabled:opacity-70`}
        >
          {categoryOptions.map((c) => (
            <option key={c} value={c}>
              {getCategoryLabel(c, lang)}
            </option>
          ))}
        </select>
      </Field>

      {(draft.category === 'others_requests' || (draft.requesterName ?? '') !== '') && (
        <Field
          label={t('Requester name', 'Nama pengirim doa')}
          htmlFor="dua-requester"
          hint={t('Who asked you to make this dua.', 'Siapa yang memohon doa ini.')}
        >
          <input
            id="dua-requester"
            type="text"
            value={draft.requesterName ?? ''}
            onChange={(e) => patch({ requesterName: e.target.value || undefined })}
            placeholder={t('e.g. Mak Teh', 'cth. Mak Teh')}
            autoComplete="off"
            className={inputClass}
          />
        </Field>
      )}

      {/* Arabic with the seeded-text guardrail */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="dua-arabic" className="text-sm font-semibold">
            {t('Arabic text', 'Teks Arab')}{' '}
            <span className="font-normal text-muted">{t('(optional)', '(pilihan)')}</span>
          </label>
          {hasOriginal && (
            <button
              type="button"
              onClick={() => (arabicLocked ? handleUnlock() : undefined)}
              disabled={!arabicLocked}
              className={
                arabicLocked
                  ? 'inline-flex items-center gap-1.5 rounded-lg border border-line bg-bg px-2.5 py-1 text-xs font-semibold text-fg transition-colors hover:border-accent'
                  : 'hidden'
              }
            >
              <LockKeyholeOpen aria-hidden="true" size={14} />
              {t('Unlock to edit', 'Buka kunci untuk sunting')}
            </button>
          )}
        </div>

        {arabicLocked ? (
          <div className="rounded-xl border border-line bg-bg px-3.5 py-2.5">
            <ArabicText
              className="!text-right"
              style={{ fontSize: 'calc(19px * var(--arabic-scale))', lineHeight: 1.8 }}
            >
              {draft.arabic ?? draft.originalArabicBackup}
            </ArabicText>
            <p className="mt-1.5 flex items-center gap-1.5 border-t border-line pt-1.5 text-[11px] text-muted">
              <LockKeyhole aria-hidden="true" size={12} className="shrink-0 text-accent" />
              {t(
                'Original verified Arabic is locked. Unlock only if you need to correct it.',
                'Teks Arab asal dikunci. Buka kunci hanya jika perlu membuat pembetulan.',
              )}
            </p>
          </div>
        ) : (
          <textarea
            id="dua-arabic"
            dir="rtl"
            lang="ar"
            rows={2}
            value={draft.arabic ?? ''}
            onChange={(e) => patch({ arabic: e.target.value || undefined })}
            placeholder={t('Optional Arabic text…', 'Teks Arab (pilihan)…')}
            style={{
              fontFamily: "'Amiri', 'Scheherazade New', 'Times New Roman', serif",
              fontSize: 'calc(18px * var(--arabic-scale))',
              lineHeight: 1.7,
            }}
            className="w-full resize-y rounded-xl border border-line bg-bg px-3 py-2 text-right text-fg placeholder:text-left placeholder:text-sm placeholder:text-muted/60 focus:border-accent focus:outline-none"
          />
        )}

        {hasOriginal && !arabicLocked && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/40 bg-accent-soft px-3 py-2">
            <p className="flex min-w-0 flex-1 items-center gap-1.5 text-xs leading-relaxed text-fg">
              <Info aria-hidden="true" size={14} className="shrink-0 text-accent" />
              {t(
                'You are editing verified Arabic. The original is kept safe.',
                'Anda sedang menyunting teks Arab asal. Salinan asal disimpan selamat.',
              )}
            </p>
            {arabicChanged && (
              <button
                type="button"
                onClick={() => void handleRestore()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-accent bg-bg px-3 text-xs font-bold text-fg transition-colors hover:bg-accent hover:text-accent-fg"
              >
                <RotateCcw aria-hidden="true" size={14} />
                {t('Restore original text', 'Pulihkan teks asal')}
              </button>
            )}
          </div>
        )}

        {hasOriginal && arabicLocked && arabicChanged && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3 py-2">
            <p className="min-w-0 flex-1 text-xs leading-relaxed text-muted">
              {t(
                'This text differs from the vetted original saved with this dua.',
                'Teks ini berbeza daripada teks asal sahih yang disimpan.',
              )}
            </p>
            <button
              type="button"
              onClick={() => void handleRestore()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-accent bg-bg px-3 text-xs font-bold text-fg transition-colors hover:bg-accent hover:text-accent-fg"
            >
              <RotateCcw aria-hidden="true" size={14} />
              {t('Restore original text', 'Pulihkan teks asal')}
            </button>
          </div>
        )}
      </div>

      <Field
        label={t('Dua text / body', 'Teks doa / hajat')}
        htmlFor="dua-body"
        hint={t(
          "Your own words, or notes from the Mutawif's tazkirah.",
          'Kata-kata doa anda sendiri atau nota tazkirah Mutawif.',
        )}
      >
        <textarea
          id="dua-body"
          rows={10}
          value={draft.body ?? ''}
          onChange={(e) => patch({ body: e.target.value || undefined })}
          placeholder={t('Write your dua here…', 'Tulis doa anda di sini…')}
          className="min-h-[220px] w-full resize-y rounded-xl border border-line bg-bg px-4 py-3 text-base leading-relaxed text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
        />
      </Field>

      {(isSeeded || Boolean(draft.translation)) && (
        <Field label={t('Translation', 'Maksud / Terjemahan')} htmlFor="dua-translation">
          <textarea
            id="dua-translation"
            rows={3}
            value={draft.translation ?? ''}
            onChange={(e) => patch({ translation: e.target.value || undefined })}
            placeholder={t('Meaning in Malay or English', 'Maksud dalam Bahasa Melayu atau Inggeris')}
            className={`${inputClass} resize-y`}
          />
        </Field>
      )}

      <Field label={t('Personal notes', 'Nota peribadi')} htmlFor="dua-notes">
        <textarea
          id="dua-notes"
          rows={2}
          value={draft.personalNotes ?? ''}
          onChange={(e) => patch({ personalNotes: e.target.value || undefined })}
          placeholder={t('Reminders for when you are there', 'Peringatan ketika berada di sana')}
          className={`${inputClass} resize-y`}
        />
      </Field>

      {/* Location pinning */}
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">
          {t('Pin to ritual moments', 'Pin pada lokasi ibadah')}
        </legend>
        <p className="mb-2.5 text-xs leading-relaxed text-muted">
          {t(
            'Pinned duas surface automatically inside the ritual guide at these moments.',
            'Doa yang dipin akan muncul secara automatik di panduan ibadah pada tempat ini.',
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {ALL_LOCATIONS.map((loc) => {
            const selected = draft.pinnedLocations.includes(loc);
            return (
              <button
                key={loc}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleLocation(loc)}
                className={[
                  'min-h-[44px] rounded-full border px-3.5 text-sm font-medium transition-colors',
                  selected
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-line bg-bg text-muted hover:text-fg',
                ].join(' ')}
              >
                {getLocationLabel(loc, lang)}
              </button>
            );
          })}
        </div>
      </fieldset>

      {isSeeded && localizedDraft.placementReason && (
        <div className="flex items-start gap-2 rounded-xl border border-line bg-bg px-3.5 py-2.5 text-xs leading-relaxed text-fg/90">
          <Info aria-hidden="true" size={14} className="mt-0.5 shrink-0 text-accent" />
          <p>
            <span className="font-semibold text-fg">
              {t('Why placed here:', 'Mengapa diletakkan di sini:')}
            </span>{' '}
            {localizedDraft.placementReason}
          </p>
        </div>
      )}

      {isSeeded && (draft.sourceCitation || draft.sourceUrl) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          {draft.sourceCitation && (
            <span>
              <span className="font-semibold text-fg">{t('Source:', 'Sumber:')}</span>{' '}
              {draft.sourceCitation}
            </span>
          )}
          {draft.sourceUrl && (
            <a
              href={draft.sourceUrl}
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

      {/* Actions + autosave status */}
      <div className="space-y-3 border-t border-line pt-4">
        <p
          aria-live="polite"
          className={[
            'text-xs font-medium',
            status === 'error' ? 'text-danger' : status === 'saved' ? 'text-accent' : 'text-muted',
          ].join(' ')}
        >
          {statusText}
        </p>

        <div className="flex items-center gap-2">
          {existingRef.current ? (
            <button
              type="button"
              onClick={() => void handleDelete()}
              className={[
                'tap-target inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition-colors',
                confirmDelete
                  ? 'border-danger bg-danger text-white'
                  : 'border-line bg-bg text-danger hover:border-danger',
              ].join(' ')}
            >
              <Trash2 aria-hidden="true" size={17} />
              {confirmDelete ? t('Tap again to delete', 'Ketik lagi untuk padam') : t('Delete', 'Padam')}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="tap-target ml-auto inline-flex items-center justify-center rounded-xl bg-accent px-6 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
          >
            {t('Done', 'Selesai')}
          </button>
        </div>
      </div>
    </div>
  );
}

export interface DuaEditorSheetProps {
  open: boolean;
  initial: UnifiedDuaItem | null;
  sortOrder: number;
  defaultPinnedLocations?: LocationPin[];
  onClose: () => void;
}

export function DuaEditorSheet({
  open,
  initial,
  sortOrder,
  defaultPinnedLocations,
  onClose,
}: DuaEditorSheetProps) {
  const { t } = useT();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={initial ? t('Edit dua', 'Sunting doa') : t('New dua', 'Doa baharu')}
      subtitle={
        initial && !initial.isCustom
          ? t(
              'Verified dua — you can edit the translation, notes and pins. Arabic is protected.',
              'Doa sahih — anda boleh menyunting terjemahan, nota dan pin. Teks Arab dilindungi.',
            )
          : t(
              'Auto-saved to this device on every keystroke.',
              'Disimpan secara automatik di peranti ini setiap kali menaip.',
            )
      }
    >
      {open && (
        <DuaEditorBody
          initial={initial}
          sortOrder={sortOrder}
          defaultPinnedLocations={defaultPinnedLocations}
          onClose={onClose}
        />
      )}
    </Sheet>
  );
}

export default DuaEditorSheet;

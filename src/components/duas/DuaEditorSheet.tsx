import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Info, LockKeyhole, LockKeyholeOpen, RotateCcw, Trash2 } from 'lucide-react';
import { Sheet } from '../Sheet';
import { ArabicText } from '../ArabicText';
import {
  CATEGORY_LABELS,
  LOCATION_LABELS,
  ALL_LOCATIONS,
  PERSONAL_CATEGORIES,
  hasDuaContent,
  isPersonalCategory,
} from '../../lib/duaConstants';
import { uid } from '../../lib/id';
import { deleteDua, restoreOriginalArabic, saveDua } from '../../db/duaRepository';
import type { DuaCategory } from '../../lib/duaConstants';
import type { LocationPin, UnifiedDuaItem } from '../../types/umrah';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/* Editor body (mounted fresh each time the sheet opens)               */
/* ------------------------------------------------------------------ */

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

  // Flush the latest draft when the sheet closes or unmounts, no matter how
  // it was closed (Done button, X, overlay, Escape). This guarantees a phone
  // locked mid-edit never loses text.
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

  const patch = useCallback((changes: Partial<UnifiedDuaItem>) => {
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
  }, [persistNow]);

  const toggleLocation = (loc: LocationPin) => {
    const has = draftRef.current.pinnedLocations.includes(loc);
    patch({
      pinnedLocations: has
        ? draftRef.current.pinnedLocations.filter((l) => l !== loc)
        : [...draftRef.current.pinnedLocations, loc],
    });
  };

  const isSeeded = !draft.isCustom;
  const hasOriginal =
    isSeeded && typeof draft.originalArabicBackup === 'string' && draft.originalArabicBackup.length > 0;
  const arabicLocked = hasOriginal && !unlocked;
  const arabicChanged = hasOriginal && draft.arabic !== draft.originalArabicBackup;

  const categoryOptions: DuaCategory[] = isPersonalCategory(draft.category)
    ? PERSONAL_CATEGORIES
    : [draft.category, ...PERSONAL_CATEGORIES.filter((c) => c !== draft.category)];

  const handleUnlock = () => {
    setUnlocked(true);
  };

  const handleRestore = async () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const restored = await restoreOriginalArabic(draftRef.current.id);
    if (restored !== null) {
      dirtyRef.current = false;
      // Keep the in-memory draft in sync with the restored value.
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

  const handleDone = () => {
    // The unmount cleanup flushes the latest draft immediately.
    onClose();
  };

  const statusText =
    status === 'saving'
      ? 'Saving\u2026'
      : status === 'saved'
        ? 'Saved on this device'
        : status === 'error'
          ? 'Could not save. Storage may be full.'
          : existingRef.current
            ? 'Changes save automatically as you type'
            : 'Start typing \u2014 your draft is saved automatically';

  return (
    <div className="space-y-5">
      <Field label="Title" htmlFor="dua-title">
        <input
          id="dua-title"
          type="text"
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
          placeholder="e.g. Doa untuk kedua ibu bapa"
          autoComplete="off"
          className={inputClass}
        />
      </Field>

      <Field
        label="Category"
        htmlFor="dua-category"
        hint={
          isSeeded
            ? 'Verified Sunnah duas keep their source category.'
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
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </Field>

      {(draft.category === 'others_requests' || (draft.requesterName ?? '') !== '') && (
        <Field label="Requester name" htmlFor="dua-requester" hint="Who asked you to make this dua.">
          <input
            id="dua-requester"
            type="text"
            value={draft.requesterName ?? ''}
            onChange={(e) => patch({ requesterName: e.target.value || undefined })}
            placeholder="e.g. Mak Teh"
            autoComplete="off"
            className={inputClass}
          />
        </Field>
      )}

      {/* Arabic with the seeded-text guardrail */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="dua-arabic" className="text-sm font-semibold">
            Arabic text <span className="font-normal text-muted">(optional)</span>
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
              Unlock to edit
            </button>
          )}
        </div>

        {arabicLocked ? (
          <div className="rounded-xl border border-line bg-bg px-4 py-3">
            <ArabicText className="!text-right">
              {draft.arabic ?? draft.originalArabicBackup}
            </ArabicText>
            <p className="mt-2 flex items-center gap-1.5 border-t border-line pt-2 text-xs text-muted">
              <LockKeyhole aria-hidden="true" size={13} className="shrink-0 text-accent" />
              Original verified Arabic is locked. Unlock only if you need to correct it.
            </p>
          </div>
        ) : (
          <textarea
            id="dua-arabic"
            dir="rtl"
            lang="ar"
            rows={4}
            value={draft.arabic ?? ''}
            onChange={(e) => patch({ arabic: e.target.value || undefined })}
            style={{
              fontFamily: "'Amiri', 'Scheherazade New', 'Times New Roman', serif",
              fontSize: 'calc(24px * var(--arabic-scale))',
              lineHeight: 2.1,
            }}
            className="w-full resize-y rounded-xl border border-line bg-bg px-3.5 py-2.5 text-right text-fg focus:border-accent focus:outline-none"
          />
        )}

        {hasOriginal && !arabicLocked && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/40 bg-accent-soft px-3 py-2">
            <p className="flex min-w-0 flex-1 items-center gap-1.5 text-xs leading-relaxed text-fg">
              <Info aria-hidden="true" size={14} className="shrink-0 text-accent" />
              You are editing verified Arabic. The original is kept safe.
            </p>
            {arabicChanged && (
              <button
                type="button"
                onClick={() => void handleRestore()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-accent bg-bg px-3 text-xs font-bold text-fg transition-colors hover:bg-accent hover:text-accent-fg"
              >
                <RotateCcw aria-hidden="true" size={14} />
                Restore original text
              </button>
            )}
          </div>
        )}

        {hasOriginal && arabicLocked && arabicChanged && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3 py-2">
            <p className="min-w-0 flex-1 text-xs leading-relaxed text-muted">
              This text differs from the vetted original saved with this dua.
            </p>
            <button
              type="button"
              onClick={() => void handleRestore()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-accent bg-bg px-3 text-xs font-bold text-fg transition-colors hover:bg-accent hover:text-accent-fg"
            >
              <RotateCcw aria-hidden="true" size={14} />
              Restore original text
            </button>
          </div>
        )}
      </div>

      <Field label="Transliteration" htmlFor="dua-translit">
        <textarea
          id="dua-translit"
          rows={2}
          value={draft.transliteration ?? ''}
          onChange={(e) => patch({ transliteration: e.target.value || undefined })}
          placeholder="Optional romanised reading"
          className={`${inputClass} resize-y`}
        />
      </Field>

      <Field label="Translation" htmlFor="dua-translation">
        <textarea
          id="dua-translation"
          rows={3}
          value={draft.translation ?? ''}
          onChange={(e) => patch({ translation: e.target.value || undefined })}
          placeholder="Meaning in Malay or English"
          className={`${inputClass} resize-y`}
        />
      </Field>

      <Field label="Dua text / body" htmlFor="dua-body" hint="Your own words, or notes from the Mutawif's tazkirah.">
        <textarea
          id="dua-body"
          rows={4}
          value={draft.body ?? ''}
          onChange={(e) => patch({ body: e.target.value || undefined })}
          placeholder={'Write your dua here\u2026'}
          className={`${inputClass} resize-y`}
        />
      </Field>

      <Field label="Personal notes" htmlFor="dua-notes">
        <textarea
          id="dua-notes"
          rows={2}
          value={draft.personalNotes ?? ''}
          onChange={(e) => patch({ personalNotes: e.target.value || undefined })}
          placeholder="Reminders for when you are there"
          className={`${inputClass} resize-y`}
        />
      </Field>

      {/* Location pinning */}
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">Pin to ritual moments</legend>
        <p className="mb-2.5 text-xs leading-relaxed text-muted">
          Pinned duas surface automatically inside the ritual guide at these moments.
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
                {LOCATION_LABELS[loc]}
              </button>
            );
          })}
        </div>
      </fieldset>

      {isSeeded && draft.sourceCitation && (
        <p className="rounded-xl border border-line bg-bg px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          <span className="font-semibold text-fg">Source:</span> {draft.sourceCitation}
        </p>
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
              {confirmDelete ? 'Tap again to delete' : 'Delete'}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={handleDone}
            className="tap-target ml-auto inline-flex items-center justify-center rounded-xl bg-accent px-6 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sheet wrapper                                                       */
/* ------------------------------------------------------------------ */

export interface DuaEditorSheetProps {
  open: boolean;
  /** Snapshot of the dua being edited, or null to create a new one. */
  initial: UnifiedDuaItem | null;
  /** sortOrder to assign if a new dua is created. */
  sortOrder: number;
  /**
   * Location pins pre-selected on a newly created dua. Ritual screens pass the
   * moment the user is standing in so the dua surfaces there automatically.
   */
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
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={initial ? 'Edit dua' : 'New dua'}
      subtitle={
        initial && !initial.isCustom
          ? 'Verified dua \u2014 you can edit the translation, notes and pins. Arabic is protected.'
          : 'Auto-saved to this device on every keystroke.'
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

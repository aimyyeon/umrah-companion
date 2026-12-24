import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Clock, Flag, MapPin, Trash2 } from 'lucide-react';
import { Sheet } from '../Sheet';
import {
  ALL_PRIORITY_FLAGS,
  ALL_SOLAT_STAGE_PINS,
  ALL_WHEN_FLAGS,
  ALL_WHERE_FLAGS,
  getPriorityLabel,
  getSolatStageLabel,
  getWhenLabel,
  getWhereLabel,
  hasSolatContent,
} from '../../lib/solatSunatConstants';
import { useT } from '../../lib/i18n';
import { uid } from '../../lib/id';
import { deleteSolatSunat, saveSolatSunat } from '../../db/solatSunatRepository';
import type {
  SolatPriorityFlag,
  SolatStagePin,
  SolatSunatItem,
  SolatWhenFlag,
  SolatWhereFlag,
} from '../../types/umrah';

function createNewSolat(
  sortOrder: number,
  defaultStage?: SolatStagePin,
): SolatSunatItem {
  const now = Date.now();
  const defaultWhen: SolatWhenFlag =
    defaultStage === 'miqat'
      ? 'at_miqat'
      : defaultStage === 'post_tawaf'
        ? 'after_tawaf'
        : defaultStage === 'tawaf_wada'
          ? 'before_leaving_makkah'
          : defaultStage === 'haram_entry' || defaultStage === 'rawdah'
            ? 'entering_mosque'
            : 'anytime';

  const defaultWhere: SolatWhereFlag =
    defaultStage === 'miqat'
      ? 'miqat'
      : defaultStage === 'post_tawaf'
        ? 'maqam_ibrahim'
        : defaultStage === 'haram_entry' || defaultStage === 'tawaf_wada'
          ? 'masjidil_haram'
          : defaultStage === 'rawdah'
            ? 'rawdah'
            : 'masjidil_haram';

  return {
    id: uid(),
    title: '',
    rakaat: "2 raka'at",
    priority: 'travel_personal',
    whenFlag: defaultWhen,
    whereFlags: [defaultWhere],
    pinnedStages: defaultStage ? [defaultStage] : [],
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
      {hint && <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

function SolatSunatEditorBody({
  initial,
  sortOrder,
  defaultStage,
  onClose,
}: {
  initial: SolatSunatItem | null;
  sortOrder: number;
  defaultStage?: SolatStagePin;
  onClose: () => void;
}) {
  const { lang, t } = useT();
  const [draft, setDraft] = useState<SolatSunatItem>(() => {
    if (initial) {
      // If editing a seeded item while BM is active, surface its active localized text
      // when converting to user-edited fields so the user sees what was on screen.
      if (!initial.isCustom && lang === 'ms') {
        return {
          ...initial,
          title: initial.titleMs ?? initial.title,
          rakaat: initial.rakaatMs ?? initial.rakaat,
          whenNote: initial.whenNoteMs ?? initial.whenNote,
          whereNote: initial.whereNoteMs ?? initial.whereNote,
          niatMeaning: initial.niatMeaningMs ?? initial.niatMeaning,
          recommendedSurahs: initial.recommendedSurahsMs ?? initial.recommendedSurahs,
          notes: initial.notesMs ?? initial.notes,
        };
      }
      return initial;
    }
    return createNewSolat(sortOrder, defaultStage);
  });

  const [status, setStatus] = useState<SaveStatus>('idle');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const draftRef = useRef(draft);
  const timerRef = useRef<number | null>(null);
  const dirtyRef = useRef(false);
  const mountedRef = useRef(true);
  const existingRef = useRef<boolean>(initial !== null);

  const persistNow = useCallback(async (item: SolatSunatItem) => {
    if (!hasSolatContent(item)) return;
    if (mountedRef.current) setStatus('saving');
    try {
      await saveSolatSunat(item);
      if (mountedRef.current) setStatus('saved');
    } catch (error) {
      console.error('[solatSunat] auto-save failed:', error);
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
        if (hasSolatContent(item)) {
          void saveSolatSunat(item).catch((error) =>
            console.error('[solatSunat] final save failed:', error),
          );
        }
      }
    };
  }, []);

  const patch = useCallback(
    (changes: Partial<SolatSunatItem>) => {
      dirtyRef.current = true;
      setDraft((prev) => {
        const next: SolatSunatItem = {
          ...prev,
          ...changes,
          // Once edited by the user, mark custom text fields authoritative
          ...(changes.title !== undefined && !prev.isCustom ? { titleMs: changes.title } : {}),
          ...(changes.rakaat !== undefined && !prev.isCustom ? { rakaatMs: changes.rakaat } : {}),
          ...(changes.whenNote !== undefined && !prev.isCustom
            ? { whenNoteMs: changes.whenNote }
            : {}),
          ...(changes.whereNote !== undefined && !prev.isCustom
            ? { whereNoteMs: changes.whereNote }
            : {}),
          ...(changes.niatMeaning !== undefined && !prev.isCustom
            ? { niatMeaningMs: changes.niatMeaning }
            : {}),
          ...(changes.recommendedSurahs !== undefined && !prev.isCustom
            ? { recommendedSurahsMs: changes.recommendedSurahs }
            : {}),
          ...(changes.notes !== undefined && !prev.isCustom ? { notesMs: changes.notes } : {}),
          updatedAt: Date.now(),
        };
        draftRef.current = next;
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          void persistNow(next);
        }, 350);
        return next;
      });
    },
    [persistNow],
  );

  const toggleWhere = (flag: SolatWhereFlag) => {
    const current = draftRef.current.whereFlags;
    const has = current.includes(flag);
    if (has && current.length === 1) return; // keep at least one Where flag
    patch({
      whereFlags: has ? current.filter((f) => f !== flag) : [...current, flag],
    });
  };

  const toggleStage = (stage: SolatStagePin) => {
    const current = draftRef.current.pinnedStages;
    const has = current.includes(stage);
    patch({
      pinnedStages: has ? current.filter((s) => s !== stage) : [...current, stage],
    });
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
      await deleteSolatSunat(draft.id);
      onClose();
    } catch (error) {
      console.error('[solatSunat] delete failed:', error);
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
            ? t('Changes save automatically', 'Perubahan disimpan secara automatik')
            : t('Start typing — saved automatically', 'Mula menaip — disimpan secara automatik');

  return (
    <div className="space-y-5">
      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Field label={t('Prayer name', 'Nama solat sunat')} htmlFor="solat-title">
            <input
              id="solat-title"
              type="text"
              value={draft.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder={t('e.g. Solat Sunat Istikharah', 'cth. Solat Sunat Istikharah')}
              autoComplete="off"
              className={inputClass}
            />
          </Field>
        </div>
        <div>
          <Field label={t("Raka'at", 'Rakaat')} htmlFor="solat-rakaat">
            <input
              id="solat-rakaat"
              type="text"
              value={draft.rakaat}
              onChange={(e) => patch({ rakaat: e.target.value })}
              placeholder={t("2 raka'at", '2 rakaat')}
              autoComplete="off"
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      {/* Priority / Group Flag */}
      <fieldset>
        <legend className={labelClass}>{t('Prayer group', 'Kategori solat')}</legend>
        <div className="flex flex-wrap gap-2">
          {ALL_PRIORITY_FLAGS.map((p: SolatPriorityFlag) => {
            const active = draft.priority === p;
            return (
              <button
                key={p}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ priority: p })}
                className={[
                  'min-h-[42px] rounded-full border px-3.5 text-xs font-bold transition-colors',
                  active
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-line bg-bg text-muted hover:text-fg',
                ].join(' ')}
              >
                {getPriorityLabel(p, lang)}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* WHEN Flag */}
      <fieldset className="rounded-2xl border border-line bg-bg/60 p-3.5">
        <legend className="flex items-center gap-1.5 px-1 text-sm font-bold text-fg">
          <Clock aria-hidden="true" size={15} className="text-accent" />
          {t('WHEN should I do it? (Time Flag)', 'BILA perlu ditunaikan? (Tanda Masa)')}
        </legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {ALL_WHEN_FLAGS.map((w) => {
            const active = draft.whenFlag === w;
            return (
              <button
                key={w}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ whenFlag: w })}
                className={[
                  'min-h-[40px] rounded-full border px-3 text-xs font-semibold transition-colors',
                  active
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-line bg-bg text-muted hover:text-fg',
                ].join(' ')}
              >
                {getWhenLabel(w, lang)}
              </button>
            );
          })}
        </div>
        <div className="mt-3">
          <label htmlFor="solat-when-note" className="mb-1 block text-xs font-semibold text-muted">
            {t('Specific time note (optional)', 'Nota masa khusus (pilihan)')}
          </label>
          <input
            id="solat-when-note"
            type="text"
            value={draft.whenNote ?? ''}
            onChange={(e) => patch({ whenNote: e.target.value || undefined })}
            placeholder={t(
              'e.g. 30 min before Subuh adhan, or right after Zamzam',
              'cth. 30 minit sebelum Subuh, atau selepas minum Zamzam',
            )}
            className={inputClass}
          />
        </div>
      </fieldset>

      {/* WHERE Flag */}
      <fieldset className="rounded-2xl border border-line bg-bg/60 p-3.5">
        <legend className="flex items-center gap-1.5 px-1 text-sm font-bold text-fg">
          <MapPin aria-hidden="true" size={15} className="text-accent" />
          {t('WHERE should I do it? (Place Flag)', 'DI MANA perlu ditunaikan? (Tanda Tempat)')}
        </legend>
        <p className="mt-1 text-xs text-muted">
          {t('Select one or more places.', 'Pilih satu atau lebih tempat.')}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {ALL_WHERE_FLAGS.map((w) => {
            const active = draft.whereFlags.includes(w);
            return (
              <button
                key={w}
                type="button"
                aria-pressed={active}
                onClick={() => toggleWhere(w)}
                className={[
                  'min-h-[40px] rounded-full border px-3 text-xs font-semibold transition-colors',
                  active
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-line bg-bg text-muted hover:text-fg',
                ].join(' ')}
              >
                {getWhereLabel(w, lang)}
              </button>
            );
          })}
        </div>
        <div className="mt-3">
          <label htmlFor="solat-where-note" className="mb-1 block text-xs font-semibold text-muted">
            {t('Specific spot note (optional)', 'Nota lokasi khusus (pilihan)')}
          </label>
          <input
            id="solat-where-note"
            type="text"
            value={draft.whereNote ?? ''}
            onChange={(e) => patch({ whereNote: e.target.value || undefined })}
            placeholder={t(
              'e.g. 2nd floor Mataf near Gate 79, or hotel prayer area',
              'cth. Tingkat 2 Mataf berhampiran Pintu 79, atau surau hotel',
            )}
            className={inputClass}
          />
        </div>
      </fieldset>

      {/* Pin to Umrah / Rawdah stage */}
      <fieldset>
        <legend className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
          <Flag aria-hidden="true" size={14} className="text-accent" />
          {t('Show flag during Umrah stages', 'Papar tanda semasa tahap Umrah')}
        </legend>
        <p className="mb-2 text-xs leading-relaxed text-muted">
          {t(
            'Optional: automatically show a reminder flag for this prayer inside these ritual stages.',
            'Pilihan: papar peringatan solat ini secara automatik di dalam tahap ibadah berikut.',
          )}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_SOLAT_STAGE_PINS.map((stage) => {
            const active = draft.pinnedStages.includes(stage);
            return (
              <button
                key={stage}
                type="button"
                aria-pressed={active}
                onClick={() => toggleStage(stage)}
                className={[
                  'min-h-[40px] rounded-full border px-3 text-xs font-semibold transition-colors',
                  active
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-line bg-bg text-muted hover:text-fg',
                ].join(' ')}
              >
                {getSolatStageLabel(stage, lang)}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Optional Niat & Guide */}
      <Field
        label={t('Niat in Arabic (optional)', 'Lafaz Niat Bahasa Arab (pilihan)')}
        htmlFor="solat-niat-arabic"
      >
        <textarea
          id="solat-niat-arabic"
          dir="rtl"
          lang="ar"
          rows={2}
          value={draft.niatArabic ?? ''}
          onChange={(e) => patch({ niatArabic: e.target.value || undefined })}
          placeholder={t('Optional Arabic niat…', 'Lafaz niat Arab (pilihan)…')}
          style={{
            fontFamily: "'Amiri', 'Scheherazade New', 'Times New Roman', serif",
            fontSize: 'calc(18px * var(--arabic-scale))',
            lineHeight: 1.7,
          }}
          className="w-full resize-y rounded-xl border border-line bg-bg px-3 py-2 text-right text-fg placeholder:text-left placeholder:text-sm placeholder:text-muted/60 focus:border-accent focus:outline-none"
        />
      </Field>

      <Field
        label={t('Niat transliteration / Rumi (optional)', 'Rumi lafaz niat (pilihan)')}
        htmlFor="solat-niat-rumi"
      >
        <input
          id="solat-niat-rumi"
          type="text"
          value={draft.niatTransliteration ?? ''}
          onChange={(e) => patch({ niatTransliteration: e.target.value || undefined })}
          placeholder={t(
            "e.g. Usolli sunnatal-istikharati rak'ataini lillahi ta'ala",
            "cth. Usolli sunnatal-istikharati rak'ataini lillahi ta'ala",
          )}
          className={inputClass}
        />
      </Field>

      <Field
        label={t('Niat meaning (optional)', 'Maksud niat (pilihan)')}
        htmlFor="solat-niat-meaning"
      >
        <input
          id="solat-niat-meaning"
          type="text"
          value={draft.niatMeaning ?? ''}
          onChange={(e) => patch({ niatMeaning: e.target.value || undefined })}
          placeholder={t(
            "e.g. I intend to pray two raka'at of Solat Sunat Istikharah for Allah Ta'ala.",
            'cth. Sahaja aku solat sunat Istikharah dua rakaat kerana Allah Ta’ala.',
          )}
          className={inputClass}
        />
      </Field>

      <Field
        label={t('Recommended Surahs (optional)', 'Surah digalakkan (pilihan)')}
        htmlFor="solat-surahs"
      >
        <input
          id="solat-surahs"
          type="text"
          value={draft.recommendedSurahs ?? ''}
          onChange={(e) => patch({ recommendedSurahs: e.target.value || undefined })}
          placeholder={t(
            "e.g. Raka'at 1: Al-Kafirun · Raka'at 2: Al-Ikhlas",
            'cth. Rakaat 1: Al-Kafirun · Rakaat 2: Al-Ikhlas',
          )}
          className={inputClass}
        />
      </Field>

      <Field
        label={t('Notes / reminders (optional)', 'Nota / peringatan (pilihan)')}
        htmlFor="solat-notes"
      >
        <textarea
          id="solat-notes"
          rows={3}
          value={draft.notes ?? ''}
          onChange={(e) => patch({ notes: e.target.value || undefined })}
          placeholder={t(
            'Any personal reminder, Mutawif tip, or adab note…',
            'Peringatan peribadi, pesanan Mutawif atau adab…',
          )}
          className={`${inputClass} resize-y`}
        />
      </Field>

      {/* Footer status & actions */}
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
              {confirmDelete
                ? t('Tap again to delete', 'Ketik lagi untuk padam')
                : t('Delete', 'Padam')}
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

export interface SolatSunatEditorSheetProps {
  open: boolean;
  initial: SolatSunatItem | null;
  sortOrder: number;
  defaultStage?: SolatStagePin;
  onClose: () => void;
}

export function SolatSunatEditorSheet({
  open,
  initial,
  sortOrder,
  defaultStage,
  onClose,
}: SolatSunatEditorSheetProps) {
  const { t } = useT();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        initial
          ? t('Edit Solat Sunat', 'Sunting Solat Sunat')
          : t('Add Solat Sunat', 'Tambah Solat Sunat')
      }
      subtitle={t(
        'Set when and where to perform this prayer. Saved locally on this device.',
        'Tetapkan bila dan di mana solat ini perlu ditunaikan. Disimpan di peranti ini.',
      )}
    >
      {open && (
        <SolatSunatEditorBody
          initial={initial}
          sortOrder={sortOrder}
          defaultStage={defaultStage}
          onClose={onClose}
        />
      )}
    </Sheet>
  );
}

export default SolatSunatEditorSheet;

import { useState } from 'react';
import { ClipboardPaste } from 'lucide-react';
import { Sheet } from '../Sheet';
import {
  ALL_LOCATIONS,
  BULK_TITLE_MAX,
  PERSONAL_CATEGORIES,
  getCategoryLabel,
  getLocationLabel,
  titleFromLine,
} from '../../lib/duaConstants';
import { useT } from '../../lib/i18n';
import { uid } from '../../lib/id';
import { db } from '../../db/dexieDb';
import { nextDuaSortOrder } from '../../db/duaRepository';
import type { DuaCategory } from '../../lib/duaConstants';
import type { LocationPin, UnifiedDuaItem } from '../../types/umrah';

function parseLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-\u2022*]\s+|\d+[.)]\s+)/, '').trim())
    .filter((line) => line.length > 0);
}

function BulkPasteBody({ onClose }: { onClose: () => void }) {
  const { lang, t } = useT();
  const [text, setText] = useState('');
  const [category, setCategory] = useState<DuaCategory>('others_requests');
  const [pin, setPin] = useState<LocationPin | ''>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lines = parseLines(text);
  const count = lines.length;

  const handleCreate = async () => {
    if (count === 0 || saving) return;
    setSaving(true);
    setError(null);
    try {
      await db.transaction('rw', db.duas, async () => {
        const base = await nextDuaSortOrder();
        const now = Date.now();
        const items: UnifiedDuaItem[] = lines.map((line, index) => ({
          id: uid(),
          title: titleFromLine(line),
          body: line,
          category,
          pinnedLocations: pin ? [pin] : [],
          isCustom: true,
          isCompleted: false,
          sortOrder: base + index,
          createdAt: now + index,
          updatedAt: now + index,
        }));
        await db.duas.bulkAdd(items);
      });
      onClose();
    } catch (err) {
      console.error('[dua] bulk paste failed:', err);
      setError(t('Could not save these duas. Storage may be full.', 'Gagal menyimpan doa. Storan mungkin penuh.'));
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="bulk-lines" className="mb-1.5 block text-sm font-semibold">
          {t('Paste your list', 'Tampal senarai anda')}
        </label>
        <textarea
          id="bulk-lines"
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(
            'One dua or request per line, e.g.\nMak Teh — pray for good health\nAhmad — pray for righteous children',
            'Satu doa atau kiriman bagi setiap baris, cth.\nMak Teh — minta doakan kesihatan\nAhmad — minta doakan zuriat',
          )}
          className="w-full resize-y rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
        />
        <p aria-live="polite" className="mt-1.5 text-xs text-muted">
          {count === 0
            ? t(
                'Each non-empty line becomes its own dua card.',
                'Setiap baris yang diisi akan menjadi satu kad doa.',
              )
            : t(
                `${count} ${count === 1 ? 'line' : 'lines'} will become ${count} ${count === 1 ? 'card' : 'cards'}. Titles are the first ${BULK_TITLE_MAX} characters; the full line is kept in the body.`,
                `${count} baris akan dijadikan ${count} kad doa. Tajuk diambil daripada ${BULK_TITLE_MAX} aksara pertama; teks penuh disimpan di dalam isi doa.`,
              )}
        </p>
      </div>

      <div>
        <label htmlFor="bulk-category" className="mb-1.5 block text-sm font-semibold">
          {t('Category for all cards', 'Kategori bagi semua kad')}
        </label>
        <select
          id="bulk-category"
          value={category}
          onChange={(e) => setCategory(e.target.value as DuaCategory)}
          className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg focus:border-accent focus:outline-none"
        >
          {PERSONAL_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {getCategoryLabel(c, lang)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="bulk-pin" className="mb-1.5 block text-sm font-semibold">
          {t('Pin all to a ritual moment', 'Pin semua pada lokasi ibadah')}{' '}
          <span className="font-normal text-muted">{t('(optional)', '(pilihan)')}</span>
        </label>
        <select
          id="bulk-pin"
          value={pin}
          onChange={(e) => setPin(e.target.value as LocationPin | '')}
          className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg focus:border-accent focus:outline-none"
        >
          <option value="">{t('No pin', 'Tiada pin')}</option>
          {ALL_LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {getLocationLabel(loc, lang)}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-bg px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex items-center gap-2 border-t border-line pt-4">
        <button
          type="button"
          onClick={onClose}
          className="tap-target rounded-xl border border-line bg-bg px-4 text-sm font-semibold text-muted transition-colors hover:text-fg"
        >
          {t('Cancel', 'Batal')}
        </button>
        <button
          type="button"
          onClick={() => void handleCreate()}
          disabled={count === 0 || saving}
          className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ClipboardPaste aria-hidden="true" size={17} />
          {saving
            ? t('Creating…', 'Mencipta…')
            : t(
                `Create ${count || ''} ${count === 1 ? 'dua' : 'duas'}`,
                `Cipta ${count || ''} doa`,
              )}
        </button>
      </div>
    </div>
  );
}

export function BulkPasteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('Bulk paste', 'Tampal pukal')}
      subtitle={t(
        'Turn a WhatsApp or Notes list into individual dua cards.',
        'Tukar senarai WhatsApp atau Nota kepada kad doa berasingan.',
      )}
    >
      {open && <BulkPasteBody onClose={onClose} />}
    </Sheet>
  );
}

export default BulkPasteSheet;

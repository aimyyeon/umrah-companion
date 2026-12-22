import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { db, type LogisticsCategory } from '../../db/dexieDb';
import {
  addLogisticsItem,
  deleteLogisticsItem,
  ensureStarterLogistics,
  resetLogisticsChecks,
  toggleLogisticsItem,
} from '../../db/travelRepository';
import { LOGISTICS_CATEGORIES, LOGISTICS_CATEGORY_LABELS } from '../../lib/fiqhConstants';

/**
 * Tab C — Dynamic Saudi Travel Regulations & Logistics Checklist.
 * Stored locally in IndexedDB so the user can customize and tick off items offline.
 */
export function LogisticsTab() {
  const items = useLiveQuery(() => db.logisticsItems.orderBy('sortOrder').toArray(), []);
  const [filter, setFilter] = useState<'all' | LogisticsCategory>('all');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<LogisticsCategory>('packing');
  const [saving, setSaving] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    void ensureStarterLogistics().catch((err) => {
      console.error('[logistics] seed failed:', err);
    });
    return () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const list = items ?? [];
  const checkedCount = list.filter((item) => item.isChecked).length;
  const visible =
    filter === 'all' ? list : list.filter((item) => item.category === filter);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await addLogisticsItem(title, category, note);
      setTitle('');
      setNote('');
    } finally {
      setSaving(false);
    }
  };

  const handleResetChecks = () => {
    if (!resetArmed) {
      setResetArmed(true);
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setResetArmed(false), 4000);
      return;
    }
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    resetTimer.current = null;
    setResetArmed(false);
    void resetLogisticsChecks();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Travel &amp; logistics checklist</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              Separate from immutable fiqh &mdash; edit freely as Saudi / airline rules update.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold tabular-nums text-accent">
            {checkedCount} / {list.length}
          </span>
        </div>

        {/* Category filter chips */}
        <div className="no-scrollbar -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            aria-pressed={filter === 'all'}
            className={[
              'min-h-[38px] shrink-0 rounded-full border px-3 text-xs font-bold transition-colors',
              filter === 'all'
                ? 'border-accent bg-accent text-accent-fg'
                : 'border-line bg-bg text-muted hover:text-fg',
            ].join(' ')}
          >
            All ({list.length})
          </button>
          {LOGISTICS_CATEGORIES.map((cat) => {
            const count = list.filter((i) => i.category === cat.id).length;
            const active = filter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                aria-pressed={active}
                className={[
                  'min-h-[38px] shrink-0 rounded-full border px-3 text-xs font-bold transition-colors',
                  active
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-line bg-bg text-muted hover:text-fg',
                ].join(' ')}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Add new item */}
      <form
        onSubmit={(e) => void handleAdd(e)}
        className="space-y-2.5 rounded-2xl border border-line bg-surface p-4"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Add checklist item</p>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Bring travel adapter (UK Type G plug)"
          aria-label="Checklist item title"
          className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
        />
        <div className="flex gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as LogisticsCategory)}
            aria-label="Checklist category"
            className="min-h-[48px] flex-1 rounded-xl border border-line bg-bg px-3 text-sm font-semibold text-fg focus:border-accent focus:outline-none"
          >
            {LOGISTICS_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!title.trim() || saving}
            className="tap-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus aria-hidden="true" size={18} />
            Add
          </button>
        </div>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note (e.g. airline weight rule, gate info)"
          aria-label="Optional checklist note"
          className="w-full rounded-xl border border-line bg-bg px-3.5 py-2 text-sm text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
        />
      </form>

      {/* Checklist rows */}
      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
          No items in this category yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((item) => (
            <li
              key={item.id}
              className={[
                'flex items-start gap-3 rounded-2xl border p-3.5 transition-colors',
                item.isChecked
                  ? 'border-accent/50 bg-accent-soft/35'
                  : 'border-line bg-surface',
              ].join(' ')}
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={item.isChecked}
                aria-label={`${item.isChecked ? 'Uncheck' : 'Check'}: ${item.title}`}
                onClick={() => void toggleLogisticsItem(item.id, !item.isChecked)}
                className={[
                  'tap-target flex shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                  item.isChecked
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-line bg-bg text-transparent hover:border-accent',
                ].join(' ')}
              >
                <Check aria-hidden="true" size={20} strokeWidth={3} />
              </button>

              <div className="min-w-0 flex-1 py-0.5">
                <span className="inline-block rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                  {LOGISTICS_CATEGORY_LABELS[item.category]}
                </span>
                <p
                  className={[
                    'mt-1 text-sm font-bold leading-snug break-words',
                    item.isChecked ? 'text-muted line-through' : 'text-fg',
                  ].join(' ')}
                >
                  {item.title}
                </p>
                {item.note && (
                  <p className="mt-1 text-xs leading-relaxed text-muted break-words">{item.note}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => void deleteLogisticsItem(item.id)}
                aria-label={`Delete item: ${item.title}`}
                className="tap-target -mr-1.5 flex shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:text-danger"
              >
                <Trash2 aria-hidden="true" size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {checkedCount > 0 && (
        <button
          type="button"
          onClick={handleResetChecks}
          className={[
            'tap-target flex w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold transition-colors',
            resetArmed
              ? 'border-danger bg-danger text-white'
              : 'border-line bg-surface text-fg hover:border-accent',
          ].join(' ')}
        >
          <RotateCcw aria-hidden="true" size={16} />
          {resetArmed ? 'Tap again to clear all ticks' : 'Reset all checklist ticks'}
        </button>
      )}
    </div>
  );
}

export default LogisticsTab;

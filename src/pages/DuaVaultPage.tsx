import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowUpDown,
  Check,
  ClipboardPaste,
  Heart,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { db } from '../db/dexieDb';
import {
  resetAllDuaCompletions,
  setDuaCompleted,
  swapDuaOrder,
} from '../db/duaRepository';
import {
  ALL_CATEGORIES,
  CATEGORY_LABELS,
  matchesDuaQuery,
  type DuaCategory,
} from '../lib/duaConstants';
import { DuaCard } from '../components/duas/DuaCard';
import { DuaEditorSheet } from '../components/duas/DuaEditorSheet';
import { BulkPasteSheet } from '../components/duas/BulkPasteSheet';
import { SalamPanel } from '../components/duas/SalamPanel';
import { BackupPanel } from '../components/duas/BackupPanel';
import { PageHeader } from '../components/ui';
import type { LocationPin, UnifiedDuaItem } from '../types/umrah';

type VaultTab = 'duas' | 'salam';
type CategoryFilter = 'all' | DuaCategory;

/** Locations whose verified duas & zikr are already displayed on `/ritual` and `/ritual/rawdah`. */
const RITUAL_PAGE_PINS = new Set<LocationPin>([
  'miqat',
  'first_sight_kaaba',
  'tawaf',
  'multazam',
  'zamzam',
  'safa_marwa',
  'end_of_marwa',
  'tawaf_wada',
  'rawdah',
]);

function isSeededRitualDua(dua: UnifiedDuaItem): boolean {
  return !dua.isCustom && dua.pinnedLocations.some((loc) => RITUAL_PAGE_PINS.has(loc));
}

export default function DuaVaultPage() {
  const duas = useLiveQuery(() => db.duas.orderBy('sortOrder').toArray(), []);
  const salamCount = useLiveQuery(() => db.salamRequests.count(), []);

  const [tab, setTab] = useState<VaultTab>('duas');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [reorderMode, setReorderMode] = useState(false);
  const [editor, setEditor] = useState<{ initial: UnifiedDuaItem | null } | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const rawDuas = useMemo(() => duas ?? [], [duas]);
  const all = useMemo(() => rawDuas.filter((d) => !isSeededRitualDua(d)), [rawDuas]);
  const ritualDuaCount = rawDuas.length - all.length;
  const isLoading = duas === undefined;

  const presentCategories = useMemo(() => {
    const counts = new Map<DuaCategory, number>();
    for (const d of all) counts.set(d.category, (counts.get(d.category) ?? 0) + 1);
    return ALL_CATEGORIES.filter((c) => counts.has(c)).map((c) => ({
      category: c,
      count: counts.get(c) ?? 0,
    }));
  }, [all]);

  const effectiveCategory: CategoryFilter =
    category === 'all' || presentCategories.some((p) => p.category === category) ? category : 'all';

  const filtered = useMemo(
    () =>
      all
        .filter(
          (d) =>
            (effectiveCategory === 'all' || d.category === effectiveCategory) &&
            matchesDuaQuery(d, query),
        )
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [all, effectiveCategory, query],
  );

  const completedCount = useMemo(() => all.filter((d) => d.isCompleted).length, [all]);
  const filtersActive = query.trim().length > 0 || effectiveCategory !== 'all';

  const nextSortOrder = useMemo(() => {
    let max = -1;
    for (const d of rawDuas) if (d.sortOrder > max) max = d.sortOrder;
    return max + 1;
  }, [rawDuas]);

  const handleToggleCompleted = (dua: UnifiedDuaItem) => {
    void setDuaCompleted(dua.id, !dua.isCompleted);
  };

  const handleMove = (dua: UnifiedDuaItem, direction: -1 | 1) => {
    const index = filtered.findIndex((d) => d.id === dua.id);
    const target = filtered[index + direction];
    if (!target) return;
    void swapDuaOrder(dua, target);
  };

  const handleResetClick = () => {
    if (!resetArmed) {
      setResetArmed(true);
      setAnnouncement('');
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setResetArmed(false), 4000);
      return;
    }
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    resetTimer.current = null;
    setResetArmed(false);
    void resetAllDuaCompletions().then(() => {
      setAnnouncement(`Unticked ${completedCount} ${completedCount === 1 ? 'dua' : 'duas'}.`);
    });
  };

  const clearFilters = () => {
    setQuery('');
    setCategory('all');
  };

  return (
    <div>
      <PageHeader
        title="My Duas"
        badge="Local only"
        subtitle={
          'Your private prayer vault \u2014 auto-saved on this device and available offline.'
        }
      />

      {/* Duas / Salam switch */}
      <div
        role="tablist"
        aria-label="Vault view"
        className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
      >
        <button
          type="button"
          role="tab"
          id="vault-tab-duas"
          aria-selected={tab === 'duas'}
          aria-controls="vault-panel-duas"
          onClick={() => setTab('duas')}
          className={[
            'tap-target flex items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors',
            tab === 'duas' ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
          ].join(' ')}
        >
          <Heart aria-hidden="true" size={17} />
          Duas
          <span
            className={[
              'rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
              tab === 'duas' ? 'bg-black/15 text-accent-fg' : 'bg-surface-2 text-muted',
            ].join(' ')}
          >
            {all.length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          id="vault-tab-salam"
          aria-selected={tab === 'salam'}
          aria-controls="vault-panel-salam"
          onClick={() => setTab('salam')}
          className={[
            'tap-target flex items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors',
            tab === 'salam' ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
          ].join(' ')}
        >
          Salam
          <span
            className={[
              'rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
              tab === 'salam' ? 'bg-black/15 text-accent-fg' : 'bg-surface-2 text-muted',
            ].join(' ')}
          >
            {salamCount ?? 0}
          </span>
        </button>
      </div>

      {tab === 'salam' ? (
        <div id="vault-panel-salam" role="tabpanel" aria-labelledby="vault-tab-salam">
          <SalamPanel />
        </div>
      ) : (
        <div id="vault-panel-duas" role="tabpanel" aria-labelledby="vault-tab-duas" className="space-y-4">
          {isLoading ? (
            <p className="px-1 py-8 text-center text-sm text-muted">Loading your vault&hellip;</p>
          ) : all.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-line bg-surface px-5 py-8 text-center">
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Heart aria-hidden="true" size={26} />
              </span>
              <h2 className="text-base font-bold">Your Dua Vault is empty</h2>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">
                Write your own duas, or paste a list from WhatsApp and Notes. Everything you add is
                saved on this device straight away. Already have a backup file? Restore it below.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditor({ initial: null })}
                  className="tap-target inline-flex items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
                >
                  <Plus aria-hidden="true" size={18} />
                  Add your first dua
                </button>
                <button
                  type="button"
                  onClick={() => setBulkOpen(true)}
                  className="tap-target inline-flex items-center gap-2 rounded-xl border border-line bg-bg px-4 text-sm font-semibold text-fg transition-colors hover:border-accent"
                >
                  <ClipboardPaste aria-hidden="true" size={17} />
                  Bulk paste
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Search */}
              <div className="relative">
                <Search
              aria-hidden="true"
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <label htmlFor="dua-search" className="sr-only">
              Search duas
            </label>
            <input
              id="dua-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, text, requester, location"
              autoComplete="off"
              className="w-full rounded-xl border border-line bg-bg py-3 pl-11 pr-11 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="tap-target absolute right-1 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-xl text-muted hover:text-fg"
              >
                <X aria-hidden="true" size={18} />
              </button>
            )}
          </div>

          {/* Category chips */}
          {presentCategories.length > 0 && (
            <div
              role="group"
              aria-label="Filter by category"
              className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5"
            >
              <FilterChip
                label="All"
                count={all.length}
                selected={effectiveCategory === 'all'}
                onClick={() => setCategory('all')}
              />
              {presentCategories.map(({ category: c, count }) => (
                <FilterChip
                  key={c}
                  label={CATEGORY_LABELS[c]}
                  count={count}
                  selected={effectiveCategory === c}
                  onClick={() => setCategory(c)}
                />
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditor({ initial: null })}
              className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
            >
              <Plus aria-hidden="true" size={19} />
              Add dua
            </button>
            <button
              type="button"
              onClick={() => setBulkOpen(true)}
              className="tap-target inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-bg px-3.5 text-sm font-semibold text-fg transition-colors hover:border-accent"
            >
              <ClipboardPaste aria-hidden="true" size={17} />
              <span className="hidden min-[380px]:inline">Bulk paste</span>
              <span className="sr-only min-[380px]:hidden">Bulk paste</span>
            </button>
            {filtered.length > 1 && (
              <button
                type="button"
                onClick={() => setReorderMode((v) => !v)}
                aria-pressed={reorderMode}
                aria-label={reorderMode ? 'Finish reordering' : 'Reorder duas'}
                title={reorderMode ? 'Finish reordering' : 'Reorder duas'}
                className={[
                  'tap-target flex items-center justify-center rounded-xl border px-3 transition-colors',
                  reorderMode
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-bg text-muted hover:text-fg',
                ].join(' ')}
              >
                {reorderMode ? <Check aria-hidden="true" size={19} /> : <ArrowUpDown aria-hidden="true" size={18} />}
              </button>
            )}
          </div>

          {reorderMode && (
            <p className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-muted">
              Use the arrows to move duas up or down in this list. Their new order is saved.
            </p>
          )}

          {/* Completion summary */}
          {completedCount > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2">
              <p aria-live="polite" className="text-xs font-medium text-muted">
                {announcement || `${completedCount} of ${all.length} marked as prayed`}
              </p>
              <button
                type="button"
                onClick={handleResetClick}
                className={[
                  'tap-target inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-colors',
                  resetArmed ? 'bg-danger text-white' : 'text-accent hover:underline',
                ].join(' ')}
              >
                <RotateCcw aria-hidden="true" size={14} />
                {resetArmed ? 'Tap again to reset all' : 'Reset all'}
              </button>
            </div>
          )}

          {/* List */}
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-5 py-8 text-center">
              <p className="text-sm font-semibold">No duas match {filtersActive ? 'your filters' : 'this view'}.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="tap-target mt-2 rounded-xl px-4 text-sm font-bold text-accent hover:underline"
              >
                Clear search and filters
              </button>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {filtered.map((dua, index) => (
                <li key={dua.id}>
                  <DuaCard
                    dua={dua}
                    reorderMode={reorderMode}
                    canMoveUp={index > 0}
                    canMoveDown={index < filtered.length - 1}
                    onEdit={(d) => setEditor({ initial: d })}
                    onToggleCompleted={handleToggleCompleted}
                    onMoveUp={(d) => handleMove(d, -1)}
                    onMoveDown={(d) => handleMove(d, 1)}
                  />
                </li>
              ))}
            </ul>
          )}
            </>
          )}

          <BackupPanel />

          <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-xs leading-relaxed text-muted">
            {ritualDuaCount > 0 ? (
              <>
                {ritualDuaCount} recommended ritual duas &amp; zikr (Miqat, Tawaf, Zamzam,
                Sa&rsquo;ie, Tawaf Wada&rsquo; &amp; Rawdah) are shown directly inside the{' '}
                <Link to="/ritual" className="font-semibold text-accent underline underline-offset-2">
                  Ritual guide
                </Link>{' '}
                so My Duas stays focused on your personal prayers and requests.
              </>
            ) : (
              'All personal duas and requests are saved locally on this device and work offline.'
            )}
          </p>
        </div>
      )}

      <DuaEditorSheet
        open={editor !== null}
        initial={editor?.initial ?? null}
        sortOrder={nextSortOrder}
        onClose={() => setEditor(null)}
      />
      <BulkPasteSheet open={bulkOpen} onClose={() => setBulkOpen(false)} />
    </div>
  );
}

function FilterChip({
  label,
  count,
  selected,
  onClick,
}: {
  label: string;
  count: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={[
        'inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors',
        selected
          ? 'border-accent bg-accent text-accent-fg'
          : 'border-line bg-surface text-muted hover:text-fg',
      ].join(' ')}
    >
      {label}
      <span className="text-[11px] font-bold tabular-nums opacity-70">{count}</span>
    </button>
  );
}

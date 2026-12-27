import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Send,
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
  getCategoryFlagTheme,
  getCategoryLabel,
  getDuaGroupRank,
  matchesDuaQuery,
  type DuaCategory,
} from '../lib/duaConstants';
import { useT } from '../lib/i18n';
import { isKirimServiceConfigured } from '../lib/kirimConfig';
import { syncKirimInbox } from '../lib/kirimInbox';
import { DuaCard } from '../components/duas/DuaCard';
import { DuaEditorSheet } from '../components/duas/DuaEditorSheet';
import { DuaPreviewSheet } from '../components/duas/DuaPreviewSheet';
import { BulkPasteSheet } from '../components/duas/BulkPasteSheet';
import { KirimDoaPanel } from '../components/duas/KirimDoaPanel';
import { SalamPanel } from '../components/duas/SalamPanel';
import { BackupPanel } from '../components/duas/BackupPanel';
import { PageHeader } from '../components/ui';
import type { LocationPin, UnifiedDuaItem } from '../types/umrah';

type VaultTab = 'duas' | 'salam' | 'kirim';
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
  const { lang, t } = useT();
  const duas = useLiveQuery(() => db.duas.orderBy('sortOrder').toArray(), []);
  const salamCount = useLiveQuery(() => db.salamRequests.count(), []);
  const kirimCount = useLiveQuery(
    () =>
      db.duas
        .filter((d) => d.id.startsWith('kirim-dua-') || d.category === 'others_requests')
        .count(),
    [],
  );

  const [tab, setTab] = useState<VaultTab>('duas');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [reorderMode, setReorderMode] = useState(false);
  const [previewDuaId, setPreviewDuaId] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ initial: UnifiedDuaItem | null } | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [kirimBanner, setKirimBanner] = useState<string | null>(null);
  const resetTimer = useRef<number | null>(null);

  const closePreview = useCallback(() => setPreviewDuaId(null), []);
  const closeEditor = useCallback(() => setEditor(null), []);
  const closeBulk = useCallback(() => setBulkOpen(false), []);

  const announceNewKirim = useCallback(
    (count: number, senders: string[]) => {
      if (count <= 0) return;
      const names = senders.join(', ');
      setKirimBanner(
        t(
          `${count} new ${count === 1 ? 'dua' : 'duas'} received from ${names}!`,
          `${count} doa baharu diterima daripada ${names}!`,
        ),
      );
    },
    [t],
  );

  // Automatically check this phone's private Kirim Doa inbox on open, focus, reconnect, and periodically
  useEffect(() => {
    if (!isKirimServiceConfigured()) return;
    let active = true;

    const runSync = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      void syncKirimInbox()
        .then((res) => {
          if (!active || res.imported <= 0) return;
          announceNewKirim(res.imported, res.senders);
        })
        .catch(() => {
          // Offline or temporary network issue — stay silent and keep local vault working
        });
    };

    runSync();
    const interval = window.setInterval(runSync, 25_000);
    const onFocus = () => runSync();
    const onVisible = () => {
      if (document.visibilityState === 'visible') runSync();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [announceNewKirim]);

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const rawDuas = useMemo(() => duas ?? [], [duas]);
  const all = useMemo(() => rawDuas.filter((d) => !isSeededRitualDua(d)), [rawDuas]);
  const previewDua = useMemo(
    () => (previewDuaId ? all.find((d) => d.id === previewDuaId) ?? null : null),
    [all, previewDuaId],
  );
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
        .sort((a, b) => {
          if (effectiveCategory === 'all') {
            const rankDiff = getDuaGroupRank(a.category) - getDuaGroupRank(b.category);
            if (rankDiff !== 0) return rankDiff;
          }
          return a.sortOrder - b.sortOrder;
        }),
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
    if (
      effectiveCategory === 'all' &&
      getDuaGroupRank(target.category) !== getDuaGroupRank(dua.category)
    ) {
      return;
    }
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
      setAnnouncement(
        t(
          `Unticked ${completedCount} ${completedCount === 1 ? 'dua' : 'duas'}.`,
          `Menyahtanda ${completedCount} doa.`,
        ),
      );
    });
  };

  const clearFilters = () => {
    setQuery('');
    setCategory('all');
  };

  return (
    <div>
      <PageHeader
        title={t('My Duas', 'Doa Saya')}
        badge={t('Local only', 'Peranti sahaja')}
        subtitle={t(
          'Your private prayer vault — auto-saved on this device and available offline.',
          'Koleksi doa peribadi anda — disimpan automatik di peranti ini dan sedia luar talian.',
        )}
      />

      {kirimBanner && (
        <div
          role="status"
          className="mb-4 flex items-start justify-between gap-2.5 rounded-2xl border border-accent/50 bg-accent-soft/60 px-4 py-3 text-sm leading-relaxed text-fg"
        >
          <span className="flex items-start gap-2">
            <Heart aria-hidden="true" size={17} className="mt-0.5 shrink-0 text-accent" />
            <span>{kirimBanner}</span>
          </span>
          <button
            type="button"
            onClick={() => setKirimBanner(null)}
            aria-label={t('Dismiss', 'Tutup')}
            className="shrink-0 rounded-lg p-1 text-muted hover:text-fg"
          >
            <X aria-hidden="true" size={16} />
          </button>
        </div>
      )}

      {/* Duas / Salam / Kirim Doa switch */}
      <div
        role="tablist"
        aria-label={t('Vault view', 'Paparan koleksi')}
        className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
      >
        <button
          type="button"
          role="tab"
          id="vault-tab-duas"
          aria-selected={tab === 'duas'}
          aria-controls="vault-panel-duas"
          onClick={() => setTab('duas')}
          className={[
            'tap-target flex items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-colors sm:text-sm',
            tab === 'duas' ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
          ].join(' ')}
        >
          <Heart aria-hidden="true" size={15} />
          {t('Duas', 'Doa')}
          <span
            className={[
              'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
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
            'tap-target flex items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-colors sm:text-sm',
            tab === 'salam' ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
          ].join(' ')}
        >
          {t('Salam', 'Salam')}
          <span
            className={[
              'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
              tab === 'salam' ? 'bg-black/15 text-accent-fg' : 'bg-surface-2 text-muted',
            ].join(' ')}
          >
            {salamCount ?? 0}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          id="vault-tab-kirim"
          aria-selected={tab === 'kirim'}
          aria-controls="vault-panel-kirim"
          onClick={() => setTab('kirim')}
          className={[
            'tap-target flex items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-colors sm:text-sm',
            tab === 'kirim' ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
          ].join(' ')}
        >
          <Send aria-hidden="true" size={14} />
          {t('Send Dua', 'Kirim Doa')}
          <span
            className={[
              'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
              tab === 'kirim' ? 'bg-black/15 text-accent-fg' : 'bg-surface-2 text-muted',
            ].join(' ')}
          >
            {kirimCount ?? 0}
          </span>
        </button>
      </div>

      {tab === 'salam' ? (
        <div id="vault-panel-salam" role="tabpanel" aria-labelledby="vault-tab-salam">
          <SalamPanel />
        </div>
      ) : tab === 'kirim' ? (
        <div id="vault-panel-kirim" role="tabpanel" aria-labelledby="vault-tab-kirim">
          <KirimDoaPanel
            onNewDuasArrived={announceNewKirim}
            onPreviewDua={(d) => setPreviewDuaId(d.id)}
            onEditDua={(d) => setEditor({ initial: d })}
            onToggleCompleted={handleToggleCompleted}
          />
        </div>
      ) : (
        <div
          id="vault-panel-duas"
          role="tabpanel"
          aria-labelledby="vault-tab-duas"
          className="space-y-4"
        >
          {isLoading ? (
            <p className="px-1 py-8 text-center text-sm text-muted">
              {t('Loading your vault…', 'Memuatkan koleksi doa…')}
            </p>
          ) : all.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-line bg-surface px-5 py-8 text-center">
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Heart aria-hidden="true" size={26} />
              </span>
              <h2 className="text-base font-bold">
                {t('Your Dua Vault is empty', 'Koleksi Doa anda masih kosong')}
              </h2>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">
                {t(
                  'Write your own duas, or paste a list from WhatsApp and Notes. Everything you add is saved on this device straight away.',
                  'Tulis doa peribadi anda atau tampal senarai daripada WhatsApp dan Nota. Semua yang ditambah terus disimpan di peranti ini.',
                )}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditor({ initial: null })}
                  className="tap-target inline-flex items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
                >
                  <Plus aria-hidden="true" size={18} />
                  {t('Add your first dua', 'Tambah doa pertama')}
                </button>
                <button
                  type="button"
                  onClick={() => setBulkOpen(true)}
                  className="tap-target inline-flex items-center gap-2 rounded-xl border border-line bg-bg px-4 text-sm font-semibold text-fg transition-colors hover:border-accent"
                >
                  <ClipboardPaste aria-hidden="true" size={17} />
                  {t('Bulk paste', 'Tampal pukal')}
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
                  {t('Search duas', 'Cari doa')}
                </label>
                <input
                  id="dua-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t(
                    'Search title, text, requester, location',
                    'Cari tajuk, teks, pengirim, lokasi',
                  )}
                  autoComplete="off"
                  className="w-full rounded-xl border border-line bg-bg py-3 pl-11 pr-11 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={t('Clear search', 'Kosongkan carian')}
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
                  aria-label={t('Filter by category', 'Tapis mengikut kategori')}
                  className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5"
                >
                  <FilterChip
                    label={t('All', 'Semua')}
                    count={all.length}
                    selected={effectiveCategory === 'all'}
                    onClick={() => setCategory('all')}
                  />
                  {presentCategories.map(({ category: c, count }) => (
                    <FilterChip
                      key={c}
                      label={getCategoryLabel(c, lang)}
                      count={count}
                      dotClass={getCategoryFlagTheme(c).dotClass}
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
                  {t('Add dua', 'Tambah doa')}
                </button>
                <button
                  type="button"
                  onClick={() => setBulkOpen(true)}
                  className="tap-target inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-bg px-3.5 text-sm font-semibold text-fg transition-colors hover:border-accent"
                >
                  <ClipboardPaste aria-hidden="true" size={17} />
                  <span className="hidden min-[380px]:inline">
                    {t('Bulk paste', 'Tampal pukal')}
                  </span>
                  <span className="sr-only min-[380px]:hidden">
                    {t('Bulk paste', 'Tampal pukal')}
                  </span>
                </button>
                {filtered.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setReorderMode((v) => !v)}
                    aria-pressed={reorderMode}
                    aria-label={
                      reorderMode
                        ? t('Finish reordering', 'Selesai menyusun')
                        : t('Reorder duas', 'Susun semula doa')
                    }
                    title={
                      reorderMode
                        ? t('Finish reordering', 'Selesai menyusun')
                        : t('Reorder duas', 'Susun semula doa')
                    }
                    className={[
                      'tap-target flex items-center justify-center rounded-xl border px-3 transition-colors',
                      reorderMode
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-bg text-muted hover:text-fg',
                    ].join(' ')}
                  >
                    {reorderMode ? (
                      <Check aria-hidden="true" size={19} />
                    ) : (
                      <ArrowUpDown aria-hidden="true" size={18} />
                    )}
                  </button>
                )}
              </div>

              {reorderMode && (
                <p className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-muted">
                  {t(
                    'Use the arrows to move duas up or down in this list. Their new order is saved.',
                    'Gunakan anak panah untuk menaikkan atau menurunkan susunan doa. Susunan baharu disimpan automatik.',
                  )}
                </p>
              )}

              {/* Completion summary */}
              {completedCount > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2">
                  <p aria-live="polite" className="text-xs font-medium text-muted">
                    {announcement ||
                      t(
                        `${completedCount} of ${all.length} marked as prayed`,
                        `${completedCount} daripada ${all.length} ditanda sudah dibaca`,
                      )}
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
                    {resetArmed
                      ? t('Tap again to reset all', 'Ketik lagi untuk set semula')
                      : t('Reset all', 'Set semula semua')}
                  </button>
                </div>
              )}

              {/* List */}
              {filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line px-5 py-8 text-center">
                  <p className="text-sm font-semibold">
                    {t(
                      `No duas match ${filtersActive ? 'your filters' : 'this view'}.`,
                      'Tiada doa yang sepadan dengan carian anda.',
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="tap-target mt-2 rounded-xl px-4 text-sm font-bold text-accent hover:underline"
                  >
                    {t('Clear search and filters', 'Kosongkan carian dan tapisan')}
                  </button>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {filtered.map((dua, index) => {
                    const prev = filtered[index - 1];
                    const next = filtered[index + 1];
                    const canMoveUp =
                      Boolean(prev) &&
                      (effectiveCategory !== 'all' ||
                        getDuaGroupRank(prev!.category) === getDuaGroupRank(dua.category));
                    const canMoveDown =
                      Boolean(next) &&
                      (effectiveCategory !== 'all' ||
                        getDuaGroupRank(next!.category) === getDuaGroupRank(dua.category));
                    return (
                      <li key={dua.id}>
                        <DuaCard
                          dua={dua}
                          reorderMode={reorderMode}
                          canMoveUp={canMoveUp}
                          canMoveDown={canMoveDown}
                          onPreview={(d) => setPreviewDuaId(d.id)}
                          onEdit={(d) => setEditor({ initial: d })}
                          onToggleCompleted={handleToggleCompleted}
                          onMoveUp={(d) => handleMove(d, -1)}
                          onMoveDown={(d) => handleMove(d, 1)}
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          <BackupPanel defaultOpen={!isLoading && all.length === 0} />

          <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-xs leading-relaxed text-muted">
            {ritualDuaCount > 0 ? (
              lang === 'ms' ? (
                <>
                  {ritualDuaCount} doa, lafaz niat &amp; zikir ibadah (Miqat, Tawaf, Zamzam,
                  Sa&rsquo;ie, Tawaf Wada&rsquo; &amp; Raudhah) dipaparkan terus di dalam{' '}
                  <Link
                    to="/ritual"
                    className="font-semibold text-accent underline underline-offset-2"
                  >
                    Panduan Ibadah
                  </Link>{' '}
                  supaya Doa Saya kekal tertumpu pada hajat peribadi dan kiriman doa anda.
                </>
              ) : (
                <>
                  {ritualDuaCount} recommended ritual niyyahs, duas &amp; zikr (Miqat, Tawaf,
                  Zamzam, Sa&rsquo;ie, Tawaf Wada&rsquo; &amp; Rawdah) are shown directly inside
                  the{' '}
                  <Link
                    to="/ritual"
                    className="font-semibold text-accent underline underline-offset-2"
                  >
                    Ritual guide
                  </Link>{' '}
                  so My Duas stays focused on your personal prayers and requests.
                </>
              )
            ) : (
              t(
                'All personal duas and requests are saved locally on this device and work offline.',
                'Semua doa peribadi dan kiriman doa disimpan di peranti ini dan berfungsi luar talian.',
              )
            )}
          </p>
        </div>
      )}

      <DuaPreviewSheet
        dua={previewDua}
        onClose={closePreview}
        onEdit={(d) => setEditor({ initial: d })}
        onToggleCompleted={handleToggleCompleted}
      />
      <DuaEditorSheet
        open={editor !== null}
        initial={editor?.initial ?? null}
        sortOrder={nextSortOrder}
        onClose={closeEditor}
      />
      <BulkPasteSheet open={bulkOpen} onClose={closeBulk} />
    </div>
  );
}

function FilterChip({
  label,
  count,
  dotClass,
  selected,
  onClick,
}: {
  label: string;
  count: number;
  dotClass?: string;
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
      {dotClass && (
        <span
          aria-hidden="true"
          className={[
            'h-2 w-2 shrink-0 rounded-full',
            selected ? 'bg-accent-fg' : dotClass,
          ].join(' ')}
        />
      )}
      {label}
      <span className="text-[11px] font-bold tabular-nums opacity-70">{count}</span>
    </button>
  );
}

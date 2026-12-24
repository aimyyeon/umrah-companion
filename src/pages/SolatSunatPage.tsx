import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Clock,
  Info,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { GuardrailNote, PageHeader } from '../components/ui';
import { SolatSunatCard } from '../components/solat/SolatSunatCard';
import { SolatSunatEditorSheet } from '../components/solat/SolatSunatEditorSheet';
import { db } from '../db/dexieDb';
import {
  resetAllSolatCompletions,
  setSolatCompleted,
  swapSolatOrder,
} from '../db/solatSunatRepository';
import {
  ALL_WHEN_FLAGS,
  getWhenLabel,
  matchesPlaceGroup,
  matchesSolatQuery,
  type PlaceGroupFilter,
} from '../lib/solatSunatConstants';
import { useT } from '../lib/i18n';
import type { SolatSunatItem, SolatWhenFlag } from '../types/umrah';

type WhenFilter = 'all' | SolatWhenFlag;

export default function SolatSunatPage() {
  const { lang, isMs, t } = useT();
  const items = useLiveQuery(() => db.solatSunat.orderBy('sortOrder').toArray(), []);

  const [query, setQuery] = useState('');
  const [placeGroup, setPlaceGroup] = useState<PlaceGroupFilter>('all');
  const [whenFilter, setWhenFilter] = useState<WhenFilter>('all');
  const [reorderMode, setReorderMode] = useState(false);
  const [editor, setEditor] = useState<{ initial: SolatSunatItem | null } | null>(null);
  const [resetArmed, setResetArmed] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const all = useMemo(() => items ?? [], [items]);
  const isLoading = items === undefined;

  const presentWhenFlags = useMemo(() => {
    const counts = new Map<SolatWhenFlag, number>();
    for (const item of all) {
      if (!matchesPlaceGroup(item, placeGroup)) continue;
      counts.set(item.whenFlag, (counts.get(item.whenFlag) ?? 0) + 1);
    }
    return ALL_WHEN_FLAGS.filter((w) => counts.has(w)).map((w) => ({
      flag: w,
      count: counts.get(w) ?? 0,
    }));
  }, [all, placeGroup]);

  const effectiveWhen: WhenFilter =
    whenFilter === 'all' || presentWhenFlags.some((p) => p.flag === whenFilter)
      ? whenFilter
      : 'all';

  const filtered = useMemo(
    () =>
      all.filter(
        (item) =>
          matchesPlaceGroup(item, placeGroup) &&
          (effectiveWhen === 'all' || item.whenFlag === effectiveWhen) &&
          matchesSolatQuery(item, query),
      ),
    [all, placeGroup, effectiveWhen, query],
  );

  const completedCount = useMemo(() => all.filter((i) => i.isCompleted).length, [all]);
  const nextSortOrder = useMemo(() => {
    let max = -1;
    for (const item of all) if (item.sortOrder > max) max = item.sortOrder;
    return max + 1;
  }, [all]);

  const placeCounts = useMemo(
    () => ({
      all: all.length,
      makkah: all.filter((i) => matchesPlaceGroup(i, 'makkah')).length,
      madinah: all.filter((i) => matchesPlaceGroup(i, 'madinah')).length,
      travel: all.filter((i) => matchesPlaceGroup(i, 'travel')).length,
    }),
    [all],
  );

  const handleToggleCompleted = (item: SolatSunatItem) => {
    void setSolatCompleted(item.id, !item.isCompleted);
  };

  const handleMove = (item: SolatSunatItem, direction: -1 | 1) => {
    const index = filtered.findIndex((i) => i.id === item.id);
    const target = filtered[index + direction];
    if (!target) return;
    void swapSolatOrder(item, target);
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
    void resetAllSolatCompletions().then(() => {
      setAnnouncement(
        t(
          `Unticked ${completedCount} ${completedCount === 1 ? 'prayer' : 'prayers'}.`,
          `Menyahtanda ${completedCount} solat sunat.`,
        ),
      );
    });
  };

  const filtersActive =
    query.trim().length > 0 || placeGroup !== 'all' || effectiveWhen !== 'all';

  return (
    <div>
      <PageHeader
        title={t('Solat Sunat List', 'Senarai Solat Sunat')}
        badge={t('When & Where flags', 'Tanda Masa & Tempat')}
        subtitle={t(
          'Your Umrah & Haramain Sunnah prayer checklist — each prayer flagged with when and where to perform it.',
          'Senarai semak solat sunat Umrah & Tanah Suci — setiap solat ditanda dengan masa dan tempat untuk menunaikannya.',
        )}
      />

      {/* Collapsible Mazhab Syafi'i Waktu Tahrim quick-reference */}
      <details className="group mb-4 rounded-2xl border border-accent/40 bg-accent-soft/45">
        <summary className="tap-target flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 items-center gap-2.5">
            <Info aria-hidden="true" size={18} className="shrink-0 text-accent" />
            <span className="min-w-0">
              <span className="block text-sm font-bold">
                {t("Mazhab Syafi'i timing note (Waktu Tahrim)", "Panduan Waktu Tahrim (Mazhab Syafi'i)")}
              </span>
              <span className="block text-xs text-muted">
                {t(
                  'Makkah Haram concession vs. Madinah & Miqat',
                  'Kelonggaran Tanah Haram Makkah vs. Madinah & Miqat',
                )}
              </span>
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            size={18}
            className="shrink-0 text-muted transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="space-y-2 border-t border-accent/25 px-4 py-3 text-xs leading-relaxed text-fg/90">
          <p>
            <span className="font-bold text-accent">
              {t('Inside Makkah (Tanah Haram):', 'Di dalam Tanah Haram Makkah:')}
            </span>{' '}
            {isMs
              ? "Menurut Mazhab Syafi'i, tidak makruh menunaikan solat sunat di Tanah Haram Makkah pada bila-bila masa — termasuk Solat Sunat Tawaf dan solat sunat mutlak."
              : "In Mazhab Syafi'i, voluntary prayers inside the Haram boundary of Makkah are permissible at all hours without karahah — including Solat Sunat Tawaf and general Sunnah prayers."}
          </p>
          <p>
            <span className="font-bold text-fg">
              {t('Outside Makkah (Madinah, Miqat, home):', 'Di luar Makkah (Madinah, Miqat, rumah):')}
            </span>{' '}
            {isMs
              ? 'Elakkan solat sunat mutlak (tanpa sebab) selepas Subuh hingga ~20 minit selepas Syuruk, waktu Istiwa’ (kecuali Jumaat), dan selepas Asar hingga Maghrib. Solat bersebab seperti Tahiyyatul Masjid dan Syukrul Wuduk tetap diharuskan.'
              : 'Avoid pure voluntary prayers (without a direct cause) after Subuh until ~20 min after sunrise, at solar zenith (except Friday), and after Asar until Maghrib. Prayers with an immediate cause (Tahiyyatul Masjid, Syukrul Wuduk) remain permissible.'}
          </p>
        </div>
      </details>

      {/* Primary Place Filter tabs (WHERE) */}
      <div
        role="group"
        aria-label={t('Filter by place', 'Tapis mengikut tempat')}
        className="mb-3 grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-1"
      >
        {(
          [
            ['all', t('All', 'Semua'), placeCounts.all],
            ['makkah', 'Makkah', placeCounts.makkah],
            ['madinah', 'Madinah', placeCounts.madinah],
            ['travel', t('Travel', 'Musafir'), placeCounts.travel],
          ] as const
        ).map(([id, label, count]) => {
          const active = placeGroup === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => setPlaceGroup(id)}
              className={[
                'flex min-h-[42px] flex-col items-center justify-center rounded-xl px-1 py-1 text-[11px] font-bold leading-tight transition-colors',
                active ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
              ].join(' ')}
            >
              <span className="truncate">{label}</span>
              <span className="text-[10px] font-semibold tabular-nums opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <Search
          aria-hidden="true"
          size={18}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
        />
        <label htmlFor="solat-search" className="sr-only">
          {t('Search Solat Sunat', 'Cari Solat Sunat')}
        </label>
        <input
          id="solat-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(
            'Search prayer, when, where (e.g. "Tawaf", "Quba", "Dhuha")',
            'Cari solat, masa, tempat (cth. "Tawaf", "Quba", "Dhuha")',
          )}
          autoComplete="off"
          className="w-full rounded-xl border border-line bg-bg py-2.5 pl-10 pr-11 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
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

      {/* WHEN flag filter chips */}
      {presentWhenFlags.length > 0 && (
        <div
          role="group"
          aria-label={t('Filter by when to perform', 'Tapis mengikut masa')}
          className="no-scrollbar -mx-4 mb-3.5 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5"
        >
          <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-bold uppercase tracking-wide text-muted">
            <Clock aria-hidden="true" size={12} />
            {t('When:', 'Bila:')}
          </span>
          <button
            type="button"
            aria-pressed={effectiveWhen === 'all'}
            onClick={() => setWhenFilter('all')}
            className={[
              'min-h-[38px] shrink-0 rounded-full border px-3 text-xs font-bold transition-colors',
              effectiveWhen === 'all'
                ? 'border-accent bg-accent text-accent-fg'
                : 'border-line bg-surface text-muted hover:text-fg',
            ].join(' ')}
          >
            {t('All times', 'Semua masa')}
          </button>
          {presentWhenFlags.map(({ flag, count }) => {
            const active = effectiveWhen === flag;
            return (
              <button
                key={flag}
                type="button"
                aria-pressed={active}
                onClick={() => setWhenFilter(flag)}
                className={[
                  'inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors',
                  active
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-line bg-surface text-muted hover:text-fg',
                ].join(' ')}
              >
                {getWhenLabel(flag, lang)}
                <span className="text-[10px] font-bold tabular-nums opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Actions row: Add Solat Sunat + Reorder */}
      <div className="mb-3.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setEditor({ initial: null })}
          className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
        >
          <Plus aria-hidden="true" size={19} />
          {t('Add Solat Sunat', 'Tambah Solat Sunat')}
        </button>

        {filtered.length > 1 && (
          <button
            type="button"
            onClick={() => setReorderMode((v) => !v)}
            aria-pressed={reorderMode}
            aria-label={
              reorderMode
                ? t('Finish reordering', 'Selesai menyusun')
                : t('Reorder list', 'Susun semula senarai')
            }
            title={
              reorderMode
                ? t('Finish reordering', 'Selesai menyusun')
                : t('Reorder list', 'Susun semula senarai')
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
        <p className="mb-3 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          {t(
            'Use the arrows to reorder your Solat Sunat list. The new order is saved automatically.',
            'Gunakan anak panah untuk menyusun semula senarai Solat Sunat anda. Susunan baharu disimpan automatik.',
          )}
        </p>
      )}

      {/* Completion summary & reset */}
      {completedCount > 0 && (
        <div className="mb-3.5 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2">
          <p aria-live="polite" className="text-xs font-medium text-muted">
            {announcement ||
              t(
                `${completedCount} of ${all.length} completed`,
                `${completedCount} daripada ${all.length} telah ditunaikan`,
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
              : t('Reset ticks', 'Set semula')}
          </button>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <p className="rounded-2xl border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
          {t('Loading your Solat Sunat list…', 'Memuatkan senarai Solat Sunat…')}
        </p>
      ) : all.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-line bg-surface px-5 py-8 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <Sparkles aria-hidden="true" size={24} />
          </span>
          <h2 className="text-base font-bold">
            {t('No Solat Sunat yet', 'Tiada Solat Sunat lagi')}
          </h2>
          <p className="mt-1 max-w-xs text-sm text-muted">
            {t(
              'Add Sunnah prayers and flag when and where you plan to perform each one.',
              'Tambah solat sunat dan tandakan bila serta di mana anda ingin menunaikannya.',
            )}
          </p>
          <button
            type="button"
            onClick={() => setEditor({ initial: null })}
            className="tap-target mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg"
          >
            <Plus aria-hidden="true" size={18} />
            {t('Add Solat Sunat', 'Tambah Solat Sunat')}
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-5 py-8 text-center">
          <p className="text-sm font-semibold">
            {t(
              `No Solat Sunat match ${filtersActive ? 'your filters' : 'this view'}.`,
              'Tiada Solat Sunat yang sepadan dengan tapisan anda.',
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setPlaceGroup('all');
              setWhenFilter('all');
            }}
            className="tap-target mt-2 rounded-xl px-4 text-sm font-bold text-accent hover:underline"
          >
            {t('Show all Solat Sunat', 'Papar semua Solat Sunat')}
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <p className="flex items-center justify-between px-1 text-xs font-semibold text-muted">
            <span>
              {t(
                `Showing ${filtered.length} of ${all.length} prayers`,
                `Memaparkan ${filtered.length} daripada ${all.length} solat sunat`,
              )}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px]">
              <MapPin aria-hidden="true" size={11} className="text-accent" />
              {t('Flagged by When & Where', 'Ditanda Masa & Tempat')}
            </span>
          </p>
          <ul className="space-y-3">
            {filtered.map((item, index) => (
              <li key={item.id}>
                <SolatSunatCard
                  item={item}
                  reorderMode={reorderMode}
                  canMoveUp={index > 0}
                  canMoveDown={index < filtered.length - 1}
                  onEdit={(target) => setEditor({ initial: target })}
                  onToggleCompleted={handleToggleCompleted}
                  onMoveUp={(target) => handleMove(target, -1)}
                  onMoveDown={(target) => handleMove(target, 1)}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      <GuardrailNote>
        {t(
          'Your Solat Sunat list, custom flags, and completion ticks are saved locally on this device, included in JSON backups, and work offline.',
          'Senarai Solat Sunat, tanda masa & tempat serta rekod selesai disimpan pada peranti ini, disertakan dalam sandaran JSON dan berfungsi luar talian.',
        )}
      </GuardrailNote>

      <SolatSunatEditorSheet
        open={editor !== null}
        initial={editor?.initial ?? null}
        sortOrder={nextSortOrder}
        onClose={() => setEditor(null)}
      />
    </div>
  );
}

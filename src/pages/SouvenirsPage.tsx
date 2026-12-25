import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Gift,
  LayoutList,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { db } from '../db/dexieDb';
import { useT } from '../lib/i18n';
import {
  ALL_SOUVENIR_CITIES,
  ALL_SOUVENIR_KINDS,
  formatSar,
  getSouvenirCityLabel,
  getSouvenirKindLabel,
  getSouvenirKindShortLabel,
  isSouvenirAcquired,
  matchesSouvenirQuery,
  SOUVENIR_KIND_META,
  SOUVENIR_QUICK_IDEAS,
  type SouvenirQuickIdea,
} from '../lib/souvenirConstants';
import { SouvenirCard } from '../components/souvenirs/SouvenirCard';
import { SouvenirEditorSheet } from '../components/souvenirs/SouvenirEditorSheet';
import { GuardrailNote, PageHeader } from '../components/ui';
import type { SouvenirCity, SouvenirItem, SouvenirKind } from '../types/umrah';

type KindFilter = 'all' | SouvenirKind;
type CityFilter = 'all' | SouvenirCity;
type ProgressFilter = 'all' | 'to_buy' | 'bought';
type ViewMode = 'list' | 'person';

interface EditorState {
  initial: SouvenirItem | null;
  defaultKind: SouvenirKind;
  prefillIdea: SouvenirQuickIdea | null;
}

export default function SouvenirsPage() {
  const { lang, t } = useT();
  const souvenirs = useLiveQuery(() => db.souvenirs.orderBy('updatedAt').reverse().toArray(), []);

  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [cityFilter, setCityFilter] = useState<CityFilter>('all');
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState<EditorState | null>(null);

  const closeEditor = useCallback(() => setEditor(null), []);

  const all = useMemo(() => souvenirs ?? [], [souvenirs]);
  const isLoading = souvenirs === undefined;

  const counts = useMemo(() => {
    let toBuy = 0;
    let bought = 0;
    let totalSar = 0;
    let toCollectSar = 0;
    let hasAnyPrice = false;
    const byKind: Record<SouvenirKind, number> = { requested: 0, gift: 0, self: 0 };

    for (const item of all) {
      byKind[item.kind] += 1;
      if (isSouvenirAcquired(item.status)) bought += 1;
      else toBuy += 1;

      if (item.priceSar !== undefined) {
        hasAnyPrice = true;
        totalSar += item.priceSar;
        if (item.kind === 'requested' && (item.paymentStatus ?? 'unpaid') === 'unpaid') {
          toCollectSar += item.priceSar;
        }
      }
    }

    return { toBuy, bought, totalSar, toCollectSar, hasAnyPrice, byKind };
  }, [all]);

  const existingPeople = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of all) {
      const p = item.personName?.trim();
      if (!p) continue;
      const key = p.toLowerCase();
      if (!map.has(key)) map.set(key, p);
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [all]);

  const filtered = useMemo(() => {
    return all
      .filter((item) => {
        if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
        if (cityFilter !== 'all' && item.city !== cityFilter) return false;
        if (progressFilter === 'to_buy' && isSouvenirAcquired(item.status)) return false;
        if (progressFilter === 'bought' && !isSouvenirAcquired(item.status)) return false;
        return matchesSouvenirQuery(item, query);
      })
      .sort((a, b) => {
        // Keep unbought items on top so active shopping stays effortless
        const aDone = isSouvenirAcquired(a.status) ? 1 : 0;
        const bDone = isSouvenirAcquired(b.status) ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return b.updatedAt - a.updatedAt;
      });
  }, [all, kindFilter, cityFilter, progressFilter, query]);

  const groupedByPerson = useMemo(() => {
    const groups = new Map<
      string,
      { key: string; label: string; isSelf: boolean; items: SouvenirItem[]; totalSar: number; unpaidSar: number }
    >();

    for (const item of filtered) {
      const isSelf = item.kind === 'self';
      const personLabel = isSelf
        ? t('For Myself', 'Untuk Diri Sendiri')
        : item.personName?.trim() || t('Unassigned', 'Belum dinamakan');
      const key = isSelf ? '__self__' : personLabel.toLowerCase();

      let group = groups.get(key);
      if (!group) {
        group = { key, label: personLabel, isSelf, items: [], totalSar: 0, unpaidSar: 0 };
        groups.set(key, group);
      }
      group.items.push(item);
      if (item.priceSar !== undefined) {
        group.totalSar += item.priceSar;
        if (item.kind === 'requested' && (item.paymentStatus ?? 'unpaid') === 'unpaid') {
          group.unpaidSar += item.priceSar;
        }
      }
    }

    return Array.from(groups.values()).sort((a, b) => {
      if (a.isSelf !== b.isSelf) return a.isSelf ? 1 : -1;
      return a.label.localeCompare(b.label);
    });
  }, [filtered, t]);

  const filtersActive =
    kindFilter !== 'all' || cityFilter !== 'all' || progressFilter !== 'all' || query.trim().length > 0;

  const openAdd = (defaultKind?: SouvenirKind, prefillIdea?: SouvenirQuickIdea) => {
    const resolvedKind: SouvenirKind =
      defaultKind ?? (kindFilter !== 'all' ? kindFilter : 'requested');
    setEditor({ initial: null, defaultKind: resolvedKind, prefillIdea: prefillIdea ?? null });
  };

  const openEdit = (item: SouvenirItem) => {
    setEditor({ initial: item, defaultKind: item.kind, prefillIdea: null });
  };

  const clearFilters = () => {
    setKindFilter('all');
    setCityFilter('all');
    setProgressFilter('all');
    setQuery('');
  };

  return (
    <div>
      <PageHeader
        title={t('Souvenirs', 'Oleh-oleh')}
        subtitle={t(
          'Track requests from others, gifts you want to buy, and keepsakes for yourself — offline.',
          'Rekod kiriman beli orang lain, hadiah untuk tersayang, dan barang untuk diri sendiri — luar talian.',
        )}
        action={
          <button
            type="button"
            onClick={() => openAdd()}
            className="tap-target inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-bold text-accent-fg shadow-sm transition-opacity hover:opacity-90"
          >
            <Plus aria-hidden="true" size={17} />
            {t('Add', 'Tambah')}
          </button>
        }
      />

      {/* Compact overview strip when user has items */}
      {all.length > 0 && (
        <section
          aria-label={t('Souvenir summary', 'Ringkasan oleh-oleh')}
          className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          <div className="rounded-2xl border border-line bg-surface px-3 py-2.5">
            <p className="text-[11px] font-semibold text-muted">{t('To buy', 'Belum beli')}</p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums text-fg">{counts.toBuy}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface px-3 py-2.5">
            <p className="text-[11px] font-semibold text-muted">{t('Bought', 'Sudah beli')}</p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums text-accent">
              {counts.bought}{' '}
              <span className="text-xs font-semibold text-muted">/ {all.length}</span>
            </p>
          </div>
          {counts.hasAnyPrice && (
            <div className="rounded-2xl border border-line bg-surface px-3 py-2.5">
              <p className="text-[11px] font-semibold text-muted">{t('Total budget', 'Jumlah bajet')}</p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-fg">
                SAR {formatSar(counts.totalSar)}
              </p>
            </div>
          )}
          {counts.toCollectSar > 0 && (
            <div className="rounded-2xl border border-danger/35 bg-danger/10 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-danger">
                {t('To collect', 'Perlu tuntut')}
              </p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-danger">
                SAR {formatSar(counts.toCollectSar)}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Primary 4-way bucket tabs: All / Requests / Gifts / For Me */}
      <div
        role="tablist"
        aria-label={t('Souvenir buckets', 'Kategori oleh-oleh')}
        className="mb-3 grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={kindFilter === 'all'}
          onClick={() => setKindFilter('all')}
          className={[
            'tap-target flex flex-col items-center justify-center rounded-xl px-1 py-1 text-[11px] font-bold leading-tight transition-colors',
            kindFilter === 'all' ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
          ].join(' ')}
        >
          <span>{t('All', 'Semua')}</span>
          <span className="mt-0.5 text-[10px] font-semibold opacity-80 tabular-nums">
            {all.length}
          </span>
        </button>

        {ALL_SOUVENIR_KINDS.map((k) => {
          const active = kindFilter === k;
          const meta = SOUVENIR_KIND_META[k];
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setKindFilter(k)}
              className={[
                'tap-target flex flex-col items-center justify-center rounded-xl px-1 py-1 text-[11px] font-bold leading-tight transition-colors',
                active ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
              ].join(' ')}
            >
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className={[
                    'h-2 w-2 shrink-0 rounded-full',
                    active ? 'bg-accent-fg/90' : meta.dotClass,
                  ].join(' ')}
                />
                <span className="truncate">{getSouvenirKindShortLabel(k, lang)}</span>
              </span>
              <span className="mt-0.5 text-[10px] font-semibold opacity-80 tabular-nums">
                {counts.byKind[k]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + secondary filters when items exist */}
      {all.length > 0 && (
        <div className="mb-4 space-y-2.5">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search item, person or shop…', 'Cari barang, nama atau kedai…')}
                aria-label={t('Search souvenirs', 'Cari oleh-oleh')}
                className="w-full rounded-2xl border border-line bg-surface py-2.5 pl-10 pr-10 text-sm text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={t('Clear search', 'Kosongkan carian')}
                  className="tap-target absolute right-0.5 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-xl text-muted hover:text-fg"
                >
                  <X aria-hidden="true" size={16} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setViewMode((v) => (v === 'list' ? 'person' : 'list'))}
              aria-pressed={viewMode === 'person'}
              aria-label={
                viewMode === 'person'
                  ? t('Switch to flat list', 'Tukar ke senarai biasa')
                  : t('Group by person', 'Susun ikut orang')
              }
              title={
                viewMode === 'person'
                  ? t('Grouped by person', 'Disusun ikut orang')
                  : t('Group by person', 'Susun ikut orang')
              }
              className={[
                'tap-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-bold transition-colors',
                viewMode === 'person'
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-line bg-surface text-muted hover:text-fg',
              ].join(' ')}
            >
              {viewMode === 'person' ? (
                <Users aria-hidden="true" size={16} />
              ) : (
                <LayoutList aria-hidden="true" size={16} />
              )}
              <span className="hidden sm:inline">
                {viewMode === 'person'
                  ? t('By person', 'Ikut orang')
                  : t('List', 'Senarai')}
              </span>
            </button>
          </div>

          {/* City + progress pills */}
          <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5">
            {(
              [
                ['all', t('All status', 'Semua status')],
                ['to_buy', t('To buy', 'Belum beli')],
                ['bought', t('Bought', 'Sudah beli')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                aria-pressed={progressFilter === val}
                onClick={() => setProgressFilter(val)}
                className={[
                  'min-h-[34px] shrink-0 rounded-full border px-3 text-xs font-bold transition-colors',
                  progressFilter === val
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-line bg-surface text-muted hover:text-fg',
                ].join(' ')}
              >
                {label}
              </button>
            ))}

            <span aria-hidden="true" className="mx-0.5 h-4 w-px shrink-0 bg-line" />

            <button
              type="button"
              aria-pressed={cityFilter === 'all'}
              onClick={() => setCityFilter('all')}
              className={[
                'min-h-[34px] shrink-0 rounded-full border px-3 text-xs font-bold transition-colors',
                cityFilter === 'all'
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-line bg-surface text-muted hover:text-fg',
              ].join(' ')}
            >
              {t('All cities', 'Semua bandar')}
            </button>
            {ALL_SOUVENIR_CITIES.filter((c) => c !== 'any').map((city) => (
              <button
                key={city}
                type="button"
                aria-pressed={cityFilter === city}
                onClick={() => setCityFilter(city)}
                className={[
                  'min-h-[34px] shrink-0 rounded-full border px-3 text-xs font-bold transition-colors',
                  cityFilter === city
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-surface text-muted hover:text-fg',
                ].join(' ')}
              >
                {getSouvenirCityLabel(city, lang)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main list / empty states */}
      {isLoading ? (
        <div className="rounded-2xl border border-line bg-surface p-6 text-center text-sm text-muted">
          {t('Loading souvenir list…', 'Memuatkan senarai oleh-oleh…')}
        </div>
      ) : all.length === 0 ? (
        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <ShoppingBag aria-hidden="true" size={22} />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {t('Your Umrah souvenir list is empty', 'Senarai oleh-oleh Umrah anda masih kosong')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {t(
                  'Keep track of what family & friends asked you to buy, gifts you want to get for them, and things for yourself — all saved offline.',
                  'Simpan senarai pesanan keluarga & rakan, hadiah yang ingin dibelikan, serta barang untuk diri sendiri — semua tersimpan luar talian.',
                )}
              </p>
            </div>
          </div>

          {/* 3 quick-start bucket buttons */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {ALL_SOUVENIR_KINDS.map((k) => {
              const meta = SOUVENIR_KIND_META[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => openAdd(k)}
                  className="tap-target flex flex-col items-start gap-1 rounded-2xl border border-line bg-bg p-3 text-left transition-colors hover:border-accent"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-fg">
                    <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                    {getSouvenirKindLabel(k, lang)}
                  </span>
                  <span className="text-[11px] leading-snug text-muted">
                    {lang === 'ms' ? meta.descMs : meta.descEn}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Popular Umrah souvenir quick-add ideas */}
          <div className="border-t border-line pt-3.5">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-muted">
              <Sparkles aria-hidden="true" size={14} className="text-accent" />
              {t('Quick-add popular Umrah souvenirs:', 'Tambah pantas oleh-oleh popular Umrah:')}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SOUVENIR_QUICK_IDEAS.map((idea) => (
                <button
                  key={idea.nameEn}
                  type="button"
                  onClick={() => openAdd(kindFilter !== 'all' ? kindFilter : 'gift', idea)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-line bg-bg px-3 text-xs font-semibold text-fg transition-colors hover:border-accent hover:text-accent"
                >
                  <Plus aria-hidden="true" size={13} />
                  {lang === 'ms' ? idea.nameMs : idea.nameEn}
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-4 py-7 text-center">
          <Gift aria-hidden="true" size={26} className="mx-auto text-muted" />
          <p className="mt-2 text-sm font-semibold text-fg">
            {t('No souvenirs match these filters.', 'Tiada oleh-oleh yang sepadan dengan penapis ini.')}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {filtersActive && (
              <button
                type="button"
                onClick={clearFilters}
                className="tap-target rounded-xl border border-line bg-surface px-4 text-xs font-bold text-fg hover:border-accent"
              >
                {t('Show all items', 'Papar semua barang')}
              </button>
            )}
            <button
              type="button"
              onClick={() => openAdd()}
              className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-bold text-accent-fg"
            >
              <Plus aria-hidden="true" size={16} />
              {t('Add item', 'Tambah barang')}
            </button>
          </div>
        </div>
      ) : viewMode === 'person' ? (
        <div className="space-y-4">
          {groupedByPerson.map((group) => (
            <section key={group.key} className="space-y-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <UserRound aria-hidden="true" size={15} className="shrink-0 text-accent" />
                  <h2 className="truncate text-xs font-extrabold uppercase tracking-wider text-fg">
                    {group.label}
                  </h2>
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold tabular-nums text-muted">
                    {group.items.length}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-[11px] font-bold tabular-nums">
                  {group.totalSar > 0 && (
                    <span className="text-muted">SAR {formatSar(group.totalSar)}</span>
                  )}
                  {group.unpaidSar > 0 && (
                    <span className="rounded-full bg-danger/10 px-2 py-0.5 text-danger">
                      {t('Owed', 'Belum bayar')}: SAR {formatSar(group.unpaidSar)}
                    </span>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                {group.items.map((item) => (
                  <SouvenirCard key={item.id} item={item} onEdit={openEdit} hidePerson />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <SouvenirCard key={item.id} item={item} onEdit={openEdit} />
          ))}
        </div>
      )}

      <GuardrailNote>
        {t(
          "Fiqh reminder: Complete all souvenir shopping before performing Tawaf Wada' — lingering in Makkah to shop after Tawaf Wada' is not permissible in the Shafi'i school.",
          "Peringatan fiqh: Selesaikan semua pembelian oleh-oleh sebelum menunaikan Tawaf Wada' — berlengah di Makkah untuk membeli-belah selepas Tawaf Wada' tidak dibenarkan dalam Mazhab Syafi'i.",
        )}{' '}
        <Link
          to="/rules?rule=tawaf-wada-post-actions"
          className="font-bold text-accent underline underline-offset-2"
        >
          {t('Read ruling →', 'Baca hukum →')}
        </Link>
      </GuardrailNote>

      <SouvenirEditorSheet
        open={editor !== null}
        initial={editor?.initial ?? null}
        defaultKind={editor?.defaultKind ?? 'requested'}
        prefillIdea={editor?.prefillIdea ?? null}
        existingPeople={existingPeople}
        onClose={closeEditor}
      />
    </div>
  );
}

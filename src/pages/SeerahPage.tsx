import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, Check, Compass, Languages, Milestone } from 'lucide-react';
import { SeerahCard, type ReadingMode } from '../components/seerah/SeerahCard';
import { CityOverviewDiagram } from '../components/seerah/SeerahDiagrams';
import { GuardrailNote, PageHeader } from '../components/ui';
import { db } from '../db/dexieDb';
import { setSeerahRead } from '../db/travelRepository';
import { useT } from '../lib/i18n';
import {
  getSeerahEntries,
  SEERAH_CITIES,
  SEERAH_CITY_LABELS,
  type SeerahFilter,
} from '../lib/seerahConstants';

export default function SeerahPage() {
  const [filter, setFilter] = useState<SeerahFilter>('all');
  const [globalMode, setGlobalMode] = useState<ReadingMode>('study');
  const { lang, isMs, setLanguage } = useT();
  const readRecords = useLiveQuery(() => db.seerahRead.toArray(), []);

  const entries = useMemo(() => getSeerahEntries(lang), [lang]);

  const readIds = useMemo(
    () => new Set((readRecords ?? []).map((r) => r.id)),
    [readRecords],
  );

  const visibleEntries = useMemo(
    () => (filter === 'all' ? entries : entries.filter((entry) => entry.city === filter)),
    [entries, filter],
  );

  const totalRead = useMemo(
    () => entries.filter((entry) => readIds.has(entry.id)).length,
    [entries, readIds],
  );

  const filterCounts = useMemo(() => {
    const map: Record<SeerahFilter, { read: number; total: number }> = {
      all: { read: 0, total: entries.length },
      mecca: { read: 0, total: 0 },
      taif: { read: 0, total: 0 },
      madinah: { read: 0, total: 0 },
    };
    for (const entry of entries) {
      map[entry.city].total += 1;
      if (readIds.has(entry.id)) {
        map.all.read += 1;
        map[entry.city].read += 1;
      }
    }
    return map;
  }, [entries, readIds]);

  const scrollToStory = (id: string) => {
    const el = document.getElementById(`seerah-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const jumpToChapter = (targetId: string) => {
    const isCurrentlyVisible = visibleEntries.some((e) => e.id === targetId);
    if (!isCurrentlyVisible) {
      setFilter('all');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => scrollToStory(targetId));
      });
      return;
    }
    scrollToStory(targetId);
  };

  const filterTabs: { id: SeerahFilter; label: string; labelMs: string }[] = [
    { id: 'all', label: 'Timeline', labelMs: 'Kronologi' },
    ...SEERAH_CITIES,
  ];

  return (
    <div>
      <PageHeader
        title={isMs ? 'Sirah & Ziarah' : 'Seerah & Ziyarah'}
        badge={`${totalRead} / ${entries.length} ${isMs ? 'dibaca' : 'read'}`}
        subtitle={
          isMs
            ? 'Ikuti kronologi penuh Sirah dari Kaabah Nabi Ibrahim AS hingga Pembukaan Makkah — lengkap dengan konteks setiap bab, gambar rajah dan sumber sahih.'
            : "Follow the full chronological arc from Ibrahim's Kaaba to the Conquest of Mecca — with clear cause-and-effect context, visual diagrams, and verified sources."
        }
      />

      {/* Controls row: Language + Global Reading Mode */}
      <div className="mb-3 space-y-2">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface p-1.5">
          <span className="flex items-center gap-1.5 pl-2.5 text-xs font-bold text-muted">
            <Languages aria-hidden="true" size={16} className="text-accent" />
            {isMs ? 'Bahasa' : 'Language'}
          </span>
          <div role="group" aria-label={isMs ? 'Bahasa aplikasi' : 'App language'} className="flex gap-1">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              aria-pressed={lang === 'en'}
              className={[
                'min-h-[38px] rounded-xl px-3 text-xs font-bold transition-colors',
                lang === 'en'
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'text-muted hover:text-fg',
              ].join(' ')}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ms')}
              aria-pressed={lang === 'ms'}
              className={[
                'min-h-[38px] rounded-xl px-3 text-xs font-bold transition-colors',
                lang === 'ms'
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'text-muted hover:text-fg',
              ].join(' ')}
            >
              Bahasa Melayu
            </button>
          </div>
        </div>

        {/* Switch all cards at once between Pre-Trip Story Study & 60s On-Site */}
        <div
          role="group"
          aria-label={isMs ? 'Mod bacaan semua kad' : 'Default reading mode'}
          className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
        >
          <button
            type="button"
            onClick={() => setGlobalMode('study')}
            aria-pressed={globalMode === 'study'}
            className={[
              'min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-colors',
              globalMode === 'study'
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-muted hover:text-fg',
            ].join(' ')}
          >
            <BookOpen aria-hidden="true" size={15} />
            {isMs ? 'Semua: Pra-Perjalanan' : 'All: Pre-Trip Study'}
          </button>
          <button
            type="button"
            onClick={() => setGlobalMode('onsite')}
            aria-pressed={globalMode === 'onsite'}
            className={[
              'min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-colors',
              globalMode === 'onsite'
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-muted hover:text-fg',
            ].join(' ')}
          >
            <Compass aria-hidden="true" size={15} />
            {isMs ? 'Semua: Di Lokasi (60s)' : 'All: On-Site (60s)'}
          </button>
        </div>
      </div>

      {/* Chronology / City filter tabs */}
      <div
        role="tablist"
        aria-label={isMs ? 'Paparan kronologi atau bandar' : 'Timeline or city filter'}
        className="mb-3 grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-1.5"
      >
        {filterTabs.map((tab) => {
          const selected = tab.id === filter;
          const counts = filterCounts[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setFilter(tab.id)}
              className={[
                'tap-target flex flex-col items-center justify-center rounded-xl px-1.5 py-1.5 transition-colors',
                selected ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
              ].join(' ')}
            >
              <span className="text-xs font-bold leading-tight sm:text-sm">
                {isMs ? tab.labelMs : tab.label}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold tabular-nums opacity-80">
                {counts.read}/{counts.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* Overview Diagram + Quick-Jump Chronological Chips */}
      <div className="mb-4 space-y-2.5">
        <CityOverviewDiagram city={filter} lang={lang} />

        <nav
          aria-label={isMs ? 'Lompat ke bab' : 'Jump to chapter'}
          className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1"
        >
          {visibleEntries.map((entry, idx) => {
            const done = readIds.has(entry.id);
            const ch = entry.chapterNumber ?? idx + 1;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => scrollToStory(entry.id)}
                className={[
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                  done
                    ? 'border-accent/50 bg-accent-soft/40 text-accent'
                    : 'border-line bg-surface text-fg/85 hover:border-accent',
                ].join(' ')}
              >
                <span className="text-[10px] font-extrabold tabular-nums text-accent">
                  {ch}.
                </span>
                <span className="max-w-[165px] truncate">{entry.title}</span>
                {filter === 'all' && (
                  <span className="rounded bg-surface-2 px-1 py-0.5 text-[9px] font-bold text-muted">
                    {SEERAH_CITY_LABELS[entry.city][lang]}
                  </span>
                )}
                {done && <Check aria-hidden="true" size={12} strokeWidth={3} />}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Entries with chronological phase markers in Timeline view */}
      <div className="space-y-4">
        {visibleEntries.map((entry, idx) => {
          const prevPhase = idx > 0 ? visibleEntries[idx - 1]?.timelinePhase : undefined;
          const showPhaseBanner =
            filter === 'all' && Boolean(entry.timelinePhase) && entry.timelinePhase !== prevPhase;

          const masterIdx = entries.findIndex((e) => e.id === entry.id);
          const nextInChronology =
            masterIdx >= 0 && masterIdx + 1 < entries.length ? entries[masterIdx + 1] : undefined;

          return (
            <div key={`${lang}-${entry.id}`} className="space-y-2.5">
              {showPhaseBanner && (
                <div className="flex items-center gap-2 pt-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent-soft/40 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-accent">
                    <Milestone aria-hidden="true" size={12} />
                    {entry.timelinePhase}
                  </span>
                  <div className="h-px flex-1 bg-line" />
                </div>
              )}

              <SeerahCard
                entry={entry}
                index={idx}
                lang={lang}
                defaultMode={globalMode}
                showCityBadge={filter === 'all'}
                isRead={readIds.has(entry.id)}
                onToggleRead={(next) => void setSeerahRead(entry.id, next)}
                onJumpToChapter={jumpToChapter}
                nextEntry={
                  nextInChronology
                    ? {
                        id: nextInChronology.id,
                        title: nextInChronology.title,
                        chapterNumber: nextInChronology.chapterNumber,
                      }
                    : undefined
                }
              />
            </div>
          );
        })}
      </div>

      <GuardrailNote>
        {isMs
          ? 'Kisah Sirah ini disusun secara kronologi berpandukan al-Quran, Sahih al-Bukhari, Sahih Muslim, Sunan Ibn Majah, Sirah Ibn Hisham, al-Rahiq al-Makhtum dan rujukan Pejabat Mufti Wilayah Persekutuan. Rekod bacaan anda disimpan di peranti ini walaupun dalam Mod Pesawat.'
          : 'This Seerah chronology is compiled from the Quran, Sahih al-Bukhari, Sahih Muslim, Sunan Ibn Majah, Sirah Ibn Hisham, al-Rahiq al-Makhtum, and Pejabat Mufti Wilayah Persekutuan references. Your read progress stays saved locally on this device even in Airplane Mode.'}
      </GuardrailNote>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, Check, Compass, Languages } from 'lucide-react';
import { SeerahCard, type ReadingMode } from '../components/seerah/SeerahCard';
import { CityOverviewDiagram } from '../components/seerah/SeerahDiagrams';
import { GuardrailNote, PageHeader } from '../components/ui';
import { db } from '../db/dexieDb';
import { setSeerahRead } from '../db/travelRepository';
import { useT } from '../lib/i18n';
import {
  getSeerahEntries,
  SEERAH_CITIES,
  type SeerahCity,
} from '../lib/seerahConstants';

export default function SeerahPage() {
  const [city, setCity] = useState<SeerahCity>('mecca');
  const [globalMode, setGlobalMode] = useState<ReadingMode>('onsite');
  const { lang, isMs, setLanguage } = useT();
  const readRecords = useLiveQuery(() => db.seerahRead.toArray(), []);

  const entries = useMemo(() => getSeerahEntries(lang), [lang]);

  const readIds = useMemo(
    () => new Set((readRecords ?? []).map((r) => r.id)),
    [readRecords],
  );

  const cityEntries = useMemo(
    () => entries.filter((entry) => entry.city === city),
    [entries, city],
  );

  const totalRead = useMemo(
    () => entries.filter((entry) => readIds.has(entry.id)).length,
    [entries, readIds],
  );

  const cityCounts = useMemo(() => {
    const map: Record<SeerahCity, { read: number; total: number }> = {
      mecca: { read: 0, total: 0 },
      madinah: { read: 0, total: 0 },
      taif: { read: 0, total: 0 },
    };
    for (const entry of entries) {
      map[entry.city].total += 1;
      if (readIds.has(entry.id)) map[entry.city].read += 1;
    }
    return map;
  }, [entries, readIds]);

  const scrollToStory = (id: string) => {
    const el = document.getElementById(`seerah-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      <PageHeader
        title={isMs ? 'Sirah & Ziarah' : 'Seerah & Ziyarah'}
        badge={`${totalRead} / ${entries.length} ${isMs ? 'dibaca' : 'read'}`}
        subtitle={
          isMs
            ? 'Kisah kasih sayang, pengorbanan dan kemuliaan insan di setiap tempat yang anda jejaki — lengkap dengan gambar rajah, petikan dan bab ringkas.'
            : 'The stories of love, sacrifice and dignity behind each place you will stand in — with visual diagrams, key quotes, and bite-sized chapters.'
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

        {/* Switch all cards at once between 60s On-Site & Pre-Trip Story Study */}
        <div
          role="group"
          aria-label={isMs ? 'Mod bacaan semua kad' : 'Default reading mode'}
          className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
        >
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
            {isMs ? 'Semua: Kad Di Lokasi' : 'All: On-Site (60s)'}
          </button>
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
            {isMs ? 'Semua: Kisah Penuh' : 'All: Story Study'}
          </button>
        </div>
      </div>

      {/* City tabs */}
      <div
        role="tablist"
        aria-label={isMs ? 'Bandar' : 'City'}
        className="mb-3 grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
      >
        {SEERAH_CITIES.map((c) => {
          const selected = c.id === city;
          const counts = cityCounts[c.id];
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setCity(c.id)}
              className={[
                'tap-target flex flex-col items-center justify-center rounded-xl px-2 py-1.5 transition-colors',
                selected ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
              ].join(' ')}
            >
              <span className="text-sm font-bold leading-tight">
                {isMs ? c.labelMs : c.label}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold tabular-nums opacity-80">
                {counts.read}/{counts.total} {isMs ? 'dibaca' : 'read'}
              </span>
            </button>
          );
        })}
      </div>

      {/* City Visual Overview Diagram + Quick-Jump Chips */}
      <div className="mb-4 space-y-2.5">
        <CityOverviewDiagram city={city} lang={lang} />

        <nav
          aria-label={isMs ? 'Lompat ke kisah' : 'Jump to story'}
          className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1"
        >
          {cityEntries.map((entry, idx) => {
            const done = readIds.has(entry.id);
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
                <span className="text-[10px] font-extrabold tabular-nums opacity-70">
                  {idx + 1}.
                </span>
                <span className="max-w-[160px] truncate">{entry.title}</span>
                {done && <Check aria-hidden="true" size={12} strokeWidth={3} />}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Entries */}
      <div className="space-y-4">
        {cityEntries.map((entry, idx) => (
          <SeerahCard
            key={`${lang}-${entry.id}`}
            entry={entry}
            index={idx}
            lang={lang}
            defaultMode={globalMode}
            isRead={readIds.has(entry.id)}
            onToggleRead={(next) => void setSeerahRead(entry.id, next)}
          />
        ))}
      </div>

      <GuardrailNote>
        {isMs
          ? 'Rekod bacaan anda disimpan di peranti ini dan kekal disegerakkan antara versi Bahasa Melayu dan Bahasa Inggeris walaupun dalam Mod Pesawat.'
          : 'Your read progress is saved locally on this device and stays synced between English and Bahasa Melayu even in Airplane Mode.'}
      </GuardrailNote>
    </div>
  );
}

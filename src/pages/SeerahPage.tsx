import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Languages } from 'lucide-react';
import { SeerahCard } from '../components/seerah/SeerahCard';
import { GuardrailNote, PageHeader } from '../components/ui';
import { db } from '../db/dexieDb';
import { setSeerahRead } from '../db/travelRepository';
import {
  getSeerahEntries,
  SEERAH_CITIES,
  type SeerahCity,
  type SeerahLang,
} from '../lib/seerahConstants';

const SEERAH_LANG_KEY = 'umrah.seerah.lang.v1';

function loadSavedLang(): SeerahLang {
  try {
    return localStorage.getItem(SEERAH_LANG_KEY) === 'ms' ? 'ms' : 'en';
  } catch {
    return 'en';
  }
}

export default function SeerahPage() {
  const [city, setCity] = useState<SeerahCity>('mecca');
  const [lang, setLang] = useState<SeerahLang>(loadSavedLang);
  const readRecords = useLiveQuery(() => db.seerahRead.toArray(), []);

  const handleLangChange = (next: SeerahLang) => {
    setLang(next);
    try {
      localStorage.setItem(SEERAH_LANG_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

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

  const isMs = lang === 'ms';

  return (
    <div>
      <PageHeader
        title={isMs ? 'Sirah & Ziarah' : 'Seerah & Ziyarah'}
        badge={`${totalRead} / ${entries.length} ${isMs ? 'dibaca' : 'read'}`}
        subtitle={
          isMs
            ? 'Kisah kasih sayang, pengorbanan dan kemuliaan insan di setiap tempat yang anda jejaki — tukar antara Kad Di Lokasi dan Bacaan Pra-Perjalanan.'
            : 'The stories of love, sacrifice and dignity behind each place you will stand in — switch between Pre-Trip Study and 60-second On-Site Cards.'
        }
      />

      {/* Language switcher (English / Bahasa Melayu) */}
      <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface p-1.5">
        <span className="flex items-center gap-1.5 pl-2.5 text-xs font-bold text-muted">
          <Languages aria-hidden="true" size={16} className="text-accent" />
          {isMs ? 'Bahasa' : 'Language'}
        </span>
        <div role="group" aria-label="Seerah language" className="flex gap-1">
          <button
            type="button"
            onClick={() => handleLangChange('en')}
            aria-pressed={lang === 'en'}
            className={[
              'min-h-[40px] rounded-xl px-3 text-xs font-bold transition-colors',
              lang === 'en'
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-muted hover:text-fg',
            ].join(' ')}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => handleLangChange('ms')}
            aria-pressed={lang === 'ms'}
            className={[
              'min-h-[40px] rounded-xl px-3 text-xs font-bold transition-colors',
              lang === 'ms'
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-muted hover:text-fg',
            ].join(' ')}
          >
            Bahasa Melayu
          </button>
        </div>
      </div>

      {/* City tabs */}
      <div
        role="tablist"
        aria-label={isMs ? 'Bandar' : 'City'}
        className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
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

      {/* Entries */}
      <div className="space-y-3">
        {cityEntries.map((entry) => (
          <SeerahCard
            key={`${lang}-${entry.id}`}
            entry={entry}
            lang={lang}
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

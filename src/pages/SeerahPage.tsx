import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { SeerahCard } from '../components/seerah/SeerahCard';
import { GuardrailNote, PageHeader } from '../components/ui';
import { db } from '../db/dexieDb';
import { setSeerahRead } from '../db/travelRepository';
import {
  SEERAH_CITIES,
  SEERAH_ENTRIES,
  type SeerahCity,
} from '../lib/seerahConstants';

export default function SeerahPage() {
  const [city, setCity] = useState<SeerahCity>('mecca');
  const readRecords = useLiveQuery(() => db.seerahRead.toArray(), []);

  const readIds = useMemo(
    () => new Set((readRecords ?? []).map((r) => r.id)),
    [readRecords],
  );

  const cityEntries = useMemo(
    () => SEERAH_ENTRIES.filter((entry) => entry.city === city),
    [city],
  );

  const totalRead = useMemo(
    () => SEERAH_ENTRIES.filter((entry) => readIds.has(entry.id)).length,
    [readIds],
  );

  const cityCounts = useMemo(() => {
    const map: Record<SeerahCity, { read: number; total: number }> = {
      mecca: { read: 0, total: 0 },
      madinah: { read: 0, total: 0 },
      taif: { read: 0, total: 0 },
    };
    for (const entry of SEERAH_ENTRIES) {
      map[entry.city].total += 1;
      if (readIds.has(entry.id)) map[entry.city].read += 1;
    }
    return map;
  }, [readIds]);

  return (
    <div>
      <PageHeader
        title="Seerah & Ziyarah"
        badge={`${totalRead} / ${SEERAH_ENTRIES.length} read`}
        subtitle="The history behind each place you will stand in — switch between Pre-Trip Study and 60-second On-Site Cards."
      />

      {/* City tabs */}
      <div
        role="tablist"
        aria-label="City"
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
              <span className="text-sm font-bold leading-tight">{c.label}</span>
              <span className="mt-0.5 text-[10px] font-semibold tabular-nums opacity-80">
                {counts.read}/{counts.total} read
              </span>
            </button>
          );
        })}
      </div>

      {/* Entries */}
      <div className="space-y-3">
        {cityEntries.map((entry) => (
          <SeerahCard
            key={entry.id}
            entry={entry}
            isRead={readIds.has(entry.id)}
            onToggleRead={(next) => void setSeerahRead(entry.id, next)}
          />
        ))}
      </div>

      <GuardrailNote>
        Your read progress is saved locally on this device. Seerah narratives, Quran and hadith
        references are entered manually in{' '}
        <span className="font-mono">src/data/seerahGuide.json</span> (Phase 5) &mdash; nothing on
        this screen is generated text.
      </GuardrailNote>
    </div>
  );
}

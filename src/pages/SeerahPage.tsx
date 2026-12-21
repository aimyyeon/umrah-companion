import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { GuardrailNote, PageHeader, PlannedList, SectionCard } from '../components/ui';
import type { SeerahEntry } from '../types/umrah';

type City = SeerahEntry['city'];

const CITIES: { id: City; label: string; topics: string[] }[] = [
  {
    id: 'mecca',
    label: 'Mecca',
    topics: [
      'Ibrahim, Hajar & Ismail \u2014 the Kaaba, Zamzam and Sa\u2019ie',
      'Treaty of Hudaybiyyah & Umrat al-Qada',
      'Conquest of Mecca (Fath Makkah)',
      'Jabal al-Noor (Hira) and Jabal Thawr',
      'Jannat al-Mu\u2019alla',
    ],
  },
  {
    id: 'madinah',
    label: 'Madinah',
    topics: [
      'Masjid an-Nabawi & Rawdah adab',
      'Masjid Quba \u2014 linked to the Umrah reward',
      'Battle of Uhud & the martyrs',
      'Masjid al-Qiblatayn',
    ],
  },
  {
    id: 'taif',
    label: 'Taif',
    topics: [
      'The Year of Sorrow (\u2018Am al-Huzn)',
      'The complete Dua of Taif',
      'Masjid Addas',
      'Qarn al-Manazil (As-Sayl al-Kabir) \u2014 miqat connection and the Shafi\u2019i Tawaf Wada\u2019 reminder before travelling to Taif',
    ],
  },
];

export default function SeerahPage() {
  const [city, setCity] = useState<City>('mecca');
  const active = CITIES.find((c) => c.id === city) ?? CITIES[0]!;

  return (
    <div>
      <PageHeader
        title="Seerah &amp; Ziyarah"
        badge="Phase 4"
        subtitle={'The history behind each place you will stand in \u2014 Mecca, Madinah and Taif.'}
      />

      <div
        role="tablist"
        aria-label="City"
        className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
      >
        {CITIES.map((c) => {
          const selected = c.id === city;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setCity(c.id)}
              className={[
                'tap-target rounded-xl px-2 text-sm font-semibold transition-colors',
                selected ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
              ].join(' ')}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <SectionCard title={`${active.label} \u00b7 planned entries`} className="mb-4">
        <ul className="space-y-3">
          {active.topics.map((topic) => (
            <li key={topic} className="flex gap-3">
              <BookOpen
                aria-hidden="true"
                size={17}
                className="mt-0.5 shrink-0 text-accent"
              />
              <span className="text-sm leading-relaxed">{topic}</span>
            </li>
          ))}
        </ul>
      </SectionCard>

      <PlannedList
        items={[
          'Dual reading mode per entry: Pre-Trip Study and a 60-second On-Site Card',
          'On-Site Card shows what happened here, the link to Umrah, recommended adab, and misconceptions to avoid',
          'Mark entries as read during pre-trip preparation',
          'The Taif entry links directly to the Shafi\u2019i Tawaf Wada\u2019 ruling',
        ]}
      />

      <GuardrailNote>
        Seerah narratives, Quran and hadith references will be populated manually from verified
        sources. Nothing on this screen is generated text.
      </GuardrailNote>
    </div>
  );
}

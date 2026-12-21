import { Scale } from 'lucide-react';
import { GuardrailNote, PageHeader, PlannedList, SectionCard } from '../components/ui';

const SECTIONS: { title: string; description: string }[] = [
  {
    title: 'Rukun, Wajib & Syarat Sah',
    description:
      'The 5 Rukun of Umrah, 2 Wajib, and the Shafi\u2019i conditions for valid Tawaf \u2014 each entry tagged and sourced.',
  },
  {
    title: 'Women-specific rulings',
    description:
      'Niat Bersyarat, haid vs. istihadhah (24-hour minimum), Rawdah entry while menstruating, Ihram dress rules.',
  },
  {
    title: 'Tawaf Wada\u2019',
    description:
      'Why it is Wajib in Mazhab Syafi\u2019i even for a Taif trip, plus the Post-Tawaf Wada\u2019 permissible actions card.',
  },
  {
    title: '13 Larangan Ihram',
    description:
      'Instant search with Itlaf / Taroffuh penalty tags so you know when forgetting still incurs fidyah.',
  },
  {
    title: 'Travel checklist',
    description:
      'Editable local checklist for Nusuk permits, Zamzam luggage rules, medications, power banks and packing.',
  },
];

export default function RulesPage() {
  return (
    <div>
      <PageHeader
        title="Rules & Fiqh"
        badge="Phase 4"
        subtitle={'Immutable Mazhab Syafi\u2019i jurisprudence, kept strictly separate from dynamic Saudi travel logistics.'}
      />

      <div className="mb-4 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3">
        <div className="flex items-start gap-3">
          <Scale aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-accent" />
          <div>
            <p className="text-sm font-bold">Mazhab Syafi&rsquo;i</p>
            <p className="text-xs leading-relaxed text-muted">
              Rujukan: Pejabat Mufti Wilayah Persekutuan &amp; Lembaga Tabung Haji Malaysia. Every
              entry carries a source citation and link.
            </p>
          </div>
        </div>
      </div>

      <SectionCard title="Planned sections" className="mb-4">
        <ul className="space-y-4">
          {SECTIONS.map((section) => (
            <li key={section.title}>
              <h3 className="text-sm font-bold">{section.title}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">{section.description}</p>
            </li>
          ))}
        </ul>
      </SectionCard>

      <PlannedList
        items={[
          'Level tags: RUKUN, WAJIB, SYARAT_SAH, SUNNAH and PROHIBITION',
          'Client-side search across the 13 Larangan Ihram and rulings',
          'Expandable details, penalty logic and official source links per entry',
        ]}
      />

      <GuardrailNote>
        Fiqh rulings are entered manually from the official sources listed in the PRD. The app does
        not generate or paraphrase religious rulings.
      </GuardrailNote>
    </div>
  );
}

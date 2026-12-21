import { Settings, UserRound } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { GuardrailNote, PageHeader, PlannedList, SectionCard } from '../components/ui';

interface StagePreview {
  n: number;
  title: string;
  description: string;
}

const STAGES: StagePreview[] = [
  {
    n: 1,
    title: 'Miqat & Niyyah',
    description: 'Ihram intention at the miqat, optional Niat Bersyarat, and Talbiyah.',
  },
  {
    n: 2,
    title: 'Entering Masjid al-Haram',
    description: 'Entry etiquette and the first sight of the Kaaba.',
  },
  {
    n: 3,
    title: 'Tawaf (7 circuits)',
    description:
      'Large-tap circuit counter with Undo, Shafi\u2019i Pause / Renew Wudu, and pinned duas.',
  },
  {
    n: 4,
    title: 'Post-Tawaf',
    description: 'Two raka\u2019at Sunnah Tawaf, Zamzam, and Multazam.',
  },
  {
    n: 5,
    title: 'Sa\u2019ie (7 laps)',
    description: 'Safa \u2194 Marwa directional counter with prompts at each end.',
  },
  {
    n: 6,
    title: 'Tahallul',
    description: 'Three-strand hair-cutting verification and exit from Ihram.',
  },
  {
    n: 7,
    title: 'Tawaf Wada\u2019',
    description:
      'Farewell tawaf before leaving Mecca \u2014 including trips to Taif, Madinah or Jeddah.',
  },
];

export default function RitualPage() {
  const { settings } = useSettings();
  const isFemale = settings.profile === 'female';

  return (
    <div>
      <PageHeader
        title="Ritual Companion"
        badge="Phase 3"
        subtitle="A calm, one-handed guide from Miqat to Tawaf Wada'. The interactive engine lands in Phase 3."
      />

      <SectionCard title="Active ritual profile" className="mb-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <UserRound aria-hidden="true" size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold">{isFemale ? 'Female profile' : 'Male profile'}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {isFemale
                ? 'Women\u2019s rulings are surfaced first (Niat Bersyarat, haid guidance, Rawdah entry). Men\u2019s Raml and Idtiba\u2019 cues stay hidden.'
                : 'Raml and Idtiba\u2019 cues will be available during Tawaf. Women\u2019s rulings remain readable under Rules.'}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
              <Settings aria-hidden="true" size={13} />
              Change this any time in Settings (gear icon above).
            </p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="7-stage flow" className="mb-4">
        <ol className="relative space-y-1">
          {STAGES.map((stage, index) => (
            <li key={stage.n} className="relative flex gap-3.5 pb-4 last:pb-0">
              {index < STAGES.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute left-[15px] top-8 h-[calc(100%-28px)] w-px bg-line"
                />
              )}
              <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-bg text-sm font-bold text-muted">
                {stage.n}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold leading-snug">{stage.title}</h3>
                  <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Soon
                  </span>
                </div>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">{stage.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </SectionCard>

      <SectionCard title="Madinah companion" className="mb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-bold">Rawdah &amp; Ziarah Maqam Guide</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Time-boxed flow for the Nusuk Rawdah slot: pre-entry checklist, calm 2-raka&rsquo;at
              prayer, pinned duas, Ziarah Maqam salam cards and the Salam Requests checklist.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
            Phase 3
          </span>
        </div>
      </SectionCard>

      <SectionCard title="What's coming in Phase 3" className="mb-4">
        <PlannedList
          items={[
            'One-handed stage navigation with progress saved locally',
            'Tawaf counter: 2-second tap debounce, Undo, Pause / Renew Wudu',
            'Sa\u2019ie directional counter with 3x Takbir / Tahlil tracker',
            'Screen Wake Lock toggle and inline dua quick-add / quick-edit',
          ]}
        />
      </SectionCard>

      <GuardrailNote>
        No religious wording is generated by the app. Stage content, duas and rulings will be loaded
        from vetted <span className="font-mono">src/data/*.json</span> files populated from official
        Malaysian sources (Phase 5).
      </GuardrailNote>
    </div>
  );
}

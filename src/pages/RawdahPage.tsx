import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, FileImage, ShieldAlert } from 'lucide-react';
import { ArabicText } from '../components/ArabicText';
import { SalamPanel } from '../components/duas/SalamPanel';
import { AutoSaveInput } from '../components/ritual/AutoSaveInput';
import { ChecklistRow } from '../components/ritual/ChecklistRow';
import { PinnedDuas } from '../components/ritual/PinnedDuas';
import { GuardrailNote, PageHeader } from '../components/ui';
import { useEmergencyDrawer } from '../context/EmergencyDrawerContext';
import { useSettings } from '../context/SettingsContext';
import { db } from '../db/dexieDb';
import {
  defaultRitualRecord,
  loadRitualRecord,
  mutateRitual,
} from '../db/ritualRepository';
import { getRawdahSalamCard, RAWDAH_SALAM_SLOTS } from '../lib/rawdahConstants';
import type { LocationPin } from '../types/umrah';

const RAWDAH_LOCATIONS: LocationPin[] = ['rawdah'];

const ADAB_DO = [
  'Lower your voice and maintain calm reverence inside Masjid an-Nabawi.',
  'Face the Qibla (not the grave enclosure) when making personal dua.',
  'Move calmly with the flow of visitors without rushing or crowding.',
];

const ADAB_AVOID = [
  'Touching, wiping, or kissing the tomb enclosure, grilles, or pillars.',
  'Pushing, crowding, or stepping over sitting worshippers to reach a spot.',
  'Raising your voice near Maqam Rasulullah SAW.',
];

/**
 * Madinah Companion Mode: Rawdah & Ziarah Maqam Guide (`/ritual/rawdah`).
 * Built for the strict 10-to-15 minute Nusuk Rawdah entry window.
 */
export default function RawdahPage() {
  const { settings } = useSettings();
  const { openDrawer } = useEmergencyDrawer();
  const profile = settings.profile;

  const loaded = useLiveQuery(async () => ({ record: await loadRitualRecord() }), []);
  const permitCount = useLiveQuery(
    () => db.travelDocs.where('kind').equals('rawdah_permit').count(),
    [],
  );

  const isLoading = loaded === undefined;
  const record = useMemo(() => loaded?.record ?? defaultRitualRecord(), [loaded]);
  const checklist = record.rawdahChecklist;

  const toggleChecklist = (key: keyof typeof checklist) => {
    void mutateRitual((r) => ({
      rawdahChecklist: {
        ...r.rawdahChecklist,
        [key]: !r.rawdahChecklist[key],
      },
    }));
  };

  const preEntryDone =
    (checklist.permitReady ? 1 : 0) +
    (checklist.wuduConfirmed ? 1 : 0) +
    (checklist.gateNoteReviewed ? 1 : 0);

  return (
    <div>
      <PageHeader
        title="Rawdah & Ziarah Maqam"
        badge="10–15 min slot"
        subtitle="Time-boxed guide for your Nusuk Rawdah window and conveying salam at Masjid an-Nabawi."
      />

      {/* Mazhab Syafi'i Haid ruling banner (Al-Kafi #906) */}
      <section
        aria-label="Mazhab Syafi'i mosque entry reminder"
        className={[
          'mb-4 rounded-2xl border p-4',
          profile === 'female'
            ? 'border-danger/50 bg-danger/10'
            : 'border-line bg-surface',
        ].join(' ')}
      >
        <div className="flex items-start gap-3">
          {profile === 'female' ? (
            <ShieldAlert aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-danger" />
          ) : (
            <AlertTriangle aria-hidden="true" size={19} className="mt-0.5 shrink-0 text-accent" />
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-bold">
              Haid &amp; Rawdah entry (Mazhab Syafi&rsquo;i)
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-fg/90">
              Because the Rawdah lies inside Masjid an-Nabawi, Mazhab Syafi&rsquo;i prohibits women
              in <span className="font-semibold">haid</span> from entering or staying inside the
              mosque &mdash; even if a Nusuk slot is booked. Convey Selawat and Salam from the outer
              mosque courtyard instead.
            </p>
            <p className="mt-1.5 text-[11px] text-muted">
              Source: Pejabat Mufti WP &mdash; Al-Kafi #906
            </p>
          </div>
        </div>
      </section>

      {isLoading ? (
        <p className="rounded-2xl border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
          Loading your Rawdah checklist&hellip;
        </p>
      ) : (
        <div className="space-y-4">
          {/* Pre-entry checklist */}
          <section
            aria-labelledby="rawdah-pre-entry"
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-accent">
                  Before entry
                </p>
                <h2 id="rawdah-pre-entry" className="text-base font-bold">
                  Pre-entry checklist
                </h2>
              </div>
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-bold tabular-nums text-muted">
                {preEntryDone} / 3
              </span>
            </div>

            <button
              type="button"
              onClick={() => openDrawer('docs', { focusDocKind: 'rawdah_permit' })}
              className="tap-target mb-3 flex w-full items-center justify-between gap-3 rounded-xl border border-accent bg-accent-soft/60 px-3.5 py-2.5 text-left transition-colors hover:bg-accent hover:text-accent-fg"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <FileImage aria-hidden="true" size={20} className="shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-bold leading-snug">
                    Open Nusuk Rawdah permit
                  </span>
                  <span className="block text-xs opacity-80">
                    {permitCount && permitCount > 0
                      ? `${permitCount} permit screenshot${permitCount === 1 ? '' : 's'} saved offline`
                      : 'Save your Nusuk permit screenshot in the Emergency Drawer'}
                  </span>
                </span>
              </span>
            </button>

            <ul className="space-y-2.5">
              <li>
                <ChecklistRow
                  checked={checklist.permitReady}
                  onToggle={() => toggleChecklist('permitReady')}
                  title="Nusuk permit ready on screen"
                  subtitle="Brightness up and QR code ready for inspection at the gate."
                />
              </li>
              <li>
                <ChecklistRow
                  checked={checklist.wuduConfirmed}
                  onToggle={() => toggleChecklist('wuduConfirmed')}
                  title="Wudu confirmed"
                  subtitle="Enter in a state of wudu so you can pray immediately."
                />
              </li>
              <li>
                <ChecklistRow
                  checked={checklist.gateNoteReviewed}
                  onToggle={() => toggleChecklist('gateNoteReviewed')}
                  title={
                    profile === 'female'
                      ? "Women's gate & session checked"
                      : 'Entry gate & session checked'
                  }
                  subtitle="Gate assignments shift periodically — keep your current gate note below."
                />
              </li>
            </ul>

            <div className="mt-3">
              <label
                htmlFor="rawdah-gate-note"
                className="block text-xs font-semibold text-muted"
              >
                {profile === 'female'
                  ? "Women's gate / session note (editable)"
                  : 'Gate / session note (editable)'}
              </label>
              <AutoSaveInput
                id="rawdah-gate-note"
                value={record.rawdahGateNote}
                onSave={(next) => mutateRitual(() => ({ rawdahGateNote: next }))}
                placeholder="e.g. Gate 37 · Morning session 07:30"
                maxLength={140}
                className="mt-1 w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-muted">Saved automatically on this device.</p>
            </div>
          </section>

          {/* Time-boxed execution step 1: 2 Raka'at */}
          <section
            aria-labelledby="rawdah-step-1"
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-accent">
              Step 1 &middot; Inside Rawdah
            </p>
            <h2 id="rawdah-step-1" className="mt-0.5 text-base font-bold">
              Calm 2-Raka&rsquo;at Sunnah / Tahiyyatul Masjid
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Find an open spot calmly without pushing, crowding, or stepping over other
              worshippers. Pray two unhurried raka&rsquo;at.
            </p>
            <div className="mt-3">
              <ChecklistRow
                checked={checklist.prayedTwoRakaat}
                onToggle={() => toggleChecklist('prayedTwoRakaat')}
                title="Completed 2 raka'at Sunnah / Tahiyyatul Masjid"
              />
            </div>
          </section>

          {/* Time-boxed execution step 2: Instant Pinned Rawdah Duas */}
          <div>
            <p className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wider text-accent">
              Step 2 &middot; Pinned personal &amp; verified duas
            </p>
            <PinnedDuas
              title="Instant Rawdah duas"
              hint="Surfaced right here so you do not freeze under guard time pressure. Tap + Add Dua or the pencil to edit inline."
              locations={RAWDAH_LOCATIONS}
              defaultPin="rawdah"
              variant="all"
            />
          </div>

          {/* Time-boxed execution step 3: Ziarah Maqam & Giving Salam */}
          <section
            aria-labelledby="rawdah-step-3"
            className="space-y-3 rounded-2xl border border-line bg-surface p-4"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-accent">
                Step 3 &middot; Ziarah Maqam (Al-Kafi #462)
              </p>
              <h2 id="rawdah-step-3" className="mt-0.5 text-base font-bold">
                Greeting Rasulullah SAW &amp; Companions
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Mazhab Syafi&rsquo;i adab per Pejabat Mufti WP &mdash; Al-Kafi #462.
              </p>
            </div>

            <ol className="space-y-2.5">
              {RAWDAH_SALAM_SLOTS.map((slot, index) => {
                const card = getRawdahSalamCard(slot.id);
                return (
                  <li key={slot.id} className="rounded-xl border border-line bg-bg p-3.5">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-extrabold text-accent">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold leading-snug">{slot.title}</h3>
                        <p className="text-xs text-muted">{slot.cue}</p>
                      </div>
                    </div>

                    {card ? (
                      <div className="mt-2.5 space-y-1.5">
                        <ArabicText as="p">{card.arabic}</ArabicText>
                        {card.transliteration && (
                          <p className="text-[13px] italic leading-relaxed text-muted">
                            {card.transliteration}
                          </p>
                        )}
                        <p className="text-sm leading-relaxed text-fg/90">{card.translation}</p>
                        <p className="text-[11px] text-muted">Source: {card.sourceCitation}</p>
                      </div>
                    ) : (
                      <p className="mt-2.5 rounded-lg border border-dashed border-line px-3 py-2.5 text-xs leading-relaxed text-muted">
                        Vetted Arabic greeting &amp; translation from Al-Kafi #462 will appear here
                        once added manually in{' '}
                        <span className="font-mono">src/data/rawdahSalam.json</span> (Phase 5).
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>

            {/* Shared Salam Requests checklist */}
            <div className="pt-1">
              <SalamPanel
                title="Salam requests checklist"
                subtitle="Family and friends who asked you to convey their salam to Rasulullah SAW. Tick each name off as you convey it."
              />
            </div>
          </section>

          {/* Time-boxed execution step 4: Adab & What to Avoid */}
          <section
            aria-labelledby="rawdah-step-4"
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-accent">
              Step 4 &middot; Adab
            </p>
            <h2 id="rawdah-step-4" className="mt-0.5 text-base font-bold">
              Adab &amp; what to avoid
            </h2>

            <div className="mt-3 rounded-xl border border-accent/40 bg-accent-soft/40 p-3.5">
              <p className="text-xs font-bold uppercase tracking-wide text-accent">
                Recommended adab
              </p>
              <ul className="mt-2 space-y-1.5">
                {ADAB_DO.map((item) => (
                  <li key={item} className="flex gap-2 text-sm leading-relaxed text-fg/90">
                    <span
                      aria-hidden="true"
                      className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-2.5 rounded-xl border border-danger/40 bg-danger/10 p-3.5">
              <p className="text-xs font-bold uppercase tracking-wide text-danger">Avoid</p>
              <ul className="mt-2 space-y-1.5">
                {ADAB_AVOID.map((item) => (
                  <li key={item} className="flex gap-2 text-sm leading-relaxed text-fg/90">
                    <span
                      aria-hidden="true"
                      className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-danger"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      )}

      <GuardrailNote>
        Your Rawdah checklist, gate note, pinned duas and Salam entrustments are saved locally on
        this device and work in Airplane Mode. Vetted greeting Arabic is populated manually in{' '}
        <span className="font-mono">src/data/rawdahSalam.json</span>.
      </GuardrailNote>
    </div>
  );
}

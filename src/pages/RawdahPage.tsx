import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, FileImage, ShieldAlert } from 'lucide-react';
import { ArabicText } from '../components/ArabicText';
import { SalamPanel } from '../components/duas/SalamPanel';
import { AutoSaveInput } from '../components/ritual/AutoSaveInput';
import { ChecklistRow } from '../components/ritual/ChecklistRow';
import { PinnedDuas } from '../components/ritual/PinnedDuas';
import { PinnedSolatSunat } from '../components/ritual/PinnedSolatSunat';
import { GuardrailNote, PageHeader } from '../components/ui';
import { useEmergencyDrawer } from '../context/EmergencyDrawerContext';
import { useSettings } from '../context/SettingsContext';
import { db } from '../db/dexieDb';
import {
  defaultRitualRecord,
  loadRitualRecord,
  mutateRitual,
} from '../db/ritualRepository';
import { useT } from '../lib/i18n';
import {
  getRawdahSalamCard,
  getRawdahSalamSlot,
  RAWDAH_SALAM_SLOTS,
} from '../lib/rawdahConstants';
import type { LocationPin } from '../types/umrah';

const RAWDAH_LOCATIONS: LocationPin[] = ['rawdah'];

export default function RawdahPage() {
  const { settings } = useSettings();
  const { lang, isMs, t } = useT();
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

  const adabDo = isMs
    ? [
        'Perlahankan suara dan pelihara ketenangan serta adab di dalam Masjid an-Nabawi.',
        'Hadap kiblat (bukan ke arah makam) ketika memanjatkan doa peribadi.',
        'Bergerak dengan tenang mengikut aliran jemaah tanpa tergesa-gesa.',
      ]
    : [
        'Lower your voice and maintain calm reverence inside Masjid an-Nabawi.',
        'Face the Qibla (not the grave enclosure) when making personal dua.',
        'Move calmly with the flow of visitors without rushing or crowding.',
      ];

  const adabAvoid = isMs
    ? [
        'Menyentuh, menyapu atau mencium jeriji makam atau tiang-tiang masjid.',
        'Menolak, berasak atau melangkah bahu jemaah yang sedang duduk.',
        'Mengangkat suara berhampiran Makam Rasulullah SAW.',
      ]
    : [
        'Touching, wiping, or kissing the tomb enclosure, grilles, or pillars.',
        'Pushing, crowding, or stepping over sitting worshippers to reach a spot.',
        'Raising your voice near Maqam Rasulullah SAW.',
      ];

  return (
    <div>
      <PageHeader
        title={t('Rawdah & Ziarah Maqam', 'Raudhah & Ziarah Makam')}
        badge={t('10–15 min slot', 'Slot 10–15 minit')}
        subtitle={t(
          'Time-boxed guide for your Nusuk Rawdah window and conveying salam at Masjid an-Nabawi.',
          'Panduan teratur untuk tempoh singkat Raudhah Nusuk dan menyampaikan salam di Masjid an-Nabawi.',
        )}
      />

      {/* Mazhab Syafi'i Haid ruling banner (Al-Kafi #906) */}
      <section
        aria-label={t("Mazhab Syafi'i mosque entry reminder", "Peringatan masuk masjid Mazhab Syafi'i")}
        className={[
          'mb-4 rounded-2xl border p-4',
          profile === 'female' ? 'border-danger/50 bg-danger/10' : 'border-line bg-surface',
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
              {t("Haid & Rawdah entry (Mazhab Syafi'i)", "Haid & kemasukan Raudhah (Mazhab Syafi'i)")}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-fg/90">
              {isMs ? (
                <>
                  Kerana Raudhah terletak di dalam Masjid an-Nabawi, Mazhab Syafi&rsquo;i
                  mengharamkan wanita dalam keadaan <span className="font-semibold">haid</span>{' '}
                  memasuki atau berada di dalam masjid &mdash; walaupun mempunyai permit Nusuk.
                  Sampaikan Selawat dan Salam dari perkarangan luar masjid.
                </>
              ) : (
                <>
                  Because the Rawdah lies inside Masjid an-Nabawi, Mazhab Syafi&rsquo;i prohibits
                  women in <span className="font-semibold">haid</span> from entering or staying
                  inside the mosque &mdash; even if a Nusuk slot is booked. Convey Selawat and Salam
                  from the outer mosque courtyard instead.
                </>
              )}
            </p>
            <p className="mt-1.5 text-[11px] text-muted">
              {t('Source: Pejabat Mufti WP — Al-Kafi #906', 'Sumber: Pejabat Mufti WP — Al-Kafi #906')}
            </p>
          </div>
        </div>
      </section>

      {isLoading ? (
        <p className="rounded-2xl border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
          {t('Loading your Rawdah checklist…', 'Memuatkan senarai semak Raudhah…')}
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
                  {t('Before entry', 'Sebelum masuk')}
                </p>
                <h2 id="rawdah-pre-entry" className="text-base font-bold">
                  {t('Pre-entry checklist', 'Senarai semak sebelum masuk')}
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
                    {t('Open Nusuk Rawdah permit', 'Buka permit Raudhah Nusuk')}
                  </span>
                  <span className="block text-xs opacity-80">
                    {permitCount && permitCount > 0
                      ? t(
                          `${permitCount} permit screenshot${permitCount === 1 ? '' : 's'} saved offline`,
                          `${permitCount} tangkapan skrin permit disimpan luar talian`,
                        )
                      : t(
                          'Save your Nusuk permit screenshot in the Emergency Drawer',
                          'Simpan tangkapan skrin permit Nusuk di Laci Kecemasan',
                        )}
                  </span>
                </span>
              </span>
            </button>

            <ul className="space-y-2.5">
              <li>
                <ChecklistRow
                  checked={checklist.permitReady}
                  onToggle={() => toggleChecklist('permitReady')}
                  title={t('Nusuk permit ready on screen', 'Permit Nusuk sedia di skrin')}
                  subtitle={t(
                    'Brightness up and QR code ready for inspection at the gate.',
                    'Naikkan kecerahan skrin dan sediakan kod QR untuk pemeriksaan pintu.',
                  )}
                />
              </li>
              <li>
                <ChecklistRow
                  checked={checklist.wuduConfirmed}
                  onToggle={() => toggleChecklist('wuduConfirmed')}
                  title={t('Wudu confirmed', 'Wuduk disahkan')}
                  subtitle={t(
                    'Enter in a state of wudu so you can pray immediately.',
                    'Masuk dalam keadaan berwuduk agar boleh terus menunaikan solat.',
                  )}
                />
              </li>
              <li>
                <ChecklistRow
                  checked={checklist.gateNoteReviewed}
                  onToggle={() => toggleChecklist('gateNoteReviewed')}
                  title={
                    profile === 'female'
                      ? t("Women's gate & session checked", 'Pintu & sesi wanita telah disemak')
                      : t('Entry gate & session checked', 'Pintu masuk & sesi telah disemak')
                  }
                  subtitle={t(
                    'Gate assignments shift periodically — keep your current gate note below.',
                    'Nombor pintu boleh berubah dari semasa ke semasa — catat pintu terkini di bawah.',
                  )}
                />
              </li>
            </ul>

            <div className="mt-3">
              <label htmlFor="rawdah-gate-note" className="block text-xs font-semibold text-muted">
                {profile === 'female'
                  ? t("Women's gate / session note (editable)", 'Nota pintu / sesi wanita (boleh sunting)')
                  : t('Gate / session note (editable)', 'Nota pintu / sesi (boleh sunting)')}
              </label>
              <AutoSaveInput
                id="rawdah-gate-note"
                value={record.rawdahGateNote}
                onSave={(next) => mutateRitual(() => ({ rawdahGateNote: next }))}
                placeholder={t(
                  'e.g. Gate 37 · Morning session 07:30',
                  'cth. Pintu 37 · Sesi pagi 07:30',
                )}
                maxLength={140}
                className="mt-1 w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-muted">
                {t('Saved automatically on this device.', 'Disimpan automatik di peranti ini.')}
              </p>
            </div>
          </section>

          {/* Step 1: 2 Raka'at */}
          <section
            aria-labelledby="rawdah-step-1"
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-accent">
              {t('Step 1 · Inside Rawdah', 'Langkah 1 · Di dalam Raudhah')}
            </p>
            <h2 id="rawdah-step-1" className="mt-0.5 text-base font-bold">
              {t(
                "Calm 2-Raka'at Sunnah / Tahiyyatul Masjid",
                'Solat Sunat 2 Rakaat / Tahiyyatul Masjid dengan Tenang',
              )}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {t(
                "Find an open spot calmly without pushing, crowding, or stepping over other worshippers. Pray two unhurried raka'at.",
                'Cari ruang kosong dengan tenang tanpa menolak, berasak atau melangkah jemaah lain. Dirikan dua rakaat dengan khusyuk.',
              )}
            </p>
            <div className="mt-3">
              <ChecklistRow
                checked={checklist.prayedTwoRakaat}
                onToggle={() => toggleChecklist('prayedTwoRakaat')}
                title={t(
                  "Completed 2 raka'at Sunnah / Tahiyyatul Masjid",
                  'Selesai solat sunat 2 rakaat / Tahiyyatul Masjid',
                )}
              />
            </div>
          </section>

          <PinnedSolatSunat stage="rawdah" />

          {/* Step 2: Instant Pinned Rawdah Duas */}
          <div>
            <p className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wider text-accent">
              {t('Step 2 · Pinned personal & verified duas', 'Langkah 2 · Doa Raudhah yang dipin')}
            </p>
            <PinnedDuas
              title={t('Instant Rawdah duas', 'Doa segera di Raudhah')}
              hint={t(
                'Surfaced right here so you do not freeze under guard time pressure. Tap + Add Dua or the pencil to edit inline.',
                'Dipaparkan terus di sini supaya anda tidak buntu mengejar masa. Ketik + Tambah Doa atau pensel untuk menyunting.',
              )}
              locations={RAWDAH_LOCATIONS}
              defaultPin="rawdah"
              variant="all"
            />
          </div>

          {/* Step 3: Ziarah Maqam & Giving Salam */}
          <section
            aria-labelledby="rawdah-step-3"
            className="space-y-3 rounded-2xl border border-line bg-surface p-4"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-accent">
                {t('Step 3 · Ziarah Maqam (Al-Kafi #462)', 'Langkah 3 · Ziarah Makam (Al-Kafi #462)')}
              </p>
              <h2 id="rawdah-step-3" className="mt-0.5 text-base font-bold">
                {t('Greeting Rasulullah SAW & Companions', 'Memberi Salam kepada Rasulullah SAW & Sahabat')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {t(
                  "Mazhab Syafi'i adab per Pejabat Mufti WP — Al-Kafi #462.",
                  "Adab Mazhab Syafi'i menurut Pejabat Mufti WP — Al-Kafi #462.",
                )}
              </p>
            </div>

            <ol className="space-y-2.5">
              {RAWDAH_SALAM_SLOTS.map((rawSlot, index) => {
                const slot = getRawdahSalamSlot(rawSlot, lang);
                const card = getRawdahSalamCard(rawSlot.id, lang);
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

                    {card && (
                      <div className="mt-2.5 space-y-1.5">
                        <ArabicText as="p">{card.arabic}</ArabicText>
                        {card.transliteration && (
                          <p className="text-[13px] italic leading-relaxed text-muted">
                            {card.transliteration}
                          </p>
                        )}
                        <p className="text-sm leading-relaxed text-fg/90">{card.translation}</p>
                        <p className="text-[11px] text-muted">
                          {t('Source:', 'Sumber:')} {card.sourceCitation}
                        </p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>

            <div className="pt-1">
              <SalamPanel
                title={t('Salam requests checklist', 'Senarai semak kiriman salam')}
                subtitle={t(
                  'Family and friends who asked you to convey their salam to Rasulullah SAW. Tick each name off as you convey it.',
                  'Keluarga dan sahabat yang mengirim salam kepada Rasulullah SAW. Tandakan setiap nama selepas disampaikan.',
                )}
              />
            </div>
          </section>

          {/* Step 4: Adab & What to Avoid */}
          <section
            aria-labelledby="rawdah-step-4"
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-accent">
              {t('Step 4 · Adab', 'Langkah 4 · Adab')}
            </p>
            <h2 id="rawdah-step-4" className="mt-0.5 text-base font-bold">
              {t('Adab & what to avoid', 'Adab & perkara perlu dielakkan')}
            </h2>

            <div className="mt-3 rounded-xl border border-accent/40 bg-accent-soft/40 p-3.5">
              <p className="text-xs font-bold uppercase tracking-wide text-accent">
                {t('Recommended adab', 'Adab yang digalakkan')}
              </p>
              <ul className="mt-2 space-y-1.5">
                {adabDo.map((item) => (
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
              <p className="text-xs font-bold uppercase tracking-wide text-danger">
                {t('Avoid', 'Elakkan')}
              </p>
              <ul className="mt-2 space-y-1.5">
                {adabAvoid.map((item) => (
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
        {t(
          'Your Rawdah checklist, gate note, pinned duas and Salam entrustments are saved locally on this device and work in Airplane Mode.',
          'Senarai semak Raudhah, nota pintu, doa dipin dan kiriman salam disimpan pada peranti ini dan berfungsi dalam Mod Pesawat.',
        )}
      </GuardrailNote>
    </div>
  );
}

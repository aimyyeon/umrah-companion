import { useT } from '../../../lib/i18n';

/** Stage 4 — Post-Tawaf. */
export function PostTawafStage() {
  const { isMs, t } = useT();

  const steps = isMs
    ? [
        {
          title: 'Solat Sunat Tawaf 2 Rakaat',
          text: 'Dirikan solat sunat 2 rakaat di belakang Maqam Ibrahim (atau di mana-mana ruang tenang dalam masjid).',
        },
        {
          title: 'Minum Air Zamzam',
          text: 'Minum air Zamzam dan baca doa Zamzam yang dipin di bawah.',
        },
        {
          title: 'Berdoa di Multazam',
          text: 'Berdoa menghadap arah Multazam — doa Multazam dipaparkan di bawah.',
        },
      ]
    : [
        {
          title: "2 raka'at Sunnah Tawaf",
          text: "Pray two raka'at behind Maqam Ibrahim.",
        },
        {
          title: 'Zamzam',
          text: 'Drink Zamzam and make the Zamzam duas pinned below.',
        },
        {
          title: 'Multazam',
          text: 'Make dua at Multazam — pinned Multazam duas appear below.',
        },
      ];

  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">
        {t('After the seventh circuit', 'Selepas pusingan ketujuh')}
      </p>
      <ol className="mt-2.5 space-y-3">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-extrabold text-accent">
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug">{step.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default PostTawafStage;

const POST_TAWAF_STEPS = [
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

/** Stage 4 — Post-Tawaf. */
export function PostTawafStage() {
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">After the seventh circuit</p>
      <ol className="mt-2.5 space-y-3">
        {POST_TAWAF_STEPS.map((step, index) => (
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

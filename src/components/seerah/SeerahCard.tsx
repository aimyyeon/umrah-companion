import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, Compass, Heart, Landmark, Scale } from 'lucide-react';
import type { DisplaySeerahEntry } from '../../lib/seerahConstants';

export type ReadingMode = 'study' | 'onsite';

export interface SeerahCardProps {
  entry: DisplaySeerahEntry;
  isRead: boolean;
  onToggleRead: (next: boolean) => void;
}

const modeBtnClass = (active: boolean) =>
  [
    'min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-colors',
    active ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
  ].join(' ');

/**
 * Seerah & Ziyarah card with per-entry Pre-Trip Study vs. 60-second On-Site Card
 * toggle, persistent read progress, and Fiqh / Ritual cross-links.
 */
export function SeerahCard({ entry, isRead, onToggleRead }: SeerahCardProps) {
  const [mode, setMode] = useState<ReadingMode>('onsite');

  const hasTawafWadaLink = entry.relatedRuleIds?.includes('tawaf-wada-taif') ?? false;
  const hasRawdahLink = entry.id === 'madinah-nabawi-rawdah';
  const hasTaifDuaLink = entry.relatedDuaIds?.includes('dua-taif-complete') ?? false;

  return (
    <article
      className={[
        'rounded-2xl border bg-surface p-4 transition-colors',
        isRead ? 'border-accent/50' : 'border-line',
      ].join(' ')}
    >
      {/* Header + Read toggle */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {isRead && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                <Check aria-hidden="true" size={11} strokeWidth={3} />
                Read
              </span>
            )}
            {entry.isPlaceholder && (
              <span className="inline-flex items-center rounded-full border border-dashed border-line px-2 py-0.5 text-[10px] font-semibold text-muted">
                Phase 5 entry
              </span>
            )}
          </div>
          <h3 className="mt-1 text-base font-bold leading-snug text-fg">{entry.title}</h3>
        </div>

        <button
          type="button"
          role="checkbox"
          aria-checked={isRead}
          aria-label={`${isRead ? 'Mark as unread' : 'Mark as read'}: ${entry.title}`}
          onClick={() => onToggleRead(!isRead)}
          className={[
            'tap-target -mr-1 -mt-1 flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors',
            isRead
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-line bg-bg text-muted hover:border-accent hover:text-fg',
          ].join(' ')}
        >
          <Check aria-hidden="true" size={15} strokeWidth={3} />
          <span>{isRead ? 'Read' : 'Mark read'}</span>
        </button>
      </div>

      {/* Per-entry Dual Reading Mode Toggle */}
      <div
        role="group"
        aria-label={`Reading mode for ${entry.title}`}
        className="mt-3 flex gap-1.5 rounded-xl border border-line bg-bg p-1"
      >
        <button
          type="button"
          onClick={() => setMode('onsite')}
          aria-pressed={mode === 'onsite'}
          className={modeBtnClass(mode === 'onsite')}
        >
          <Compass aria-hidden="true" size={15} />
          On-Site Card (60s)
        </button>
        <button
          type="button"
          onClick={() => setMode('study')}
          aria-pressed={mode === 'study'}
          className={modeBtnClass(mode === 'study')}
        >
          <BookOpen aria-hidden="true" size={15} />
          Pre-Trip Study
        </button>
      </div>

      {/* Mode content */}
      {mode === 'onsite' ? (
        <div className="mt-3 space-y-2.5">
          {/* What happened here */}
          <div className="rounded-xl border border-line bg-bg p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
              What happened here
            </p>
            {entry.onSiteCard.summary ? (
              <p className="mt-1 text-sm leading-relaxed text-fg/90">{entry.onSiteCard.summary}</p>
            ) : (
              <p className="mt-1 text-xs leading-relaxed text-muted">
                60-second on-site summary awaiting manual entry in{' '}
                <span className="font-mono">src/data/seerahGuide.json</span> (id:{' '}
                <span className="font-mono">{entry.id}</span>).
              </p>
            )}
          </div>

          {/* Link to Umrah */}
          <div className="rounded-xl border border-line bg-bg p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-accent">
              Link to Umrah
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg/90">{entry.umrahConnection}</p>
          </div>

          {/* Recommended Adab & Avoid Misconceptions */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-accent/40 bg-accent-soft/40 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-accent">
                Recommended adab
              </p>
              {entry.onSiteCard.recommendedAdab.length > 0 ? (
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-fg/90">
                  {entry.onSiteCard.recommendedAdab.map((item) => (
                    <li key={item}>&bull; {item}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-muted">
                  Populated manually in Phase 5.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-danger/40 bg-danger/10 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-danger">
                Misconceptions / bid&rsquo;ah to avoid
              </p>
              {entry.onSiteCard.avoidMisconceptions.length > 0 ? (
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-fg/90">
                  {entry.onSiteCard.avoidMisconceptions.map((item) => (
                    <li key={item}>&bull; {item}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-muted">
                  Populated manually in Phase 5.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          <div className="rounded-xl border border-line bg-bg p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
              Pre-trip narrative &amp; reflection
            </p>
            {entry.studyDeepDive ? (
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-fg/90">
                {entry.studyDeepDive}
              </p>
            ) : (
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Verified narrative, Quran/Hadith context and reflection notes are populated manually
                in <span className="font-mono">src/data/seerahGuide.json</span> (id:{' '}
                <span className="font-mono">{entry.id}</span>). The app never generates Seerah text.
              </p>
            )}
          </div>
          <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs leading-relaxed text-muted">
            <span className="font-semibold text-fg">Umrah link:</span> {entry.umrahConnection}
          </p>
        </div>
      )}

      {/* Cross-links (e.g. Taif → Shafi'i Tawaf Wada' reminder & Ritual stage) */}
      {(hasTawafWadaLink || hasRawdahLink || hasTaifDuaLink) && (
        <div className="mt-3 space-y-2 border-t border-line pt-3">
          {hasTaifDuaLink && (
            <Link
              to="/duas"
              className="tap-target flex items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3.5 text-xs font-bold text-fg transition-colors hover:border-accent"
            >
              <span className="flex items-center gap-2">
                <Heart aria-hidden="true" size={15} className="text-accent" />
                Read the full Dua of Taif (Arabic &amp; translation) in My Duas
              </span>
              <ArrowRight aria-hidden="true" size={15} className="text-accent" />
            </Link>
          )}
          {hasTawafWadaLink && (
            <div className="rounded-xl border border-accent/50 bg-accent-soft/50 p-3">
              <p className="text-xs font-bold text-fg">
                Shafi&rsquo;i Tawaf Wada&rsquo; reminder (Mecca &rarr; Taif)
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-fg/85">
                Departing Mecca for Taif exceeds 2 marhalah (~81&ndash;89 km). In Mazhab
                Syafi&rsquo;i, Tawaf Wada&rsquo; is Wajib before departure unless exempted (Al-Kafi
                #1789).
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Link
                  to="/rules?rule=tawaf-wada-taif"
                  className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-bold text-accent-fg transition-opacity hover:opacity-90"
                >
                  <Scale aria-hidden="true" size={14} />
                  View Tawaf Wada&rsquo; ruling
                  <ArrowRight aria-hidden="true" size={14} />
                </Link>
                <Link
                  to="/ritual?stage=tawaf_wada"
                  className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-line bg-bg px-3 text-xs font-bold text-fg transition-colors hover:border-accent"
                >
                  Open Tawaf Wada&rsquo; stage
                </Link>
              </div>
            </div>
          )}

          {hasRawdahLink && (
            <Link
              to="/ritual/rawdah"
              className="tap-target flex items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3.5 text-xs font-bold text-fg transition-colors hover:border-accent"
            >
              <span className="flex items-center gap-2">
                <Landmark aria-hidden="true" size={15} className="text-accent" />
                Open Rawdah &amp; Ziarah Maqam guide
              </span>
              <ArrowRight aria-hidden="true" size={15} className="text-accent" />
            </Link>
          )}
        </div>
      )}
    </article>
  );
}

export default SeerahCard;

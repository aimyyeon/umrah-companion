import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Heart,
  History,
  Landmark,
  MapPin,
  Quote,
  Scale,
  Sparkles,
} from 'lucide-react';
import {
  SEERAH_CITY_LABELS,
  type DisplaySeerahEntry,
  type SeerahLang,
} from '../../lib/seerahConstants';
import { SeerahStoryDiagram } from './SeerahDiagrams';

export type ReadingMode = 'study' | 'onsite';

export interface SeerahCardProps {
  entry: DisplaySeerahEntry;
  index: number;
  lang: SeerahLang;
  defaultMode?: ReadingMode;
  showCityBadge?: boolean;
  isRead: boolean;
  onToggleRead: (next: boolean) => void;
  onJumpToChapter?: (id: string) => void;
  nextEntry?: { id: string; title: string; chapterNumber?: number };
}

const LABELS = {
  en: {
    chapterPrefix: 'Ch',
    readBadge: 'Read',
    markRead: 'Mark read',
    doneReading: 'Finished this chapter — mark as read',
    markedDone: 'Marked as read',
    markReadAria: (isRead: boolean, title: string) =>
      `${isRead ? 'Mark as unread' : 'Mark as read'}: ${title}`,
    onsiteBtn: 'On-Site Card (60s)',
    studyBtn: 'Pre-Trip Study',
    whatHappened: 'The story in brief',
    umrahLink: 'Link to your Umrah',
    adab: 'Recommended adab',
    avoid: 'Avoid / misconceptions',
    previouslyHeading: 'How we got here',
    studyHeading: 'Setting the scene',
    nextUpHeading: 'What happens next',
    jumpNextBtn: 'Continue to next chapter',
    sourcesHeading: 'Trusted sources & references',
    umrahLinkInline: 'Carry this into your Umrah',
    taifDuaLink: 'Read the full Dua of Taif (Arabic & translation) in My Duas',
    tawafWadaTitle: "Shafi'i Farewell Tawaf reminder (Mecca → Taif)",
    tawafWadaDesc:
      "Departing Mecca for Taif exceeds 2 marhalah (~81–89 km). In Mazhab Syafi'i, Tawaf Wada' is Wajib before departure unless exempted (Al-Kafi #1789).",
    tawafWadaRuleBtn: "View Tawaf Wada' ruling",
    tawafWadaStageBtn: "Open Tawaf Wada' stage",
    rawdahLink: 'Open Rawdah & Ziarah Maqam guide',
  },
  ms: {
    chapterPrefix: 'Bab',
    readBadge: 'Dibaca',
    markRead: 'Tanda baca',
    doneReading: 'Selesai baca bab ini — tanda dibaca',
    markedDone: 'Sudah ditanda dibaca',
    markReadAria: (isRead: boolean, title: string) =>
      `${isRead ? 'Batal tanda dibaca' : 'Tanda sudah dibaca'}: ${title}`,
    onsiteBtn: 'Kad Di Lokasi (60s)',
    studyBtn: 'Bacaan Pra-Perjalanan',
    whatHappened: 'Ringkasan kisah',
    umrahLink: 'Kaitan dengan Umrah anda',
    adab: 'Adab yang digalakkan',
    avoid: 'Salah faham / elakkan',
    previouslyHeading: 'Bagaimana kisah ini bersambung',
    studyHeading: 'Latar belakang kisah',
    nextUpHeading: 'Apa yang berlaku seterusnya',
    jumpNextBtn: 'Teruskan ke bab seterusnya',
    sourcesHeading: 'Sumber & rujukan dipercayai',
    umrahLinkInline: 'Bawa renungan ini ke dalam Umrah anda',
    taifDuaLink: 'Baca Doa Taif lengkap (Arab & terjemahan) di My Duas',
    tawafWadaTitle: "Peringatan Tawaf Wada' Mazhab Syafi'i (Makkah → Taif)",
    tawafWadaDesc:
      "Keluar dari Makkah ke Taif melebihi 2 marhalah (~81–91 km). Dalam Mazhab Syafi'i, Tawaf Wada' adalah Wajib sebelum bertolak kecuali golongan uzur (Al-Kafi #1789).",
    tawafWadaRuleBtn: "Lihat hukum Tawaf Wada'",
    tawafWadaStageBtn: "Buka tahap Tawaf Wada'",
    rawdahLink: 'Buka panduan Raudhah & Ziarah Makam',
  },
} as const;

const modeBtnClass = (active: boolean) =>
  [
    'min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-colors',
    active ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
  ].join(' ');

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Seerah & Ziyarah card with chronological chapter numbering, causal story bridges
 * ("How we got here" / "What happens next"), verified primary sources, bespoke SVG diagrams,
 * pull-quotes, breathable multi-paragraph chapters, On-Site vs. Pre-Trip Study toggle,
 * English / Bahasa Melayu support, persistent read progress, and Fiqh / Ritual links.
 */
export function SeerahCard({
  entry,
  index,
  lang,
  defaultMode = 'study',
  showCityBadge = false,
  isRead,
  onToggleRead,
  onJumpToChapter,
  nextEntry,
}: SeerahCardProps) {
  const [mode, setMode] = useState<ReadingMode>(defaultMode);
  const t = LABELS[lang];

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  const chapterNum = entry.chapterNumber ?? index + 1;
  const cityLabel = SEERAH_CITY_LABELS[entry.city][lang];

  const hasTawafWadaLink = entry.relatedRuleIds?.includes('tawaf-wada-taif') ?? false;
  const hasRawdahLink = entry.id === 'madinah-nabawi-rawdah';
  const hasTaifDuaLink = entry.relatedDuaIds?.includes('dua-taif-complete') ?? false;

  const summaryParagraphs = splitParagraphs(entry.onSiteCard.summary);
  const introParagraphs = splitParagraphs(entry.studyDeepDive);

  return (
    <article
      id={`seerah-${entry.id}`}
      className={[
        'scroll-mt-24 rounded-2xl border bg-surface p-4 transition-colors sm:p-5',
        isRead ? 'border-accent/50' : 'border-line',
      ].join(' ')}
    >
      {/* Header + Read toggle */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex h-5 items-center justify-center rounded-md bg-accent/15 px-1.5 text-[10px] font-extrabold tabular-nums text-accent">
              {t.chapterPrefix} {String(chapterNum).padStart(2, '0')}
            </span>
            {showCityBadge && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold text-fg ring-1 ring-line">
                <MapPin aria-hidden="true" size={10} className="text-accent" />
                {cityLabel}
              </span>
            )}
            {entry.era && (
              <span className="inline-flex items-center rounded-full bg-bg px-2 py-0.5 text-[10px] font-semibold text-muted ring-1 ring-line">
                {entry.era}
              </span>
            )}
            {entry.readTime && (
              <span className="inline-flex items-center gap-1 rounded-full bg-bg px-2 py-0.5 text-[10px] font-semibold text-muted ring-1 ring-line">
                <Clock aria-hidden="true" size={10} />
                {entry.readTime}
              </span>
            )}
            {isRead && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                <Check aria-hidden="true" size={11} strokeWidth={3} />
                {t.readBadge}
              </span>
            )}
          </div>
          <h3 className="mt-2 text-lg font-extrabold leading-snug tracking-tight text-fg">
            {entry.title}
          </h3>
        </div>

        <button
          type="button"
          role="checkbox"
          aria-checked={isRead}
          aria-label={t.markReadAria(isRead, entry.title)}
          onClick={() => onToggleRead(!isRead)}
          className={[
            'tap-target -mr-1 -mt-1 flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors',
            isRead
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-line bg-bg text-muted hover:border-accent hover:text-fg',
          ].join(' ')}
        >
          <Check aria-hidden="true" size={15} strokeWidth={3} />
          <span>{isRead ? t.readBadge : t.markRead}</span>
        </button>
      </div>

      {/* Per-entry Dual Reading Mode Toggle */}
      <div
        role="group"
        aria-label={`Reading mode for ${entry.title}`}
        className="mt-3.5 flex gap-1.5 rounded-xl border border-line bg-bg p-1"
      >
        <button
          type="button"
          onClick={() => setMode('study')}
          aria-pressed={mode === 'study'}
          className={modeBtnClass(mode === 'study')}
        >
          <BookOpen aria-hidden="true" size={15} />
          {t.studyBtn}
        </button>
        <button
          type="button"
          onClick={() => setMode('onsite')}
          aria-pressed={mode === 'onsite'}
          className={modeBtnClass(mode === 'onsite')}
        >
          <Compass aria-hidden="true" size={15} />
          {t.onsiteBtn}
        </button>
      </div>

      {/* Mode content */}
      {mode === 'onsite' ? (
        <div className="mt-4 space-y-3.5">
          {/* Bespoke visual diagram */}
          <SeerahStoryDiagram entryId={entry.id} lang={lang} />

          {/* Memorable quote callout */}
          {entry.highlightQuote && (
            <blockquote className="rounded-xl border-l-4 border-accent bg-accent-soft/35 px-3.5 py-3">
              <div className="flex items-start gap-2">
                <Quote aria-hidden="true" size={15} className="mt-0.5 shrink-0 text-accent" />
                <div>
                  <p className="text-sm font-medium italic leading-relaxed text-fg">
                    &ldquo;{entry.highlightQuote.text}&rdquo;
                  </p>
                  <footer className="mt-1 text-[11px] font-semibold text-muted">
                    &mdash; {entry.highlightQuote.speaker}
                  </footer>
                </div>
              </div>
            </blockquote>
          )}

          {/* Story in short paragraphs */}
          <div className="rounded-xl border border-line bg-bg p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {t.whatHappened}
            </p>
            <div className="mt-2 space-y-2.5 text-sm leading-[1.7] text-fg/90">
              {summaryParagraphs.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </div>

          {/* Link to Umrah */}
          <div className="rounded-xl border border-accent/35 bg-accent-soft/25 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">
              <Sparkles aria-hidden="true" size={13} />
              {t.umrahLink}
            </p>
            <p className="mt-1.5 text-sm leading-[1.68] text-fg/90">{entry.umrahConnection}</p>
          </div>

          {/* Adab vs Avoid */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-accent/40 bg-accent-soft/35 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">
                <CheckCircle2 aria-hidden="true" size={13} />
                {t.adab}
              </p>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-fg/90">
                {entry.onSiteCard.recommendedAdab.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-danger/40 bg-danger/10 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-danger">
                <AlertTriangle aria-hidden="true" size={13} />
                {t.avoid}
              </p>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-fg/90">
                {entry.onSiteCard.avoidMisconceptions.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Chronological Bridge: How we got here */}
          {entry.storyBridge?.previously && (
            <div className="rounded-xl border border-accent/30 bg-accent-soft/20 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">
                <History aria-hidden="true" size={13} />
                {t.previouslyHeading}
              </p>
              <p className="mt-1.5 text-sm leading-[1.7] text-fg/90">
                {entry.storyBridge.previously}
              </p>
            </div>
          )}

          {/* Opening scene */}
          <div className="rounded-xl border border-line bg-bg p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {t.studyHeading}
            </p>
            <div className="mt-2 space-y-3 text-[15px] leading-[1.75] text-fg/95">
              {introParagraphs.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </div>

          {/* Visual diagram breaks up reading rhythm */}
          <SeerahStoryDiagram entryId={entry.id} lang={lang} />

          {/* Memorable quote */}
          {entry.highlightQuote && (
            <blockquote className="rounded-xl border-l-4 border-accent bg-accent-soft/35 px-4 py-3.5">
              <div className="flex items-start gap-2.5">
                <Quote aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-accent" />
                <div>
                  <p className="text-sm font-medium italic leading-relaxed text-fg">
                    &ldquo;{entry.highlightQuote.text}&rdquo;
                  </p>
                  <footer className="mt-1.5 text-xs font-semibold text-muted">
                    &mdash; {entry.highlightQuote.speaker}
                  </footer>
                </div>
              </div>
            </blockquote>
          )}

          {/* Structured multi-paragraph story chapters */}
          {entry.storySections && entry.storySections.length > 0 && (
            <div className="space-y-3">
              {entry.storySections.map((section, secIdx) => (
                <section
                  key={section.heading}
                  className="rounded-xl border border-line bg-bg p-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-extrabold text-accent">
                      {secIdx + 1}
                    </span>
                    <h4 className="text-sm font-bold leading-snug text-fg">
                      {section.heading}
                    </h4>
                  </div>
                  <div className="mt-2.5 space-y-3 text-sm leading-[1.78] text-fg/90">
                    {section.paragraphs.map((para) => (
                      <p key={para}>{para}</p>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* Takeaway reflection */}
          <div className="rounded-xl border border-accent/35 bg-accent-soft/25 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">
              <Sparkles aria-hidden="true" size={13} />
              {t.umrahLinkInline}
            </p>
            <p className="mt-1.5 text-sm leading-[1.7] text-fg/90">{entry.umrahConnection}</p>
          </div>

          {/* Chronological Bridge: What happens next */}
          {entry.storyBridge?.nextUp && (
            <div className="rounded-xl border border-line bg-surface-2/60 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                <ArrowRight aria-hidden="true" size={13} className="text-accent" />
                {t.nextUpHeading}
              </p>
              <p className="mt-1.5 text-sm leading-[1.7] text-fg/90">
                {entry.storyBridge.nextUp}
              </p>
              {nextEntry && onJumpToChapter && (
                <button
                  type="button"
                  onClick={() => onJumpToChapter(nextEntry.id)}
                  className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-accent/40 bg-bg px-3 text-xs font-bold text-accent transition-colors hover:bg-accent hover:text-accent-fg"
                >
                  <span>
                    {t.jumpNextBtn}
                    {nextEntry.chapterNumber
                      ? ` (${t.chapterPrefix} ${nextEntry.chapterNumber})`
                      : ''}
                  </span>
                  <ArrowRight aria-hidden="true" size={14} />
                </button>
              )}
            </div>
          )}

          {/* Trusted Primary & Classical Sources */}
          {entry.sources && entry.sources.length > 0 && (
            <div className="rounded-xl border border-line bg-bg p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                <BookMarked aria-hidden="true" size={13} className="text-accent" />
                {t.sourcesHeading}
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
                {entry.sources.map((src) => (
                  <li key={src} className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" />
                    <span>{src}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Bottom finish-reading button so user doesn't have to scroll back up */}
          <button
            type="button"
            onClick={() => onToggleRead(!isRead)}
            className={[
              'tap-target flex w-full items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-colors',
              isRead
                ? 'border-accent/40 bg-accent-soft/40 text-accent'
                : 'border-line bg-bg text-fg hover:border-accent',
            ].join(' ')}
          >
            <Check aria-hidden="true" size={15} strokeWidth={3} />
            {isRead ? t.markedDone : t.doneReading}
          </button>
        </div>
      )}

      {/* Cross-links */}
      {(hasTawafWadaLink || hasRawdahLink || hasTaifDuaLink) && (
        <div className="mt-4 space-y-2 border-t border-line pt-3.5">
          {hasTaifDuaLink && (
            <Link
              to="/duas"
              className="tap-target flex items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3.5 text-xs font-bold text-fg transition-colors hover:border-accent"
            >
              <span className="flex items-center gap-2">
                <Heart aria-hidden="true" size={15} className="text-accent" />
                {t.taifDuaLink}
              </span>
              <ArrowRight aria-hidden="true" size={15} className="text-accent" />
            </Link>
          )}

          {hasTawafWadaLink && (
            <div className="rounded-xl border border-accent/50 bg-accent-soft/50 p-3.5">
              <p className="text-xs font-bold text-fg">{t.tawafWadaTitle}</p>
              <p className="mt-1 text-xs leading-relaxed text-fg/85">{t.tawafWadaDesc}</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Link
                  to="/rules?rule=tawaf-wada-taif"
                  className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-bold text-accent-fg transition-opacity hover:opacity-90"
                >
                  <Scale aria-hidden="true" size={14} />
                  {t.tawafWadaRuleBtn}
                  <ArrowRight aria-hidden="true" size={14} />
                </Link>
                <Link
                  to="/ritual?stage=tawaf_wada"
                  className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-line bg-bg px-3 text-xs font-bold text-fg transition-colors hover:border-accent"
                >
                  {t.tawafWadaStageBtn}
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
                {t.rawdahLink}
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

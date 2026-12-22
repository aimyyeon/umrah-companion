import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, Compass, Heart, Landmark, Scale } from 'lucide-react';
import type { DisplaySeerahEntry, SeerahLang } from '../../lib/seerahConstants';

export type ReadingMode = 'study' | 'onsite';

export interface SeerahCardProps {
  entry: DisplaySeerahEntry;
  lang: SeerahLang;
  isRead: boolean;
  onToggleRead: (next: boolean) => void;
}

const LABELS = {
  en: {
    readBadge: 'Read',
    markRead: 'Mark read',
    markReadAria: (isRead: boolean, title: string) =>
      `${isRead ? 'Mark as unread' : 'Mark as read'}: ${title}`,
    onsiteBtn: 'On-Site Card (60s)',
    studyBtn: 'Pre-Trip Study',
    whatHappened: 'What happened here',
    umrahLink: 'Link to Umrah',
    adab: 'Recommended adab',
    avoid: "Misconceptions / bid'ah to avoid",
    studyHeading: 'Pre-trip narrative & reflection',
    umrahLinkInline: 'Umrah link:',
    taifDuaLink: 'Read the full Dua of Taif (Arabic & translation) in My Duas',
    tawafWadaTitle: "Shafi'i Farewell Tawaf reminder (Mecca → Taif)",
    tawafWadaDesc:
      "Departing Mecca for Taif exceeds 2 marhalah (~81–89 km). In Mazhab Syafi'i, Tawaf Wada' is Wajib before departure unless exempted (Al-Kafi #1789).",
    tawafWadaRuleBtn: "View Tawaf Wada' ruling",
    tawafWadaStageBtn: "Open Tawaf Wada' stage",
    rawdahLink: 'Open Rawdah & Ziarah Maqam guide',
  },
  ms: {
    readBadge: 'Dibaca',
    markRead: 'Tanda baca',
    markReadAria: (isRead: boolean, title: string) =>
      `${isRead ? 'Batal tanda dibaca' : 'Tanda sudah dibaca'}: ${title}`,
    onsiteBtn: 'Kad Di Lokasi (60s)',
    studyBtn: 'Bacaan Pra-Perjalanan',
    whatHappened: 'Apa yang berlaku di sini',
    umrahLink: 'Kaitan dengan Umrah',
    adab: 'Adab yang digalakkan',
    avoid: 'Salah faham / perkara perlu dielakkan',
    studyHeading: 'Naratif & renungan pra-perjalanan',
    umrahLinkInline: 'Kaitan Umrah:',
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

/**
 * Seerah & Ziyarah card with per-entry Pre-Trip Study vs. 60-second On-Site Card
 * toggle, English / Bahasa Melayu support, persistent read progress, and Fiqh /
 * Ritual cross-links.
 */
export function SeerahCard({ entry, lang, isRead, onToggleRead }: SeerahCardProps) {
  const [mode, setMode] = useState<ReadingMode>('onsite');
  const t = LABELS[lang];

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
                {t.readBadge}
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
        className="mt-3 flex gap-1.5 rounded-xl border border-line bg-bg p-1"
      >
        <button
          type="button"
          onClick={() => setMode('onsite')}
          aria-pressed={mode === 'onsite'}
          className={modeBtnClass(mode === 'onsite')}
        >
          <Compass aria-hidden="true" size={15} />
          {t.onsiteBtn}
        </button>
        <button
          type="button"
          onClick={() => setMode('study')}
          aria-pressed={mode === 'study'}
          className={modeBtnClass(mode === 'study')}
        >
          <BookOpen aria-hidden="true" size={15} />
          {t.studyBtn}
        </button>
      </div>

      {/* Mode content */}
      {mode === 'onsite' ? (
        <div className="mt-3 space-y-2.5">
          <div className="rounded-xl border border-line bg-bg p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
              {t.whatHappened}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg/90">{entry.onSiteCard.summary}</p>
          </div>

          <div className="rounded-xl border border-line bg-bg p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-accent">
              {t.umrahLink}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg/90">{entry.umrahConnection}</p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-accent/40 bg-accent-soft/40 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-accent">
                {t.adab}
              </p>
              <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-fg/90">
                {entry.onSiteCard.recommendedAdab.map((item) => (
                  <li key={item}>&bull; {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-danger/40 bg-danger/10 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-danger">
                {t.avoid}
              </p>
              <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-fg/90">
                {entry.onSiteCard.avoidMisconceptions.map((item) => (
                  <li key={item}>&bull; {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          <div className="rounded-xl border border-line bg-bg p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
              {t.studyHeading}
            </p>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-fg/90">
              {entry.studyDeepDive}
            </p>
          </div>
          <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs leading-relaxed text-muted">
            <span className="font-semibold text-fg">{t.umrahLinkInline}</span>{' '}
            {entry.umrahConnection}
          </p>
        </div>
      )}

      {/* Cross-links */}
      {(hasTawafWadaLink || hasRawdahLink || hasTaifDuaLink) && (
        <div className="mt-3 space-y-2 border-t border-line pt-3">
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
            <div className="rounded-xl border border-accent/50 bg-accent-soft/50 p-3">
              <p className="text-xs font-bold text-fg">{t.tawafWadaTitle}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-fg/85">{t.tawafWadaDesc}</p>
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

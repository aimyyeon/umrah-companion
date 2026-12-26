import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ExternalLink, Info, LockKeyhole, Pencil, Plus } from 'lucide-react';
import { db } from '../../db/dexieDb';
import {
  ALL_CATEGORIES,
  getCategoryFlagTheme,
  getCategoryLabel,
  localizeDuaForDisplay,
} from '../../lib/duaConstants';
import { useT } from '../../lib/i18n';
import { ArabicText } from '../ArabicText';
import { DuaEditorSheet } from '../duas/DuaEditorSheet';
import type { LocationPin, UnifiedDuaItem } from '../../types/umrah';

export type PinnedDuasVariant = 'all' | 'verified' | 'personal';

export interface PinnedDuasProps {
  title: string;
  locations: LocationPin[];
  defaultPin: LocationPin;
  variant?: PinnedDuasVariant;
  hint?: string;
  emptyText?: string;
  showAdd?: boolean;
  className?: string;
}

function isPinnedToAny(dua: UnifiedDuaItem, locations: LocationPin[]): boolean {
  return dua.pinnedLocations.some((loc) => locations.includes(loc));
}

export function PinnedDuas({
  title,
  locations,
  defaultPin,
  variant = 'all',
  hint,
  emptyText,
  showAdd = variant !== 'verified',
  className = '',
}: PinnedDuasProps) {
  const { t } = useT();
  const allDuas = useLiveQuery(() => db.duas.toArray(), []);
  const [editor, setEditor] = useState<{ initial: UnifiedDuaItem | null } | null>(null);

  const defaultEmpty: Record<PinnedDuasVariant, string> = {
    verified: t(
      'No verified duas for this moment yet.',
      'Tiada doa sahih untuk tahap ini lagi.',
    ),
    personal: t(
      'No personal duas pinned here yet. Tap + Add Dua to write one now — it is pinned here automatically.',
      'Belum ada doa peribadi dipin di sini. Ketik + Tambah Doa untuk menulisnya sekarang — ia akan dipin secara automatik.',
    ),
    all: t(
      'Nothing pinned here yet. Tap + Add Dua to write a dua for this moment — it is pinned here automatically.',
      'Tiada doa dipin di sini lagi. Ketik + Tambah Doa untuk menulis doa bagi tahap ini.',
    ),
  };

  const list = useMemo(() => {
    const all = allDuas ?? [];
    return all
      .filter((dua) => {
        if (variant === 'verified') {
          return (
            !dua.isCustom &&
            (isPinnedToAny(dua, locations) || dua.pinnedLocations.length === 0)
          );
        }
        if (variant === 'personal') {
          return dua.isCustom && isPinnedToAny(dua, locations);
        }
        return isPinnedToAny(dua, locations);
      })
      .sort((a, b) => {
        const rankA = ALL_CATEGORIES.indexOf(a.category);
        const rankB = ALL_CATEGORIES.indexOf(b.category);
        return (
          (rankA === -1 ? ALL_CATEGORIES.length : rankA) -
            (rankB === -1 ? ALL_CATEGORIES.length : rankB) ||
          a.sortOrder - b.sortOrder
        );
      });
  }, [allDuas, locations, variant]);

  const nextSortOrder = useMemo(() => {
    let max = -1;
    for (const dua of allDuas ?? []) {
      if (dua.sortOrder > max) max = dua.sortOrder;
    }
    return max + 1;
  }, [allDuas]);

  const isLoading = allDuas === undefined;
  const addLabel = `${t('Add Dua', 'Tambah Doa')}${title ? ` — ${title}` : ''}`;

  return (
    <section
      aria-label={title}
      className={`rounded-2xl border border-line bg-surface p-4 ${className}`.trim()}
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold leading-snug">{title}</h3>
          {hint && <p className="mt-0.5 text-xs leading-relaxed text-muted">{hint}</p>}
        </div>
        {showAdd && (
          <button
            type="button"
            onClick={() => setEditor({ initial: null })}
            aria-label={addLabel}
            className="tap-target inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-accent bg-bg px-3 text-xs font-bold text-fg transition-colors hover:bg-accent hover:text-accent-fg"
          >
            <Plus aria-hidden="true" size={16} />
            {t('Add Dua', 'Tambah Doa')}
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="rounded-xl border border-dashed border-line px-3.5 py-4 text-center text-xs text-muted">
          {t('Loading pinned duas…', 'Memuatkan doa yang dipin…')}
        </p>
      ) : list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-3.5 py-4 text-center text-xs leading-relaxed text-muted">
          {emptyText ?? defaultEmpty[variant]}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {list.map((dua) => (
            <li key={dua.id}>
              <RitualDuaCard dua={dua} onEdit={(d) => setEditor({ initial: d })} />
            </li>
          ))}
        </ul>
      )}

      <DuaEditorSheet
        open={editor !== null}
        initial={editor?.initial ?? null}
        sortOrder={nextSortOrder}
        defaultPinnedLocations={[defaultPin]}
        onClose={() => setEditor(null)}
      />
    </section>
  );
}

function RitualDuaCard({
  dua,
  onEdit,
}: {
  dua: UnifiedDuaItem;
  onEdit: (dua: UnifiedDuaItem) => void;
}) {
  const { lang, t } = useT();
  const display = localizeDuaForDisplay(dua, lang);
  const title = display.title.trim() || t('Untitled dua', 'Doa tanpa tajuk');
  const isSeeded = !dua.isCustom;
  const flag = getCategoryFlagTheme(dua.category);

  return (
    <article
      className={[
        'rounded-xl border border-line bg-bg p-3.5',
        !isSeeded ? `border-l-4 ${flag.borderLeftClass}` : '',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          {!isSeeded && (
            <span
              className={`mb-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${flag.badgeClass}`}
            >
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${flag.dotClass}`} />
              {getCategoryLabel(dua.category, lang)}
            </span>
          )}
          <h4 className="text-sm font-bold leading-snug break-words">{title}</h4>
          {display.requesterName && (
            <p className="mt-0.5 text-xs text-muted">
              {t('Requested by', 'Kiriman daripada')} {display.requesterName}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {isSeeded && (
            <span
              title={t(
                'Verified dua — original Arabic is protected',
                'Doa sahih — teks Arab asal dilindungi',
              )}
              className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent"
            >
              <LockKeyhole aria-hidden="true" size={11} />
              {t('Verified', 'Sahih')}
            </span>
          )}
          <button
            type="button"
            onClick={() => onEdit(dua)}
            aria-label={`${t('Edit dua', 'Sunting doa')}: ${title}`}
            title={t('Edit dua', 'Sunting doa')}
            className="tap-target -my-2 -mr-2 flex items-center justify-center rounded-xl text-muted transition-colors hover:text-fg"
          >
            <Pencil aria-hidden="true" size={17} />
          </button>
        </div>
      </div>

      {display.arabic && (
        <ArabicText as="p" className="mt-1.5">
          {display.arabic}
        </ArabicText>
      )}

      {display.transliteration && (
        <p className="mt-1 text-[13px] italic leading-relaxed text-muted">
          {display.transliteration}
        </p>
      )}

      {display.translation && (
        <p className="mt-1.5 text-sm leading-relaxed text-fg/90">{display.translation}</p>
      )}

      {display.body && (
        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-fg/90">
          {display.body}
        </p>
      )}

      {display.personalNotes && (
        <p className="mt-2 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs leading-relaxed text-muted">
          <span className="font-semibold text-fg">{t('Note:', 'Nota:')}</span>{' '}
          {display.personalNotes}
        </p>
      )}

      {isSeeded && display.placementReason && (
        <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-line/80 bg-surface px-2.5 py-2 text-xs leading-relaxed text-fg/90">
          <Info aria-hidden="true" size={13} className="mt-0.5 shrink-0 text-accent" />
          <p>
            <span className="font-semibold text-fg">
              {t('Why placed here:', 'Mengapa diletakkan di sini:')}
            </span>{' '}
            {display.placementReason}
          </p>
        </div>
      )}

      {isSeeded && (display.sourceCitation || display.sourceUrl) && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] leading-relaxed text-muted">
          {display.sourceCitation && (
            <span>
              {t('Source:', 'Sumber:')} {display.sourceCitation}
            </span>
          )}
          {display.sourceUrl && (
            <a
              href={display.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-accent underline underline-offset-2 hover:opacity-80"
            >
              {t('Official reference', 'Rujukan rasmi')}
              <ExternalLink aria-hidden="true" size={11} />
            </a>
          )}
        </div>
      )}
    </article>
  );
}

export default PinnedDuas;

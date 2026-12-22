import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { LockKeyhole, Pencil, Plus } from 'lucide-react';
import { db } from '../../db/dexieDb';
import { ArabicText } from '../ArabicText';
import { DuaEditorSheet } from '../duas/DuaEditorSheet';
import type { LocationPin, UnifiedDuaItem } from '../../types/umrah';

export type PinnedDuasVariant = 'all' | 'verified' | 'personal';

export interface PinnedDuasProps {
  title: string;
  /** LocationPins that surface in this panel. */
  locations: LocationPin[];
  /** Pin applied automatically to a dua created from this panel. */
  defaultPin: LocationPin;
  /**
   * - `all`: every dua pinned to any of `locations` (verified + personal).
   * - `verified`: seeded verified duas pinned here or general (unpinned).
   * - `personal`: user-created duas pinned to any of `locations`.
   */
  variant?: PinnedDuasVariant;
  hint?: string;
  emptyText?: string;
  showAdd?: boolean;
  className?: string;
}

const DEFAULT_EMPTY: Record<PinnedDuasVariant, string> = {
  verified:
    'No verified duas for this moment yet. Vetted Sunnah duas from the official Malaysian sources appear here once content is added \u2014 the app never generates religious wording.',
  personal:
    'No personal duas pinned here yet. Tap + Add Dua to write one now \u2014 it is pinned here automatically.',
  all: 'Nothing pinned here yet. Tap + Add Dua to write a dua for this moment \u2014 it is pinned here automatically. Vetted Sunnah duas appear here too once content is added.',
};

function isPinnedToAny(dua: UnifiedDuaItem, locations: LocationPin[]): boolean {
  return dua.pinnedLocations.some((loc) => locations.includes(loc));
}

/**
 * Inline pinned-duas panel used across every ritual screen. Shows the duas
 * pinned to the current moment with a compact `+ Add Dua` action and an edit
 * pencil on each card. New duas are auto-pinned to `defaultPin` and saved to
 * IndexedDB through the shared DuaEditorSheet (autosave + guardrails).
 */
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
  const allDuas = useLiveQuery(() => db.duas.toArray(), []);
  const [editor, setEditor] = useState<{ initial: UnifiedDuaItem | null } | null>(null);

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
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [allDuas, locations, variant]);

  const nextSortOrder = useMemo(() => {
    let max = -1;
    for (const dua of allDuas ?? []) {
      if (dua.sortOrder > max) max = dua.sortOrder;
    }
    return max + 1;
  }, [allDuas]);

  const isLoading = allDuas === undefined;
  const addLabel = `Add Dua${title ? ` \u2014 ${title}` : ''}`;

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
            Add Dua
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="rounded-xl border border-dashed border-line px-3.5 py-4 text-center text-xs text-muted">
          Loading pinned duas&hellip;
        </p>
      ) : list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-3.5 py-4 text-center text-xs leading-relaxed text-muted">
          {emptyText ?? DEFAULT_EMPTY[variant]}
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
  const title = dua.title.trim() || 'Untitled dua';
  const isSeeded = !dua.isCustom;

  return (
    <article className="rounded-xl border border-line bg-bg p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold leading-snug break-words">{title}</h4>
          {dua.requesterName && (
            <p className="mt-0.5 text-xs text-muted">Requested by {dua.requesterName}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {isSeeded && (
            <span
              title="Verified dua — original Arabic is protected"
              className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent"
            >
              <LockKeyhole aria-hidden="true" size={11} />
              Verified
            </span>
          )}
          <button
            type="button"
            onClick={() => onEdit(dua)}
            aria-label={`Edit dua: ${title}`}
            title="Edit dua"
            className="tap-target -my-2 -mr-2 flex items-center justify-center rounded-xl text-muted transition-colors hover:text-fg"
          >
            <Pencil aria-hidden="true" size={17} />
          </button>
        </div>
      </div>

      {dua.arabic && (
        <ArabicText as="p" className="mt-1.5">
          {dua.arabic}
        </ArabicText>
      )}

      {dua.transliteration && (
        <p className="mt-1 text-[13px] italic leading-relaxed text-muted">
          {dua.transliteration}
        </p>
      )}

      {dua.translation && (
        <p className="mt-1.5 text-sm leading-relaxed text-fg/90">{dua.translation}</p>
      )}

      {dua.body && (
        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-fg/90">
          {dua.body}
        </p>
      )}

      {dua.personalNotes && (
        <p className="mt-2 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs leading-relaxed text-muted">
          <span className="font-semibold text-fg">Note:</span> {dua.personalNotes}
        </p>
      )}

      {isSeeded && dua.sourceCitation && (
        <p className="mt-2 text-[11px] leading-relaxed text-muted">
          Source: {dua.sourceCitation}
        </p>
      )}
    </article>
  );
}

export default PinnedDuas;

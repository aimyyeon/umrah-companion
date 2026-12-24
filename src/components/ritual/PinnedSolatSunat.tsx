import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, ChevronDown, ChevronUp, Clock, Flag, MapPin, Plus } from 'lucide-react';
import { db } from '../../db/dexieDb';
import { setSolatCompleted } from '../../db/solatSunatRepository';
import {
  WHEN_FLAG_BADGE_CLASS,
  WHERE_FLAG_BADGE_CLASS,
  getWhenLabel,
  getWhereLabel,
  localizeSolatForDisplay,
} from '../../lib/solatSunatConstants';
import { useT } from '../../lib/i18n';
import { ArabicText } from '../ArabicText';
import { SolatSunatEditorSheet } from '../solat/SolatSunatEditorSheet';
import type { SolatStagePin, SolatSunatItem } from '../../types/umrah';

export interface PinnedSolatSunatProps {
  stage: SolatStagePin;
  className?: string;
}

/**
 * Surfaces Solat Sunat prayers flagged for the active Umrah / Rawdah stage,
 * displaying clear WHEN and WHERE flags right when the pilgrim needs them.
 */
export function PinnedSolatSunat({ stage, className = '' }: PinnedSolatSunatProps) {
  const { lang, t } = useT();
  const allItems = useLiveQuery(() => db.solatSunat.orderBy('sortOrder').toArray(), []);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  const items = useMemo(
    () => (allItems ?? []).filter((item) => item.pinnedStages.includes(stage)),
    [allItems, stage],
  );

  const nextSortOrder = useMemo(() => {
    let max = -1;
    for (const item of allItems ?? []) {
      if (item.sortOrder > max) max = item.sortOrder;
    }
    return max + 1;
  }, [allItems]);

  if (allItems === undefined || items.length === 0) return null;

  return (
    <section
      aria-label={t('Solat Sunat flagged for this stage', 'Solat Sunat ditanda untuk tahap ini')}
      className={`rounded-2xl border border-accent/45 bg-accent-soft/30 p-4 ${className}`.trim()}
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-accent">
            <Flag aria-hidden="true" size={12} />
            {t('Solat Sunat Flag', 'Tanda Solat Sunat')}
          </p>
          <h3 className="mt-0.5 text-sm font-bold leading-snug">
            {t('Recommended Sunnah prayer here', 'Solat sunat digalakkan di sini')}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            aria-label={t('Add Solat Sunat for this stage', 'Tambah Solat Sunat untuk tahap ini')}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-accent/60 bg-bg px-2.5 text-xs font-bold text-fg transition-colors hover:bg-accent hover:text-accent-fg"
          >
            <Plus aria-hidden="true" size={14} />
            {t('Add', 'Tambah')}
          </button>
          <Link
            to="/ritual/solat-sunat"
            className="inline-flex min-h-[36px] items-center rounded-xl border border-line bg-bg px-2.5 text-xs font-semibold text-muted transition-colors hover:border-accent hover:text-fg"
          >
            {t('All →', 'Semua →')}
          </Link>
        </div>
      </div>

      <ul className="space-y-2.5">
        {items.map((item) => {
          const display = localizeSolatForDisplay(item, lang);
          const expanded = expandedId === item.id;
          return (
            <li
              key={item.id}
              className={[
                'rounded-xl border p-3 transition-colors',
                item.isCompleted ? 'border-accent/50 bg-bg/75' : 'border-line bg-bg',
              ].join(' ')}
            >
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.isCompleted}
                  aria-label={`${
                    item.isCompleted
                      ? t('Mark as not yet prayed', 'Tanda belum ditunaikan')
                      : t('Mark as prayed', 'Tanda sudah ditunaikan')
                  }: ${display.title}`}
                  onClick={() => void setSolatCompleted(item.id, !item.isCompleted)}
                  className={[
                    'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                    item.isCompleted
                      ? 'border-accent bg-accent text-accent-fg'
                      : 'border-line bg-surface text-transparent hover:border-accent',
                  ].join(' ')}
                >
                  <Check aria-hidden="true" size={13} strokeWidth={3} />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4
                      className={[
                        'text-sm font-bold leading-snug',
                        item.isCompleted ? 'text-muted line-through' : 'text-fg',
                      ].join(' ')}
                    >
                      {display.title}
                    </h4>
                    <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[10px] font-bold text-muted">
                      {display.rakaat}
                    </span>
                  </div>

                  {/* WHEN + WHERE Flag chips */}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${WHEN_FLAG_BADGE_CLASS}`}
                    >
                      <Clock aria-hidden="true" size={10} />
                      {getWhenLabel(item.whenFlag, lang)}
                    </span>
                    {item.whereFlags.map((w) => (
                      <span
                        key={w}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${WHERE_FLAG_BADGE_CLASS}`}
                      >
                        <MapPin aria-hidden="true" size={10} />
                        {getWhereLabel(w, lang)}
                      </span>
                    ))}
                  </div>

                  {(display.whenNote || display.whereNote) && (
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">
                      {display.whenNote || display.whereNote}
                    </p>
                  )}

                  {(item.niatArabic || display.notes || display.recommendedSurahs) && (
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : item.id)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline"
                    >
                      {expanded
                        ? t('Hide niat & details', 'Sembunyikan niat & nota')
                        : t('Show niat & details', 'Lihat niat & nota')}
                      {expanded ? (
                        <ChevronUp aria-hidden="true" size={14} />
                      ) : (
                        <ChevronDown aria-hidden="true" size={14} />
                      )}
                    </button>
                  )}

                  {expanded && (
                    <PinnedSolatDetails item={item} display={display} />
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <SolatSunatEditorSheet
        open={editorOpen}
        initial={null}
        sortOrder={nextSortOrder}
        defaultStage={stage}
        onClose={() => setEditorOpen(false)}
      />
    </section>
  );
}

function PinnedSolatDetails({
  item,
  display,
}: {
  item: SolatSunatItem;
  display: ReturnType<typeof localizeSolatForDisplay>;
}) {
  const { t } = useT();
  return (
    <div className="mt-2 space-y-2 rounded-xl border border-line/80 bg-surface p-3">
      {item.niatArabic && <ArabicText as="p">{item.niatArabic}</ArabicText>}
      {item.niatTransliteration && (
        <p className="text-xs italic leading-relaxed text-muted">{item.niatTransliteration}</p>
      )}
      {display.niatMeaning && (
        <p className="text-xs leading-relaxed text-fg/90">{display.niatMeaning}</p>
      )}
      {display.recommendedSurahs && (
        <p className="rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-fg">
          <span className="font-bold text-muted">{t('Surahs:', 'Surah:')}</span>{' '}
          {display.recommendedSurahs}
        </p>
      )}
      {display.notes && (
        <p className="text-xs leading-relaxed text-muted">{display.notes}</p>
      )}
    </div>
  );
}

export default PinnedSolatSunat;

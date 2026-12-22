import { CheckCircle2 } from 'lucide-react';
import { mutateRitual } from '../../../db/ritualRepository';
import { useT } from '../../../lib/i18n';
import { ChecklistRow } from '../ChecklistRow';
import type { StageProps } from './stageTypes';

/** Stage 6 — End of Marwa & Tahallul. */
export function TahallulStage({ record, profile }: StageProps) {
  const { t } = useT();
  const confirmed = record.tahallulStrands && record.tahallulAurah;

  return (
    <div className="space-y-3.5">
      <section className="rounded-2xl border border-line bg-surface p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          {t('Tahallul verification', 'Pengesahan Tahallul')}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          {t(
            "Tick both checks before you continue. In Mazhab Syafi'i, Tahallul is cutting at least three strands of hair cleanly.",
            "Tandakan kedua-dua semakan sebelum meneruskan. Dalam Mazhab Syafi'i, Tahallul ialah menggunting sekurang-kurangnya tiga helai rambut dengan kemas.",
          )}
        </p>

        <ul className="mt-3 space-y-2.5">
          <li>
            <ChecklistRow
              checked={record.tahallulStrands}
              onToggle={() =>
                void mutateRitual((r) => ({ tahallulStrands: !r.tahallulStrands }))
              }
              title={t('At least 3 strands of hair are cut', 'Sekurang-kurangnya 3 helai rambut telah digunting')}
              subtitle={t("The minimum in Mazhab Syafi'i.", "Had minimum dalam Mazhab Syafi'i.")}
            />
          </li>
          <li>
            <ChecklistRow
              checked={record.tahallulAurah}
              onToggle={() => void mutateRitual((r) => ({ tahallulAurah: !r.tahallulAurah }))}
              title={t('Cut cleanly while maintaining aurah', 'Digunting dengan kemas sambil memelihara aurat')}
              subtitle={t('Hair is cut cleanly and modesty is kept.', 'Rambut digunting dengan tertib dan aurat terjaga.')}
            />
          </li>
        </ul>

        <div
          role="status"
          aria-live="polite"
          className={[
            'mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed',
            confirmed
              ? 'border-accent/50 bg-accent-soft/60 text-fg'
              : 'border-dashed border-line bg-bg text-muted',
          ].join(' ')}
        >
          {confirmed && (
            <CheckCircle2 aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-accent" />
          )}
          <span>
            {confirmed
              ? t(
                  'Confirmed — Tahallul complete. You may now exit the state of Ihram.',
                  'Disahkan — Tahallul selesai. Anda kini telah keluar daripada keadaan Ihram.',
                )
              : t(
                  'Not yet confirmed. Tick both checks above to complete Tahallul.',
                  'Belum disahkan. Tandakan kedua-dua semakan di atas untuk menyempurnakan Tahallul.',
                )}
          </span>
        </div>
      </section>

      {profile === 'female' && (
        <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-xs leading-relaxed text-muted">
          {t(
            'Women: see the Rules tab for full Shafi’i Tahallul and Ihram guidance.',
            'Wanita: rujuk tab Hukum untuk perincian penuh hukum Tahallul dan Ihram Mazhab Syafi’i.',
          )}
        </p>
      )}
    </div>
  );
}

export default TahallulStage;

import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Plus, Trash2, UserRound } from 'lucide-react';
import { db } from '../../db/dexieDb';
import {
  addSalamRequest,
  deleteSalamRequest,
  setSalamConveyed,
} from '../../db/duaRepository';
import { useT } from '../../lib/i18n';

export interface SalamPanelProps {
  title?: string;
  subtitle?: string;
}

export function SalamPanel({ title, subtitle }: SalamPanelProps = {}) {
  const { t } = useT();
  const requests = useLiveQuery(() => db.salamRequests.orderBy('createdAt').toArray(), []);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const heading = title ?? t('Salam entrustments', 'Kiriman salam');
  const desc =
    subtitle ??
    t(
      'Family and friends who asked you to convey their salam at the Rawdah. Tick each one off as you convey it.',
      'Keluarga dan rakan yang mengirim salam kepada Rasulullah SAW di Raudhah. Tandakan setiap satu selepas disampaikan.',
    );

  const list = requests ?? [];
  const conveyed = list.filter((r) => r.isConveyed).length;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    setError(null);
    try {
      await addSalamRequest(trimmed, note);
      setName('');
      setNote('');
    } catch (err) {
      console.error('[salam] add failed:', err);
      setError(t('Could not save. Storage may be full.', 'Gagal disimpan. Storan mungkin penuh.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="mb-3 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <UserRound aria-hidden="true" size={20} />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold">{heading}</h2>
            <p className="mt-0.5 text-sm leading-relaxed text-muted">{desc}</p>
          </div>
        </div>

        <form onSubmit={(e) => void handleAdd(e)} className="space-y-2.5">
          <div>
            <label htmlFor="salam-name" className="sr-only">
              {t('Name', 'Nama')}
            </label>
            <input
              id="salam-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('Name (e.g. Mak Teh)', 'Nama (cth. Mak Teh)')}
              autoComplete="off"
              className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="salam-note" className="sr-only">
              {t('Note', 'Nota')}
            </label>
            <input
              id="salam-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t(
                'Note (optional, e.g. pray for good health)',
                'Nota (pilihan, cth. minta doakan zuriat)',
              )}
              autoComplete="off"
              className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!name.trim() || saving}
            className="tap-target flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus aria-hidden="true" size={18} />
            {t('Add to list', 'Tambah ke senarai')}
          </button>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
        </form>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm leading-relaxed text-muted">
          {t(
            'Nobody on the list yet. Add names as they come in, even offline — they will be ready here and on the Rawdah screen.',
            'Tiada nama dalam senarai lagi. Tambah nama yang mengirim salam walaupun luar talian — ia disegerakkan di sini dan di skrin Raudhah.',
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <p
            aria-live="polite"
            className="px-1 text-xs font-semibold uppercase tracking-wider text-muted"
          >
            {t(`${conveyed} of ${list.length} conveyed`, `${conveyed} daripada ${list.length} disampaikan`)}
          </p>
          <ul className="space-y-2">
            {list.map((req) => (
              <li
                key={req.id}
                className={[
                  'flex items-start gap-3 rounded-2xl border p-3.5 transition-colors',
                  req.isConveyed ? 'border-accent/50 bg-accent-soft/40' : 'border-line bg-surface',
                ].join(' ')}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={req.isConveyed}
                  aria-label={`${
                    req.isConveyed
                      ? t('Mark as not conveyed', 'Tanda belum disampaikan')
                      : t('Mark as conveyed', 'Tanda sudah disampaikan')
                  }: ${req.senderName}`}
                  onClick={() => void setSalamConveyed(req.id, !req.isConveyed)}
                  className={[
                    'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                    req.isConveyed
                      ? 'border-accent bg-accent text-accent-fg'
                      : 'border-line bg-bg text-transparent hover:border-accent',
                  ].join(' ')}
                >
                  <Check aria-hidden="true" size={13} strokeWidth={3} />
                </button>
                <div className="min-w-0 flex-1 py-1">
                  <p
                    className={[
                      'text-base font-bold break-words',
                      req.isConveyed ? 'text-muted' : 'text-fg',
                    ].join(' ')}
                  >
                    {req.senderName}
                  </p>
                  {req.note && (
                    <p className="mt-0.5 text-sm leading-relaxed text-muted break-words">
                      {req.note}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void deleteSalamRequest(req.id)}
                  aria-label={`${t('Delete salam request from', 'Padam kiriman salam daripada')} ${req.senderName}`}
                  className="tap-target -mr-1.5 flex shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:text-danger"
                >
                  <Trash2 aria-hidden="true" size={18} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-xs leading-relaxed text-muted">
        {t(
          'Stored only on this device and shared between My Duas and the Rawdah screen.',
          'Disimpan hanya pada peranti ini dan dikongsi antara Doa Saya dan skrin Raudhah.',
        )}
      </p>
    </div>
  );
}

export default SalamPanel;

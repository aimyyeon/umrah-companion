import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  ChevronDown,
  Download,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { db } from '../../db/dexieDb';
import {
  BackupValidationError,
  exportBackupFile,
  importBackupText,
  parseBackup,
} from '../../db/backup';

interface PendingImport {
  filename: string;
  text: string;
  duas: number;
  salamRequests: number;
}

export function BackupPanel() {
  const duas = useLiveQuery(() => db.duas.orderBy('sortOrder').toArray(), []);
  const salamRequests = useLiveQuery(() => db.salamRequests.orderBy('createdAt').toArray(), []);
  const duaCount = duas?.length ?? 0;
  const salamCount = salamRequests?.length ?? 0;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const [busy, setBusy] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      void navigator.storage
        .persisted()
        .then((value) => {
          if (!cancelled) setPersisted(value);
        })
        .catch(() => {
          if (!cancelled) setPersisted(null);
        });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const handleExport = async () => {
    setMessage(null);
    try {
      const filename = await exportBackupFile();
      setMessage({ kind: 'ok', text: `Exported ${filename} (${duaCount} duas, ${salamCount} salam requests).` });
    } catch (error) {
      console.error('[backup] export failed:', error);
      setMessage({ kind: 'error', text: 'Export failed. Please try again.' });
    }
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset the input so picking the same file again still fires change.
    e.target.value = '';
    if (!file) return;
    setMessage(null);
    setPending(null);
    try {
      const text = await file.text();
      const parsed = parseBackup(text);
      setPending({
        filename: file.name,
        text,
        duas: parsed.duas.length,
        salamRequests: parsed.salamRequests.length,
      });
    } catch (error) {
      if (error instanceof BackupValidationError) {
        setMessage({ kind: 'error', text: error.message });
      } else {
        console.error('[backup] read failed:', error);
        setMessage({ kind: 'error', text: 'Could not read that file.' });
      }
    }
  };

  const handleConfirmImport = async () => {
    if (!pending || busy) return;
    setBusy(true);
    try {
      const counts = await importBackupText(pending.text);
      setPending(null);
      setMessage({
        kind: 'ok',
        text: `Imported ${counts.duas} duas and ${counts.salamRequests} salam requests. This device now matches the backup.`,
      });
    } catch (error) {
      if (error instanceof BackupValidationError) {
        setMessage({ kind: 'error', text: error.message });
      } else {
        console.error('[backup] import failed:', error);
        setMessage({ kind: 'error', text: 'Import failed. Nothing on this device was changed.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const requestPersistence = async () => {
    if (!navigator.storage?.persist) return;
    try {
      const granted = await navigator.storage.persist();
      setPersisted(granted);
      setMessage({
        kind: granted ? 'ok' : 'error',
        text: granted
          ? 'Storage protected. The browser will not clear your vault automatically.'
          : 'The browser declined persistent storage. Keep exporting a backup before you travel.',
      });
    } catch {
      setMessage({ kind: 'error', text: 'Could not request persistent storage on this browser.' });
    }
  };

  return (
    <details className="group rounded-2xl border border-line bg-surface">
      <summary className="tap-target flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <h2 className="text-sm font-bold">Backup &amp; restore</h2>
          <p className="mt-0.5 text-xs text-muted">
            {duaCount} {duaCount === 1 ? 'dua' : 'duas'} &middot; {salamCount} salam{' '}
            {salamCount === 1 ? 'request' : 'requests'} on this device
          </p>
        </div>
        <ChevronDown
          aria-hidden="true"
          size={20}
          className="shrink-0 text-muted transition-transform group-open:rotate-180"
        />
      </summary>

      <div className="space-y-4 border-t border-line px-4 py-4">
        <p className="text-xs leading-relaxed text-muted">
          Everything lives only in this browser. Export a JSON backup before departing so you can
          restore your vault on any device, fully offline.
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
          >
            <Download aria-hidden="true" size={18} />
            Export JSON backup
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-bg px-4 text-sm font-semibold text-fg transition-colors hover:border-accent"
          >
            <Upload aria-hidden="true" size={18} />
            Import backup
          </button>
          <input
            ref={fileInputRef}
            id="backup-file-input"
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => void handleFile(e)}
          />
        </div>

        {pending && (
          <div className="space-y-3 rounded-xl border border-accent/50 bg-accent-soft px-4 py-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-accent" />
              <div className="min-w-0 text-sm leading-relaxed">
                <p className="font-bold break-all">{pending.filename}</p>
                <p>
                  Contains {pending.duas} {pending.duas === 1 ? 'dua' : 'duas'} and{' '}
                  {pending.salamRequests} salam{' '}
                  {pending.salamRequests === 1 ? 'request' : 'requests'}. Importing will replace
                  everything currently on this device.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                disabled={busy}
                className="tap-target flex-1 rounded-xl border border-line bg-bg px-4 text-sm font-semibold text-muted transition-colors hover:text-fg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmImport()}
                disabled={busy}
                className="tap-target flex-1 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {busy ? 'Importing\u2026' : 'Replace my vault'}
              </button>
            </div>
          </div>
        )}

        {message && (
          <p
            role={message.kind === 'error' ? 'alert' : 'status'}
            className={[
              'rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed',
              message.kind === 'error'
                ? 'border-danger/40 text-danger'
                : 'border-accent/40 text-fg',
            ].join(' ')}
          >
            {message.text}
          </p>
        )}

        {persisted === false && (
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-bg px-4 py-3 sm:flex-row sm:items-center">
            <p className="flex-1 text-xs leading-relaxed text-muted">
              This browser has not marked storage as persistent, so it may clear the vault under
              storage pressure.
            </p>
            <button
              type="button"
              onClick={() => void requestPersistence()}
              className="tap-target inline-flex items-center justify-center gap-2 rounded-xl border border-line px-3.5 text-sm font-semibold text-fg transition-colors hover:border-accent"
            >
              <ShieldCheck aria-hidden="true" size={17} />
              Protect storage
            </button>
          </div>
        )}
        {persisted === true && (
          <p className="flex items-center gap-2 text-xs text-muted">
            <ShieldCheck aria-hidden="true" size={15} className="text-accent" />
            Storage is persistent on this browser.
          </p>
        )}
      </div>
    </details>
  );
}

export default BackupPanel;

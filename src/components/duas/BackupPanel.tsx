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
import { useT } from '../../lib/i18n';

interface PendingImport {
  filename: string;
  text: string;
  duas: number;
  salamRequests: number;
  solatSunat: number;
  souvenirs: number;
}

export function BackupPanel() {
  const { t } = useT();
  const duas = useLiveQuery(() => db.duas.orderBy('sortOrder').toArray(), []);
  const salamRequests = useLiveQuery(() => db.salamRequests.orderBy('createdAt').toArray(), []);
  const solatCount = useLiveQuery(() => db.solatSunat.count(), []) ?? 0;
  const souvenirCount = useLiveQuery(() => db.souvenirs.count(), []) ?? 0;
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
      setMessage({
        kind: 'ok',
        text: t(
          `Exported ${filename} (${duaCount} duas, ${salamCount} salam, ${solatCount} solat sunat, ${souvenirCount} souvenirs).`,
          `Berjaya dieksport ${filename} (${duaCount} doa, ${salamCount} salam, ${solatCount} solat sunat, ${souvenirCount} oleh-oleh).`,
        ),
      });
    } catch (error) {
      console.error('[backup] export failed:', error);
      setMessage({
        kind: 'error',
        text: t('Export failed. Please try again.', 'Eksport gagal. Sila cuba lagi.'),
      });
    }
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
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
        solatSunat: parsed.solatSunat?.length ?? 0,
        souvenirs: parsed.souvenirs?.length ?? 0,
      });
    } catch (error) {
      if (error instanceof BackupValidationError) {
        setMessage({ kind: 'error', text: error.message });
      } else {
        console.error('[backup] read failed:', error);
        setMessage({
          kind: 'error',
          text: t('Could not read that file.', 'Tidak dapat membaca fail tersebut.'),
        });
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
        text: t(
          `Imported ${counts.duas} duas, ${counts.salamRequests} salam requests${counts.solatSunat > 0 ? `, ${counts.solatSunat} solat sunat` : ''}${counts.souvenirs > 0 ? `, and ${counts.souvenirs} souvenirs` : ''}. This device now matches the backup.`,
          `Berjaya mengimport ${counts.duas} doa, ${counts.salamRequests} kiriman salam${counts.solatSunat > 0 ? `, ${counts.solatSunat} solat sunat` : ''}${counts.souvenirs > 0 ? `, dan ${counts.souvenirs} oleh-oleh` : ''}. Data peranti kini sepadan dengan sandaran.`,
        ),
      });
    } catch (error) {
      if (error instanceof BackupValidationError) {
        setMessage({ kind: 'error', text: error.message });
      } else {
        console.error('[backup] import failed:', error);
        setMessage({
          kind: 'error',
          text: t(
            'Import failed. Nothing on this device was changed.',
            'Import gagal. Tiada data pada peranti diubah.',
          ),
        });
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
          ? t(
              'Storage protected. The browser will not clear your vault automatically.',
              'Storan dilindungi. Pelayar tidak akan memadam data anda secara automatik.',
            )
          : t(
              'The browser declined persistent storage. Keep exporting a backup before you travel.',
              'Pelayar menolak storan kekal. Teruskan mengeksport sandaran sebelum berangkat.',
            ),
      });
    } catch {
      setMessage({
        kind: 'error',
        text: t(
          'Could not request persistent storage on this browser.',
          'Tidak dapat memohon storan kekal pada pelayar ini.',
        ),
      });
    }
  };

  return (
    <details className="group rounded-2xl border border-line bg-surface">
      <summary className="tap-target flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <h2 className="text-sm font-bold">{t('Backup & restore', 'Sandaran & pulih')}</h2>
          <p className="mt-0.5 text-xs text-muted">
            {t(
              `${duaCount} ${duaCount === 1 ? 'dua' : 'duas'} · ${salamCount} salam · ${solatCount} solat sunat · ${souvenirCount} ${souvenirCount === 1 ? 'souvenir' : 'souvenirs'}`,
              `${duaCount} doa · ${salamCount} salam · ${solatCount} solat sunat · ${souvenirCount} oleh-oleh`,
            )}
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
          {t(
            'Everything lives only in this browser. Export a JSON backup before departing so you can restore your vault on any device, fully offline.',
            'Semua data hanya disimpan dalam pelayar ini. Eksport sandaran JSON sebelum berangkat supaya anda boleh memulihkannya pada mana-mana peranti secara luar talian.',
          )}
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
          >
            <Download aria-hidden="true" size={18} />
            {t('Export JSON backup', 'Eksport sandaran JSON')}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-bg px-4 text-sm font-semibold text-fg transition-colors hover:border-accent"
          >
            <Upload aria-hidden="true" size={18} />
            {t('Import backup', 'Import sandaran')}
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
                  {t(
                    `Contains ${pending.duas} ${pending.duas === 1 ? 'dua' : 'duas'}, ${pending.salamRequests} salam ${pending.salamRequests === 1 ? 'request' : 'requests'}${pending.solatSunat > 0 ? `, ${pending.solatSunat} solat sunat` : ''}${pending.souvenirs > 0 ? `, and ${pending.souvenirs} ${pending.souvenirs === 1 ? 'souvenir' : 'souvenirs'}` : ''}. Importing will replace everything currently on this device.`,
                    `Mengandungi ${pending.duas} doa, ${pending.salamRequests} kiriman salam${pending.solatSunat > 0 ? `, ${pending.solatSunat} solat sunat` : ''}${pending.souvenirs > 0 ? `, dan ${pending.souvenirs} oleh-oleh` : ''}. Mengimport akan menggantikan semua data sedia ada di peranti ini.`,
                  )}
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
                {t('Cancel', 'Batal')}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmImport()}
                disabled={busy}
                className="tap-target flex-1 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {busy ? t('Importing…', 'Mengimport…') : t('Replace my vault', 'Gantikan koleksi saya')}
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
              {t(
                'This browser has not marked storage as persistent, so it may clear the vault under storage pressure.',
                'Pelayar ini belum menandakan storan sebagai kekal, jadi ia mungkin mengosongkan data apabila storan penuh.',
              )}
            </p>
            <button
              type="button"
              onClick={() => void requestPersistence()}
              className="tap-target inline-flex items-center justify-center gap-2 rounded-xl border border-line px-3.5 text-sm font-semibold text-fg transition-colors hover:border-accent"
            >
              <ShieldCheck aria-hidden="true" size={17} />
              {t('Protect storage', 'Lindungi storan')}
            </button>
          </div>
        )}
        {persisted === true && (
          <p className="flex items-center gap-2 text-xs text-muted">
            <ShieldCheck aria-hidden="true" size={15} className="text-accent" />
            {t('Storage is persistent on this browser.', 'Storan kekal aktif pada pelayar ini.')}
          </p>
        )}
      </div>
    </details>
  );
}

export default BackupPanel;

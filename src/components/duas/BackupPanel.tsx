import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ClipboardCopy,
  ClipboardPaste,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Link2,
  RefreshCw,
  ShieldCheck,
  Unlink,
  Upload,
} from 'lucide-react';
import { db } from '../../db/dexieDb';
import {
  BackupValidationError,
  exportBackupFile,
  exportBackupText,
  importBackupText,
  parseBackup,
} from '../../db/backup';
import { useT } from '../../lib/i18n';
import { isKirimServiceConfigured } from '../../lib/kirimConfig';
import {
  connectWithSyncCode,
  disconnectVaultSync,
  enableNewVaultSync,
  getVaultSyncState,
  isValidSyncCode,
  subscribeVaultSyncState,
  syncVaultNow,
  VaultSyncError,
  type VaultSyncState,
} from '../../lib/vaultSync';

interface PendingImport {
  filename: string;
  text: string;
  duas: number;
  salamRequests: number;
  solatSunat: number;
  souvenirs: number;
}

interface BackupPanelProps {
  defaultOpen?: boolean;
}

function formatSyncTime(ts: number | null, lang: 'en' | 'ms'): string {
  if (!ts) return lang === 'ms' ? 'Belum disegerakkan' : 'Not synced yet';
  try {
    return new Intl.DateTimeFormat(lang === 'ms' ? 'ms-MY' : 'en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleTimeString();
  }
}

export function BackupPanel({ defaultOpen = false }: BackupPanelProps) {
  const { lang, t } = useT();
  const duas = useLiveQuery(() => db.duas.orderBy('sortOrder').toArray(), []);
  const salamRequests = useLiveQuery(() => db.salamRequests.orderBy('createdAt').toArray(), []);
  const solatCount = useLiveQuery(() => db.solatSunat.count(), []) ?? 0;
  const souvenirCount = useLiveQuery(() => db.souvenirs.count(), []) ?? 0;
  const duaCount = duas?.length ?? 0;
  const salamCount = salamRequests?.length ?? 0;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(defaultOpen);
  const autoOpenedRef = useRef(defaultOpen);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const [busy, setBusy] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [pasteBoxOpen, setPasteBoxOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');

  // Cloud sync state
  const [syncState, setSyncState] = useState<VaultSyncState>(() => getVaultSyncState());
  const [codeInput, setCodeInput] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const [disconnectArmed, setDisconnectArmed] = useState(false);

  const syncServiceReady = isKirimServiceConfigured();

  useEffect(() => subscribeVaultSyncState(setSyncState), []);

  useEffect(() => {
    if (defaultOpen && !autoOpenedRef.current) {
      autoOpenedRef.current = true;
      setExpanded(true);
    }
  }, [defaultOpen]);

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

  const translateSyncError = (error: unknown): string => {
    if (error instanceof VaultSyncError) {
      switch (error.code) {
        case 'ENDPOINT_NOT_DEPLOYED':
          return t(
            'Cloud sync is not deployed on your Cloudflare Worker yet. Update your Worker with the latest relay/worker.js — or use Copy/Paste backup below to transfer immediately.',
            'Segerak awan belum diaktifkan pada Cloudflare Worker anda. Kemas kini Worker dengan relay/worker.js terkini — atau guna Salin/Tampal sandaran di bawah untuk pindah serta-merta.',
          );
        case 'INVALID_CODE':
          return t(
            'Please enter a valid Sync Code (at least 12 letters or numbers).',
            'Sila masukkan Kod Segerak yang sah (sekurang-kurangnya 12 huruf atau nombor).',
          );
        case 'OFFLINE':
          return t(
            'You are offline. Connect to the internet to sync, or use offline backup below.',
            'Anda di luar talian. Sambung ke internet untuk segerak, atau guna sandaran luar talian di bawah.',
          );
        case 'DECRYPT_FAILED':
        case 'UNAUTHORIZED':
          return t(
            'That Sync Code did not match. Double-check the code and try again.',
            'Kod Segerak tidak sepadan. Semak semula kod dan cuba lagi.',
          );
        default:
          return error.message;
      }
    }
    return t('Sync failed. Please try again.', 'Penyegerakan gagal. Sila cuba lagi.');
  };

  const handleEnableSync = async () => {
    if (syncBusy) return;
    setSyncBusy(true);
    setSyncNotice(null);
    try {
      const { formattedCode } = await enableNewVaultSync();
      setSyncNotice({
        kind: 'ok',
        text: t(
          `Sync enabled! Copy code ${formattedCode} and paste it in your Home Screen app (or another device) to keep both in sync.`,
          `Segerak diaktifkan! Salin kod ${formattedCode} dan tampal dalam aplikasi Skrin Utama (atau peranti lain) untuk menyegerakkan kedua-duanya.`,
        ),
      });
    } catch (error) {
      setSyncNotice({ kind: 'error', text: translateSyncError(error) });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleConnectCode = async () => {
    if (syncBusy) return;
    if (!isValidSyncCode(codeInput)) {
      setSyncNotice({
        kind: 'error',
        text: t(
          'Please paste a valid Sync Code (at least 12 letters/numbers).',
          'Sila tampal Kod Segerak yang sah (sekurang-kurangnya 12 huruf/nombor).',
        ),
      });
      return;
    }
    setSyncBusy(true);
    setSyncNotice(null);
    try {
      const result = await connectWithSyncCode(codeInput);
      setCodeInput('');
      const countText = result.counts
        ? t(
            ` (${result.counts.duas} duas, ${result.counts.salamRequests} salam)`,
            ` (${result.counts.duas} doa, ${result.counts.salamRequests} salam)`,
          )
        : '';
      setSyncNotice({
        kind: 'ok',
        text:
          result.status === 'pushed'
            ? t(
                `Connected and uploaded this device’s vault${countText}.`,
                `Berjaya disambung dan memuat naik koleksi peranti ini${countText}.`,
              )
            : t(
                `Connected & synced${countText}! Safari and your Home Screen app will now stay in sync automatically.`,
                `Berjaya disambung & disegerakkan${countText}! Safari dan aplikasi Skrin Utama kini akan kekal segerak secara automatik.`,
              ),
      });
    } catch (error) {
      setSyncNotice({ kind: 'error', text: translateSyncError(error) });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncNow = async () => {
    if (syncBusy) return;
    setSyncBusy(true);
    setSyncNotice(null);
    try {
      const res = await syncVaultNow({ silent: false });
      setSyncNotice({
        kind: 'ok',
        text:
          res.status === 'up_to_date'
            ? t('Already up to date.', 'Sudah terkini.')
            : res.status === 'pushed'
              ? t('Uploaded your latest changes.', 'Perubahan terkini berjaya dimuat naik.')
              : t('Synced your latest duas and notes.', 'Doa dan nota terkini berjaya disegerakkan.'),
      });
    } catch (error) {
      setSyncNotice({ kind: 'error', text: translateSyncError(error) });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleCopySyncCode = async () => {
    if (!syncState.formattedCode) return;
    try {
      await navigator.clipboard.writeText(syncState.formattedCode);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 2200);
    } catch {
      setSyncNotice({
        kind: 'error',
        text: t('Select and copy the code above manually.', 'Pilih dan salin kod di atas secara manual.'),
      });
    }
  };

  const handleDisconnect = async () => {
    if (!disconnectArmed) {
      setDisconnectArmed(true);
      window.setTimeout(() => setDisconnectArmed(false), 4000);
      return;
    }
    setDisconnectArmed(false);
    await disconnectVaultSync();
    setSyncNotice({
      kind: 'ok',
      text: t(
        'Sync disconnected on this device. All your local duas remain safely stored here.',
        'Segerak diputuskan pada peranti ini. Semua doa tempatan anda kekal disimpan dengan selamat.',
      ),
    });
  };

  /* ------------------------------------------------------------------ */
  /* Offline backup: file + clipboard copy/paste                         */
  /* ------------------------------------------------------------------ */

  const stageImportText = (text: string, label: string) => {
    setMessage(null);
    setPending(null);
    try {
      const parsed = parseBackup(text);
      setPending({
        filename: label,
        text,
        duas: parsed.duas.length,
        salamRequests: parsed.salamRequests.length,
        solatSunat: parsed.solatSunat?.length ?? 0,
        souvenirs: parsed.souvenirs?.length ?? 0,
      });
      setPasteBoxOpen(false);
      setPasteText('');
    } catch (error) {
      if (error instanceof BackupValidationError) {
        setMessage({ kind: 'error', text: error.message });
      } else {
        console.error('[backup] parse failed:', error);
        setMessage({
          kind: 'error',
          text: t('Could not read that backup.', 'Tidak dapat membaca sandaran tersebut.'),
        });
      }
    }
  };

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

  const handleCopyBackup = async () => {
    setMessage(null);
    try {
      const { text } = await exportBackupText();
      await navigator.clipboard.writeText(text);
      setMessage({
        kind: 'ok',
        text: t(
          `Copied full backup (${duaCount} duas, ${salamCount} salam). Now open your Home Screen app → My Duas → Sync & backup → Paste backup.`,
          `Sandaran penuh disalin (${duaCount} doa, ${salamCount} salam). Sekarang buka aplikasi Skrin Utama → Doa Saya → Segerak & sandaran → Tampal sandaran.`,
        ),
      });
    } catch {
      setMessage({
        kind: 'error',
        text: t(
          'Could not copy to clipboard on this browser. Use Export JSON file instead.',
          'Tidak dapat menyalin ke papan keratan. Sila guna Eksport fail JSON.',
        ),
      });
    }
  };

  const handlePasteBackupClick = async () => {
    setMessage(null);
    if (navigator.clipboard?.readText) {
      try {
        const clip = await navigator.clipboard.readText();
        if (clip && clip.trim().startsWith('{')) {
          stageImportText(clip, t('Clipboard backup', 'Sandaran papan keratan'));
          return;
        }
      } catch {
        // iOS Safari / standalone PWA often requires manual paste in a textarea — show it below.
      }
    }
    setPasteBoxOpen((v) => !v);
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      stageImportText(text, file.name);
    } catch (error) {
      console.error('[backup] read failed:', error);
      setMessage({
        kind: 'error',
        text: t('Could not read that file.', 'Tidak dapat membaca fail tersebut.'),
      });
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
    <details
      open={expanded}
      onToggle={(e) => setExpanded(e.currentTarget.open)}
      className="group rounded-2xl border border-line bg-surface"
    >
      <summary className="tap-target flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold">{t('Sync & backup', 'Segerak & sandaran')}</h2>
            {syncState.connected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent">
                <Cloud aria-hidden="true" size={11} />
                {syncState.syncing
                  ? t('Syncing…', 'Menyegerak…')
                  : t('Auto-sync on', 'Auto-segerak aktif')}
              </span>
            )}
          </div>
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

      <div className="space-y-5 border-t border-line px-4 py-4">
        {/* 1. Private Auto-Sync (Safari <-> Home Screen & multiple devices) */}
        {syncServiceReady && (
          <section className="space-y-3 rounded-2xl border border-line bg-bg p-3.5">
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                {syncState.connected ? (
                  <Cloud aria-hidden="true" size={17} />
                ) : (
                  <CloudOff aria-hidden="true" size={17} />
                )}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-fg">
                  {t('Auto-Sync (Safari ↔ Home Screen)', 'Auto-Segerak (Safari ↔ Skrin Utama)')}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  {t(
                    'iPhone keeps Safari and Home Screen apps in separate storage. Link both with one private Sync Code (end-to-end encrypted — no account needed) to stay synced automatically.',
                    'iPhone mengasingkan storan Safari dan aplikasi Skrin Utama. Sambungkan kedua-duanya dengan satu Kod Segerak peribadi (disulitkan hujung-ke-hujung — tanpa akaun) supaya kekal segerak automatik.',
                  )}
                </p>
              </div>
            </div>

            {syncState.connected && syncState.formattedCode ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-line bg-surface p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                      {t('Your private Sync Code', 'Kod Segerak peribadi anda')}
                    </span>
                    <span className="text-[11px] text-muted">
                      {t('Last synced:', 'Segerak terakhir:')}{' '}
                      {formatSyncTime(syncState.lastSyncedAt, lang)}
                    </span>
                  </div>
                  <p className="mt-1.5 select-all break-all font-mono text-sm font-bold tracking-wider text-fg">
                    {syncState.formattedCode}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">
                    {t(
                      'Paste this code in your Home Screen app (or Safari / another device) to sync all duas, salam, solat sunat, souvenirs, and your Kirim Doa link.',
                      'Tampal kod ini dalam aplikasi Skrin Utama (atau Safari / peranti lain) untuk menyegerakkan semua doa, salam, solat sunat, oleh-oleh, dan pautan Kirim Doa anda.',
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopySyncCode()}
                    className="tap-target inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent px-3.5 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
                  >
                    {codeCopied ? (
                      <>
                        <Check aria-hidden="true" size={16} />
                        {t('Copied!', 'Disalin!')}
                      </>
                    ) : (
                      <>
                        <Copy aria-hidden="true" size={16} />
                        {t('Copy Sync Code', 'Salin Kod Segerak')}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSyncNow()}
                    disabled={syncBusy || syncState.syncing}
                    className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg transition-colors hover:border-accent disabled:opacity-50"
                  >
                    <RefreshCw
                      aria-hidden="true"
                      size={15}
                      className={syncBusy || syncState.syncing ? 'animate-spin' : ''}
                    />
                    {t('Sync now', 'Segerak')}
                  </button>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleDisconnect()}
                    className={[
                      'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                      disconnectArmed
                        ? 'bg-danger text-white'
                        : 'text-muted hover:text-fg',
                    ].join(' ')}
                  >
                    <Unlink aria-hidden="true" size={13} />
                    {disconnectArmed
                      ? t('Tap again to disconnect', 'Ketik lagi untuk putuskan')
                      : t('Disconnect sync on this device', 'Putuskan segerak peranti ini')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => void handleEnableSync()}
                  disabled={syncBusy}
                  className="tap-target inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <Cloud aria-hidden="true" size={17} />
                  {syncBusy
                    ? t('Setting up sync…', 'Menyediakan segerak…')
                    : t('Enable Sync on this device', 'Aktifkan Segerak pada peranti ini')}
                </button>

                <div className="space-y-2 border-t border-line pt-3">
                  <label htmlFor="vault-sync-code-input" className="block text-xs font-semibold text-muted">
                    {t(
                      'Already enabled in Safari? Paste your Sync Code here:',
                      'Sudah aktifkan di Safari? Tampal Kod Segerak anda di sini:',
                    )}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="vault-sync-code-input"
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                      placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
                      autoComplete="off"
                      spellCheck={false}
                      className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 font-mono text-xs text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleConnectCode()}
                      disabled={syncBusy || !codeInput.trim()}
                      className="tap-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-accent bg-accent-soft px-3.5 text-sm font-bold text-accent transition-opacity hover:opacity-90 disabled:opacity-45"
                    >
                      <Link2 aria-hidden="true" size={16} />
                      {t('Connect', 'Sambung')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {syncNotice && (
              <p
                role={syncNotice.kind === 'error' ? 'alert' : 'status'}
                className={[
                  'rounded-xl border px-3 py-2 text-xs leading-relaxed',
                  syncNotice.kind === 'error'
                    ? 'border-danger/40 text-danger'
                    : 'border-accent/40 text-fg',
                ].join(' ')}
              >
                {syncNotice.text}
              </p>
            )}
          </section>
        )}

        {/* 2. Instant Offline Transfer (Clipboard Copy/Paste + JSON File) */}
        <section className="space-y-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('Instant offline transfer & JSON backup', 'Pindahan luar talian & sandaran JSON')}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {t(
                'Transfer directly between Safari and Home Screen with zero server: tap Copy backup in Safari, then Paste backup in your Home Screen app — or export/import a JSON file.',
                'Pindah terus antara Safari dan Skrin Utama tanpa pelayan: ketik Salin sandaran di Safari, kemudian Tampal sandaran di aplikasi Skrin Utama — atau eksport/import fail JSON.',
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleCopyBackup()}
              className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-bg px-3 text-xs font-semibold text-fg transition-colors hover:border-accent sm:text-sm"
            >
              <ClipboardCopy aria-hidden="true" size={16} />
              {t('Copy backup', 'Salin sandaran')}
            </button>
            <button
              type="button"
              onClick={() => void handlePasteBackupClick()}
              className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-bg px-3 text-xs font-semibold text-fg transition-colors hover:border-accent sm:text-sm"
            >
              <ClipboardPaste aria-hidden="true" size={16} />
              {t('Paste backup', 'Tampal sandaran')}
            </button>
            <button
              type="button"
              onClick={() => void handleExport()}
              className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-bold text-accent-fg transition-opacity hover:opacity-90 sm:text-sm"
            >
              <Download aria-hidden="true" size={16} />
              {t('Export JSON', 'Eksport JSON')}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-bg px-3 text-xs font-semibold text-fg transition-colors hover:border-accent sm:text-sm"
            >
              <Upload aria-hidden="true" size={16} />
              {t('Import JSON', 'Import JSON')}
            </button>
          </div>

          <input
            ref={fileInputRef}
            id="backup-file-input"
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => void handleFile(e)}
          />

          {pasteBoxOpen && (
            <div className="space-y-2 rounded-xl border border-line bg-bg p-3">
              <label htmlFor="backup-paste-textarea" className="block text-xs font-semibold text-muted">
                {t(
                  'Paste the copied backup text below:',
                  'Tampal teks sandaran yang disalin di bawah:',
                )}
              </label>
              <textarea
                id="backup-paste-textarea"
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder='{"format": "umrah-companion-backup", ...}'
                className="w-full rounded-xl border border-line bg-surface p-2.5 font-mono text-xs text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasteBoxOpen(false);
                    setPasteText('');
                  }}
                  className="tap-target flex-1 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-muted hover:text-fg"
                >
                  {t('Cancel', 'Batal')}
                </button>
                <button
                  type="button"
                  disabled={!pasteText.trim()}
                  onClick={() =>
                    stageImportText(pasteText, t('Pasted backup', 'Sandaran ditampal'))
                  }
                  className="tap-target flex-1 rounded-xl bg-accent px-3 text-xs font-bold text-accent-fg disabled:opacity-45"
                >
                  {t('Review backup', 'Semak sandaran')}
                </button>
              </div>
            </div>
          )}

          {pending && (
            <div className="space-y-3 rounded-xl border border-accent/50 bg-accent-soft px-4 py-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-accent" />
                <div className="min-w-0 text-sm leading-relaxed">
                  <p className="break-all font-bold">{pending.filename}</p>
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
        </section>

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

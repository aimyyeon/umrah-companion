import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  LockKeyhole,
  RefreshCw,
  Send,
  Share2,
  Unlock,
} from 'lucide-react';
import {
  buildShareableKirimUrl,
  decryptKirimToken,
  getOrCreateKirimKeypair,
  importDecryptedKirim,
  loadKirimConfig,
  saveKirimConfig,
  syncKirimInboxFromRelay,
  type KirimConfig,
} from '../../lib/kirimCrypto';
import { useT } from '../../lib/i18n';

export function KirimDoaPanel({
  onImported,
}: {
  onImported?: (senderName: string) => void;
}) {
  const { lang, t } = useT();
  const [publicKey, setPublicKey] = useState<string>('');
  const [config, setConfig] = useState<KirimConfig | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  const [pasteInput, setPasteInput] = useState('');
  const [decrypting, setDecrypting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([getOrCreateKirimKeypair(), loadKirimConfig()])
      .then(([kp, cfg]) => {
        if (!active) return;
        setPublicKey(kp.publicKeyRawB64);
        setConfig(cfg);
      })
      .catch((err) => {
        console.error('[kirim] init failed:', err);
        if (active) {
          setFeedback({
            kind: 'error',
            text: t(
              'Kirim Doa encryption requires HTTPS or localhost.',
              'Penyulitan Kirim Doa memerlukan sambungan HTTPS atau localhost.',
            ),
          });
        }
      });
    return () => {
      active = false;
    };
  }, [t]);

  const updateConfig = (patch: Partial<KirimConfig>) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      void saveKirimConfig(next);
      return next;
    });
  };

  const shareUrl =
    publicKey && config ? buildShareableKirimUrl(publicKey, config, lang) : '';

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl) return;
    const shareText = t(
      'Assalamualaikum! If you have any dua or salam you would like me to recite in Makkah & Madinah, please submit it privately here (nobody else can read your dua):',
      'Assalamualaikum! Jika ada kiriman doa atau salam untuk saya bacakan di Makkah & Madinah, boleh isi secara peribadi di pautan ini (tiada orang lain dapat membacanya):',
    );
    if (navigator.share) {
      try {
        await navigator.share({
          title: t('Kirim Doa & Salam', 'Kirim Doa & Salam'),
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // User dismissed share sheet
        return;
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDecryptPaste = async (e: FormEvent) => {
    e.preventDefault();
    if (!pasteInput.trim() || decrypting) return;
    setDecrypting(true);
    setFeedback(null);
    try {
      const payload = await decryptKirimToken(pasteInput);
      const outcome = await importDecryptedKirim(payload);
      setPasteInput('');
      if (outcome.alreadyImported && !outcome.addedDua && !outcome.addedSalam) {
        setFeedback({
          kind: 'ok',
          text: t(
            `Already imported the dua from ${outcome.senderName}.`,
            `Kiriman doa daripada ${outcome.senderName} telah pun diimport sebelum ini.`,
          ),
        });
      } else {
        const parts: string[] = [];
        if (outcome.addedDua) parts.push(t('My Duas', 'Doa Saya'));
        if (outcome.addedSalam) parts.push(t('Salam list', 'senarai Salam'));
        setFeedback({
          kind: 'ok',
          text: t(
            `Unlocked private request from ${outcome.senderName} — added to ${parts.join(' & ')}.`,
            `Kiriman peribadi daripada ${outcome.senderName} berjaya dibuka — ditambah ke ${parts.join(' & ')}.`,
          ),
        });
        onImported?.(outcome.senderName);
      }
    } catch (err) {
      console.error('[kirim] decrypt failed:', err);
      setFeedback({
        kind: 'error',
        text: t(
          'Could not unlock that code. Make sure it was created using THIS device’s Kirim Doa link.',
          'Gagal membuka kod tersebut. Pastikan ia dihantar menggunakan pautan Kirim Doa daripada peranti INI.',
        ),
      });
    } finally {
      setDecrypting(false);
    }
  };

  const handleSyncRelay = async () => {
    if (!config || !config.relayUrl.trim() || syncing) return;
    setSyncing(true);
    setFeedback(null);
    try {
      const res = await syncKirimInboxFromRelay(config);
      if (res.importedCount > 0) {
        setFeedback({
          kind: 'ok',
          text: t(
            `Synced ${res.importedCount} new private ${res.importedCount === 1 ? 'dua' : 'duas'} into your vault!`,
            `Berjaya menyegerakkan ${res.importedCount} kiriman doa peribadi baharu ke koleksi anda!`,
          ),
        });
      } else {
        setFeedback({
          kind: 'ok',
          text: t('No new Kirim Doa submissions in your inbox yet.', 'Tiada kiriman doa baharu di peti masuk buat masa ini.'),
        });
      }
    } catch (err) {
      console.error('[kirim] relay sync failed:', err);
      setFeedback({
        kind: 'error',
        text: t(
          'Could not reach your inbox relay. Check your internet connection and Relay URL.',
          'Gagal menghubungi peti masuk relay. Semak sambungan internet dan URL Relay anda.',
        ),
      });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Shareable Kirim Doa Portal Card */}
      <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <LockKeyhole aria-hidden="true" size={20} />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold">
              {t('Private Kirim Doa Portal', 'Portal Kirim Doa Peribadi')}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              {t(
                'Share this link with friends & family. Anyone opening it ONLY sees a clean form — nobody can read other people’s duas, and only YOUR device can unlock them.',
                'Kongsi pautan ini dengan keluarga & rakan. Sesiapa yang membukanya HANYA melihat borang kosong — tiada siapa dapat membaca doa orang lain, dan hanya peranti ANDA dapat membukanya.',
              )}
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="kirim-pilgrim-name" className="mb-1 block text-xs font-semibold text-muted">
            {t('Your display name on the form (optional)', 'Nama paparan anda pada borang (pilihan)')}
          </label>
          <input
            id="kirim-pilgrim-name"
            type="text"
            value={config?.pilgrimName ?? ''}
            onChange={(e) => updateConfig({ pilgrimName: e.target.value })}
            placeholder={t('e.g. Aimi', 'cth. Aimi')}
            className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            disabled={!shareUrl}
            className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Share2 aria-hidden="true" size={18} />
            {t('Share Kirim Doa link', 'Kongsi pautan Kirim Doa')}
          </button>
          <button
            type="button"
            onClick={() => void handleCopyShareLink()}
            disabled={!shareUrl}
            className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-bg px-4 text-sm font-bold text-fg transition-colors hover:border-accent disabled:opacity-40"
          >
            {copiedLink ? (
              <>
                <Check aria-hidden="true" size={18} className="text-accent" />
                {t('Link copied!', 'Pautan disalin!')}
              </>
            ) : (
              <>
                <Copy aria-hidden="true" size={18} />
                {t('Copy link', 'Salin pautan')}
              </>
            )}
          </button>
        </div>

        {shareUrl && (
          <p className="truncate rounded-xl border border-line bg-bg px-3 py-2 font-mono text-[11px] text-muted">
            {shareUrl}
          </p>
        )}
      </section>

      {/* 2. Receive / Decrypt Private Submission */}
      <form
        onSubmit={(e) => void handleDecryptPaste(e)}
        className="space-y-2.5 rounded-2xl border border-line bg-surface p-4"
      >
        <div className="flex items-center gap-2">
          <Unlock aria-hidden="true" size={17} className="text-accent" />
          <h3 className="text-sm font-bold">
            {t('Unlock a received Kirim Doa', 'Buka Kirim Doa yang diterima')}
          </h3>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          {t(
            'When a friend sends back their locked link, tapping it adds their dua automatically — or paste their link / KD1 code below.',
            'Apabila rakan menghantar semula pautan berkunci, mengetiknya akan terus menambah doa mereka — atau tampal pautan / kod KD1 di bawah.',
          )}
        </p>
        <textarea
          rows={3}
          value={pasteInput}
          onChange={(e) => setPasteInput(e.target.value)}
          placeholder={t(
            'Paste encrypted link or KD1... code here',
            'Tampal pautan berkunci atau kod KD1... di sini',
          )}
          aria-label={t('Encrypted Kirim Doa code', 'Kod Kirim Doa berkunci')}
          className="w-full resize-y rounded-xl border border-line bg-bg px-3.5 py-2.5 font-mono text-xs text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={!pasteInput.trim() || decrypting}
          className="tap-target flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          <Send aria-hidden="true" size={17} />
          {decrypting
            ? t('Unlocking…', 'Membuka kunci…')
            : t('Unlock & add to My Duas', 'Buka kunci & tambah ke Doa Saya')}
        </button>
      </form>

      {feedback && (
        <p
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={[
            'rounded-2xl border px-4 py-3 text-sm leading-relaxed',
            feedback.kind === 'error'
              ? 'border-danger/40 bg-danger/10 text-danger'
              : 'border-accent/50 bg-accent-soft/50 text-fg',
          ].join(' ')}
        >
          {feedback.text}
        </p>
      )}

      {/* 3. Optional Zero-Knowledge Auto-Inbox (Cloudflare Worker Relay) */}
      <details className="group rounded-2xl border border-line bg-surface">
        <summary className="tap-target flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0">
            <h3 className="text-sm font-bold">
              {t('Auto-Sync Inbox (Optional)', 'Peti Masuk Auto-Segerak (Pilihan)')}
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              {config?.relayUrl.trim()
                ? t('Relay connected — tap Sync Inbox to pull new encrypted duas.', 'Relay disambung — ketik Segerak untuk menarik doa baharu.')
                : t('Optional free Cloudflare Worker so friends just tap Submit without WhatsApp.', 'Cloudflare Worker percuma (pilihan) supaya rakan hanya ketik Hantar tanpa WhatsApp.')}
            </p>
          </div>
          <ChevronDown
            aria-hidden="true"
            size={20}
            className="shrink-0 text-muted transition-transform group-open:rotate-180"
          />
        </summary>

        <div className="space-y-3 border-t border-line px-4 py-4">
          <p className="text-xs leading-relaxed text-muted">
            {t(
              'Deploy the included free relay/worker.js on Cloudflare Workers, paste its URL below, and share your updated link. Submissions remain 100% end-to-end encrypted — even the relay cannot read them.',
              'Pasang fail percuma relay/worker.js di Cloudflare Workers, tampal URL-nya di bawah dan kongsi pautan baharu anda. Kiriman kekal disulitkan hujung-ke-hujung — pelayan sendiri tidak dapat membacanya.',
            )}
          </p>

          <div>
            <label htmlFor="kirim-relay-url" className="mb-1 block text-xs font-semibold text-muted">
              {t('Relay Worker URL', 'URL Worker Relay')}
            </label>
            <input
              id="kirim-relay-url"
              type="url"
              value={config?.relayUrl ?? ''}
              onChange={(e) => updateConfig({ relayUrl: e.target.value })}
              placeholder="https://kirim-doa.your-name.workers.dev"
              className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
            />
          </div>

          {config && (
            <div className="rounded-xl border border-line bg-bg p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-muted">
                  {t('Secret Read Token (keep private!)', 'Token Bacaan Rahsia (simpan rahsia!)')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(config.readToken);
                    setCopiedToken(true);
                    window.setTimeout(() => setCopiedToken(false), 2000);
                  }}
                  className="font-bold text-accent underline underline-offset-2"
                >
                  {copiedToken ? t('Copied', 'Disalin') : t('Copy', 'Salin')}
                </button>
              </div>
              <p className="mt-1 truncate font-mono text-[11px] text-fg">{config.readToken}</p>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleSyncRelay()}
            disabled={!config?.relayUrl.trim() || syncing}
            className="tap-target flex w-full items-center justify-center gap-2 rounded-xl border border-accent bg-accent-soft/50 px-4 text-sm font-bold text-fg transition-colors hover:bg-accent hover:text-accent-fg disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RefreshCw aria-hidden="true" size={17} className={syncing ? 'animate-spin' : ''} />
            {syncing ? t('Checking inbox…', 'Menyemak peti masuk…') : t('Sync inbox now', 'Segerak peti masuk sekarang')}
          </button>
        </div>
      </details>

      <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-xs leading-relaxed text-muted">
        {t(
          'Tip: export a JSON backup in the Duas tab before travelling — your private decryption key is backed up with your vault so you never lose access.',
          'Tip: eksport sandaran JSON di tab Doa sebelum berangkat — kunci penyulitan peribadi anda turut disandarkan bersama koleksi doa.',
        )}
      </p>
    </div>
  );
}

export default KirimDoaPanel;

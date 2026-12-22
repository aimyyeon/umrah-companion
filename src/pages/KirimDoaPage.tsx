import { useMemo, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Check,
  Copy,
  Heart,
  LockKeyhole,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  buildEncryptedReturnUrl,
  encryptKirimPayload,
  parseKirimInviteFromHash,
  postEncryptedToRelay,
} from '../lib/kirimCrypto';
import { uid } from '../lib/id';

type Lang = 'ms' | 'en';

/**
 * Standalone, isolated friend-facing Kirim Doa & Salam submission page (`/kirim`).
 *
 * Friends opening this link NEVER see the pilgrim's personal duas, ritual state,
 * or any other friend's submission. Every submission is end-to-end encrypted in
 * the browser using the pilgrim's public key before leaving the device.
 */
export default function KirimDoaPage() {
  const location = useLocation();
  const invite = useMemo(() => parseKirimInviteFromHash(location.hash), [location.hash]);

  const [lang, setLang] = useState<Lang>(() => invite?.lang ?? 'ms');
  const [senderName, setSenderName] = useState('');
  const [duaText, setDuaText] = useState('');
  const [includeSalam, setIncludeSalam] = useState(false);
  const [salamNote, setSalamNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    mode: 'relay' | 'direct';
    senderName: string;
    token: string;
    returnUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const isMs = lang === 'ms';
  const t = (en: string, ms: string) => (isMs ? ms : en);
  const pilgrimLabel =
    invite?.pilgrimName || t('your friend', 'sahabat anda');
  const hasRelay = Boolean(invite?.relayUrl && invite?.inboxId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!invite || submitting) return;

    const cleanName = senderName.trim();
    const cleanDua = duaText.trim();
    if (!cleanName) {
      setError(t('Please enter your name.', 'Sila masukkan nama anda.'));
      return;
    }
    if (!cleanDua && !includeSalam) {
      setError(
        t(
          'Please write a dua request or tick Kirim Salam.',
          'Sila tulis kiriman doa atau tandakan Kirim Salam.',
        ),
      );
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const token = await encryptKirimPayload(
        {
          v: 1,
          id: uid(),
          senderName: cleanName,
          duaText: cleanDua,
          includeSalam,
          salamNote: salamNote.trim() || undefined,
          submittedAt: Date.now(),
        },
        invite.publicKeyRawB64,
      );

      const returnUrl = buildEncryptedReturnUrl(token);

      if (hasRelay) {
        try {
          await postEncryptedToRelay(invite.relayUrl, invite.inboxId, token);
          setResult({ mode: 'relay', senderName: cleanName, token, returnUrl });
          return;
        } catch (relayErr) {
          console.warn('[kirim] relay unavailable, falling back to direct encrypted link:', relayErr);
          // Graceful fallback so friend never loses their encrypted dua
        }
      }

      setResult({ mode: 'direct', senderName: cleanName, token, returnUrl });
    } catch (err) {
      console.error('[kirim] encryption failed:', err);
      setError(
        t(
          'Could not encrypt your dua. Please check that the full link was opened cleanly.',
          'Gagal menyulitkan doa anda. Sila pastikan pautan penuh dibuka dengan betul.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReturnLink = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.returnUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleReset = () => {
    setSenderName('');
    setDuaText('');
    setIncludeSalam(false);
    setSalamNote('');
    setError(null);
    setResult(null);
    setCopied(false);
  };

  const whatsappShareUrl = result
    ? `https://wa.me/?text=${encodeURIComponent(
        isMs
          ? `Assalamualaikum ${invite?.pilgrimName || ''}, ini kiriman doa peribadi (disulitkan — hanya telefon anda boleh membacanya) daripada ${result.senderName}:\n${result.returnUrl}`.trim()
          : `Assalamualaikum ${invite?.pilgrimName || ''}, here is my private encrypted dua request (only your phone can unlock it) from ${result.senderName}:\n${result.returnUrl}`.trim(),
      )}`
    : '';

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <header className="safe-top border-b border-line bg-bg/95">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"
            >
              <Heart size={18} />
            </span>
            <div>
              <p className="text-sm font-bold leading-tight">
                {t('Kirim Doa & Salam', 'Kirim Doa & Salam')}
              </p>
              <p className="text-[11px] text-muted">
                {t('Private · End-to-end encrypted', 'Peribadi · Disulitkan hujung-ke-hujung')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'ms' ? 'en' : 'ms'))}
            aria-label={isMs ? 'Switch to English' : 'Tukar ke Bahasa Melayu'}
            className="tap-target rounded-xl border border-line bg-surface px-3 text-xs font-extrabold text-fg hover:border-accent"
          >
            {isMs ? 'EN' : 'BM'}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg px-4 py-6 pb-12">
        {!invite ? (
          <section className="rounded-2xl border border-line bg-surface p-5 text-center">
            <LockKeyhole aria-hidden="true" size={28} className="mx-auto text-accent" />
            <h1 className="mt-3 text-lg font-bold">
              {t('Invalid or incomplete Kirim Doa link', 'Pautan Kirim Doa tidak lengkap')}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              {t(
                'Ask your friend to share their full private Kirim Doa link from My Duas → Kirim Doa.',
                'Minta sahabat anda kongsikan pautan penuh Kirim Doa daripada Doa Saya → Kirim Doa.',
              )}
            </p>
          </section>
        ) : result ? (
          <section className="space-y-4 rounded-2xl border border-accent/50 bg-surface p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-fg">
                <ShieldCheck aria-hidden="true" size={22} />
              </span>
              <div>
                <h1 className="text-lg font-bold">
                  {result.mode === 'relay'
                    ? t('Delivered privately!', 'Berjaya dihantar secara peribadi!')
                    : t('Locked & encrypted!', 'Dikunci & disulitkan!')}
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {result.mode === 'relay'
                    ? t(
                        `Jazakallahu khayran, ${result.senderName}. Your dua was encrypted in your browser and delivered privately to ${pilgrimLabel}. No one else can read it.`,
                        `Jazakallahu khayran, ${result.senderName}. Doa anda telah disulitkan dan dihantar secara peribadi kepada ${pilgrimLabel}. Tiada orang lain dapat membacanya.`,
                      )
                    : t(
                        `Jazakallahu khayran, ${result.senderName}. Your dua is locked with ${pilgrimLabel}'s private key — nobody else (not even in a chat) can read it. Tap below to send the locked link to ${pilgrimLabel}.`,
                        `Jazakallahu khayran, ${result.senderName}. Doa anda telah dikunci dengan kunci peribadi ${pilgrimLabel} — tiada sesiapa pun dapat membacanya. Ketik di bawah untuk hantar pautan berkunci ini kepada ${pilgrimLabel}.`,
                      )}
                </p>
              </div>
            </div>

            {result.mode === 'direct' && (
              <div className="space-y-2.5 pt-1">
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap-target flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
                >
                  <Send aria-hidden="true" size={18} />
                  {t('Send locked dua via WhatsApp', 'Hantar doa berkunci melalui WhatsApp')}
                </a>

                <button
                  type="button"
                  onClick={() => void handleCopyReturnLink()}
                  className="tap-target flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-bg px-4 text-sm font-bold text-fg transition-colors hover:border-accent"
                >
                  {copied ? (
                    <>
                      <Check aria-hidden="true" size={18} className="text-accent" />
                      {t('Encrypted link copied!', 'Pautan berkunci disalin!')}
                    </>
                  ) : (
                    <>
                      <Copy aria-hidden="true" size={18} />
                      {t('Copy encrypted link', 'Salin pautan berkunci')}
                    </>
                  )}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="tap-target w-full rounded-xl border border-dashed border-line px-4 text-xs font-bold text-muted hover:border-accent hover:text-fg"
            >
              {t('Send another dua request', 'Hantar satu lagi kiriman doa')}
            </button>
          </section>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-accent/40 bg-accent-soft/50 p-4">
              <div className="flex items-start gap-3">
                <LockKeyhole aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-accent" />
                <div>
                  <h1 className="text-base font-bold">
                    {t(
                      `Send a private dua request to ${pilgrimLabel}`,
                      `Kirim doa peribadi untuk ${pilgrimLabel}`,
                    )}
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-fg/85">
                    {t(
                      'End-to-end encrypted: no other friend opening this link can see anyone else’s dua. Only the pilgrim’s own device can unlock and read your message.',
                      'Disulitkan hujung-ke-hujung: tiada sesiapa yang membuka pautan ini dapat melihat doa orang lain. Hanya telefon jemaah sahaja yang boleh membuka dan membaca doa anda.',
                    )}
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="space-y-4 rounded-2xl border border-line bg-surface p-4"
            >
              <div>
                <label htmlFor="kirim-sender-name" className="mb-1.5 block text-sm font-semibold">
                  {t('Your name', 'Nama anda')} <span className="text-danger">*</span>
                </label>
                <input
                  id="kirim-sender-name"
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder={t('e.g. Sarah / Mak Teh', 'cth. Sarah / Mak Teh')}
                  autoComplete="name"
                  className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="kirim-dua-text" className="mb-1.5 block text-sm font-semibold">
                  {t('Your dua request', 'Hajat / kiriman doa anda')}
                </label>
                <textarea
                  id="kirim-dua-text"
                  rows={5}
                  value={duaText}
                  onChange={(e) => setDuaText(e.target.value)}
                  placeholder={t(
                    'Write what you would like prayed for in Makkah & Madinah…',
                    'Tulis hajat yang ingin didoakan di Makkah & Madinah…',
                  )}
                  className="w-full resize-y rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
                />
              </div>

              <div className="space-y-2.5 rounded-xl border border-line bg-bg p-3.5">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={includeSalam}
                    onChange={(e) => setIncludeSalam(e.target.checked)}
                    className="mt-1 h-5 w-5 rounded border-line accent-amber-600"
                  />
                  <span className="text-sm leading-snug">
                    <span className="block font-bold">
                      {t('Also convey my Salam (Kirim Salam)', 'Sampaikan juga salam saya (Kirim Salam)')}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {t(
                        'Adds your name to their Rawdah Salam checklist for Rasulullah SAW.',
                        'Menambah nama anda ke senarai semak Kirim Salam di Raudhah untuk Rasulullah SAW.',
                      )}
                    </span>
                  </span>
                </label>

                {includeSalam && (
                  <input
                    type="text"
                    value={salamNote}
                    onChange={(e) => setSalamNote(e.target.value)}
                    placeholder={t(
                      'Optional short salam note',
                      'Nota ringkas kiriman salam (pilihan)',
                    )}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
                  />
                )}
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-danger/40 bg-bg px-3.5 py-2.5 text-sm text-danger">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="tap-target flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <LockKeyhole aria-hidden="true" size={18} />
                {submitting
                  ? t('Encrypting…', 'Menyulitkan…')
                  : hasRelay
                    ? t('Encrypt & Send Privately', 'Sulitkan & Hantar Secara Peribadi')
                    : t('Lock & Prepare Private Dua', 'Kunci & Sediakan Doa Peribadi')}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

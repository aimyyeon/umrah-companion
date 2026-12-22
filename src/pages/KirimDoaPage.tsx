import { useMemo, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, Heart, Languages, Send, ShieldCheck } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { TextSizeButton } from '../components/TextSizeButton';
import { isKirimServiceConfigured } from '../lib/kirimConfig';
import { parseKirimInviteFromLocation, submitFriendDua } from '../lib/kirimInbox';

/**
 * Isolated friend-facing Kirim Doa submission page (`/kirim#box=...`).
 *
 * Friends NEVER see the pilgrim's personal app, navigation, or anyone else's dua.
 * They fill in their name and dua, tap Send, and it appears directly on the
 * pilgrim's own screen (and nowhere else).
 */
export default function KirimDoaPage() {
  const location = useLocation();
  const { settings, setLanguage } = useSettings();

  const invite = useMemo(
    () => parseKirimInviteFromLocation(location.pathname, location.search, location.hash),
    [location.pathname, location.search, location.hash],
  );

  const [overrideLang, setOverrideLang] = useState<'en' | 'ms' | null>(invite?.lang ?? null);
  const lang = overrideLang ?? settings.language;
  const t = (en: string, ms: string) => (lang === 'ms' ? ms : en);

  const [name, setName] = useState('');
  const [dua, setDua] = useState('');
  const [includeSalam, setIncludeSalam] = useState(false);
  const [salamNote, setSalamNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentName, setSentName] = useState<string | null>(null);

  const toggleLang = () => {
    const next = lang === 'ms' ? 'en' : 'ms';
    setOverrideLang(next);
    setLanguage(next);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!invite) return;

    const trimmedName = name.trim();
    const trimmedDua = dua.trim();
    if (!trimmedName || !trimmedDua) {
      setError(
        t(
          'Please enter both your name and your dua request.',
          'Sila masukkan nama anda dan permintaan doa anda.',
        ),
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await submitFriendDua({
        boxId: invite.boxId,
        name: trimmedName,
        dua: trimmedDua,
        includeSalam,
        salamNote: salamNote.trim() || undefined,
      });
      setSentName(trimmedName);
      setName('');
      setDua('');
      setIncludeSalam(false);
      setSalamNote('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'NOT_CONFIGURED') {
        setError(
          t(
            'This Send Dua inbox is not connected yet. Please ask the sender to finish setup.',
            'Peti Kirim Doa ini belum disambungkan lagi. Sila maklumkan kepada pengirim pautan.',
          ),
        );
      } else {
        setError(
          t(
            'Could not send right now. Please check your internet connection and try again.',
            'Tidak dapat menghantar buat masa ini. Sila semak sambungan internet anda dan cuba lagi.',
          ),
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendAnother = () => {
    setSentName(null);
    setError(null);
  };

  const recipientLabel = invite?.pilgrimName;
  const serviceReady = isKirimServiceConfigured();

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-6">
        <div className="mb-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-fg">
            <Heart className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>{t('Send a Dua · Umrah', 'Kirim Doa · Umrah')}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <TextSizeButton showArabic={false} langOverride={lang} />
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-bold text-fg active:bg-surface-2"
            >
              <Languages className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              {lang === 'ms' ? 'English' : 'Bahasa Melayu'}
            </button>
          </div>
        </div>

        {!invite ? (
          <div className="rounded-2xl border border-line bg-surface p-6 text-center shadow-sm">
            <ShieldCheck className="mx-auto mb-3 h-8 w-8 text-muted" aria-hidden="true" />
            <h1 className="text-lg font-bold text-fg">
              {t('Invalid Send Dua link', 'Pautan Kirim Doa tidak sah')}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {t(
                'Please open the personal Send Dua link shared directly with you.',
                'Sila buka pautan peribadi Kirim Doa yang dikongsi terus kepada anda.',
              )}
            </p>
          </div>
        ) : sentName ? (
          <div className="space-y-4 rounded-2xl border border-line bg-surface p-6 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent">
              <Check className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-fg">
              {t('JazakAllahu khayran!', 'JazakAllahu khayran!')}
            </h1>
            <p className="text-sm leading-relaxed text-fg">
              {recipientLabel
                ? t(
                    `Thank you, ${sentName}. Your dua has been sent privately to ${recipientLabel} and will appear on their screen.`,
                    `Terima kasih, ${sentName}. Doa anda telah dihantar secara peribadi kepada ${recipientLabel} dan akan terpapar di skrin mereka.`,
                  )
                : t(
                    `Thank you, ${sentName}. Your dua has been sent privately and will appear on their screen.`,
                    `Terima kasih, ${sentName}. Doa anda telah dihantar secara peribadi dan akan terpapar di skrin mereka.`,
                  )}
            </p>
            <p className="text-xs text-muted">
              {t(
                'No one else opening this link can see your dua.',
                'Tiada sesiapa lain yang membuka pautan ini dapat melihat doa anda.',
              )}
            </p>
            <button
              type="button"
              onClick={handleSendAnother}
              className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 text-sm font-semibold text-fg active:bg-surface"
            >
              {t('Send another dua', 'Hantar doa lagi')}
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-sm"
          >
            <div>
              <h1 className="text-xl font-bold leading-snug text-fg">
                {recipientLabel
                  ? t(`Send a Dua to ${recipientLabel}`, `Kirim Doa untuk ${recipientLabel}`)
                  : t('Send a Dua for Umrah', 'Kirim Doa untuk Umrah')}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {recipientLabel
                  ? t(
                      `Write your name and dua below so ${recipientLabel} can recite it in Makkah & Madinah.`,
                      `Tulis nama dan doa anda di bawah agar ${recipientLabel} dapat membacakannya di Makkah & Madinah.`,
                    )
                  : t(
                      'Write your name and dua below to be recited in Makkah & Madinah.',
                      'Tulis nama dan doa anda di bawah untuk dibacakan di Makkah & Madinah.',
                    )}
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>
                {recipientLabel
                  ? t(
                      `Private — only ${recipientLabel} can read your dua. Nobody else opening this link can see anyone else's dua.`,
                      `Peribadi — hanya ${recipientLabel} dapat membaca doa anda. Tiada sesiapa lain yang membuka pautan ini dapat melihat doa orang lain.`,
                    )
                  : t(
                      "Private — only the person who shared this link can read your dua. Nobody else can see anyone else's dua.",
                      'Peribadi — hanya pemilik pautan ini dapat membaca doa anda. Tiada sesiapa lain dapat melihat doa orang lain.',
                    )}
              </span>
            </div>

            {!serviceReady && (
              <div className="rounded-xl border border-accent/40 bg-accent-soft/40 px-3.5 py-2.5 text-xs font-medium text-fg">
                {t(
                  'Send Dua is not connected yet. Please let the sender know.',
                  'Kirim Doa belum disambungkan lagi. Sila maklumkan kepada pengirim.',
                )}
              </div>
            )}

            <div>
              <label htmlFor="kirim-sender-name" className="block text-sm font-semibold text-fg">
                {t('Your name', 'Nama anda')}
              </label>
              <input
                id="kirim-sender-name"
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('e.g. Aisyah / Uncle Ahmad', 'cth. Aisyah / Pak Cik Ahmad')}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-line bg-bg px-3.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="kirim-dua-text" className="block text-sm font-semibold text-fg">
                {t('Your dua request', 'Permintaan doa anda')}
              </label>
              <textarea
                id="kirim-dua-text"
                required
                rows={5}
                maxLength={2500}
                value={dua}
                onChange={(e) => setDua(e.target.value)}
                placeholder={t(
                  'Write whatever you wish to be prayed for...',
                  'Tuliskan apa sahaja hajat atau doa yang ingin didoakan...',
                )}
                className="mt-1.5 w-full rounded-xl border border-line bg-bg px-3.5 py-3 text-base leading-relaxed text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-line bg-bg/60 p-3.5">
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={includeSalam}
                  onChange={(e) => setIncludeSalam(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-accent"
                />
                <span className="text-sm text-fg">
                  <span className="font-semibold">
                    {t(
                      'Also send Salam to Rasulullah SAW',
                      'Sertakan juga Kirim Salam kepada Rasulullah SAW',
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {t(
                      'Adds your name to their Madinah Rawdah Salam checklist.',
                      'Menambah nama anda ke senarai Kirim Salam di Raudhah Madinah.',
                    )}
                  </span>
                </span>
              </label>
              {includeSalam && (
                <input
                  type="text"
                  maxLength={400}
                  value={salamNote}
                  onChange={(e) => setSalamNote(e.target.value)}
                  placeholder={t(
                    'Optional note for Salam (e.g. from family)',
                    'Nota pilihan untuk Salam (cth. sekeluarga)',
                  )}
                  className="mt-2.5 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
                />
              )}
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !serviceReady}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-base font-bold text-accent-fg shadow-sm active:opacity-90 disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {submitting
                ? t('Sending...', 'Menghantar...')
                : t('Send Dua', 'Hantar Doa')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

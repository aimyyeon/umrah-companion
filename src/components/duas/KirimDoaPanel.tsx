import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Copy, Heart, RefreshCw, Share2, ShieldCheck } from 'lucide-react';
import { db } from '../../db/dexieDb';
import { setDuaCompleted } from '../../db/duaRepository';
import { useT } from '../../lib/i18n';
import { isKirimServiceConfigured } from '../../lib/kirimConfig';
import {
  buildShareableKirimUrl,
  getOrCreateKirimProfile,
  syncKirimInbox,
  updatePilgrimName,
  type KirimProfile,
} from '../../lib/kirimInbox';
import type { UnifiedDuaItem } from '../../types/umrah';
import { DuaCard } from './DuaCard';

interface KirimDoaPanelProps {
  onNewDuasArrived?: (count: number, senders: string[]) => void;
  onPreviewDua?: (dua: UnifiedDuaItem) => void;
  onEditDua?: (dua: UnifiedDuaItem) => void;
  onToggleCompleted?: (dua: UnifiedDuaItem) => void;
}

export function KirimDoaPanel({
  onNewDuasArrived,
  onPreviewDua,
  onEditDua,
  onToggleCompleted,
}: KirimDoaPanelProps) {
  const { lang, t } = useT();
  const [profile, setProfile] = useState<KirimProfile | null>(null);
  const [pilgrimName, setPilgrimName] = useState('');
  const [copied, setCopied] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const receivedDuasRaw = useLiveQuery(
    () =>
      db.duas
        .filter((d) => d.id.startsWith('kirim-dua-') || d.category === 'others_requests')
        .toArray(),
    [],
  );

  const receivedDuas = useMemo(
    () =>
      [...(receivedDuasRaw ?? [])].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)),
    [receivedDuasRaw],
  );

  const receivedCount = receivedDuas.length;
  const prayedCount = useMemo(
    () => receivedDuas.filter((d) => d.isCompleted).length,
    [receivedDuas],
  );

  const configured = isKirimServiceConfigured();

  useEffect(() => {
    let active = true;
    void getOrCreateKirimProfile().then((loaded) => {
      if (!active) return;
      setProfile(loaded);
      setPilgrimName(loaded.pilgrimName);
    });
    return () => {
      active = false;
    };
  }, []);

  const shareUrl = profile
    ? buildShareableKirimUrl({ ...profile, pilgrimName }, lang)
    : '';

  const handleNameChange = (value: string) => {
    setPilgrimName(value);
    void updatePilgrimName(value).then((updated) => setProfile(updated));
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored
    }
  };

  const handleShare = async () => {
    if (!shareUrl) return;
    const text = pilgrimName.trim()
      ? t(
          `Assalamualaikum! If you have any dua for me (${pilgrimName.trim()}) to recite during Umrah, please send it privately here`,
          `Assalamualaikum! Jika ada doa yang ingin dikirim kepada saya (${pilgrimName.trim()}) untuk dibacakan semasa Umrah, boleh isi secara peribadi di sini`,
        )
      : t(
          'Assalamualaikum! If you have any dua for me to recite during Umrah, please send it privately here',
          'Assalamualaikum! Jika ada doa yang ingin dikirim untuk dibacakan semasa Umrah, boleh isi secara peribadi di sini',
        );

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t('Send a Dua · Umrah', 'Kirim Doa · Umrah'),
          text,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unavailable — fall back to WhatsApp
      }
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(`${text}\n\n${shareUrl}`)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleRefresh = async () => {
    if (!configured) return;
    setSyncing(true);
    setStatusMsg(null);
    try {
      const result = await syncKirimInbox();
      if (result.imported > 0) {
        onNewDuasArrived?.(result.imported, result.senders);
        setStatusMsg(
          t(
            `Received ${result.imported} new ${result.imported === 1 ? 'dua' : 'duas'} from ${result.senders.join(', ')}!`,
            `Menerima ${result.imported} doa baharu daripada ${result.senders.join(', ')}!`,
          ),
        );
      } else {
        setStatusMsg(
          t('Up to date — no new duas waiting right now.', 'Terkini — tiada doa baharu buat masa ini.'),
        );
      }
    } catch {
      setStatusMsg(
        t(
          'Could not check right now. Duas will sync automatically once online.',
          'Tidak dapat menyemak sekarang. Doa akan dimuat turun secara automatik apabila dalam talian.',
        ),
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleToggle = (dua: UnifiedDuaItem) => {
    if (onToggleCompleted) {
      onToggleCompleted(dua);
    } else {
      void setDuaCompleted(dua.id, !dua.isCompleted);
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-fg">
              {t('Share your private Send Dua link', 'Kongsi pautan peribadi Kirim Doa anda')}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {t(
                'This link belongs only to your phone. Send it to friends or family — when they submit their name and dua, it appears automatically below and in your My Duas list. Nobody else can read anyone else’s dua.',
                'Pautan ini khas untuk telefon anda sahaja. Kongsikan kepada keluarga atau rakan — sebaik mereka menghantar nama dan doa, ia akan muncul secara automatik di bawah dan dalam senarai Doa Saya anda. Tiada orang lain dapat membaca doa orang lain.',
              )}
            </p>
          </div>
        </div>

        {!configured && (
          <div className="mt-4 rounded-xl border border-accent/40 bg-accent-soft/40 px-3.5 py-3 text-xs leading-relaxed text-fg">
            <p className="font-bold">
              {t('One-time setup needed (2 minutes)', 'Tetapan sekali sahaja diperlukan (2 minit)')}
            </p>
            <p className="mt-1 text-muted">
              {t(
                'Deploy the free Cloudflare Worker in relay/worker.js and add its URL in src/lib/kirimConfig.ts. After that, Send Dua works automatically on your phone, your mother’s phone, and anyone else’s with zero setup.',
                'Aktifkan Cloudflare Worker percuma di relay/worker.js dan masukkan URL-nya dalam src/lib/kirimConfig.ts. Selepas itu, Kirim Doa berfungsi automatik pada telefon anda, ibu anda, dan sesiapa sahaja tanpa sebarang tetapan.',
              )}
            </p>
          </div>
        )}

        <div className="mt-4">
          <label htmlFor="kirim-pilgrim-name" className="block text-xs font-semibold text-muted">
            {t('Your name (optional, shown to friends)', 'Nama anda (pilihan, dipaparkan kepada rakan)')}
          </label>
          <input
            id="kirim-pilgrim-name"
            type="text"
            maxLength={60}
            value={pilgrimName}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder={t('e.g. Aimi / Ibu', 'cth. Aimi / Ibu')}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-line bg-bg px-3 text-sm text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </div>

        <div className="mt-3 rounded-xl border border-line bg-bg p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            {t('Your unique link', 'Pautan unik anda')}
          </p>
          <p
            data-testid="kirim-share-url"
            className="mt-1 break-all font-mono text-xs text-fg select-all"
          >
            {shareUrl || t('Preparing your link...', 'Menyediakan pautan anda...')}
          </p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleShare}
            disabled={!shareUrl}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg active:opacity-90 disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            {t('Share link', 'Kongsi pautan')}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!shareUrl}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 text-sm font-semibold text-fg active:bg-surface disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-accent" aria-hidden="true" />
                {t('Copied!', 'Disalin!')}
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                {t('Copy link', 'Salin pautan')}
              </>
            )}
          </button>
        </div>
      </section>

      {/* Received Duas Header + Manual Sync */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm">
          <div>
            <p className="text-sm font-bold text-fg">
              {t(
                `${receivedCount} ${receivedCount === 1 ? 'dua' : 'duas'} from family & friends`,
                `${receivedCount} doa daripada keluarga & rakan`,
              )}
              {receivedCount > 0 && (
                <span className="ml-2 text-xs font-semibold text-accent">
                  ({prayedCount}/{receivedCount} {t('prayed', 'dibaca')})
                </span>
              )}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {t(
                'New duas appear automatically here and in your All Duas list, and stay saved offline.',
                'Doa baharu muncul secara automatik di sini dan dalam senarai Doa, dan kekal tersimpan di luar talian.',
              )}
            </p>
          </div>

          {configured && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={syncing}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3.5 text-xs font-semibold text-fg active:bg-surface disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {syncing ? t('Checking...', 'Menyemak...') : t('Check now', 'Semak sekarang')}
            </button>
          )}

          {statusMsg && (
            <p className="w-full rounded-xl bg-surface-2 px-3 py-2 text-xs font-medium text-fg">
              {statusMsg}
            </p>
          )}
        </div>

        {/* List of received duas right on this page */}
        {receivedDuasRaw === undefined ? (
          <p className="px-1 py-4 text-center text-xs text-muted">
            {t('Loading received duas…', 'Memuatkan kiriman doa…')}
          </p>
        ) : receivedDuas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface/50 px-5 py-6 text-center">
            <Heart className="mx-auto mb-2 h-6 w-6 text-accent/70" aria-hidden="true" />
            <p className="text-sm font-semibold text-fg">
              {t('No duas received yet', 'Belum ada kiriman doa lagi')}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {t(
                'Share your private link above with family and friends. Every dua they send will appear right here.',
                'Kongsi pautan peribadi di atas kepada keluarga dan rakan. Setiap doa yang dihantar akan muncul terus di sini.',
              )}
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5" aria-label={t('Received duas', 'Senarai kiriman doa')}>
            {receivedDuas.map((dua) => (
              <li key={dua.id}>
                <DuaCard
                  dua={dua}
                  reorderMode={false}
                  canMoveUp={false}
                  canMoveDown={false}
                  onPreview={(d) => onPreviewDua?.(d)}
                  onEdit={(d) => onEditDua?.(d)}
                  onToggleCompleted={handleToggle}
                  onMoveUp={() => {}}
                  onMoveDown={() => {}}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

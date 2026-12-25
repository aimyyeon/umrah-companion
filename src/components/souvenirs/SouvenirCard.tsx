import { Check, MapPin, PackageCheck, Pencil, UserRound, Wallet } from 'lucide-react';
import { setSouvenirPaymentStatus, setSouvenirStatus } from '../../db/souvenirRepository';
import { useT } from '../../lib/i18n';
import {
  formatSar,
  getNextSouvenirStatus,
  getSouvenirCityLabel,
  getSouvenirKindShortLabel,
  getSouvenirPaymentLabel,
  getSouvenirStatusLabel,
  isSouvenirAcquired,
  SOUVENIR_KIND_META,
} from '../../lib/souvenirConstants';
import type { SouvenirItem, SouvenirPaymentStatus } from '../../types/umrah';

interface SouvenirCardProps {
  item: SouvenirItem;
  onEdit: (item: SouvenirItem) => void;
  hidePerson?: boolean;
}

const NEXT_PAYMENT: Record<SouvenirPaymentStatus, SouvenirPaymentStatus> = {
  unpaid: 'paid',
  paid: 'treat',
  treat: 'unpaid',
};

export function SouvenirCard({ item, onEdit, hidePerson = false }: SouvenirCardProps) {
  const { lang, t } = useT();
  const acquired = isSouvenirAcquired(item.status);
  const kindMeta = SOUVENIR_KIND_META[item.kind];

  const handleToggleBought = () => {
    void setSouvenirStatus(item.id, acquired ? 'to_buy' : 'bought');
  };

  const handleCycleStatus = () => {
    void setSouvenirStatus(item.id, getNextSouvenirStatus(item));
  };

  const handleCyclePayment = () => {
    const current = item.paymentStatus ?? 'unpaid';
    void setSouvenirPaymentStatus(item.id, NEXT_PAYMENT[current]);
  };

  const qtyText = item.unit ? `×${item.quantity} ${item.unit}` : `×${item.quantity}`;

  return (
    <article
      className={[
        'rounded-2xl border border-l-4 p-3.5 transition-colors',
        kindMeta.borderLeftClass,
        acquired
          ? 'border-accent/45 bg-accent-soft/25'
          : 'border-line bg-surface',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        {/* Big one-handed bought toggle */}
        <button
          type="button"
          role="checkbox"
          aria-checked={acquired}
          aria-label={`${acquired ? t('Mark as to buy', 'Tanda belum beli') : t('Mark as bought', 'Tanda sudah beli')}: ${item.name}`}
          onClick={handleToggleBought}
          className={[
            'tap-target flex shrink-0 items-center justify-center rounded-full border-2 transition-colors',
            acquired
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-line bg-bg text-transparent hover:border-accent',
          ].join(' ')}
        >
          <Check aria-hidden="true" size={20} strokeWidth={3} />
        </button>

        {/* Details */}
        <div className="min-w-0 flex-1">
          {/* Top badges */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${kindMeta.badgeClass}`}
            >
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${kindMeta.dotClass}`} />
              {getSouvenirKindShortLabel(item.kind, lang)}
            </span>

            {item.city !== 'any' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-muted">
                <MapPin aria-hidden="true" size={10} />
                {getSouvenirCityLabel(item.city, lang)}
              </span>
            )}

            {acquired && (
              <button
                type="button"
                onClick={handleCycleStatus}
                title={t('Tap to advance status (Bought → Packed → Given)', 'Ketik untuk tukar status (Sudah beli → Kemas → Serah)')}
                className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent transition-colors hover:bg-accent hover:text-accent-fg"
              >
                <PackageCheck aria-hidden="true" size={11} />
                {getSouvenirStatusLabel(item.status, lang)}
              </button>
            )}
          </div>

          {/* Item title + quantity */}
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h3
              className={[
                'text-sm font-bold leading-snug break-words',
                acquired ? 'text-muted line-through' : 'text-fg',
              ].join(' ')}
            >
              {item.name}
            </h3>
            <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-fg/85">
              {qtyText}
            </span>
          </div>

          {/* Person + shop + price + payment metadata */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {!hidePerson && item.personName && (
              <span className="inline-flex items-center gap-1 font-semibold text-fg/90">
                <UserRound aria-hidden="true" size={13} className="text-accent" />
                {item.kind === 'requested'
                  ? t(`From ${item.personName}`, `Pesanan ${item.personName}`)
                  : t(`For ${item.personName}`, `Untuk ${item.personName}`)}
              </span>
            )}

            {item.shopHint && (
              <span className="truncate text-muted">{item.shopHint}</span>
            )}

            {item.priceSar !== undefined && (
              <span className="font-bold tabular-nums text-fg">
                SAR {formatSar(item.priceSar)}
              </span>
            )}

            {item.kind === 'requested' && (
              <button
                type="button"
                onClick={handleCyclePayment}
                title={t('Tap to update payment status', 'Ketik untuk tukar status bayaran')}
                className={[
                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-colors',
                  (item.paymentStatus ?? 'unpaid') === 'unpaid'
                    ? 'border-danger/40 bg-danger/10 text-danger'
                    : (item.paymentStatus ?? 'unpaid') === 'paid'
                      ? 'border-accent/40 bg-accent-soft text-accent'
                      : 'border-line bg-bg text-muted',
                ].join(' ')}
              >
                <Wallet aria-hidden="true" size={10} />
                {getSouvenirPaymentLabel(item.paymentStatus ?? 'unpaid', lang)}
              </button>
            )}
          </div>

          {item.note && (
            <p className="mt-1.5 text-xs leading-relaxed text-muted break-words">
              {item.note}
            </p>
          )}
        </div>

        {/* Edit button */}
        <button
          type="button"
          onClick={() => onEdit(item)}
          aria-label={`${t('Edit', 'Sunting')} ${item.name}`}
          className="tap-target -mr-1.5 -mt-1 flex shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:text-fg"
        >
          <Pencil aria-hidden="true" size={17} />
        </button>
      </div>
    </article>
  );
}

export default SouvenirCard;

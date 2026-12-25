import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Minus, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Sheet } from '../Sheet';
import { deleteSouvenir, saveSouvenir } from '../../db/souvenirRepository';
import { useT } from '../../lib/i18n';
import {
  ALL_SOUVENIR_CITIES,
  ALL_SOUVENIR_KINDS,
  ALL_SOUVENIR_PAYMENT_STATUSES,
  COMMON_UNITS,
  getAllowedStatusesForKind,
  getSouvenirCityLabel,
  getSouvenirKindLabel,
  getSouvenirPaymentLabel,
  getSouvenirStatusLabel,
  SOUVENIR_KIND_META,
  SOUVENIR_QUICK_IDEAS,
  type SouvenirQuickIdea,
} from '../../lib/souvenirConstants';
import type {
  SouvenirCity,
  SouvenirItem,
  SouvenirKind,
  SouvenirPaymentStatus,
  SouvenirStatus,
} from '../../types/umrah';

interface SouvenirEditorSheetProps {
  open: boolean;
  initial: SouvenirItem | null;
  defaultKind?: SouvenirKind;
  prefillIdea?: SouvenirQuickIdea | null;
  existingPeople: string[];
  onClose: () => void;
}

export function SouvenirEditorSheet({
  open,
  initial,
  defaultKind = 'requested',
  prefillIdea = null,
  existingPeople,
  onClose,
}: SouvenirEditorSheetProps) {
  const { lang, t } = useT();

  const [kind, setKind] = useState<SouvenirKind>(defaultKind);
  const [name, setName] = useState('');
  const [personName, setPersonName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('');
  const [city, setCity] = useState<SouvenirCity>('makkah');
  const [shopHint, setShopHint] = useState('');
  const [priceText, setPriceText] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<SouvenirPaymentStatus>('unpaid');
  const [status, setStatus] = useState<SouvenirStatus>('to_buy');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const deleteTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setDeleteArmed(false);
    if (deleteTimer.current !== null) {
      window.clearTimeout(deleteTimer.current);
      deleteTimer.current = null;
    }

    if (initial) {
      setKind(initial.kind);
      setName(initial.name);
      setPersonName(initial.personName ?? '');
      setQuantity(initial.quantity);
      setUnit(initial.unit ?? '');
      setCity(initial.city);
      setShopHint(initial.shopHint ?? '');
      setPriceText(initial.priceSar !== undefined ? String(initial.priceSar) : '');
      setPaymentStatus(initial.paymentStatus ?? 'unpaid');
      setStatus(initial.status);
      setNote(initial.note ?? '');
    } else if (prefillIdea) {
      setKind(defaultKind);
      setName(lang === 'ms' ? prefillIdea.nameMs : prefillIdea.nameEn);
      setPersonName('');
      setQuantity(1);
      setUnit(prefillIdea.unit ?? '');
      setCity(prefillIdea.city);
      setShopHint(prefillIdea.shopHint ?? '');
      setPriceText('');
      setPaymentStatus('unpaid');
      setStatus('to_buy');
      setNote('');
    } else {
      setKind(defaultKind);
      setName('');
      setPersonName('');
      setQuantity(1);
      setUnit('');
      setCity('makkah');
      setShopHint('');
      setPriceText('');
      setPaymentStatus('unpaid');
      setStatus('to_buy');
      setNote('');
    }
  }, [open, initial, defaultKind, prefillIdea, lang]);

  useEffect(() => {
    return () => {
      if (deleteTimer.current !== null) window.clearTimeout(deleteTimer.current);
    };
  }, []);

  const handleKindChange = (nextKind: SouvenirKind) => {
    setKind(nextKind);
    if (nextKind === 'self' && status === 'handed_over') {
      setStatus('packed');
    }
  };

  const applyIdea = (idea: SouvenirQuickIdea) => {
    setName(lang === 'ms' ? idea.nameMs : idea.nameEn);
    setCity(idea.city);
    if (idea.unit) setUnit(idea.unit);
    if (idea.shopHint) setShopHint(idea.shopHint);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;

    setSaving(true);
    try {
      const parsedPrice = priceText.trim() === '' ? undefined : Number(priceText);
      await saveSouvenir({
        id: initial?.id,
        name,
        kind,
        personName: kind === 'self' ? undefined : personName,
        quantity,
        unit,
        city,
        shopHint,
        priceSar: parsedPrice !== undefined && Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : undefined,
        paymentStatus: kind === 'requested' ? paymentStatus : undefined,
        status,
        note,
        createdAt: initial?.createdAt,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!initial) return;
    if (!deleteArmed) {
      setDeleteArmed(true);
      if (deleteTimer.current !== null) window.clearTimeout(deleteTimer.current);
      deleteTimer.current = window.setTimeout(() => setDeleteArmed(false), 4000);
      return;
    }
    if (deleteTimer.current !== null) window.clearTimeout(deleteTimer.current);
    deleteTimer.current = null;
    void deleteSouvenir(initial.id).then(onClose);
  };

  const allowedStatuses = getAllowedStatusesForKind(kind);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        initial
          ? t('Edit souvenir', 'Sunting oleh-oleh')
          : t('Add souvenir', 'Tambah oleh-oleh')
      }
      subtitle={t(
        'Saved offline on this device. Track requests, gifts & personal keepsakes.',
        'Disimpan luar talian di peranti ini. Rekod pesanan, hadiah & barang sendiri.',
      )}
      footer={
        <div className="flex items-center gap-2">
          {initial && (
            <button
              type="button"
              onClick={handleDelete}
              className={[
                'tap-target inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors',
                deleteArmed
                  ? 'border-danger bg-danger text-white'
                  : 'border-danger/40 text-danger hover:bg-danger/10',
              ].join(' ')}
            >
              <Trash2 aria-hidden="true" size={16} />
              {deleteArmed ? t('Tap to delete', 'Ketik lagi') : t('Delete', 'Padam')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="tap-target rounded-xl border border-line bg-bg px-4 text-sm font-semibold text-muted transition-colors hover:text-fg"
          >
            {t('Cancel', 'Batal')}
          </button>
          <button
            type="submit"
            form="souvenir-editor-form"
            disabled={!name.trim() || saving}
            className="tap-target flex-1 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {saving
              ? t('Saving…', 'Menyimpan…')
              : initial
                ? t('Save changes', 'Simpan perubahan')
                : t('Add to list', 'Tambah ke senarai')}
          </button>
        </div>
      }
    >
      <form id="souvenir-editor-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {/* Kind selector */}
        <fieldset className="space-y-2">
          <legend className="text-xs font-bold uppercase tracking-wider text-muted">
            {t('Who is this for?', 'Untuk siapa?')}
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {ALL_SOUVENIR_KINDS.map((k) => {
              const meta = SOUVENIR_KIND_META[k];
              const active = kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleKindChange(k)}
                  className={[
                    'tap-target flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors',
                    active
                      ? 'border-accent bg-accent-soft text-fg ring-1 ring-accent/30'
                      : 'border-line bg-bg text-muted hover:text-fg',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dotClass}`}
                  />
                  <span className="leading-snug">{getSouvenirKindLabel(k, lang)}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            {lang === 'ms' ? SOUVENIR_KIND_META[kind].descMs : SOUVENIR_KIND_META[kind].descEn}
          </p>
        </fieldset>

        {/* Person name (only for requested & gift) */}
        {kind !== 'self' && (
          <div className="space-y-1.5">
            <label htmlFor="souvenir-person" className="block text-xs font-bold text-muted">
              {kind === 'requested'
                ? t('Requested by (person name)', 'Pesanan daripada (nama)')
                : t('Gift for (person / group)', 'Hadiah untuk (nama / kumpulan)')}
            </label>
            <input
              id="souvenir-person"
              type="text"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder={
                kind === 'requested'
                  ? t('e.g. Mak, Kak Long, Aina', 'cth. Mak, Kak Long, Aina')
                  : t('e.g. Ayah, Office colleagues', 'cth. Ayah, Rakan sekerja')
              }
              className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/65 focus:border-accent focus:outline-none"
            />
            {existingPeople.length > 0 && (
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 pt-0.5">
                {existingPeople.slice(0, 10).map((person) => (
                  <button
                    key={person}
                    type="button"
                    onClick={() => setPersonName(person)}
                    className={[
                      'min-h-[30px] shrink-0 rounded-full border px-2.5 text-[11px] font-semibold transition-colors',
                      personName.trim().toLowerCase() === person.toLowerCase()
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-bg text-muted hover:border-accent hover:text-fg',
                    ].join(' ')}
                  >
                    {person}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Item name + Quick ideas when creating */}
        <div className="space-y-1.5">
          <label htmlFor="souvenir-name" className="block text-xs font-bold text-muted">
            {t('Item name', 'Nama barang')} <span className="text-danger">*</span>
          </label>
          <input
            id="souvenir-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t(
              'e.g. Ajwa dates, Rawdah sejadah, Oud perfume',
              'cth. Kurma Ajwa, Sejadah Raudhah, Minyak wangi Oud',
            )}
            className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/65 focus:border-accent focus:outline-none"
          />

          {!initial && (
            <div className="pt-1">
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-muted">
                <Sparkles aria-hidden="true" size={12} className="text-accent" />
                {t('Quick ideas (tap to fill):', 'Idea pantas (ketik untuk isi):')}
              </p>
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                {SOUVENIR_QUICK_IDEAS.map((idea) => (
                  <button
                    key={idea.nameEn}
                    type="button"
                    onClick={() => applyIdea(idea)}
                    className="min-h-[32px] shrink-0 rounded-full border border-line bg-bg px-2.5 text-[11px] font-medium text-muted transition-colors hover:border-accent hover:text-fg"
                  >
                    {lang === 'ms' ? idea.nameMs : idea.nameEn}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quantity & Unit */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-muted">
              {t('Quantity', 'Kuantiti')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label={t('Decrease quantity', 'Kurangkan kuantiti')}
                className="tap-target flex items-center justify-center rounded-xl border border-line bg-bg text-fg transition-colors hover:border-accent disabled:opacity-35"
              >
                <Minus aria-hidden="true" size={18} />
              </button>
              <input
                type="number"
                min={1}
                max={999}
                inputMode="numeric"
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (Number.isFinite(val) && val >= 1) setQuantity(Math.min(999, val));
                }}
                aria-label={t('Quantity', 'Kuantiti')}
                className="h-12 w-20 rounded-xl border border-line bg-bg text-center text-base font-bold tabular-nums text-fg focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(999, q + 1))}
                aria-label={t('Increase quantity', 'Tambah kuantiti')}
                className="tap-target flex items-center justify-center rounded-xl border border-line bg-bg text-fg transition-colors hover:border-accent"
              >
                <Plus aria-hidden="true" size={18} />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="souvenir-unit" className="block text-xs font-bold text-muted">
              {t('Unit (optional)', 'Unit (pilihan)')}
            </label>
            <input
              id="souvenir-unit"
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder={t('e.g. pcs, kg, box', 'cth. pcs, kg, kotak')}
              className="w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-fg placeholder:text-muted/65 focus:border-accent focus:outline-none"
            />
            <div className="flex flex-wrap gap-1">
              {COMMON_UNITS.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(unit === u ? '' : u)}
                  className={[
                    'rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors',
                    unit === u
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line bg-bg text-muted hover:text-fg',
                  ].join(' ')}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* City & Shop hint */}
        <div className="space-y-2">
          <span className="block text-xs font-bold text-muted">
            {t('Where to buy', 'Tempat membeli')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ALL_SOUVENIR_CITIES.map((c) => {
              const active = city === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCity(c)}
                  className={[
                    'min-h-[38px] rounded-full border px-3 text-xs font-bold transition-colors',
                    active
                      ? 'border-accent bg-accent text-accent-fg'
                      : 'border-line bg-bg text-muted hover:border-accent hover:text-fg',
                  ].join(' ')}
                >
                  {getSouvenirCityLabel(c, lang)}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={shopHint}
            onChange={(e) => setShopHint(e.target.value)}
            placeholder={t(
              'Shop / area hint (optional, e.g. Clock Tower, Bin Dawood)',
              'Cadangan kedai / tempat (pilihan, cth. Clock Tower, Bin Dawood)',
            )}
            aria-label={t('Shop or area hint', 'Cadangan kedai atau tempat')}
            className="w-full rounded-xl border border-line bg-bg px-3.5 py-2 text-sm text-fg placeholder:text-muted/65 focus:border-accent focus:outline-none"
          />
        </div>

        {/* Price (SAR) & Payment status */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="souvenir-price" className="block text-xs font-bold text-muted">
              {t('Total price in SAR (optional)', 'Jumlah harga SAR (pilihan)')}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted">
                SAR
              </span>
              <input
                id="souvenir-price"
                type="number"
                min={0}
                step="0.5"
                inputMode="decimal"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-line bg-bg py-2.5 pl-12 pr-3.5 text-base font-semibold tabular-nums text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {kind === 'requested' && (
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-muted">
                {t('Payment status', 'Status bayaran')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_SOUVENIR_PAYMENT_STATUSES.map((p) => {
                  const active = paymentStatus === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPaymentStatus(p)}
                      className={[
                        'min-h-[38px] rounded-xl border px-2.5 text-xs font-bold transition-colors',
                        active
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-line bg-bg text-muted hover:text-fg',
                      ].join(' ')}
                    >
                      {getSouvenirPaymentLabel(p, lang)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Status */}
        <div className="space-y-1.5">
          <span className="block text-xs font-bold text-muted">
            {t('Status', 'Status')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {allowedStatuses.map((s) => {
              const active = status === s;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatus(s)}
                  className={[
                    'min-h-[38px] rounded-xl border px-3 text-xs font-bold transition-colors',
                    active
                      ? 'border-accent bg-accent text-accent-fg'
                      : 'border-line bg-bg text-muted hover:text-fg',
                  ].join(' ')}
                >
                  {getSouvenirStatusLabel(s, lang)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <label htmlFor="souvenir-note" className="block text-xs font-bold text-muted">
            {t('Notes (size, color, scent, brand…)', 'Nota (saiz, warna, haruman, jenama…)')}
          </label>
          <textarea
            id="souvenir-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t(
              'e.g. Size M, dark green, soft dates preferred',
              'cth. Saiz M, hijau gelap, suka kurma yang lembut',
            )}
            className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-muted/65 focus:border-accent focus:outline-none"
          />
        </div>
      </form>
    </Sheet>
  );
}

export default SouvenirEditorSheet;

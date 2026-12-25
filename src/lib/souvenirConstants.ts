import type { Language } from '../context/SettingsContext';
import type {
  SouvenirCity,
  SouvenirItem,
  SouvenirKind,
  SouvenirPaymentStatus,
  SouvenirStatus,
} from '../types/umrah';

export const ALL_SOUVENIR_KINDS: SouvenirKind[] = ['requested', 'gift', 'self'];

export const ALL_SOUVENIR_CITIES: SouvenirCity[] = [
  'makkah',
  'madinah',
  'taif',
  'jeddah',
  'any',
];

export const ALL_SOUVENIR_STATUSES: SouvenirStatus[] = [
  'to_buy',
  'bought',
  'packed',
  'handed_over',
];

export const ALL_SOUVENIR_PAYMENT_STATUSES: SouvenirPaymentStatus[] = [
  'unpaid',
  'paid',
  'treat',
];

export function isSouvenirKind(v: unknown): v is SouvenirKind {
  return typeof v === 'string' && (ALL_SOUVENIR_KINDS as string[]).includes(v);
}

export function isSouvenirCity(v: unknown): v is SouvenirCity {
  return typeof v === 'string' && (ALL_SOUVENIR_CITIES as string[]).includes(v);
}

export function isSouvenirStatus(v: unknown): v is SouvenirStatus {
  return typeof v === 'string' && (ALL_SOUVENIR_STATUSES as string[]).includes(v);
}

export function isSouvenirPaymentStatus(v: unknown): v is SouvenirPaymentStatus {
  return typeof v === 'string' && (ALL_SOUVENIR_PAYMENT_STATUSES as string[]).includes(v);
}

export interface SouvenirKindMeta {
  labelEn: string;
  labelMs: string;
  shortEn: string;
  shortMs: string;
  descEn: string;
  descMs: string;
  badgeClass: string;
  dotClass: string;
  borderLeftClass: string;
}

export const SOUVENIR_KIND_META: Record<SouvenirKind, SouvenirKindMeta> = {
  requested: {
    labelEn: 'Requested by Others',
    labelMs: 'Pesanan Orang',
    shortEn: 'Requests',
    shortMs: 'Pesanan',
    descEn: 'Items family or friends asked you to buy for them',
    descMs: 'Barang yang keluarga atau rakan kirim beli',
    badgeClass:
      'border-[rgb(var(--flag-others-border)/0.65)] bg-[rgb(var(--flag-others-bg))] text-[rgb(var(--flag-others-fg))]',
    dotClass: 'bg-[rgb(var(--flag-others-dot))]',
    borderLeftClass: 'border-l-[rgb(var(--flag-others-dot))]',
  },
  gift: {
    labelEn: 'Gifts for Others',
    labelMs: 'Hadiah untuk Orang',
    shortEn: 'Gifts',
    shortMs: 'Hadiah',
    descEn: 'Souvenirs you plan to buy and gift to loved ones',
    descMs: 'Oleh-oleh yang anda mahu belikan sebagai hadiah',
    badgeClass:
      'border-[rgb(var(--flag-family-border)/0.65)] bg-[rgb(var(--flag-family-bg))] text-[rgb(var(--flag-family-fg))]',
    dotClass: 'bg-[rgb(var(--flag-family-dot))]',
    borderLeftClass: 'border-l-[rgb(var(--flag-family-dot))]',
  },
  self: {
    labelEn: 'For Myself',
    labelMs: 'Untuk Diri Sendiri',
    shortEn: 'For Me',
    shortMs: 'Diri Sendiri',
    descEn: 'Personal keepsakes and things to buy for yourself',
    descMs: 'Kenang-kenangan dan barang untuk diri sendiri',
    badgeClass:
      'border-[rgb(var(--flag-self-border)/0.65)] bg-[rgb(var(--flag-self-bg))] text-[rgb(var(--flag-self-fg))]',
    dotClass: 'bg-[rgb(var(--flag-self-dot))]',
    borderLeftClass: 'border-l-[rgb(var(--flag-self-dot))]',
  },
};

export function getSouvenirKindLabel(kind: SouvenirKind, lang: Language = 'en'): string {
  return lang === 'ms' ? SOUVENIR_KIND_META[kind].labelMs : SOUVENIR_KIND_META[kind].labelEn;
}

export function getSouvenirKindShortLabel(kind: SouvenirKind, lang: Language = 'en'): string {
  return lang === 'ms' ? SOUVENIR_KIND_META[kind].shortMs : SOUVENIR_KIND_META[kind].shortEn;
}

export const SOUVENIR_CITY_LABELS: Record<SouvenirCity, { en: string; ms: string }> = {
  makkah: { en: 'Makkah', ms: 'Makkah' },
  madinah: { en: 'Madinah', ms: 'Madinah' },
  taif: { en: 'Taif', ms: 'Taif' },
  jeddah: { en: 'Jeddah', ms: 'Jeddah' },
  any: { en: 'Anywhere', ms: 'Mana-mana' },
};

export function getSouvenirCityLabel(city: SouvenirCity, lang: Language = 'en'): string {
  return lang === 'ms' ? SOUVENIR_CITY_LABELS[city].ms : SOUVENIR_CITY_LABELS[city].en;
}

export const SOUVENIR_STATUS_LABELS: Record<SouvenirStatus, { en: string; ms: string }> = {
  to_buy: { en: 'To buy', ms: 'Belum beli' },
  bought: { en: 'Bought', ms: 'Sudah beli' },
  packed: { en: 'Packed', ms: 'Sudah kemas' },
  handed_over: { en: 'Given', ms: 'Sudah serah' },
};

export function getSouvenirStatusLabel(status: SouvenirStatus, lang: Language = 'en'): string {
  return lang === 'ms' ? SOUVENIR_STATUS_LABELS[status].ms : SOUVENIR_STATUS_LABELS[status].en;
}

export const SOUVENIR_PAYMENT_LABELS: Record<
  SouvenirPaymentStatus,
  { en: string; ms: string }
> = {
  unpaid: { en: 'To reimburse', ms: 'Belum bayar' },
  paid: { en: 'Paid upfront', ms: 'Sudah bayar' },
  treat: { en: 'On me (treat)', ms: 'Saya belanja' },
};

export function getSouvenirPaymentLabel(
  payment: SouvenirPaymentStatus,
  lang: Language = 'en',
): string {
  return lang === 'ms' ? SOUVENIR_PAYMENT_LABELS[payment].ms : SOUVENIR_PAYMENT_LABELS[payment].en;
}

export function isSouvenirAcquired(status: SouvenirStatus): boolean {
  return status !== 'to_buy';
}

export function getNextSouvenirStatus(item: SouvenirItem): SouvenirStatus {
  if (item.status === 'to_buy') return 'bought';
  if (item.status === 'bought') return 'packed';
  if (item.status === 'packed') {
    return item.kind === 'self' ? 'bought' : 'handed_over';
  }
  return 'bought';
}

export function getAllowedStatusesForKind(kind: SouvenirKind): SouvenirStatus[] {
  return kind === 'self'
    ? ['to_buy', 'bought', 'packed']
    : ['to_buy', 'bought', 'packed', 'handed_over'];
}

export interface SouvenirQuickIdea {
  nameEn: string;
  nameMs: string;
  city: SouvenirCity;
  unit?: string;
  shopHint?: string;
}

export const SOUVENIR_QUICK_IDEAS: SouvenirQuickIdea[] = [
  {
    nameEn: 'Ajwa Dates (Aliyah)',
    nameMs: 'Kurma Ajwa (Aliyah)',
    city: 'madinah',
    unit: 'kg',
    shopHint: 'Madinah Dates Market',
  },
  {
    nameEn: 'Rawdah Prayer Mat (Sejadah)',
    nameMs: 'Sejadah Raudhah',
    city: 'madinah',
    unit: 'pcs',
  },
  {
    nameEn: 'Attar / Oud Perfume',
    nameMs: 'Minyak Wangi Attar / Oud',
    city: 'makkah',
    unit: 'bottle',
  },
  {
    nameEn: 'Taif Rose Water / Perfume',
    nameMs: 'Air Mawar / Perfume Taif',
    city: 'taif',
    unit: 'bottle',
  },
  {
    nameEn: 'Tasbih / Digital Counter',
    nameMs: 'Tasbih / Tasbih Digital',
    city: 'makkah',
    unit: 'pcs',
  },
  {
    nameEn: 'Zamzam Water (5L Box)',
    nameMs: 'Air Zamzam (Kotak 5L)',
    city: 'jeddah',
    unit: 'box',
    shopHint: 'Airport Counter',
  },
  {
    nameEn: 'Jubah / Abaya / Telekung',
    nameMs: 'Jubah / Abaya / Telekung',
    city: 'makkah',
    unit: 'pcs',
  },
  {
    nameEn: 'Arabian Chocolates & Nuts',
    nameMs: 'Coklat & Kacang Arab',
    city: 'madinah',
    unit: 'pack',
  },
];

export const COMMON_UNITS = ['pcs', 'box', 'kg', 'pack', 'bottle'];

export function matchesSouvenirQuery(item: SouvenirItem, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    item.name,
    item.personName ?? '',
    item.shopHint ?? '',
    item.note ?? '',
    item.unit ?? '',
    SOUVENIR_CITY_LABELS[item.city].en,
    SOUVENIR_KIND_META[item.kind].labelEn,
    SOUVENIR_KIND_META[item.kind].labelMs,
  ]
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}

export function formatSar(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(2);
}

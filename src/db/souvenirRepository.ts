import { db } from './dexieDb';
import { uid } from '../lib/id';
import { recordSyncTombstone } from '../lib/vaultSync';
import type {
  SouvenirCity,
  SouvenirItem,
  SouvenirKind,
  SouvenirPaymentStatus,
  SouvenirStatus,
} from '../types/umrah';

export interface SouvenirInput {
  id?: string;
  name: string;
  kind: SouvenirKind;
  personName?: string;
  quantity: number;
  unit?: string;
  city: SouvenirCity;
  shopHint?: string;
  priceSar?: number;
  paymentStatus?: SouvenirPaymentStatus;
  status: SouvenirStatus;
  note?: string;
  createdAt?: number;
}

export async function saveSouvenir(input: SouvenirInput): Promise<SouvenirItem> {
  const now = Date.now();
  const cleanQty = Number.isFinite(input.quantity) && input.quantity >= 1 ? Math.floor(input.quantity) : 1;
  const cleanPrice =
    typeof input.priceSar === 'number' && Number.isFinite(input.priceSar) && input.priceSar >= 0
      ? Math.round(input.priceSar * 100) / 100
      : undefined;

  const status: SouvenirStatus =
    input.kind === 'self' && input.status === 'handed_over' ? 'packed' : input.status;

  const item: SouvenirItem = {
    id: input.id ?? `souv-${uid()}`,
    name: input.name.trim(),
    kind: input.kind,
    quantity: cleanQty,
    city: input.city,
    status,
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };

  const person = input.kind === 'self' ? '' : (input.personName ?? '').trim();
  if (person) item.personName = person;

  const unit = (input.unit ?? '').trim();
  if (unit) item.unit = unit;

  const shopHint = (input.shopHint ?? '').trim();
  if (shopHint) item.shopHint = shopHint;

  if (cleanPrice !== undefined) item.priceSar = cleanPrice;

  if (input.kind === 'requested') {
    item.paymentStatus = input.paymentStatus ?? 'unpaid';
  }

  const note = (input.note ?? '').trim();
  if (note) item.note = note;

  await db.souvenirs.put(item);
  return item;
}

export async function setSouvenirStatus(id: string, status: SouvenirStatus): Promise<void> {
  await db.souvenirs.update(id, { status, updatedAt: Date.now() });
}

export async function setSouvenirPaymentStatus(
  id: string,
  paymentStatus: SouvenirPaymentStatus,
): Promise<void> {
  await db.souvenirs.update(id, { paymentStatus, updatedAt: Date.now() });
}

export async function deleteSouvenir(id: string): Promise<void> {
  await db.souvenirs.delete(id);
  await recordSyncTombstone('souvenirs', id);
}

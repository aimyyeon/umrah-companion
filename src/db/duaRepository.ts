import { db } from './dexieDb';
import { uid } from '../lib/id';
import { recordSyncTombstone } from '../lib/vaultSync';
import type { SalamRequest, UnifiedDuaItem } from '../types/umrah';

/* ------------------------------------------------------------------ */
/* Duas                                                                */
/* ------------------------------------------------------------------ */

/** Next sortOrder for a user-created dua (appended after everything). */
export async function nextDuaSortOrder(): Promise<number> {
  const last = await db.duas.orderBy('sortOrder').last();
  return (last?.sortOrder ?? -1) + 1;
}

/** Insert or update a dua. Called on every debounced keystroke. */
export async function saveDua(item: UnifiedDuaItem): Promise<void> {
  await db.duas.put(item);
}

export async function deleteDua(id: string): Promise<void> {
  await db.duas.delete(id);
  await recordSyncTombstone('duas', id);
}

export async function setDuaCompleted(id: string, isCompleted: boolean): Promise<void> {
  await db.duas.update(id, { isCompleted, updatedAt: Date.now() });
}

/** Unticks every "Prayed" checkbox, e.g. before the next Tawaf or Umrah. */
export async function resetAllDuaCompletions(): Promise<number> {
  const now = Date.now();
  return db.duas.toCollection().modify((item) => {
    item.isCompleted = false;
    item.updatedAt = now;
  });
}

/** Swaps the sortOrder of two adjacent items in the visible list. */
export async function swapDuaOrder(a: UnifiedDuaItem, b: UnifiedDuaItem): Promise<void> {
  const now = Date.now();
  await db.transaction('rw', db.duas, async () => {
    await db.duas.update(a.id, { sortOrder: b.sortOrder, updatedAt: now });
    await db.duas.update(b.id, { sortOrder: a.sortOrder, updatedAt: now });
  });
}

/**
 * Restores a seeded dua's Arabic text from its immutable backup and keeps the
 * backup intact for any future restore.
 */
export async function restoreOriginalArabic(id: string): Promise<string | null> {
  const item = await db.duas.get(id);
  if (!item || typeof item.originalArabicBackup !== 'string') return null;
  await db.duas.update(id, {
    arabic: item.originalArabicBackup,
    updatedAt: Date.now(),
  });
  return item.originalArabicBackup;
}

/* ------------------------------------------------------------------ */
/* Salam entrustments                                                  */
/* ------------------------------------------------------------------ */

export async function addSalamRequest(senderName: string, note?: string): Promise<SalamRequest> {
  const request: SalamRequest = {
    id: uid(),
    senderName: senderName.trim(),
    note: note?.trim() ? note.trim() : undefined,
    isConveyed: false,
    createdAt: Date.now(),
  };
  await db.salamRequests.add(request);
  return request;
}

export async function setSalamConveyed(id: string, isConveyed: boolean): Promise<void> {
  await db.salamRequests.update(id, { isConveyed, updatedAt: Date.now() });
}

export async function deleteSalamRequest(id: string): Promise<void> {
  await db.salamRequests.delete(id);
  await recordSyncTombstone('salamRequests', id);
}

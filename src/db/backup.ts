import { db } from './dexieDb';
import { ALL_LOCATIONS, hasDuaContent, isDuaCategory, LOCATION_LABELS } from '../lib/duaConstants';
import {
  isSolatPriorityFlag,
  isSolatStagePin,
  isSolatWhenFlag,
  isSolatWhereFlag,
} from '../lib/solatSunatConstants';
import {
  isSouvenirCity,
  isSouvenirKind,
  isSouvenirPaymentStatus,
  isSouvenirStatus,
} from '../lib/souvenirConstants';
import { KIRIM_PROFILE_META_KEY } from '../lib/kirimInbox';
import { VAULT_SYNC_TOMBSTONES_KEY } from '../lib/vaultSync';
import { SEED_META_KEY, SEED_VERSION } from './seed';
import { SOLAT_SEED_META_KEY, SOLAT_SEED_VERSION } from './solatSunatRepository';
import type {
  LocationPin,
  SalamRequest,
  SolatSunatItem,
  SouvenirItem,
  UnifiedDuaItem,
} from '../types/umrah';

export const BACKUP_FORMAT = 'umrah-companion-backup';
export const BACKUP_VERSION = 1;

export interface BackupPayload {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  app: string;
  exportedAt: string;
  settingsNote?: string;
  duas: UnifiedDuaItem[];
  salamRequests: SalamRequest[];
  solatSunat?: SolatSunatItem[];
  souvenirs?: SouvenirItem[];
  kirimProfileJson?: string;
}

export interface BackupCounts {
  duas: number;
  salamRequests: number;
  solatSunat: number;
  souvenirs: number;
}

export class BackupValidationError extends Error {}

/* ------------------------------------------------------------------ */
/* Export                                                              */
/* ------------------------------------------------------------------ */

function dateStamp(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildBackupPayload(
  duas: UnifiedDuaItem[],
  salamRequests: SalamRequest[],
  kirimProfileJson?: string,
  solatSunat?: SolatSunatItem[],
  souvenirs?: SouvenirItem[],
): BackupPayload {
  const payload: BackupPayload = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    app: 'Umrah Companion',
    exportedAt: new Date().toISOString(),
    duas,
    salamRequests,
  };
  if (solatSunat) payload.solatSunat = solatSunat;
  if (souvenirs) payload.souvenirs = souvenirs;
  if (kirimProfileJson) payload.kirimProfileJson = kirimProfileJson;
  return payload;
}

/**
 * Builds the serialized JSON string of the entire vault (duas + salam + solat sunat + souvenirs + Kirim Doa profile).
 */
export async function exportBackupText(): Promise<{ filename: string; text: string }> {
  const [duas, salamRequests, solatSunat, souvenirs, profileRow] = await Promise.all([
    db.duas.orderBy('sortOrder').toArray(),
    db.salamRequests.orderBy('createdAt').toArray(),
    db.solatSunat.orderBy('sortOrder').toArray(),
    db.souvenirs.orderBy('createdAt').toArray(),
    db.meta.get(KIRIM_PROFILE_META_KEY),
  ]);
  const payload = buildBackupPayload(duas, salamRequests, profileRow?.value, solatSunat, souvenirs);
  const filename = `my-umrah-duas-${dateStamp()}.json`;
  return { filename, text: JSON.stringify(payload, null, 2) };
}

/**
 * Downloads the entire vault (duas + salam requests + solat sunat + souvenirs + optional Kirim Doa inbox identity)
 * as `my-umrah-duas-YYYY-MM-DD.json`.
 */
export async function exportBackupFile(): Promise<string> {
  const { filename, text } = await exportBackupText();

  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    // Revoke once the browser has had time to start the download.
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  return filename;
}

/* ------------------------------------------------------------------ */
/* Import                                                              */
/* ------------------------------------------------------------------ */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function optionalString(v: unknown): string | undefined {
  return typeof v === 'string' && v.length > 0 ? v : undefined;
}

function finiteNumber(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

/**
 * Validates and normalises an imported backup. Throws BackupValidationError
 * with a human-readable message when the file is not a recognised backup.
 */
export function parseBackup(text: string): {
  duas: UnifiedDuaItem[];
  salamRequests: SalamRequest[];
  solatSunat?: SolatSunatItem[];
  souvenirs?: SouvenirItem[];
  kirimProfileJson?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupValidationError('That file is not valid JSON.');
  }

  if (!isRecord(parsed)) {
    throw new BackupValidationError('Backup must be a JSON object.');
  }
  if (parsed.format !== BACKUP_FORMAT) {
    throw new BackupValidationError('This is not an Umrah Companion backup file.');
  }
  if (parsed.version !== BACKUP_VERSION) {
    throw new BackupValidationError(
      `Unsupported backup version: ${String(parsed.version)} (expected ${BACKUP_VERSION}).`,
    );
  }
  if (!Array.isArray(parsed.duas) || !Array.isArray(parsed.salamRequests)) {
    throw new BackupValidationError('Backup is missing the duas or salamRequests list.');
  }

  const now = Date.now();
  const seen = new Set<string>();
  const validLocations = new Set<string>(ALL_LOCATIONS);

  const duas: UnifiedDuaItem[] = parsed.duas.map((raw, index) => {
    if (!isRecord(raw)) throw new BackupValidationError(`Dua #${index + 1} is not an object.`);
    const id = optionalString(raw.id);
    const title = typeof raw.title === 'string' ? raw.title : '';
    if (!id) throw new BackupValidationError(`Dua #${index + 1} is missing its id.`);
    if (seen.has(id)) throw new BackupValidationError(`Duplicate dua id in backup: ${id}`);
    seen.add(id);

    const category = raw.category;
    if (!isDuaCategory(category)) {
      throw new BackupValidationError(
        `Dua "${title || id}" has an unknown category: ${String(category)}`,
      );
    }

    const pinnedLocations: LocationPin[] = Array.isArray(raw.pinnedLocations)
      ? raw.pinnedLocations.filter(
          (p): p is LocationPin => typeof p === 'string' && validLocations.has(p),
        )
      : [];

    const item: UnifiedDuaItem = {
      id,
      title,
      category,
      pinnedLocations: Array.from(new Set(pinnedLocations)),
      isCustom: raw.isCustom !== false,
      isCompleted: raw.isCompleted === true,
      sortOrder: finiteNumber(raw.sortOrder, index),
      createdAt: finiteNumber(raw.createdAt, now),
      updatedAt: finiteNumber(raw.updatedAt, now),
    };

    const arabic = optionalString(raw.arabic);
    if (arabic !== undefined) item.arabic = arabic;
    const backup = optionalString(raw.originalArabicBackup);
    if (backup !== undefined) item.originalArabicBackup = backup;
    const transliteration = optionalString(raw.transliteration);
    if (transliteration !== undefined) item.transliteration = transliteration;
    const translation = optionalString(raw.translation);
    if (translation !== undefined) item.translation = translation;
    const body = optionalString(raw.body);
    if (body !== undefined) item.body = body;
    const requesterName = optionalString(raw.requesterName);
    if (requesterName !== undefined) item.requesterName = requesterName;
    const personalNotes = optionalString(raw.personalNotes);
    if (personalNotes !== undefined) item.personalNotes = personalNotes;
    const sourceCitation = optionalString(raw.sourceCitation);
    if (sourceCitation !== undefined) item.sourceCitation = sourceCitation;
    const sourceUrl = optionalString(raw.sourceUrl);
    if (sourceUrl !== undefined) item.sourceUrl = sourceUrl;
    const placementReason = optionalString(raw.placementReason);
    if (placementReason !== undefined) item.placementReason = placementReason;
    if (typeof raw.isSunnahSpecific === 'boolean') item.isSunnahSpecific = raw.isSunnahSpecific;

    return item;
  });

  const salamSeen = new Set<string>();
  const salamRequests: SalamRequest[] = parsed.salamRequests.map((raw, index) => {
    if (!isRecord(raw)) {
      throw new BackupValidationError(`Salam request #${index + 1} is not an object.`);
    }
    const id = optionalString(raw.id);
    if (!id) throw new BackupValidationError(`Salam request #${index + 1} is missing its id.`);
    if (salamSeen.has(id)) {
      throw new BackupValidationError(`Duplicate salam request id in backup: ${id}`);
    }
    salamSeen.add(id);
    const senderName = typeof raw.senderName === 'string' ? raw.senderName.trim() : '';
    if (!senderName) {
      throw new BackupValidationError(`Salam request #${index + 1} is missing a sender name.`);
    }
    const request: SalamRequest = {
      id,
      senderName,
      isConveyed: raw.isConveyed === true,
      createdAt: finiteNumber(raw.createdAt, now),
    };
    if (typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)) {
      request.updatedAt = raw.updatedAt;
    }
    const note = optionalString(raw.note);
    if (note !== undefined) request.note = note;
    return request;
  });

  let solatSunat: SolatSunatItem[] | undefined;
  if (Array.isArray(parsed.solatSunat)) {
    const solatSeen = new Set<string>();
    solatSunat = parsed.solatSunat.map((raw, index) => {
      if (!isRecord(raw)) {
        throw new BackupValidationError(`Solat Sunat #${index + 1} is not an object.`);
      }
      const id = optionalString(raw.id);
      if (!id) throw new BackupValidationError(`Solat Sunat #${index + 1} is missing its id.`);
      if (solatSeen.has(id)) {
        throw new BackupValidationError(`Duplicate Solat Sunat id in backup: ${id}`);
      }
      solatSeen.add(id);

      const whenFlag = isSolatWhenFlag(raw.whenFlag) ? raw.whenFlag : 'anytime';
      const priority = isSolatPriorityFlag(raw.priority) ? raw.priority : 'travel_personal';
      const whereFlags = Array.isArray(raw.whereFlags)
        ? Array.from(new Set(raw.whereFlags.filter(isSolatWhereFlag)))
        : [];
      const pinnedStages = Array.isArray(raw.pinnedStages)
        ? Array.from(new Set(raw.pinnedStages.filter(isSolatStagePin)))
        : [];

      const item: SolatSunatItem = {
        id,
        title: typeof raw.title === 'string' ? raw.title : '',
        rakaat: typeof raw.rakaat === 'string' && raw.rakaat.trim() ? raw.rakaat : "2 raka'at",
        priority,
        whenFlag,
        whereFlags: whereFlags.length > 0 ? whereFlags : ['anywhere'],
        pinnedStages,
        isCustom: raw.isCustom !== false,
        isCompleted: raw.isCompleted === true,
        sortOrder: finiteNumber(raw.sortOrder, index),
        createdAt: finiteNumber(raw.createdAt, now),
        updatedAt: finiteNumber(raw.updatedAt, now),
      };

      const titleMs = optionalString(raw.titleMs);
      if (titleMs !== undefined) item.titleMs = titleMs;
      const rakaatMs = optionalString(raw.rakaatMs);
      if (rakaatMs !== undefined) item.rakaatMs = rakaatMs;
      const whenNote = optionalString(raw.whenNote);
      if (whenNote !== undefined) item.whenNote = whenNote;
      const whenNoteMs = optionalString(raw.whenNoteMs);
      if (whenNoteMs !== undefined) item.whenNoteMs = whenNoteMs;
      const whereNote = optionalString(raw.whereNote);
      if (whereNote !== undefined) item.whereNote = whereNote;
      const whereNoteMs = optionalString(raw.whereNoteMs);
      if (whereNoteMs !== undefined) item.whereNoteMs = whereNoteMs;
      const niatArabic = optionalString(raw.niatArabic);
      if (niatArabic !== undefined) item.niatArabic = niatArabic;
      const niatTransliteration = optionalString(raw.niatTransliteration);
      if (niatTransliteration !== undefined) item.niatTransliteration = niatTransliteration;
      const niatMeaning = optionalString(raw.niatMeaning);
      if (niatMeaning !== undefined) item.niatMeaning = niatMeaning;
      const niatMeaningMs = optionalString(raw.niatMeaningMs);
      if (niatMeaningMs !== undefined) item.niatMeaningMs = niatMeaningMs;
      const recommendedSurahs = optionalString(raw.recommendedSurahs);
      if (recommendedSurahs !== undefined) item.recommendedSurahs = recommendedSurahs;
      const recommendedSurahsMs = optionalString(raw.recommendedSurahsMs);
      if (recommendedSurahsMs !== undefined) item.recommendedSurahsMs = recommendedSurahsMs;
      const notes = optionalString(raw.notes);
      if (notes !== undefined) item.notes = notes;
      const notesMs = optionalString(raw.notesMs);
      if (notesMs !== undefined) item.notesMs = notesMs;
      const sourceCitation = optionalString(raw.sourceCitation);
      if (sourceCitation !== undefined) item.sourceCitation = sourceCitation;

      return item;
    });
  }

  let souvenirs: SouvenirItem[] | undefined;
  if (Array.isArray(parsed.souvenirs)) {
    const souvenirSeen = new Set<string>();
    souvenirs = parsed.souvenirs.map((raw, index) => {
      if (!isRecord(raw)) {
        throw new BackupValidationError(`Souvenir #${index + 1} is not an object.`);
      }
      const id = optionalString(raw.id);
      if (!id) throw new BackupValidationError(`Souvenir #${index + 1} is missing its id.`);
      if (souvenirSeen.has(id)) {
        throw new BackupValidationError(`Duplicate souvenir id in backup: ${id}`);
      }
      souvenirSeen.add(id);

      const name = typeof raw.name === 'string' ? raw.name.trim() : '';
      if (!name) throw new BackupValidationError(`Souvenir #${index + 1} is missing its name.`);

      const kind = isSouvenirKind(raw.kind) ? raw.kind : 'self';
      const city = isSouvenirCity(raw.city) ? raw.city : 'any';
      const status = isSouvenirStatus(raw.status) ? raw.status : 'to_buy';
      const quantity = Math.max(1, Math.floor(finiteNumber(raw.quantity, 1)));

      const item: SouvenirItem = {
        id,
        name,
        kind,
        quantity,
        city,
        status: kind === 'self' && status === 'handed_over' ? 'packed' : status,
        createdAt: finiteNumber(raw.createdAt, now),
        updatedAt: finiteNumber(raw.updatedAt, now),
      };

      const personName = optionalString(raw.personName);
      if (personName !== undefined && kind !== 'self') item.personName = personName;
      const unit = optionalString(raw.unit);
      if (unit !== undefined) item.unit = unit;
      const shopHint = optionalString(raw.shopHint);
      if (shopHint !== undefined) item.shopHint = shopHint;
      if (typeof raw.priceSar === 'number' && Number.isFinite(raw.priceSar) && raw.priceSar >= 0) {
        item.priceSar = Math.round(raw.priceSar * 100) / 100;
      }
      if (kind === 'requested' && isSouvenirPaymentStatus(raw.paymentStatus)) {
        item.paymentStatus = raw.paymentStatus;
      }
      const note = optionalString(raw.note);
      if (note !== undefined) item.note = note;

      return item;
    });
  }

  const kirimProfileJson = optionalString(parsed.kirimProfileJson);
  return { duas, salamRequests, solatSunat, souvenirs, kirimProfileJson };
}

/**
 * Replaces the entire vault with the contents of a validated backup, in a
 * single IndexedDB transaction. Nothing is touched if parsing fails.
 */
export async function importBackupText(text: string): Promise<BackupCounts> {
  const { duas, salamRequests, solatSunat, souvenirs, kirimProfileJson } = parseBackup(text);

  await db.transaction(
    'rw',
    [db.duas, db.salamRequests, db.solatSunat, db.souvenirs, db.meta],
    async () => {
      await db.duas.clear();
      await db.salamRequests.clear();
      if (duas.length > 0) await db.duas.bulkAdd(duas);
      if (salamRequests.length > 0) await db.salamRequests.bulkAdd(salamRequests);
      if (solatSunat !== undefined) {
        await db.solatSunat.clear();
        if (solatSunat.length > 0) await db.solatSunat.bulkAdd(solatSunat);
        await db.meta.put({ key: SOLAT_SEED_META_KEY, value: SOLAT_SEED_VERSION });
      }
      if (souvenirs !== undefined) {
        await db.souvenirs.clear();
        if (souvenirs.length > 0) await db.souvenirs.bulkAdd(souvenirs);
      }
      if (kirimProfileJson) {
        await db.meta.put({ key: KIRIM_PROFILE_META_KEY, value: kirimProfileJson });
      }
      await db.meta.delete(VAULT_SYNC_TOMBSTONES_KEY);
      // A restored backup is authoritative: mark the current seed version as
      // done so verified entries the backup intentionally lacks are not re-added.
      // A future app update that bumps SEED_VERSION can still add new entries.
      await db.meta.put({ key: SEED_META_KEY, value: SEED_VERSION });
    },
  );

  return {
    duas: duas.length,
    salamRequests: salamRequests.length,
    solatSunat: solatSunat?.length ?? 0,
    souvenirs: souvenirs?.length ?? 0,
  };
}

/** Diagnostics for the backup panel: counts that will be exported. */
export async function getVaultCounts(): Promise<BackupCounts & { withContent: number }> {
  const [duas, salamCount, solatCount, souvenirCount] = await Promise.all([
    db.duas.toArray(),
    db.salamRequests.count(),
    db.solatSunat.count(),
    db.souvenirs.count(),
  ]);
  return {
    duas: duas.length,
    salamRequests: salamCount,
    solatSunat: solatCount,
    souvenirs: souvenirCount,
    withContent: duas.filter(hasDuaContent).length,
  };
}

/** Human-readable location list for previews/diagnostics. */
export function describeLocations(locations: LocationPin[]): string {
  return locations.map((l) => LOCATION_LABELS[l]).join(', ');
}

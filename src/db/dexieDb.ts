import Dexie, { type Table } from 'dexie';
import type {
  RitualProgressState,
  SalamRequest,
  UnifiedDuaItem,
} from '../types/umrah';

/** Single-row table for the in-progress ritual state (Phase 3). */
export type RitualProgressRecord = RitualProgressState & { id: 'current' };

/** Offline document blobs (permits, boarding passes, visa) — Phase 4. */
export interface TravelDoc {
  id: string;
  name: string;
  kind: 'rawdah_permit' | 'boarding_pass' | 'visa' | 'other';
  blob: Blob;
  mimeType: string;
  createdAt: number;
}

/** Small key/value store for seed versions and migration flags. */
export interface AppMeta {
  key: string;
  value: string;
}

export class UmrahDatabase extends Dexie {
  duas!: Table<UnifiedDuaItem, string>;
  salamRequests!: Table<SalamRequest, string>;
  ritualState!: Table<RitualProgressRecord, string>;
  travelDocs!: Table<TravelDoc, string>;
  meta!: Table<AppMeta, string>;

  constructor() {
    super('umrah-companion');

    this.version(1).stores({
      // Multi-entry index on pinnedLocations lets the ritual screens query
      // "duas pinned to this stage" cheaply.
      duas: 'id, category, sortOrder, isCompleted, isCustom, updatedAt, *pinnedLocations',
      salamRequests: 'id, isConveyed, createdAt',
      ritualState: 'id',
      travelDocs: 'id, kind, createdAt',
      meta: 'key',
    });
  }
}

export const db = new UmrahDatabase();

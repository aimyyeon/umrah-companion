import Dexie, { type Table } from 'dexie';
import type {
  RitualProgressState,
  SalamRequest,
  SolatSunatItem,
  SouvenirItem,
  UnifiedDuaItem,
} from '../types/umrah';

/** Rawdah pre-entry / execution ticks (Phase 3). */
export interface RawdahChecklistState {
  permitReady: boolean;
  wuduConfirmed: boolean;
  gateNoteReviewed: boolean;
  prayedTwoRakaat: boolean;
}

/**
 * Single-row ritual state. Extends the PRD `RitualProgressState` with the few
 * extra local flags the Phase 3 engine needs (completion markers, Tahallul
 * verification ticks and the Rawdah checklist). The PRD fields keep their
 * original names and ranges.
 */
export interface RitualRecord extends RitualProgressState {
  id: 'current';
  tawafCompleted: boolean;
  saiCompleted: boolean;
  tahallulStrands: boolean;
  tahallulAurah: boolean;
  rawdahChecklist: RawdahChecklistState;
  rawdahGateNote: string;
}

/** Offline document blobs (permits, boarding passes, visa) — Phase 4. */
export interface TravelDoc {
  id: string;
  name: string;
  kind: 'rawdah_permit' | 'boarding_pass' | 'visa' | 'other';
  blob: Blob;
  mimeType: string;
  createdAt: number;
}

/** Dynamic Saudi travel logistics checklist items (Module 1, Tab C). */
export type LogisticsCategory = 'nusuk' | 'zamzam' | 'medications' | 'power_bank' | 'packing';

export interface LogisticsItem {
  id: string;
  category: LogisticsCategory;
  title: string;
  note?: string;
  isChecked: boolean;
  isCustom: boolean;
  sortOrder: number;
  createdAt: number;
}

/** Persisted read status for Seerah entries (Module 4). */
export interface SeerahReadRecord {
  id: string;
  readAt: number;
}

/** Hotel taxi cards shown full-screen in Arabic + English (Module 5). */
export interface TaxiCard {
  id: string;
  city: 'Makkah' | 'Madinah' | 'Taif' | 'Jeddah' | 'Other';
  hotelNameEnglish: string;
  hotelNameArabic: string;
  addressEnglish?: string;
  addressArabic?: string;
  sortOrder: number;
  updatedAt: number;
}

/** Emergency & trip contacts (Module 5). */
export interface EmergencyContact {
  id: string;
  label: string;
  role: 'saudi_emergency' | 'mutawif' | 'companion' | 'embassy' | 'other';
  phone: string;
  note?: string;
  sortOrder: number;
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
  ritualState!: Table<RitualRecord, string>;
  travelDocs!: Table<TravelDoc, string>;
  logisticsItems!: Table<LogisticsItem, string>;
  seerahRead!: Table<SeerahReadRecord, string>;
  taxiCards!: Table<TaxiCard, string>;
  emergencyContacts!: Table<EmergencyContact, string>;
  solatSunat!: Table<SolatSunatItem, string>;
  souvenirs!: Table<SouvenirItem, string>;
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

    this.version(2).stores({
      duas: 'id, category, sortOrder, isCompleted, isCustom, updatedAt, *pinnedLocations',
      salamRequests: 'id, isConveyed, createdAt',
      ritualState: 'id',
      travelDocs: 'id, kind, createdAt',
      logisticsItems: 'id, category, sortOrder, isChecked, createdAt',
      seerahRead: 'id, readAt',
      taxiCards: 'id, sortOrder, updatedAt',
      emergencyContacts: 'id, sortOrder, createdAt',
      meta: 'key',
    });

    this.version(3).stores({
      duas: 'id, category, sortOrder, isCompleted, isCustom, updatedAt, *pinnedLocations',
      salamRequests: 'id, isConveyed, createdAt',
      ritualState: 'id',
      travelDocs: 'id, kind, createdAt',
      logisticsItems: 'id, category, sortOrder, isChecked, createdAt',
      seerahRead: 'id, readAt',
      taxiCards: 'id, sortOrder, updatedAt',
      emergencyContacts: 'id, sortOrder, createdAt',
      solatSunat:
        'id, whenFlag, priority, sortOrder, isCompleted, isCustom, updatedAt, *whereFlags, *pinnedStages',
      meta: 'key',
    });

    this.version(4).stores({
      duas: 'id, category, sortOrder, isCompleted, isCustom, updatedAt, *pinnedLocations',
      salamRequests: 'id, isConveyed, createdAt',
      ritualState: 'id',
      travelDocs: 'id, kind, createdAt',
      logisticsItems: 'id, category, sortOrder, isChecked, createdAt',
      seerahRead: 'id, readAt',
      taxiCards: 'id, sortOrder, updatedAt',
      emergencyContacts: 'id, sortOrder, createdAt',
      solatSunat:
        'id, whenFlag, priority, sortOrder, isCompleted, isCustom, updatedAt, *whereFlags, *pinnedStages',
      souvenirs: 'id, kind, city, status, createdAt, updatedAt',
      meta: 'key',
    });
  }
}

export const db = new UmrahDatabase();

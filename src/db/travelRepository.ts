import {
  db,
  type EmergencyContact,
  type LogisticsCategory,
  type LogisticsItem,
  type TaxiCard,
  type TravelDoc,
} from './dexieDb';
import { uid } from '../lib/id';

/* ------------------------------------------------------------------ */
/* Logistics Checklist (Module 1, Tab C)                               */
/* ------------------------------------------------------------------ */

const LOGISTICS_SEED_KEY = 'logistics.seedVersion';
const LOGISTICS_SEED_VERSION = '1';

const STARTER_LOGISTICS: Omit<LogisticsItem, 'createdAt'>[] = [
  {
    id: 'log-nusuk-app',
    category: 'nusuk',
    title: 'Nusuk app installed & Rawdah permit slot booked',
    note: 'Save a screenshot of the QR permit in the Emergency Drawer (Offline Docs) in case mobile data drops inside Masjid an-Nabawi.',
    isChecked: false,
    isCustom: false,
    sortOrder: 0,
  },
  {
    id: 'log-zamzam-5l',
    category: 'zamzam',
    title: 'Confirm airline 5L Zamzam check-in policy',
    note: 'Official boxed 5L Zamzam bottles are sold at Jeddah / Madinah airport counters; confirm whether your airline includes it free or charges an allowance.',
    isChecked: false,
    isCustom: false,
    sortOrder: 1,
  },
  {
    id: 'log-meds-prescription',
    category: 'medications',
    title: 'Verify Saudi prohibited medications & pack prescriptions',
    note: 'Keep doctor prescriptions / letters in original labelled packaging for controlled or regular medication.',
    isChecked: false,
    isCustom: false,
    sortOrder: 2,
  },
  {
    id: 'log-powerbank-cabin',
    category: 'power_bank',
    title: 'Power bank in cabin carry-on only (check Wh limit)',
    note: 'Most airlines restrict power banks to cabin baggage (typically ≤100Wh / ~27,000mAh without special approval) and prohibit checked luggage.',
    isChecked: false,
    isCustom: false,
    sortOrder: 3,
  },
  {
    id: 'log-packing-ihram',
    category: 'packing',
    title: 'Ihram attire, unscented toiletries & comfortable sandals',
    note: 'Unscented soap / lip balm, shoe drawstring bag for the mosque, and a small pair of scissors (in checked baggage) for Tahallul.',
    isChecked: false,
    isCustom: false,
    sortOrder: 4,
  },
  {
    id: 'log-packing-backup',
    category: 'packing',
    title: 'Export Dua Vault JSON backup before departure',
    note: 'In My Duas → Export backup so your personal duas and Salam entrustments have a spare copy.',
    isChecked: false,
    isCustom: false,
    sortOrder: 5,
  },
];

export async function ensureStarterLogistics(): Promise<void> {
  await db.transaction('rw', db.logisticsItems, db.meta, async () => {
    const marker = await db.meta.get(LOGISTICS_SEED_KEY);
    if (marker?.value === LOGISTICS_SEED_VERSION) return;

    const existingCount = await db.logisticsItems.count();
    if (existingCount === 0) {
      const now = Date.now();
      await db.logisticsItems.bulkAdd(
        STARTER_LOGISTICS.map((item) => ({ ...item, createdAt: now })),
      );
    }
    await db.meta.put({ key: LOGISTICS_SEED_KEY, value: LOGISTICS_SEED_VERSION });
  });
}

export async function addLogisticsItem(
  title: string,
  category: LogisticsCategory,
  note?: string,
): Promise<LogisticsItem> {
  const existing = await db.logisticsItems.orderBy('sortOrder').toArray();
  const maxSort = existing.reduce((max, item) => Math.max(max, item.sortOrder), -1);
  const item: LogisticsItem = {
    id: `log-${uid()}`,
    category,
    title: title.trim(),
    note: note?.trim() ? note.trim() : undefined,
    isChecked: false,
    isCustom: true,
    sortOrder: maxSort + 1,
    createdAt: Date.now(),
  };
  await db.logisticsItems.add(item);
  return item;
}

export async function toggleLogisticsItem(id: string, isChecked: boolean): Promise<void> {
  await db.logisticsItems.update(id, { isChecked });
}

export async function deleteLogisticsItem(id: string): Promise<void> {
  await db.logisticsItems.delete(id);
}

export async function resetLogisticsChecks(): Promise<void> {
  await db.logisticsItems.toCollection().modify({ isChecked: false });
}

/* ------------------------------------------------------------------ */
/* Seerah Read Progress (Module 4)                                     */
/* ------------------------------------------------------------------ */

export async function setSeerahRead(id: string, isRead: boolean): Promise<void> {
  if (isRead) {
    await db.seerahRead.put({ id, readAt: Date.now() });
  } else {
    await db.seerahRead.delete(id);
  }
}

/* ------------------------------------------------------------------ */
/* Emergency Drawer — Taxi Cards, Contacts, Travel Docs (Module 5)     */
/* ------------------------------------------------------------------ */

const EMERGENCY_SEED_KEY = 'emergency.seedVersion';
const EMERGENCY_SEED_VERSION = '1';

const STARTER_TAXI_CARDS: Omit<TaxiCard, 'updatedAt'>[] = [
  {
    id: 'taxi-makkah',
    city: 'Makkah',
    hotelNameEnglish: '',
    hotelNameArabic: '',
    addressEnglish: '',
    addressArabic: '',
    sortOrder: 0,
  },
  {
    id: 'taxi-madinah',
    city: 'Madinah',
    hotelNameEnglish: '',
    hotelNameArabic: '',
    addressEnglish: '',
    addressArabic: '',
    sortOrder: 1,
  },
];

const STARTER_CONTACTS: Omit<EmergencyContact, 'createdAt'>[] = [
  {
    id: 'contact-saudi-911',
    label: 'Saudi Unified Emergency',
    role: 'saudi_emergency',
    phone: '911',
    note: 'Police, emergency & general assistance in Makkah / Riyadh / Eastern Province',
    sortOrder: 0,
  },
  {
    id: 'contact-saudi-997',
    label: 'Saudi Red Crescent (Ambulance)',
    role: 'saudi_emergency',
    phone: '997',
    note: 'Medical emergency / ambulance',
    sortOrder: 1,
  },
  {
    id: 'contact-mutawif',
    label: 'Mutawif / Group Leader',
    role: 'mutawif',
    phone: '',
    note: 'Tap edit to enter your Mutawif or travel agency hotline before flying',
    sortOrder: 2,
  },
  {
    id: 'contact-companion',
    label: 'Travel Companion',
    role: 'companion',
    phone: '',
    note: 'Family member or room partner',
    sortOrder: 3,
  },
  {
    id: 'contact-embassy-jeddah',
    label: 'Consulate General of Malaysia (Jeddah)',
    role: 'embassy',
    phone: '',
    note: 'Add the current official consulate / embassy duty number before departure',
    sortOrder: 4,
  },
];

export async function ensureStarterEmergencyData(): Promise<void> {
  await db.transaction('rw', db.taxiCards, db.emergencyContacts, db.meta, async () => {
    const marker = await db.meta.get(EMERGENCY_SEED_KEY);
    if (marker?.value === EMERGENCY_SEED_VERSION) return;

    const now = Date.now();
    if ((await db.taxiCards.count()) === 0) {
      await db.taxiCards.bulkAdd(STARTER_TAXI_CARDS.map((c) => ({ ...c, updatedAt: now })));
    }
    if ((await db.emergencyContacts.count()) === 0) {
      await db.emergencyContacts.bulkAdd(STARTER_CONTACTS.map((c) => ({ ...c, createdAt: now })));
    }
    await db.meta.put({ key: EMERGENCY_SEED_KEY, value: EMERGENCY_SEED_VERSION });
  });
}

export async function saveTaxiCard(card: TaxiCard): Promise<void> {
  await db.taxiCards.put({ ...card, updatedAt: Date.now() });
}

export async function addTaxiCard(city: TaxiCard['city'] = 'Other'): Promise<TaxiCard> {
  const existing = await db.taxiCards.orderBy('sortOrder').toArray();
  const maxSort = existing.reduce((max, item) => Math.max(max, item.sortOrder), -1);
  const card: TaxiCard = {
    id: `taxi-${uid()}`,
    city,
    hotelNameEnglish: '',
    hotelNameArabic: '',
    addressEnglish: '',
    addressArabic: '',
    sortOrder: maxSort + 1,
    updatedAt: Date.now(),
  };
  await db.taxiCards.add(card);
  return card;
}

export async function deleteTaxiCard(id: string): Promise<void> {
  await db.taxiCards.delete(id);
}

export async function saveEmergencyContact(contact: EmergencyContact): Promise<void> {
  await db.emergencyContacts.put(contact);
}

export async function addEmergencyContact(
  data: Pick<EmergencyContact, 'label' | 'role' | 'phone' | 'note'>,
): Promise<EmergencyContact> {
  const existing = await db.emergencyContacts.orderBy('sortOrder').toArray();
  const maxSort = existing.reduce((max, item) => Math.max(max, item.sortOrder), -1);
  const contact: EmergencyContact = {
    id: `contact-${uid()}`,
    label: data.label.trim(),
    role: data.role,
    phone: data.phone.trim(),
    note: data.note?.trim() ? data.note.trim() : undefined,
    sortOrder: maxSort + 1,
    createdAt: Date.now(),
  };
  await db.emergencyContacts.add(contact);
  return contact;
}

export async function deleteEmergencyContact(id: string): Promise<void> {
  await db.emergencyContacts.delete(id);
}

export async function saveTravelDoc(
  file: Blob,
  name: string,
  kind: TravelDoc['kind'],
  mimeType?: string,
): Promise<TravelDoc> {
  const doc: TravelDoc = {
    id: `doc-${uid()}`,
    name: name.trim() || 'Saved document',
    kind,
    blob: file,
    mimeType: mimeType || file.type || 'image/png',
    createdAt: Date.now(),
  };
  await db.travelDocs.add(doc);
  return doc;
}

export async function deleteTravelDoc(id: string): Promise<void> {
  await db.travelDocs.delete(id);
}

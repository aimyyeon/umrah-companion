import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CarTaxiFront,
  FileImage,
  Maximize2,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ArabicText } from './ArabicText';
import { Sheet } from './Sheet';
import { useEmergencyDrawer, type EmergencyTab } from '../context/EmergencyDrawerContext';
import { db, type EmergencyContact, type TaxiCard, type TravelDoc } from '../db/dexieDb';
import {
  addEmergencyContact,
  addTaxiCard,
  deleteEmergencyContact,
  deleteTaxiCard,
  deleteTravelDoc,
  ensureStarterEmergencyData,
  saveEmergencyContact,
  saveTaxiCard,
  saveTravelDoc,
} from '../db/travelRepository';

const DOC_KIND_LABELS: Record<TravelDoc['kind'], string> = {
  rawdah_permit: 'Nusuk Rawdah Permit',
  boarding_pass: 'Boarding Pass',
  visa: 'Visa Copy',
  other: 'Other Document',
};

const CONTACT_ROLE_LABELS: Record<EmergencyContact['role'], string> = {
  saudi_emergency: 'Saudi Emergency',
  mutawif: 'Mutawif / Group',
  companion: 'Companion',
  embassy: 'Embassy / Consulate',
  other: 'Other',
};

const tabBtnClass = (active: boolean) =>
  [
    'tap-target flex items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-colors',
    active ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
  ].join(' ');

function BlobImage({
  blob,
  alt,
  className = '',
}: {
  blob: Blob;
  alt: string;
  className?: string;
}) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);

  if (!url) return null;
  return <img src={url} alt={alt} className={className} />;
}

/**
 * Full-screen high-contrast Arabic Taxi Card overlay to show directly to drivers.
 */
function FullScreenTaxiView({ card, onClose }: { card: TaxiCard; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen Arabic taxi card"
      className="fixed inset-0 z-[70] flex flex-col justify-between bg-white p-6 text-black"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full border border-neutral-300 bg-neutral-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-neutral-700">
          {card.city} &middot; Taxi Card
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close full-screen taxi card"
          className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-neutral-100 px-3.5 text-sm font-bold text-black hover:bg-neutral-200"
        >
          <X aria-hidden="true" size={20} />
          Close
        </button>
      </div>

      <div className="my-auto space-y-6 py-6 text-center">
        {card.hotelNameArabic.trim() ? (
          <ArabicText
            as="p"
            className="text-center font-bold text-black"
            style={{ fontSize: 'clamp(34px, 9vw, 52px)', lineHeight: 1.85 }}
          >
            {card.hotelNameArabic}
          </ArabicText>
        ) : (
          <p className="text-sm italic text-neutral-500">
            No Arabic hotel name entered yet.
          </p>
        )}

        {card.addressArabic?.trim() && (
          <ArabicText
            as="p"
            className="text-center text-neutral-800"
            style={{ fontSize: 'clamp(24px, 6vw, 34px)', lineHeight: 1.9 }}
          >
            {card.addressArabic}
          </ArabicText>
        )}

        <div className="mx-auto max-w-md border-t border-neutral-200 pt-5">
          {card.hotelNameEnglish.trim() && (
            <p className="text-2xl font-extrabold tracking-tight text-black">
              {card.hotelNameEnglish}
            </p>
          )}
          {card.addressEnglish?.trim() && (
            <p className="mt-1.5 text-base leading-relaxed text-neutral-700">
              {card.addressEnglish}
            </p>
          )}
        </div>
      </div>

      <p className="text-center text-xs font-medium text-neutral-500">
        Show this screen directly to your driver. Works 100% offline.
      </p>
    </div>
  );
}

/**
 * Full-screen offline image viewer for saved permits, boarding passes and visas.
 */
function FullScreenDocViewer({ doc, onClose }: { doc: TravelDoc; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Viewing document: ${doc.name}`}
      className="fixed inset-0 z-[70] flex flex-col bg-black text-white"
    >
      <header className="safe-top flex items-center justify-between gap-3 border-b border-neutral-800 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{doc.name}</p>
          <p className="text-xs text-neutral-400">{DOC_KIND_LABELS[doc.kind]}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close document viewer"
          className="tap-target inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-xs font-bold text-white"
        >
          <X aria-hidden="true" size={18} />
          Close
        </button>
      </header>

      <div className="flex flex-1 items-center justify-center overflow-auto p-4">
        <BlobImage
          blob={doc.blob}
          alt={doc.name}
          className="max-h-full max-w-full rounded-xl object-contain"
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Taxi Cards Tab                                                      */
/* ------------------------------------------------------------------ */

function TaxiCardsTab({ onFullScreen }: { onFullScreen: (card: TaxiCard) => void }) {
  const cards = useLiveQuery(() => db.taxiCards.orderBy('sortOrder').toArray(), []);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TaxiCard | null>(null);

  const list = cards ?? [];

  const startEdit = (card: TaxiCard) => {
    setEditingId(card.id);
    setDraft({ ...card });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    await saveTaxiCard({
      ...draft,
      hotelNameEnglish: draft.hotelNameEnglish.trim(),
      hotelNameArabic: draft.hotelNameArabic.trim(),
      addressEnglish: draft.addressEnglish?.trim() || '',
      addressArabic: draft.addressArabic?.trim() || '',
    });
    setEditingId(null);
    setDraft(null);
  };

  const handleAdd = async () => {
    const created = await addTaxiCard('Makkah');
    startEdit(created);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs leading-relaxed text-muted">
          Save your Makkah &amp; Madinah hotels in Arabic + English to show taxi drivers full-screen.
        </p>
        <button
          type="button"
          onClick={() => void handleAdd()}
          className="tap-target inline-flex shrink-0 items-center gap-1 rounded-xl border border-line bg-bg px-3 text-xs font-bold text-fg hover:border-accent"
        >
          <Plus aria-hidden="true" size={16} />
          Add hotel
        </button>
      </div>

      {list.map((card) => {
        const isEditing = editingId === card.id && draft !== null;
        const hasContent = Boolean(card.hotelNameArabic.trim() || card.hotelNameEnglish.trim());

        if (isEditing && draft) {
          return (
            <form
              key={card.id}
              onSubmit={(e) => void handleSave(e)}
              className="space-y-2.5 rounded-2xl border border-accent bg-bg p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <select
                  value={draft.city}
                  onChange={(e) =>
                    setDraft({ ...draft, city: e.target.value as TaxiCard['city'] })
                  }
                  aria-label="City"
                  className="min-h-[42px] rounded-xl border border-line bg-surface px-3 text-xs font-bold text-fg"
                >
                  {(['Makkah', 'Madinah', 'Taif', 'Jeddah', 'Other'] as const).map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                {list.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      void deleteTaxiCard(card.id);
                      setEditingId(null);
                      setDraft(null);
                    }}
                    aria-label={`Delete ${card.city} taxi card`}
                    className="tap-target flex items-center justify-center rounded-xl text-muted hover:text-danger"
                  >
                    <Trash2 aria-hidden="true" size={17} />
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">
                  Hotel name (Arabic — shown largest)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  lang="ar"
                  value={draft.hotelNameArabic}
                  onChange={(e) => setDraft({ ...draft, hotelNameArabic: e.target.value })}
                  placeholder="اسم الفندق بالعربية"
                  className="arabic-text mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">
                  Address / landmark (Arabic, optional)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  lang="ar"
                  value={draft.addressArabic ?? ''}
                  onChange={(e) => setDraft({ ...draft, addressArabic: e.target.value })}
                  placeholder="العنوان أو أقرب معلم"
                  className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-right text-base text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">
                  Hotel name (English)
                </label>
                <input
                  type="text"
                  value={draft.hotelNameEnglish}
                  onChange={(e) => setDraft({ ...draft, hotelNameEnglish: e.target.value })}
                  placeholder="e.g. Pullman Zamzam Makkah"
                  className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">
                  Address / landmark (English, optional)
                </label>
                <input
                  type="text"
                  value={draft.addressEnglish ?? ''}
                  onChange={(e) => setDraft({ ...draft, addressEnglish: e.target.value })}
                  placeholder="e.g. Abraj Al Bait, King Abdul Aziz Gate"
                  className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="tap-target flex-1 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg"
                >
                  Save taxi card
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setDraft(null);
                  }}
                  className="tap-target rounded-xl border border-line bg-surface px-4 text-sm font-bold text-fg"
                >
                  Cancel
                </button>
              </div>
            </form>
          );
        }

        return (
          <article key={card.id} className="rounded-2xl border border-line bg-bg p-3.5">
            <div className="flex items-start justify-between gap-2">
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-accent">
                {card.city}
              </span>
              <button
                type="button"
                onClick={() => startEdit(card)}
                aria-label={`Edit ${card.city} hotel taxi card`}
                className="tap-target -mr-2 -mt-2 flex items-center justify-center rounded-xl text-muted hover:text-fg"
              >
                <Pencil aria-hidden="true" size={17} />
              </button>
            </div>

            {hasContent ? (
              <div className="mt-2 space-y-1.5">
                {card.hotelNameArabic && (
                  <ArabicText as="p" className="font-bold">
                    {card.hotelNameArabic}
                  </ArabicText>
                )}
                {card.hotelNameEnglish && (
                  <p className="text-sm font-bold text-fg">{card.hotelNameEnglish}</p>
                )}
                {card.addressEnglish && (
                  <p className="text-xs text-muted">{card.addressEnglish}</p>
                )}
                <button
                  type="button"
                  onClick={() => onFullScreen(card)}
                  className="tap-target mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
                >
                  <Maximize2 aria-hidden="true" size={17} />
                  Show full-screen to driver
                </button>
              </div>
            ) : (
              <div className="mt-2">
                <p className="text-xs leading-relaxed text-muted">
                  No hotel entered for {card.city} yet.
                </p>
                <button
                  type="button"
                  onClick={() => startEdit(card)}
                  className="tap-target mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-xs font-bold text-fg hover:border-accent"
                >
                  <Pencil aria-hidden="true" size={15} />
                  Add {card.city} hotel details
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Emergency Contacts Tab                                              */
/* ------------------------------------------------------------------ */

function ContactsTab() {
  const contacts = useLiveQuery(() => db.emergencyContacts.orderBy('sortOrder').toArray(), []);
  const [editing, setEditing] = useState<EmergencyContact | null>(null);
  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newRole, setNewRole] = useState<EmergencyContact['role']>('companion');
  const [newPhone, setNewPhone] = useState('');
  const [newNote, setNewNote] = useState('');

  const list = contacts ?? [];

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.label.trim()) return;
    await saveEmergencyContact({
      ...editing,
      label: editing.label.trim(),
      phone: editing.phone.trim(),
      note: editing.note?.trim() ? editing.note.trim() : undefined,
    });
    setEditing(null);
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    await addEmergencyContact({
      label: newLabel,
      role: newRole,
      phone: newPhone,
      note: newNote,
    });
    setNewLabel('');
    setNewPhone('');
    setNewNote('');
    setAdding(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs leading-relaxed text-muted">
          Tap Call to dial immediately. Fill in your Mutawif, companion &amp; Embassy numbers before
          flying.
        </p>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="tap-target inline-flex shrink-0 items-center gap-1 rounded-xl border border-line bg-bg px-3 text-xs font-bold text-fg hover:border-accent"
        >
          <Plus aria-hidden="true" size={16} />
          Add
        </button>
      </div>

      {adding && (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="space-y-2 rounded-2xl border border-accent bg-bg p-3.5"
        >
          <p className="text-xs font-bold uppercase tracking-wide text-accent">New contact</p>
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Name / title (e.g. Ustaz Hakim — Mutawif)"
            required
            className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-fg focus:border-accent focus:outline-none"
          />
          <div className="flex gap-2">
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as EmergencyContact['role'])}
              aria-label="Contact role"
              className="min-h-[44px] flex-1 rounded-xl border border-line bg-surface px-2.5 text-xs font-bold text-fg"
            >
              {(Object.keys(CONTACT_ROLE_LABELS) as EmergencyContact['role'][]).map((role) => (
                <option key={role} value={role}>
                  {CONTACT_ROLE_LABELS[role]}
                </option>
              ))}
            </select>
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+966 5x xxx xxxx"
              className="flex-1 rounded-xl border border-line bg-surface px-3 py-2 text-base text-fg focus:border-accent focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Optional note"
            className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="tap-target flex-1 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg"
            >
              Save contact
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="tap-target rounded-xl border border-line bg-surface px-4 text-sm font-bold text-fg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <ul className="space-y-2.5">
        {list.map((contact) => {
          const isEditing = editing?.id === contact.id;
          if (isEditing && editing) {
            return (
              <li key={contact.id}>
                <form
                  onSubmit={(e) => void handleSaveEdit(e)}
                  className="space-y-2 rounded-2xl border border-accent bg-bg p-3.5"
                >
                  <input
                    type="text"
                    value={editing.label}
                    onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                    aria-label="Contact label"
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-base font-semibold text-fg focus:border-accent focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={editing.phone}
                    onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                    placeholder="Phone number (e.g. +966 ...)"
                    aria-label="Phone number"
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-fg focus:border-accent focus:outline-none"
                  />
                  <input
                    type="text"
                    value={editing.note ?? ''}
                    onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                    placeholder="Optional note"
                    aria-label="Contact note"
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="tap-target flex-1 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className="tap-target rounded-xl border border-line bg-surface px-3 text-sm font-bold text-fg"
                    >
                      Cancel
                    </button>
                    {contact.role !== 'saudi_emergency' && (
                      <button
                        type="button"
                        onClick={() => {
                          void deleteEmergencyContact(contact.id);
                          setEditing(null);
                        }}
                        aria-label={`Delete ${contact.label}`}
                        className="tap-target flex items-center justify-center rounded-xl border border-danger/40 px-3 text-danger"
                      >
                        <Trash2 aria-hidden="true" size={17} />
                      </button>
                    )}
                  </div>
                </form>
              </li>
            );
          }

          const hasPhone = contact.phone.trim().length > 0;
          return (
            <li
              key={contact.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-bg p-3.5"
            >
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                  {CONTACT_ROLE_LABELS[contact.role]}
                </span>
                <p className="mt-1 text-sm font-bold text-fg break-words">{contact.label}</p>
                {hasPhone ? (
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-accent">
                    {contact.phone}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs italic text-muted">No number saved yet</p>
                )}
                {contact.note && (
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{contact.note}</p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditing({ ...contact })}
                  aria-label={`Edit ${contact.label}`}
                  className="tap-target flex items-center justify-center rounded-xl text-muted hover:text-fg"
                >
                  <Pencil aria-hidden="true" size={17} />
                </button>
                {hasPhone && (
                  <a
                    href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                    aria-label={`Call ${contact.label}`}
                    className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-bold text-accent-fg transition-opacity hover:opacity-90"
                  >
                    <Phone aria-hidden="true" size={16} />
                    Call
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Offline Document Vault Tab (IndexedDB Blobs)                        */
/* ------------------------------------------------------------------ */

function DocsTab({
  focusDocKind,
  onViewDoc,
}: {
  focusDocKind: 'rawdah_permit' | null;
  onViewDoc: (doc: TravelDoc) => void;
}) {
  const docs = useLiveQuery(() => db.travelDocs.orderBy('createdAt').reverse().toArray(), []);
  const [kind, setKind] = useState<TravelDoc['kind']>(focusDocKind ?? 'rawdah_permit');
  const [docName, setDocName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusDocKind) setKind(focusDocKind);
  }, [focusDocKind]);

  const sortedDocs = useMemo(() => {
    const list = docs ?? [];
    if (!focusDocKind) return list;
    // Float matching Rawdah permits to the very top when opened from /ritual/rawdah
    return [...list].sort((a, b) => {
      const aMatch = a.kind === focusDocKind ? 0 : 1;
      const bMatch = b.kind === focusDocKind ? 0 : 1;
      return aMatch - bMatch || b.createdAt - a.createdAt;
    });
  }, [docs, focusDocKind]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please select an image screenshot (PNG, JPEG, WebP).');
      e.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const label = docName.trim() || file.name.replace(/\.[^.]+$/, '') || DOC_KIND_LABELS[kind];
      await saveTravelDoc(file, label, kind, file.type);
      setDocName('');
    } catch (err) {
      console.error('[docs] save failed:', err);
      setError('Could not save image. Device storage may be full.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2.5 rounded-2xl border border-line bg-bg p-3.5">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">
          Save screenshot offline (IndexedDB)
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as TravelDoc['kind'])}
            aria-label="Document type"
            className="min-h-[46px] rounded-xl border border-line bg-surface px-3 text-xs font-bold text-fg focus:border-accent focus:outline-none"
          >
            {(Object.keys(DOC_KIND_LABELS) as TravelDoc['kind'][]).map((k) => (
              <option key={k} value={k}>
                {DOC_KIND_LABELS[k]}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
            placeholder="Label (optional, e.g. Rawdah 07:30)"
            aria-label="Document label"
            className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleFileChange(e)}
          className="sr-only"
          id="travel-doc-upload"
        />
        <label
          htmlFor="travel-doc-upload"
          className="tap-target flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90"
        >
          <Upload aria-hidden="true" size={18} />
          {uploading ? 'Saving offline…' : `Upload ${DOC_KIND_LABELS[kind]}`}
        </label>

        {error && (
          <p role="alert" className="text-xs font-semibold text-danger">
            {error}
          </p>
        )}
      </div>

      {sortedDocs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-xs leading-relaxed text-muted">
          No offline documents saved yet. Upload screenshots of your Nusuk Rawdah permit, boarding
          pass or e-Visa so they open instantly in Airplane Mode.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {sortedDocs.map((doc) => {
            const isHighlighted = focusDocKind !== null && doc.kind === focusDocKind;
            return (
              <li
                key={doc.id}
                className={[
                  'flex items-center gap-3 rounded-2xl border bg-bg p-3',
                  isHighlighted ? 'border-accent ring-1 ring-accent/40' : 'border-line',
                ].join(' ')}
              >
                <button
                  type="button"
                  onClick={() => onViewDoc(doc)}
                  aria-label={`View ${doc.name} full-screen`}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2">
                    <BlobImage
                      blob={doc.blob}
                      alt={doc.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                      {DOC_KIND_LABELS[doc.kind]}
                    </span>
                    <p className="mt-0.5 truncate text-sm font-bold text-fg">{doc.name}</p>
                    <p className="text-[11px] text-muted">Tap to open full-screen</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void deleteTravelDoc(doc.id)}
                  aria-label={`Delete ${doc.name}`}
                  className="tap-target -mr-1 flex shrink-0 items-center justify-center rounded-xl text-muted hover:text-danger"
                >
                  <Trash2 aria-hidden="true" size={18} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main Emergency Drawer                                               */
/* ------------------------------------------------------------------ */

export function EmergencyDrawer() {
  const { open, activeTab, focusDocKind, closeDrawer, setActiveTab } = useEmergencyDrawer();
  const [fullScreenTaxi, setFullScreenTaxi] = useState<TaxiCard | null>(null);
  const [viewingDoc, setViewingDoc] = useState<TravelDoc | null>(null);

  useEffect(() => {
    if (!open) return;
    void ensureStarterEmergencyData().catch((err) => {
      console.error('[emergency] seed failed:', err);
    });
  }, [open]);

  const tabs: { id: EmergencyTab; label: string; icon: typeof CarTaxiFront }[] = [
    { id: 'taxi', label: 'Taxi Card', icon: CarTaxiFront },
    { id: 'contacts', label: 'Contacts', icon: Phone },
    { id: 'docs', label: 'Offline Docs', icon: FileImage },
  ];

  return (
    <>
      <Sheet
        open={open}
        onClose={closeDrawer}
        title="Travel & Emergency"
        subtitle="Arabic taxi card, tap-to-call emergency contacts & offline permit screenshots."
      >
        <div
          role="tablist"
          aria-label="Travel and emergency sections"
          className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-bg p-1.5"
        >
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={tabBtnClass(activeTab === id)}
            >
              <Icon aria-hidden="true" size={15} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'taxi' && <TaxiCardsTab onFullScreen={setFullScreenTaxi} />}
        {activeTab === 'contacts' && <ContactsTab />}
        {activeTab === 'docs' && (
          <DocsTab focusDocKind={focusDocKind} onViewDoc={setViewingDoc} />
        )}
      </Sheet>

      {fullScreenTaxi && (
        <FullScreenTaxiView card={fullScreenTaxi} onClose={() => setFullScreenTaxi(null)} />
      )}
      {viewingDoc && (
        <FullScreenDocViewer doc={viewingDoc} onClose={() => setViewingDoc(null)} />
      )}
    </>
  );
}

export default EmergencyDrawer;

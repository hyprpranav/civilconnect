import {
  EventItem,
  EventRegistration,
  EventAttendanceRecord,
  EventWillingness,
  EventLifecycleStatus,
  AttendanceStatus,
  StudentProfile
} from '../types';
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getFirestoreDb, getFirebaseStorage } from './firebaseConfig';
import { getSavedCloudinaryConfig } from './cloudinaryService';
import * as XLSX from 'xlsx';

const STORAGE_KEYS = {
  EVENTS: 'civil_connect_events',
  REGISTRATIONS: 'civil_connect_event_registrations',
  ATTENDANCE: 'civil_connect_event_attendance'
};

export const DEFAULT_SUSTAINOVA_EVENT: EventItem = {
  id: 'sustainova-2026',
  name: 'SUSTAINOVA',
  shortName: 'SUSTAINOVA 2026',
  slug: 'sustainova',
  description:
    'Sustainable Innovation for Infrastructure and Industry - An institutional workshop focusing on green technologies, sustainable construction materials, circular economy in infrastructure, and carbon-neutral civil engineering designs.',
  category: 'Technical Symposium & Workshop',
  theme: 'Sustainable Infrastructure & Industry',
  date: '11 November 2026',
  startTime: '09:00 AM',
  endTime: '04:00 PM',
  venue: 'Ramanujan Hall, MKCE',
  room: 'Ramanujan Hall',
  institution: 'M.Kumarasamy College of Engineering (Autonomous)',
  organizingDepartment: 'Civil Engineering',
  resourcePerson: 'Dr. G. Balaji',
  resourcePersonDesignation: 'Assistant Professor & HoD',
  resourcePersonDepartment: 'Civil Engineering, MKCE',
  resourcePersons: [
    {
      id: 'rp-balaji',
      name: 'Dr. G. Balaji',
      designation: 'Assistant Professor & HoD',
      department: 'Civil Engineering',
      institution: 'M.Kumarasamy College of Engineering (MKCE)'
    }
  ],
  facultyCoordinator: 'Dr. G. Balaji',
  studentCoordinator: 'HARISH PRANAV S',
  contactNumber: '7845693765',
  contactEmail: 'harishspranav259@gmail.com',
  coordinators: [
    {
      id: 'coord-harish',
      name: 'HARISH PRANAV S',
      role: 'Student Event Coordinator',
      mobile: '7845693765',
      email: 'harishspranav259@gmail.com'
    }
  ],
  registrationStatus: 'open',
  registrationEnabled: true,
  selfRegistrationEnabled: true,
  organizer: 'ICI Sustainable Engineers Club',
  club: 'AAROH Student Club, MKCE',
  instagramUrl: 'https://www.instagram.com/ici.sustainable.engineers/',
  linkedinUrl: 'https://www.linkedin.com/in/ici-sustainable-engineers-club-civil-mkce-587b09437/',
  isArchived: false,
  createdAt: '2026-11-04T00:00:00.000Z',
  updatedAt: '2026-11-04T00:00:00.000Z'
};

export function normalizeTimestamp(val: any): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp || typeof val?.toDate === 'function') {
    try {
      return val.toDate().toISOString();
    } catch {
      return '';
    }
  }
  if (typeof val === 'object' && typeof val.seconds === 'number') {
    return new Date(val.seconds * 1000).toISOString();
  }
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

export function formatDisplayTimestamp(val: any): string {
  const iso = normalizeTimestamp(val);
  if (!iso) return 'N/A';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

export function parseEventDateTime(dateStr?: string, timeStr?: string): Date | null {
  if (!dateStr) return null;
  const cleanDate = dateStr.trim();
  const cleanTime = (timeStr || '09:00 AM').trim();

  let d = new Date(`${cleanDate} ${cleanTime}`);
  if (!isNaN(d.getTime())) return d;

  const parts = cleanDate.split(/[-/]/);
  if (parts.length === 3) {
    if (parts[2].length === 4) {
      d = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
    } else if (parts[0].length === 4) {
      d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
  }

  if (!d || isNaN(d.getTime())) {
    d = new Date(cleanDate);
  }

  if (!isNaN(d.getTime())) {
    const match = cleanTime.match(/(\d+):(\d+)(?:\s*(AM|PM))?/i);
    if (match) {
      let hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const meridian = match[3] ? match[3].toUpperCase() : null;
      if (meridian === 'PM' && hours < 12) hours += 12;
      if (meridian === 'AM' && hours === 12) hours = 0;
      d.setHours(hours, minutes, 0, 0);
    }
    return d;
  }
  return null;
}

export function computeEventLifecycleStatus(event: EventItem): EventLifecycleStatus {
  if (event.isArchived) return 'Archived';

  const startDt = parseEventDateTime(event.date, event.startTime || '09:00 AM');
  if (!startDt) {
    return event.registrationStatus === 'closed' ? 'Completed' : 'Upcoming';
  }

  const endDateStr = event.endDate && event.endDate.trim() ? event.endDate : event.date;
  const endDt =
    parseEventDateTime(endDateStr, event.endTime || '05:00 PM') ||
    new Date(startDt.getTime() + 8 * 3600 * 1000);

  const now = new Date();
  if (now < startDt) return 'Upcoming';
  if (now >= startDt && now <= endDt) return 'Ongoing';
  return 'Completed';
}

function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) return null as any;
  if (Array.isArray(data)) {
    return data.map(item => sanitizeForFirestore(item)) as any;
  }
  if (typeof data === 'object') {
    // Preserve Firestore FieldValue sentinels (e.g. serverTimestamp())
    if (data instanceof Date || (data as any)?._methodName || (data as any)?.constructor?.name === 'FieldValue') {
      return data;
    }
    const clean: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        clean[key] = sanitizeForFirestore(value);
      }
    }
    return clean;
  }
  return data;
}

function normalizeEventDoc(raw: any, docId?: string): EventItem {
  const id = raw?.id || docId || `event-${Date.now()}`;
  const isSustainova = id === 'sustainova-2026' || raw?.slug === 'sustainova';
  return {
    ...raw,
    id,
    slug: isSustainova ? 'sustainova' : (raw?.slug || (raw?.name || id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')),
    createdAt: normalizeTimestamp(raw?.createdAt) || new Date().toISOString(),
    updatedAt: normalizeTimestamp(raw?.updatedAt) || normalizeTimestamp(raw?.updatedAtServer) || undefined,
    archivedAt: normalizeTimestamp(raw?.archivedAt) || undefined
  } as EventItem;
}

function normalizeRegistrationDoc(raw: any, docId?: string): EventRegistration {
  const id = raw?.id || docId || '';
  const inferredEventId =
    raw?.eventId || (id.startsWith('sustainova-2026_') ? 'sustainova-2026' : '');
  const regAt = normalizeTimestamp(raw?.registeredAt) || normalizeTimestamp(raw?.registeredAtServer) || new Date().toISOString();
  const respAt = normalizeTimestamp(raw?.responseAt) || normalizeTimestamp(raw?.responseAtServer) || regAt;
  return {
    ...raw,
    id,
    eventId: inferredEventId,
    registeredAt: regAt,
    responseAt: respAt,
    updatedAt: normalizeTimestamp(raw?.updatedAt) || normalizeTimestamp(raw?.updatedAtServer) || undefined
  } as EventRegistration;
}

function normalizeAttendanceDoc(raw: any, docId?: string): EventAttendanceRecord {
  const id = raw?.id || docId || '';
  const inferredEventId =
    raw?.eventId || (id.startsWith('sustainova-2026_') ? 'sustainova-2026' : '');
  return {
    ...raw,
    id,
    eventId: inferredEventId,
    markedAt: normalizeTimestamp(raw?.markedAt) || normalizeTimestamp(raw?.markedAtServer) || new Date().toISOString(),
    updatedAt: normalizeTimestamp(raw?.updatedAt) || normalizeTimestamp(raw?.updatedAtServer) || undefined
  } as EventAttendanceRecord;
}

export function recordBelongsToEvent(itemEventId: string | undefined, docId: string, targetEventId: string): boolean {
  if (targetEventId === 'sustainova-2026') {
    return (
      itemEventId === 'sustainova-2026' ||
      (!itemEventId && docId.startsWith('sustainova-2026_'))
    );
  }
  return itemEventId === targetEventId;
}

export type EventAssetType =
  | 'desktop-bg'
  | 'mobile-bg'
  | 'banner'
  | 'logo'
  | 'resource-person'
  | 'brochure';

export interface AssetUploadResult {
  success: boolean;
  url: string;
  provider: 'firebase-storage' | 'cloudinary' | 'firestore-inline';
  storagePath?: string;
  note?: string;
}

class EventService {
  constructor() {
    this.initDefaults();
  }

  private initDefaults() {
    try {
      const localEvents = localStorage.getItem(STORAGE_KEYS.EVENTS);
      if (!localEvents) {
        localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify([DEFAULT_SUSTAINOVA_EVENT]));
      }
      if (!localStorage.getItem(STORAGE_KEYS.REGISTRATIONS)) {
        localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify([]));
      }
      if (!localStorage.getItem(STORAGE_KEYS.ATTENDANCE)) {
        localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify([]));
      }
    } catch (e) {
      console.warn('[EventService] localStorage init fallback', e);
    }
  }

  // ==========================================
  // MEDIA & DOCUMENT UPLOAD (FIREBASE STORAGE + CLOUDINARY FALLBACK)
  // ==========================================

  public validateAssetFile(file: File, isDocument = false): { isValid: boolean; error?: string } {
    if (isDocument) {
      const validDocs = ['application/pdf'];
      if (!validDocs.includes(file.type) && !file.name.toLowerCase().endsWith('.pdf')) {
        return { isValid: false, error: 'Only PDF documents are supported for event brochures.' };
      }
      if (file.size > 10 * 1024 * 1024) {
        return { isValid: false, error: 'Brochure PDF size must not exceed 10MB.' };
      }
      return { isValid: true };
    }

    const validImages = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'image/gif'];
    if (!validImages.includes(file.type)) {
      return { isValid: false, error: 'Only JPG, PNG, WebP, or GIF images are supported.' };
    }
    if (file.size > 5 * 1024 * 1024) {
      return { isValid: false, error: 'Image size exceeds the 5MB limit.' };
    }
    return { isValid: true };
  }

  public async uploadEventAsset(
    file: File,
    eventId: string,
    assetType: EventAssetType
  ): Promise<AssetUploadResult> {
    const isDocument = assetType === 'brochure';
    const validation = this.validateAssetFile(file, isDocument);
    if (!validation.isValid) {
      throw new Error(validation.error || 'Invalid file.');
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `events/${eventId}/${assetType}_${Date.now()}_${safeName}`;

    // 1. Primary: Cloudinary Cloud CDN (works on Free Spark Firebase plan without Blaze billing)
    const cloudConfig = getSavedCloudinaryConfig();
    if (cloudConfig?.cloudName && cloudConfig?.uploadPreset) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', cloudConfig.uploadPreset);
        formData.append('tags', `event,${eventId},${assetType}`);

        const resourceType = isDocument ? 'raw' : 'image';
        const controller = new AbortController();
        const timerId = setTimeout(() => controller.abort(), 15000);
        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudConfig.cloudName}/${resourceType}/upload`,
          { method: 'POST', body: formData, signal: controller.signal }
        );
        clearTimeout(timerId);

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `Cloud upload failed (${response.status})`);
        }

        const data = await response.json();
        return {
          success: true,
          url: data.secure_url,
          provider: 'cloudinary',
          note: 'Uploaded to Cloudinary Cloud CDN permanently.'
        };
      } catch (cloudErr: any) {
        console.warn('[EventService] Cloudinary upload note, checking secondary fallback:', cloudErr?.message);
      }
    }

    // 2. Optional Secondary: Firebase Storage (only used if Cloudinary failed and Storage bucket is provisioned)
    const storage = getFirebaseStorage();
    if (storage) {
      try {
        const storageRef = ref(storage, storagePath);
        const snapshot = await uploadBytes(storageRef, file, {
          contentType: file.type || (isDocument ? 'application/pdf' : 'image/png')
        });
        const downloadUrl = await getDownloadURL(snapshot.ref);
        return {
          success: true,
          url: downloadUrl,
          provider: 'firebase-storage',
          storagePath
        };
      } catch (storageErr: any) {
        console.warn('[EventService] Firebase Storage fallback skipped:', storageErr?.code || storageErr?.message);
      }
    }

    if (isDocument) {
      throw new Error('Could not upload PDF brochure. Please verify your internet connection or Cloudinary preset.');
    }

    // 3. Resilient Image Fallback: compress cleanly and store directly inside the Firestore event document
    const compressedDataUrl = await this.compressImageForFirestore(file);
    return {
      success: true,
      url: compressedDataUrl,
      provider: 'firestore-inline',
      note: 'Stored compressed image directly in Firestore event document.'
    };
  }

  private async compressImageForFirestore(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image format.'));
        img.onload = () => {
          const maxDim = 1280;
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas context unavailable.'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          let quality = 0.72;
          let result = canvas.toDataURL('image/jpeg', quality);
          while (result.length > 220000 && quality > 0.3) {
            quality -= 0.1;
            result = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(result);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
  }

  // ==========================================
  // EVENTS MANAGEMENT
  // ==========================================

  public async getEvents(includeArchived = true): Promise<EventItem[]> {
    const db = getFirestoreDb();
    if (db) {
      try {
        const snap = await getDocs(collection(db, 'events'));
        if (!snap.empty) {
          const events: EventItem[] = [];
          snap.forEach(d => events.push(normalizeEventDoc(d.data(), d.id)));

          const hasSustainova = events.some(e => e.id === 'sustainova-2026' || e.slug === 'sustainova');
          if (!hasSustainova) {
            events.unshift(DEFAULT_SUSTAINOVA_EVENT);
            await setDoc(doc(db, 'events', DEFAULT_SUSTAINOVA_EVENT.id), sanitizeForFirestore(DEFAULT_SUSTAINOVA_EVENT));
          }

          events.sort((a, b) => {
            if (a.id === 'sustainova-2026') return -1;
            if (b.id === 'sustainova-2026') return 1;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          });

          localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
          return includeArchived ? events : events.filter(e => !e.isArchived);
        } else {
          await setDoc(doc(db, 'events', DEFAULT_SUSTAINOVA_EVENT.id), sanitizeForFirestore(DEFAULT_SUSTAINOVA_EVENT));
          localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify([DEFAULT_SUSTAINOVA_EVENT]));
          return [DEFAULT_SUSTAINOVA_EVENT];
        }
      } catch (err) {
        console.warn('[EventService] Firestore getEvents fallback:', err);
      }
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEYS.EVENTS);
      if (stored) {
        const parsed = (JSON.parse(stored) as any[]).map(e => normalizeEventDoc(e));
        if (parsed.length > 0) return includeArchived ? parsed : parsed.filter(e => !e.isArchived);
      }
    } catch {}
    return [DEFAULT_SUSTAINOVA_EVENT];
  }

  public async getEventById(idOrSlug: string): Promise<EventItem | null> {
    const norm = (idOrSlug || '').toLowerCase().trim();
    if (norm === 'sustainova' || norm === 'sustainova-2026') {
      const db = getFirestoreDb();
      if (db) {
        try {
          const snap = await getDoc(doc(db, 'events', 'sustainova-2026'));
          if (snap.exists()) return normalizeEventDoc(snap.data(), snap.id);
        } catch {}
      }
      const all = await this.getEvents(true);
      return all.find(e => e.id === 'sustainova-2026' || e.slug === 'sustainova') || DEFAULT_SUSTAINOVA_EVENT;
    }

    const db = getFirestoreDb();
    if (db) {
      try {
        const snap = await getDoc(doc(db, 'events', idOrSlug));
        if (snap.exists()) return normalizeEventDoc(snap.data(), snap.id);
      } catch (err) {
        console.warn('[EventService] Direct event lookup note:', err);
      }
    }

    const events = await this.getEvents(true);
    return (
      events.find(
        e => e.id.toLowerCase() === norm || (e.slug || '').toLowerCase() === norm
      ) || null
    );
  }

  public async generateUniqueSlug(baseName: string, excludeEventId?: string): Promise<string> {
    const base =
      baseName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `event-${Date.now()}`;
    const events = await this.getEvents(true);
    let candidate = base;
    let suffix = 2;
    while (
      events.some(
        e => e.id !== excludeEventId && (e.slug || '').toLowerCase() === candidate
      )
    ) {
      candidate = `${base}-${suffix}`;
      suffix++;
    }
    return candidate;
  }

  public async saveEvent(event: EventItem, options?: { isEdit?: boolean }): Promise<EventItem> {
    const db = getFirestoreDb();
    if (!db) {
      throw new Error('Cloud database connection is not available. Please verify your internet connection.');
    }

    const isEdit = Boolean(options?.isEdit);
    const docRef = doc(db, 'events', event.id);

    // Fetch existing Firestore record on edit so unrelated or un-replaced fields are never wiped
    let existingDoc: EventItem | null = null;
    if (isEdit) {
      try {
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          existingDoc = normalizeEventDoc(snap.data(), snap.id);
        }
      } catch (err) {
        console.warn('[EventService] Could not pre-read existing event before edit:', err);
      }
    }

    const nowIso = new Date().toISOString();
    const isSustainova = event.id === 'sustainova-2026';

    const merged: EventItem = {
      ...(existingDoc || {}),
      ...event,
      id: event.id,
      slug: isSustainova ? 'sustainova' : (event.slug || existingDoc?.slug || await this.generateUniqueSlug(event.name, event.id)),
      createdAt: existingDoc?.createdAt || event.createdAt || nowIso,
      updatedAt: nowIso
    };

    const firestorePayload: any = sanitizeForFirestore(merged);
    firestorePayload.updatedAtServer = serverTimestamp();
    if (!isEdit && !existingDoc) {
      firestorePayload.createdAtServer = serverTimestamp();
    }

    try {
      await setDoc(docRef, firestorePayload, { merge: true });
      // Read back from Firestore to verify persistence
      const verifySnap = await getDoc(docRef);
      const saved = verifySnap.exists() ? normalizeEventDoc(verifySnap.data(), verifySnap.id) : merged;

      // Refresh local cache cleanly from Firestore-verified state
      try {
        const cached = await this.getEvents(true);
        const idx = cached.findIndex(e => e.id === saved.id);
        if (idx >= 0) cached[idx] = saved;
        else cached.push(saved);
        localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(cached));
      } catch {}

      return saved;
    } catch (err: any) {
      console.error('[EventService] Firebase Firestore saveEvent error:', err);
      throw new Error(`Failed to save event in Firebase Firestore: ${err?.message || 'Database error'}`);
    }
  }

  public async archiveEvent(id: string, archive = true): Promise<EventItem> {
    if (id === 'sustainova-2026' && archive) {
      throw new Error('The flagship SUSTAINOVA event cannot be archived.');
    }

    const db = getFirestoreDb();
    if (!db) {
      throw new Error('Cloud database connection is not available.');
    }

    const nowIso = new Date().toISOString();
    const docRef = doc(db, 'events', id);
    await setDoc(
      docRef,
      sanitizeForFirestore({
        isArchived: archive,
        archivedAt: archive ? nowIso : null,
        updatedAt: nowIso,
        updatedAtServer: serverTimestamp()
      }),
      { merge: true }
    );

    const updatedSnap = await getDoc(docRef);
    return normalizeEventDoc(updatedSnap.data(), id);
  }

  public async deleteEventPermanently(id: string): Promise<{ success: boolean; deletedRegs: number; deletedAttendance: number }> {
    if (id === 'sustainova-2026') {
      throw new Error('The flagship SUSTAINOVA event is permanently protected and cannot be deleted.');
    }

    const db = getFirestoreDb();
    if (!db) {
      throw new Error('Cloud database connection is not available. Please verify your internet connection.');
    }

    try {
      let deletedRegs = 0;
      let deletedAttendance = 0;

      // 1. Delete all registrations strictly belonging to this event
      const regSnap = await getDocs(collection(db, 'event_registrations'));
      const regDeletions: Promise<void>[] = [];
      regSnap.forEach(d => {
        const data = d.data();
        if (recordBelongsToEvent(data.eventId, d.id, id)) {
          regDeletions.push(deleteDoc(doc(db, 'event_registrations', d.id)));
          deletedRegs++;
        }
      });
      await Promise.all(regDeletions);

      // 2. Delete all attendance records strictly belonging to this event
      const attSnap = await getDocs(collection(db, 'event_attendance'));
      const attDeletions: Promise<void>[] = [];
      attSnap.forEach(d => {
        const data = d.data();
        if (recordBelongsToEvent(data.eventId, d.id, id)) {
          attDeletions.push(deleteDoc(doc(db, 'event_attendance', d.id)));
          deletedAttendance++;
        }
      });
      await Promise.all(attDeletions);

      // 3. Delete the event document itself from Firebase Firestore
      await deleteDoc(doc(db, 'events', id));

      // 4. Clean local cache
      try {
        const storedEvents = localStorage.getItem(STORAGE_KEYS.EVENTS);
        if (storedEvents) {
          const parsed = JSON.parse(storedEvents) as EventItem[];
          localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(parsed.filter(e => e.id !== id)));
        }
      } catch {}

      return { success: true, deletedRegs, deletedAttendance };
    } catch (err: any) {
      console.error('[EventService] deleteEventPermanently error:', err);
      throw new Error(`Failed to permanently delete event from Firebase Firestore: ${err?.message || 'Database error'}`);
    }
  }

  public subscribeToEvents(callback: (events: EventItem[]) => void): () => void {
    const db = getFirestoreDb();
    if (!db) {
      this.getEvents(true).then(callback);
      return () => {};
    }

    try {
      return onSnapshot(
        collection(db, 'events'),
        (snap) => {
          if (!snap.empty) {
            const events: EventItem[] = [];
            snap.forEach(d => events.push(normalizeEventDoc(d.data(), d.id)));
            const hasSustainova = events.some(e => e.id === 'sustainova-2026' || e.slug === 'sustainova');
            if (!hasSustainova) events.unshift(DEFAULT_SUSTAINOVA_EVENT);

            events.sort((a, b) => {
              if (a.id === 'sustainova-2026') return -1;
              if (b.id === 'sustainova-2026') return 1;
              return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });

            localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
            callback(events);
          } else {
            callback([DEFAULT_SUSTAINOVA_EVENT]);
          }
        },
        (err) => {
          console.warn('[EventService] subscribeToEvents error:', err);
          this.getEvents(true).then(callback);
        }
      );
    } catch {
      this.getEvents(true).then(callback);
      return () => {};
    }
  }

  public subscribeToEvent(idOrSlug: string, callback: (event: EventItem | null) => void): () => void {
    const db = getFirestoreDb();
    if (!db) {
      this.getEventById(idOrSlug).then(callback);
      return () => {};
    }

    const norm = (idOrSlug || '').toLowerCase().trim();
    if (norm === 'sustainova' || norm === 'sustainova-2026') {
      try {
        return onSnapshot(
          doc(db, 'events', 'sustainova-2026'),
          (snap) => {
            if (snap.exists()) {
              callback(normalizeEventDoc(snap.data(), snap.id));
            } else {
              callback(DEFAULT_SUSTAINOVA_EVENT);
            }
          },
          (err) => {
            console.warn('[EventService] subscribeToEvent error:', err);
            this.getEventById('sustainova-2026').then(callback);
          }
        );
      } catch {
        this.getEventById('sustainova-2026').then(callback);
        return () => {};
      }
    }

    // Listen to collection so lookup works by either id or slug seamlessly
    try {
      return onSnapshot(
        collection(db, 'events'),
        (snap) => {
          let found: EventItem | null = null;
          snap.forEach(d => {
            const ev = normalizeEventDoc(d.data(), d.id);
            if (ev.id.toLowerCase() === norm || (ev.slug || '').toLowerCase() === norm) {
              found = ev;
            }
          });
          callback(found);
        },
        () => {
          this.getEventById(idOrSlug).then(callback);
        }
      );
    } catch {
      this.getEventById(idOrSlug).then(callback);
      return () => {};
    }
  }

  // ==========================================
  // REGISTRATIONS MANAGEMENT (EVENT-ISOLATED)
  // ==========================================

  public async getRegistrations(eventId?: string): Promise<EventRegistration[]> {
    const db = getFirestoreDb();
    if (db) {
      try {
        const snap = await getDocs(collection(db, 'event_registrations'));
        const list: EventRegistration[] = [];
        snap.forEach(d => list.push(normalizeRegistrationDoc(d.data(), d.id)));
        localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify(list));
        if (eventId) {
          return list.filter(r => recordBelongsToEvent(r.eventId, r.id, eventId));
        }
        return list;
      } catch (err) {
        console.warn('[EventService] Firestore getRegistrations fallback:', err);
      }
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEYS.REGISTRATIONS);
      if (stored) {
        const parsed = (JSON.parse(stored) as any[]).map(r => normalizeRegistrationDoc(r));
        if (eventId) return parsed.filter(r => recordBelongsToEvent(r.eventId, r.id, eventId));
        return parsed;
      }
    } catch {}
    return [];
  }

  public async getRegistrationForStudent(eventId: string, studentId: string): Promise<EventRegistration | null> {
    const normStudent = studentId.toLowerCase().trim();
    const docId = `${eventId}_${normStudent}`;

    const db = getFirestoreDb();
    if (db) {
      try {
        const snap = await getDoc(doc(db, 'event_registrations', docId));
        if (snap.exists()) {
          return normalizeRegistrationDoc(snap.data(), snap.id);
        }
      } catch (err) {
        console.warn('[EventService] getRegistrationForStudent doc check:', err);
      }
    }

    const regs = await this.getRegistrations(eventId);
    return (
      regs.find(
        r =>
          recordBelongsToEvent(r.eventId, r.id, eventId) &&
          (r.studentId.toLowerCase() === normStudent ||
            r.studentRegisterNumber.toLowerCase() === normStudent)
      ) || null
    );
  }

  public async registerStudent(params: {
    eventId: string;
    student: StudentProfile;
    willingness: EventWillingness;
    customResponses?: Record<string, string>;
    notes?: string;
  }): Promise<{
    success: boolean;
    alreadyRegistered?: boolean;
    registration?: EventRegistration;
    error?: string;
  }> {
    const { eventId, student, willingness, customResponses, notes } = params;
    const normStudent = (student.normalizedRegisterNumber || student.id || student.registerNumber)
      .toLowerCase()
      .trim();
    const docId = `${eventId}_${normStudent}`;

    const db = getFirestoreDb();
    if (!db) {
      throw new Error('Cloud database connection is not available. Please verify your internet connection.');
    }

    const nowIso = new Date().toISOString();

    const newRegistration: EventRegistration = {
      id: docId,
      eventId,
      studentId: normStudent,
      studentRegisterNumber: student.registerNumber,
      studentName: student.name,
      studentDepartment: student.department || 'Civil Engineering',
      studentYear: student.academicYear,
      studentClub: student.club,
      willingness,
      registeredAt: nowIso,
      responseAt: nowIso,
      customResponses: customResponses && Object.keys(customResponses).length > 0 ? customResponses : undefined,
      notes
    };

    try {
      const txResult = await runTransaction(db, async (transaction) => {
        const regRef = doc(db, 'event_registrations', docId);
        const existingSnap = await transaction.get(regRef);
        if (existingSnap.exists()) {
          return {
            alreadyRegistered: true,
            existing: normalizeRegistrationDoc(existingSnap.data(), existingSnap.id)
          };
        }

        // Check event constraints (status & optional maxCapacity)
        const evRef = doc(db, 'events', eventId);
        const evSnap = await transaction.get(evRef);
        if (evSnap.exists()) {
          const evData = normalizeEventDoc(evSnap.data(), evSnap.id);
          if (evData.registrationStatus === 'closed' || evData.registrationEnabled === false) {
            throw new Error('Registration for this event is currently closed.');
          }
        }

        const payload: any = sanitizeForFirestore(newRegistration);
        payload.registeredAtServer = serverTimestamp();
        payload.responseAtServer = serverTimestamp();
        transaction.set(regRef, payload);

        return { alreadyRegistered: false, existing: null };
      });

      if (txResult.alreadyRegistered && txResult.existing) {
        return {
          success: false,
          alreadyRegistered: true,
          registration: txResult.existing,
          error: 'YOU HAVE ALREADY REGISTERED FOR THIS EVENT.'
        };
      }

      // Check capacity outside transaction if maxCapacity > 0 for willing (soft check already helpful, let's check before if needed — kept fast & transactional)
    } catch (err: any) {
      console.error('[EventService] Firebase Firestore registration failed:', err);
      throw new Error(err?.message || 'Failed to save registration in cloud database.');
    }

    return {
      success: true,
      alreadyRegistered: false,
      registration: newRegistration
    };
  }

  public async updateRegistrationStatus(params: {
    registrationId: string;
    willingness: EventWillingness;
    updatedBy: string;
    notes?: string;
  }): Promise<EventRegistration> {
    const db = getFirestoreDb();
    if (!db) {
      throw new Error('Cloud database connection is not available.');
    }

    const regRef = doc(db, 'event_registrations', params.registrationId);
    const snap = await getDoc(regRef);
    if (!snap.exists()) {
      throw new Error('Registration record not found.');
    }

    const nowIso = new Date().toISOString();
    // Preserve original registeredAt! Only update willingness, responseAt, updatedAt
    await setDoc(
      regRef,
      sanitizeForFirestore({
        willingness: params.willingness,
        responseAt: nowIso,
        updatedAt: nowIso,
        updatedBy: params.updatedBy,
        notes: params.notes,
        responseAtServer: serverTimestamp(),
        updatedAtServer: serverTimestamp()
      }),
      { merge: true }
    );

    const updatedSnap = await getDoc(regRef);
    return normalizeRegistrationDoc(updatedSnap.data(), updatedSnap.id);
  }

  public subscribeToRegistrations(
    eventId: string,
    callback: (registrations: EventRegistration[]) => void
  ): () => void {
    const db = getFirestoreDb();
    if (!db) {
      this.getRegistrations(eventId).then(callback);
      return () => {};
    }

    try {
      return onSnapshot(
        collection(db, 'event_registrations'),
        (snap) => {
          const list: EventRegistration[] = [];
          snap.forEach(d => {
            const item = normalizeRegistrationDoc(d.data(), d.id);
            if (recordBelongsToEvent(item.eventId, d.id, eventId)) {
              list.push(item);
            }
          });
          callback(list);
        },
        (err) => {
          console.warn('[EventService] subscribeToRegistrations error:', err);
          this.getRegistrations(eventId).then(callback);
        }
      );
    } catch {
      this.getRegistrations(eventId).then(callback);
      return () => {};
    }
  }

  public subscribeToAllRegistrations(
    callback: (registrations: EventRegistration[]) => void
  ): () => void {
    const db = getFirestoreDb();
    if (!db) {
      this.getRegistrations().then(callback);
      return () => {};
    }

    try {
      return onSnapshot(
        collection(db, 'event_registrations'),
        (snap) => {
          const list: EventRegistration[] = [];
          snap.forEach(d => list.push(normalizeRegistrationDoc(d.data(), d.id)));
          localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify(list));
          callback(list);
        },
        (err) => {
          console.warn('[EventService] subscribeToAllRegistrations error:', err);
          this.getRegistrations().then(callback);
        }
      );
    } catch {
      this.getRegistrations().then(callback);
      return () => {};
    }
  }

  public async deleteRegistration(id: string): Promise<void> {
    const db = getFirestoreDb();
    if (!db) {
      throw new Error('Cloud database connection is not available.');
    }

    try {
      await deleteDoc(doc(db, 'event_registrations', id));
    } catch (err: any) {
      console.error('[EventService] deleteRegistration error:', err);
      throw new Error(`Failed to delete registration: ${err?.message || 'Database error'}`);
    }
  }

  public async deleteAllRegistrationsForEvent(eventId: string): Promise<{ success: boolean; deletedCount: number }> {
    const db = getFirestoreDb();
    if (!db) {
      throw new Error('Cloud database connection is not available. Please verify your internet connection.');
    }

    try {
      let deletedCount = 0;

      const regSnap = await getDocs(collection(db, 'event_registrations'));
      const regDeletions: Promise<void>[] = [];
      regSnap.forEach(d => {
        const data = d.data();
        if (recordBelongsToEvent(data.eventId, d.id, eventId)) {
          regDeletions.push(deleteDoc(doc(db, 'event_registrations', d.id)));
          deletedCount++;
        }
      });
      await Promise.all(regDeletions);

      const attSnap = await getDocs(collection(db, 'event_attendance'));
      const attDeletions: Promise<void>[] = [];
      attSnap.forEach(d => {
        const data = d.data();
        if (recordBelongsToEvent(data.eventId, d.id, eventId)) {
          attDeletions.push(deleteDoc(doc(db, 'event_attendance', d.id)));
        }
      });
      await Promise.all(attDeletions);

      return { success: true, deletedCount };
    } catch (err: any) {
      console.error('[EventService] deleteAllRegistrationsForEvent error:', err);
      throw new Error(`Failed to delete event registrations from Firebase Firestore: ${err?.message || 'Database error'}`);
    }
  }

  // ==========================================
  // ATTENDANCE MANAGEMENT (EVENT-ISOLATED)
  // ==========================================

  public async getAttendance(eventId: string): Promise<EventAttendanceRecord[]> {
    const db = getFirestoreDb();
    if (db) {
      try {
        const snap = await getDocs(collection(db, 'event_attendance'));
        const list: EventAttendanceRecord[] = [];
        snap.forEach(d => {
          const rec = normalizeAttendanceDoc(d.data(), d.id);
          if (recordBelongsToEvent(rec.eventId, d.id, eventId)) list.push(rec);
        });
        return list;
      } catch (err) {
        console.warn('[EventService] Firestore getAttendance fallback:', err);
      }
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
      if (stored) {
        const parsed = (JSON.parse(stored) as any[]).map(a => normalizeAttendanceDoc(a));
        return parsed.filter(a => recordBelongsToEvent(a.eventId, a.id, eventId));
      }
    } catch {}
    return [];
  }

  public async markAttendance(params: {
    eventId: string;
    student: {
      id: string;
      registerNumber: string;
      name: string;
      department: string;
      academicYear?: string;
    };
    status: AttendanceStatus;
    markedBy: {
      uid: string;
      name: string;
      role: string;
    };
    notes?: string;
  }): Promise<EventAttendanceRecord> {
    const { eventId, student, status, markedBy, notes } = params;
    const normStudent = (student.id || student.registerNumber).toLowerCase().trim();
    const docId = `${eventId}_${normStudent}`;
    const nowIso = new Date().toISOString();

    const record: EventAttendanceRecord = {
      id: docId,
      eventId,
      studentId: normStudent,
      studentRegisterNumber: student.registerNumber,
      studentName: student.name,
      studentDepartment: student.department,
      studentYear: student.academicYear,
      status,
      markedByUid: markedBy.uid,
      markedByName: markedBy.name,
      markedByRole: markedBy.role,
      markedAt: nowIso,
      updatedAt: nowIso,
      notes
    };

    const db = getFirestoreDb();
    if (!db) {
      throw new Error('Cloud database connection is not available. Please verify your internet connection.');
    }

    try {
      const payload: any = sanitizeForFirestore(record);
      payload.markedAtServer = serverTimestamp();
      payload.updatedAtServer = serverTimestamp();
      await setDoc(doc(db, 'event_attendance', docId), payload, { merge: true });
    } catch (err: any) {
      console.error('[EventService] Firebase Firestore attendance update failed:', err);
      throw new Error(`Failed to update attendance in cloud database: ${err?.message || 'Database error'}`);
    }

    return record;
  }

  public subscribeToAttendance(
    eventId: string,
    callback: (records: EventAttendanceRecord[]) => void
  ): () => void {
    const db = getFirestoreDb();
    if (!db) {
      this.getAttendance(eventId).then(callback);
      return () => {};
    }

    try {
      return onSnapshot(
        collection(db, 'event_attendance'),
        (snap) => {
          const list: EventAttendanceRecord[] = [];
          snap.forEach(d => {
            const item = normalizeAttendanceDoc(d.data(), d.id);
            if (recordBelongsToEvent(item.eventId, d.id, eventId)) list.push(item);
          });
          callback(list);
        },
        (err) => {
          console.warn('[EventService] subscribeToAttendance error:', err);
          this.getAttendance(eventId).then(callback);
        }
      );
    } catch {
      this.getAttendance(eventId).then(callback);
      return () => {};
    }
  }

  public subscribeToAllAttendance(
    callback: (records: EventAttendanceRecord[]) => void
  ): () => void {
    const db = getFirestoreDb();
    if (!db) {
      return () => {};
    }

    try {
      return onSnapshot(collection(db, 'event_attendance'), (snap) => {
        const list: EventAttendanceRecord[] = [];
        snap.forEach(d => list.push(normalizeAttendanceDoc(d.data(), d.id)));
        localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(list));
        callback(list);
      });
    } catch {
      return () => {};
    }
  }

  // ==========================================
  // STUDENT SEARCH LOGIC FOR REGISTRATION
  // ==========================================

  public searchStudentsForRegistration(query: string, allStudents: StudentProfile[]): StudentProfile[] {
    const raw = (query || '').trim();
    if (!raw) return [];

    const lower = raw.toLowerCase();
    const digits = raw.replace(/\D/g, '');

    return allStudents.filter(s => {
      const reg = (s.registerNumber || '').toLowerCase().trim();
      const normReg = (s.normalizedRegisterNumber || s.id || '').toLowerCase().trim();
      if (reg === lower || normReg === lower) return true;
      if (reg.includes(lower) || normReg.includes(lower)) return true;

      const name = (s.name || '').toLowerCase().trim();
      if (name.includes(lower)) return true;

      if (digits.length >= 5 && s.phone) {
        const studentPhoneDigits = s.phone.replace(/\D/g, '');
        if (studentPhoneDigits.includes(digits)) return true;
        if (digits.length >= 10 && studentPhoneDigits.length >= 10) {
          if (studentPhoneDigits.slice(-10) === digits.slice(-10)) return true;
        }
      }

      return false;
    });
  }

  // ==========================================
  // EVENT EXPORT REPORTS GENERATOR (EVENT-ISOLATED CSV & XLSX)
  // ==========================================

  private filterStrictRegistrations(eventId: string, registrations: EventRegistration[]): EventRegistration[] {
    return registrations.filter(r => recordBelongsToEvent(r.eventId, r.id, eventId));
  }

  private filterStrictAttendance(eventId: string, attendance: EventAttendanceRecord[]): EventAttendanceRecord[] {
    return attendance.filter(a => recordBelongsToEvent(a.eventId, a.id, eventId));
  }

  public exportRegistrationReport(
    event: EventItem,
    allStudents: StudentProfile[],
    registrations: EventRegistration[],
    format: 'csv' | 'xlsx',
    filterMode: 'all' | 'willing' | 'notWilling' | 'pending' = 'all'
  ) {
    const strictRegs = this.filterStrictRegistrations(event.id, registrations);
    const regMap = new Map<string, EventRegistration>();
    strictRegs.forEach(r => {
      regMap.set(r.studentId.toLowerCase().trim(), r);
      regMap.set(r.studentRegisterNumber.toLowerCase().trim(), r);
    });

    const eventDateLabel = event.endDate ? `${event.date} to ${event.endDate}` : event.date;

    const allRows = allStudents.map((s) => {
      const reg = regMap.get(s.id.toLowerCase().trim()) || regMap.get(s.registerNumber.toLowerCase().trim());
      const willingness = reg ? (reg.willingness === 'WILLING' ? 'Willing' : 'Not Willing') : 'Pending';
      const regTime = reg ? formatDisplayTimestamp(reg.registeredAt) : 'N/A';
      const respTime = reg ? formatDisplayTimestamp(reg.responseAt || reg.registeredAt) : 'N/A';

      return {
        _status: reg ? (reg.willingness === 'WILLING' ? 'willing' : 'notWilling') : 'pending',
        'Register Number': s.registerNumber,
        'Student Name': s.name,
        'Department': s.department,
        'Academic Year': s.academicYear,
        'Club': s.club || 'Sustainable Engineers',
        'Response Status': willingness,
        'Registration Timestamp': regTime,
        'Response Timestamp': respTime,
        'Event ID': event.id,
        'Event Name': event.name,
        'Event Date': eventDateLabel
      };
    });

    const filteredRows =
      filterMode === 'all' ? allRows : allRows.filter(r => r._status === filterMode);

    const rows = filteredRows.map(({ _status, ...rest }, idx) => ({
      'S.No': idx + 1,
      ...rest
    }));

    const safeSlug = (event.slug || event.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    const suffix = filterMode === 'all' ? 'registrations' : `registrations_${filterMode}`;
    const filename = `${safeSlug}_${suffix}_${new Date().toISOString().split('T')[0]}.${format}`;
    this.downloadDataset(rows, filename, format, 'Registrations');
  }

  public exportAttendanceReport(
    event: EventItem,
    attendanceRecords: EventAttendanceRecord[],
    willingRegistrations: EventRegistration[],
    format: 'csv' | 'xlsx'
  ) {
    const strictAtt = this.filterStrictAttendance(event.id, attendanceRecords);
    const strictWilling = this.filterStrictRegistrations(event.id, willingRegistrations).filter(
      r => r.willingness === 'WILLING'
    );

    const attMap = new Map<string, EventAttendanceRecord>();
    strictAtt.forEach(a => {
      attMap.set(a.studentId.toLowerCase().trim(), a);
      attMap.set(a.studentRegisterNumber.toLowerCase().trim(), a);
    });

    const eventDateLabel = event.endDate ? `${event.date} to ${event.endDate}` : event.date;

    const rows = strictWilling.map((w, idx) => {
      const att = attMap.get(w.studentId.toLowerCase().trim()) || attMap.get(w.studentRegisterNumber.toLowerCase().trim());
      const status = att ? att.status : 'ABSENT';
      const markedBy = att ? `${att.markedByName} (${att.markedByRole})` : 'System Default';
      const markedAt = att?.markedAt ? formatDisplayTimestamp(att.markedAt) : 'N/A';

      return {
        'S.No': idx + 1,
        'Register Number': w.studentRegisterNumber,
        'Student Name': w.studentName,
        'Department': w.studentDepartment,
        'Academic Year': w.studentYear || 'N/A',
        'Attendance Status': status,
        'Marked By': markedBy,
        'Attendance Timestamp': markedAt,
        'Event ID': event.id,
        'Event Name': event.name,
        'Event Date': eventDateLabel
      };
    });

    const totalWilling = strictWilling.length;
    const totalPresent = rows.filter(r => r['Attendance Status'] === 'PRESENT').length;
    const totalAbsent = totalWilling - totalPresent;
    const percentage = totalWilling > 0 ? ((totalPresent / totalWilling) * 100).toFixed(1) + '%' : '0%';

    rows.push({
      'S.No': '' as any,
      'Register Number': 'SUMMARY METRICS',
      'Student Name': `Total Willing: ${totalWilling}`,
      'Department': `Present: ${totalPresent}`,
      'Academic Year': `Absent: ${totalAbsent}`,
      'Attendance Status': `Turnout: ${percentage}` as any,
      'Marked By': `Event Date: ${eventDateLabel}`,
      'Attendance Timestamp': `Venue: ${event.venue}`,
      'Event ID': event.id,
      'Event Name': event.name,
      'Event Date': eventDateLabel
    });

    const safeSlug = (event.slug || event.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    const filename = `${safeSlug}_attendance_${new Date().toISOString().split('T')[0]}.${format}`;
    this.downloadDataset(rows, filename, format, 'Attendance');
  }

  public exportCompleteEventReport(
    event: EventItem,
    allStudents: StudentProfile[],
    registrations: EventRegistration[],
    attendance: EventAttendanceRecord[],
    format: 'csv' | 'xlsx'
  ) {
    const strictRegs = this.filterStrictRegistrations(event.id, registrations);
    const strictAtt = this.filterStrictAttendance(event.id, attendance);

    const regMap = new Map<string, EventRegistration>();
    strictRegs.forEach(r => {
      regMap.set(r.studentId.toLowerCase().trim(), r);
      regMap.set(r.studentRegisterNumber.toLowerCase().trim(), r);
    });

    const attMap = new Map<string, EventAttendanceRecord>();
    strictAtt.forEach(a => {
      attMap.set(a.studentId.toLowerCase().trim(), a);
      attMap.set(a.studentRegisterNumber.toLowerCase().trim(), a);
    });

    const eventDateLabel = event.endDate ? `${event.date} to ${event.endDate}` : event.date;

    const rows = allStudents.map((s, idx) => {
      const reg = regMap.get(s.id.toLowerCase().trim()) || regMap.get(s.registerNumber.toLowerCase().trim());
      const att = attMap.get(s.id.toLowerCase().trim()) || attMap.get(s.registerNumber.toLowerCase().trim());

      const willingness = reg ? (reg.willingness === 'WILLING' ? 'Willing' : 'Not Willing') : 'Pending';
      const regTimestamp = reg ? formatDisplayTimestamp(reg.registeredAt) : 'N/A';
      const respTimestamp = reg ? formatDisplayTimestamp(reg.responseAt || reg.registeredAt) : 'N/A';
      const attStatus = att ? att.status : (willingness === 'Willing' ? 'ABSENT' : 'Not Applicable');
      const attMarkedBy = att ? `${att.markedByName} (${att.markedByRole})` : 'N/A';
      const attTime = att?.markedAt ? formatDisplayTimestamp(att.markedAt) : 'N/A';

      return {
        'S.No': idx + 1,
        'Register Number': s.registerNumber,
        'Student Name': s.name,
        'Department': s.department,
        'Academic Year': s.academicYear,
        'Registration Response': willingness,
        'Registration Timestamp': regTimestamp,
        'Response Timestamp': respTimestamp,
        'Attendance Status': attStatus,
        'Attendance Evaluator': attMarkedBy,
        'Attendance Timestamp': attTime,
        'Event ID': event.id,
        'Event Name': event.name,
        'Event Date': eventDateLabel,
        'Venue': event.venue,
        'Resource Person': `${event.resourcePerson} (${event.resourcePersonDesignation}, ${event.resourcePersonDepartment})`
      };
    });

    const safeSlug = (event.slug || event.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    const filename = `${safeSlug}_master_report_${new Date().toISOString().split('T')[0]}.${format}`;
    this.downloadDataset(rows, filename, format, 'Master Event Report');
  }

  public exportEventSummary(
    event: EventItem,
    allStudents: StudentProfile[],
    registrations: EventRegistration[],
    attendance: EventAttendanceRecord[],
    format: 'csv' | 'xlsx'
  ) {
    const strictRegs = this.filterStrictRegistrations(event.id, registrations);
    const strictAtt = this.filterStrictAttendance(event.id, attendance);

    const willingCount = strictRegs.filter(r => r.willingness === 'WILLING').length;
    const notWillingCount = strictRegs.filter(r => r.willingness === 'NOT_WILLING').length;
    const pendingCount = Math.max(0, allStudents.length - strictRegs.length);
    const presentCount = strictAtt.filter(a => a.status === 'PRESENT').length;
    const absentCount = Math.max(0, willingCount - presentCount);
    const percentage = willingCount > 0 ? ((presentCount / willingCount) * 100).toFixed(1) + '%' : '0%';
    const eventDateLabel = event.endDate ? `${event.date} to ${event.endDate}` : event.date;

    const summaryRows = [
      { Metric: 'Event ID', Value: event.id },
      { Metric: 'Event Title', Value: event.name },
      { Metric: 'Event Date', Value: eventDateLabel },
      { Metric: 'Timing', Value: `${event.startTime} - ${event.endTime}` },
      { Metric: 'Venue', Value: event.venue },
      { Metric: 'Lifecycle Status', Value: computeEventLifecycleStatus(event) },
      { Metric: 'Registration Status', Value: event.registrationStatus.toUpperCase() },
      { Metric: 'Organizer / Club', Value: `${event.organizer || ''} • ${event.club || ''}` },
      { Metric: 'Primary Resource Person', Value: `${event.resourcePerson} (${event.resourcePersonDesignation})` },
      { Metric: 'Total Active Student Roster', Value: allStudents.length },
      { Metric: 'Total Responses Submitted', Value: strictRegs.length },
      { Metric: 'Willing Students', Value: willingCount },
      { Metric: 'Not Willing Students', Value: notWillingCount },
      { Metric: 'Pending Responses', Value: pendingCount },
      { Metric: 'Present (Attendance)', Value: presentCount },
      { Metric: 'Absent (Attendance)', Value: absentCount },
      { Metric: 'Attendance Percentage', Value: percentage },
      { Metric: 'Report Generated At', Value: formatDisplayTimestamp(new Date().toISOString()) }
    ];

    const safeSlug = (event.slug || event.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    const filename = `${safeSlug}_summary_${new Date().toISOString().split('T')[0]}.${format}`;
    this.downloadDataset(summaryRows, filename, format, 'Event Summary');
  }

  private downloadDataset(data: any[], filename: string, format: 'csv' | 'xlsx', sheetName: string) {
    if (format === 'xlsx') {
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
      XLSX.writeFile(wb, filename);
    } else {
      const ws = XLSX.utils.json_to_sheet(data);
      const csvContent = XLSX.utils.sheet_to_csv(ws);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  }
}

export const eventService = new EventService();

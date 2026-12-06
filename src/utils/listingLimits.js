const STORAGE_KEY = 'g2g-listing-daily-limits';
const SCHEDULE_STORAGE_KEY = 'g2g-listing-schedules';
const DELETED_LISTINGS_KEY = 'g2g-deleted-listings';
const LISTING_CONTACTS_KEY = 'g2g-listing-contacts';
const BOOKING_CONTACTS_KEY = 'g2g-booking-contacts';
const BOOKING_WINDOWS_KEY = 'g2g-booking-windows';

const META_REGEX = /\s*\[\[G2G_META:([\s\S]*?)\]\]\s*$/;

export const DEFAULT_MAX_DAILY_SESSIONS = 3;

export function stripMetaTag(text) {
  if (!text) return '';
  return String(text).replace(META_REGEX, '').trim();
}

export function extractMetaTag(text) {
  if (!text) return null;
  const match = String(text).match(META_REGEX);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

export function encodeMetaTag(cleanText, metaObj) {
  const base = stripMetaTag(cleanText || '');
  if (!metaObj || Object.keys(metaObj).length === 0) return base;
  const compact = JSON.stringify(metaObj);
  return base ? `${base}\n[[G2G_META:${compact}]]` : `[[G2G_META:${compact}]]`;
}

export function saveStoredBookingWindow(bookingId, { start_time, duration_minutes }) {
  if (!bookingId) return;
  try {
    const raw = localStorage.getItem(BOOKING_WINDOWS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const dur = Math.max(1, Number(duration_minutes || 60));
    const startMs = start_time ? new Date(start_time).getTime() : null;
    map[bookingId] = {
      start_time: startMs && !Number.isNaN(startMs) ? new Date(startMs).toISOString() : null,
      duration_minutes: dur,
      end_time: startMs && !Number.isNaN(startMs) ? new Date(startMs + dur * 60000).toISOString() : null,
    };
    localStorage.setItem(BOOKING_WINDOWS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getBookingWindow(booking, listingsList = []) {
  if (!booking) return { startMs: null, endMs: null, durationMinutes: 60 };
  let stored = null;
  try {
    const raw = localStorage.getItem(BOOKING_WINDOWS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    stored = map[booking.booking_id] || null;
  } catch {
    stored = null;
  }

  // Priority 1: Original scheduled slot embedded in learner_notes (preserved across both parties & unaffected by backend ACCEPT overwrite!)
  const noteMeta = extractMetaTag(booking.learner_notes);
  const metaStartMs = noteMeta?.slotStart ? new Date(noteMeta.slotStart).getTime() : null;
  const metaEndMs = noteMeta?.slotEnd ? new Date(noteMeta.slotEnd).getTime() : null;
  const validMetaStartMs = metaStartMs && !Number.isNaN(metaStartMs) ? metaStartMs : null;
  const validMetaEndMs = metaEndMs && !Number.isNaN(metaEndMs) ? metaEndMs : null;

  const fallbackStartIso = stored?.start_time || booking.start_time || null;
  const fallbackStartMs = fallbackStartIso ? new Date(fallbackStartIso).getTime() : null;
  const validStartMs = validMetaStartMs || (fallbackStartMs && !Number.isNaN(fallbackStartMs) ? fallbackStartMs : null);

  // Check if the listing has an explicit scheduled slot matching validStartMs
  let matchedSlotEndMs = validMetaEndMs;
  if (!matchedSlotEndMs && validStartMs && booking.listing_id && Array.isArray(listingsList)) {
    const lst = listingsList.find((l) => l.listing_id === booking.listing_id);
    if (lst) {
      const slots = getListingSchedule(lst);
      const startDateKey = getLocalDateKey(validStartMs);
      const dt = new Date(validStartMs);
      const startHHMM = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
      const match = slots.find(
        (s) => s.date === startDateKey && String(s.start_time || '').slice(0, 5) === startHHMM && s.end_time
      );
      if (match) {
        const endCandidate = new Date(`${match.date}T${String(match.end_time).slice(0, 5)}:00`).getTime();
        if (!Number.isNaN(endCandidate) && endCandidate > validStartMs) {
          matchedSlotEndMs = endCandidate;
        }
      }
    }
  }

  const durationMinutes = Number(booking.duration_minutes || stored?.duration_minutes || 60);

  if (validStartMs) {
    const apiEndMs = booking.end_time ? new Date(booking.end_time).getTime() : null;
    const computedEndMs = matchedSlotEndMs || validStartMs + durationMinutes * 60000;
    const endMs =
      matchedSlotEndMs && matchedSlotEndMs > validStartMs
        ? matchedSlotEndMs
        : stored?.end_time && new Date(stored.end_time).getTime() > validStartMs
        ? new Date(stored.end_time).getTime()
        : !validMetaStartMs && apiEndMs && !Number.isNaN(apiEndMs) && apiEndMs > validStartMs
        ? apiEndMs
        : computedEndMs;
    return { startMs: validStartMs, endMs, durationMinutes };
  }

  // Fallback for unscheduled (flexible) bookings: use backend end_time directly
  const apiEndMs = booking.end_time ? new Date(booking.end_time).getTime() : null;
  return {
    startMs: null,
    endMs: apiEndMs && !Number.isNaN(apiEndMs) ? apiEndMs : null,
    durationMinutes,
  };
}

export function isValidPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function saveStoredListingContact(listingId, contact) {
  if (!listingId || !contact) return;
  try {
    const raw = localStorage.getItem(LISTING_CONTACTS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[listingId] = {
      phone: String(contact.phone || '').trim(),
      email: String(contact.email || '').trim(),
    };
    localStorage.setItem(LISTING_CONTACTS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getListingContact(listing) {
  if (!listing) return { phone: '', email: '' };
  const apiPhone = listing.contact_phone || listing.provider_phone || '';
  const apiEmail = listing.contact_email || listing.provider_email || '';
  if (apiPhone || apiEmail) {
    return { phone: apiPhone, email: apiEmail };
  }
  const meta = extractMetaTag(listing.description);
  if (meta?.phone || meta?.email) {
    return { phone: meta.phone || '', email: meta.email || '' };
  }
  try {
    const raw = localStorage.getItem(LISTING_CONTACTS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map[listing.listing_id] || { phone: '', email: '' };
  } catch {
    return { phone: '', email: '' };
  }
}

export function saveStoredBookingContact(bookingId, contact) {
  if (!bookingId || !contact) return;
  try {
    const raw = localStorage.getItem(BOOKING_CONTACTS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[bookingId] = {
      phone: String(contact.phone || '').trim(),
      email: String(contact.email || '').trim(),
    };
    localStorage.setItem(BOOKING_CONTACTS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getBookingContact(booking, listingsList = []) {
  if (!booking) return { phone: '', email: '' };
  const isTeacher = booking.role === 'TEACHER';
  const apiPhone = isTeacher
    ? booking.learner_phone || booking.student_phone || ''
    : booking.teacher_phone || booking.contact_phone || '';
  const apiEmail = isTeacher
    ? booking.learner_email || booking.student_email || ''
    : booking.teacher_email || booking.contact_email || '';
  if (apiPhone || apiEmail) {
    return { phone: apiPhone, email: apiEmail };
  }
  const noteMeta = extractMetaTag(booking.learner_notes);
  if (isTeacher && (noteMeta?.phone || noteMeta?.email)) {
    return { phone: noteMeta.phone || '', email: noteMeta.email || '' };
  }
  if (!isTeacher) {
    const descMeta = extractMetaTag(booking.listing_description);
    if (descMeta?.phone || descMeta?.email) {
      return { phone: descMeta.phone || '', email: descMeta.email || '' };
    }
    if (booking.listing_id && Array.isArray(listingsList)) {
      const lst = listingsList.find((l) => l.listing_id === booking.listing_id);
      if (lst) {
        const lstContact = getListingContact(lst);
        if (lstContact.phone || lstContact.email) return lstContact;
      }
    }
  }
  try {
    if (isTeacher) {
      const raw = localStorage.getItem(BOOKING_CONTACTS_KEY);
      const map = raw ? JSON.parse(raw) : {};
      return map[booking.booking_id] || { phone: '', email: '' };
    }
    const raw = localStorage.getItem(LISTING_CONTACTS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map[booking.listing_id] || { phone: '', email: '' };
  } catch {
    return { phone: '', email: '' };
  }
}

export function readDeletedListingIds() {
  try {
    const raw = localStorage.getItem(DELETED_LISTINGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function markListingDeletedLocally(listingId) {
  if (!listingId) return;
  try {
    const ids = new Set(readDeletedListingIds());
    ids.add(listingId);
    localStorage.setItem(DELETED_LISTINGS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
}

export function deleteStoredListingMeta(listingId) {
  if (!listingId) return;
  try {
    const limits = readStoredDailyLimits();
    delete limits[listingId];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(limits));

    const schedules = readStoredListingSchedules();
    delete schedules[listingId];
    localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedules));
  } catch {
    // ignore storage errors
  }
}

export function readStoredDailyLimits() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveStoredDailyLimit(listingId, limit) {
  if (!listingId) return;
  try {
    const map = readStoredDailyLimits();
    const parsed = Number(limit);
    map[listingId] = Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : DEFAULT_MAX_DAILY_SESSIONS;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function readStoredListingSchedules() {
  try {
    const raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveStoredListingSchedule(listingId, slots) {
  if (!listingId) return;
  try {
    const map = readStoredListingSchedules();
    map[listingId] = Array.isArray(slots) ? slots : [];
    localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

/**
 * Resolves the teacher-defined date & time schedule for a listing.
 * Each slot has shape: { id, date: 'YYYY-MM-DD', start_time: 'HH:mm', end_time: 'HH:mm' }
 */
export function getListingSchedule(listing, storedMap = null) {
  if (!listing) return [];
  if (Array.isArray(listing.schedule_slots) && listing.schedule_slots.length > 0) {
    return listing.schedule_slots;
  }
  const meta = extractMetaTag(listing.description);
  if (Array.isArray(meta?.slots) && meta.slots.length > 0) {
    return meta.slots.map((s, idx) => ({
      id: s.id || `meta-slot-${idx}-${s.date}-${s.start_time}`,
      date: s.date,
      start_time: s.start_time,
      end_time: s.end_time,
    }));
  }
  const map = storedMap || readStoredListingSchedules();
  if (listing.listing_id && Array.isArray(map[listing.listing_id])) {
    return map[listing.listing_id];
  }
  return [];
}

export function formatTime12h(hhmm) {
  if (!hhmm) return '';
  const [hStr, mStr = '00'] = String(hhmm).split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return hhmm;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mStr).slice(0, 2).padStart(2, '0')} ${ampm}`;
}

/**
 * Resolves the user-controlled daily session limit for a listing.
 * Returns 0 for unlimited, or a positive integer (default 3).
 */
export function getListingDailyLimit(listing, storedMap = null) {
  if (!listing) return DEFAULT_MAX_DAILY_SESSIONS;
  const fromApi = listing.max_daily_sessions;
  if (fromApi !== undefined && fromApi !== null && fromApi !== '') {
    const n = Number(fromApi);
    if (Number.isFinite(n) && n >= 0) return Math.floor(n);
  }
  const meta = extractMetaTag(listing.description);
  if (meta?.maxDaily !== undefined && meta?.maxDaily !== null) {
    const n = Number(meta.maxDaily);
    if (Number.isFinite(n) && n >= 0) return Math.floor(n);
  }
  const map = storedMap || readStoredDailyLimits();
  if (listing.listing_id && map[listing.listing_id] !== undefined) {
    const n = Number(map[listing.listing_id]);
    if (Number.isFinite(n) && n >= 0) return Math.floor(n);
  }
  return DEFAULT_MAX_DAILY_SESSIONS;
}

export function getLocalDateKey(dateLike = new Date()) {
  const d = new Date(dateLike);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function countSessionsForListingOnDate(bookingsList, listingId, dateKey = getLocalDateKey()) {
  if (!listingId || !Array.isArray(bookingsList)) return 0;
  return bookingsList.filter((b) => {
    if (b.listing_id !== listingId) return false;
    if (!['ACCEPTED', 'ACTIVE', 'TRIAL_ACTIVE', 'COMPLETED'].includes(b.status)) return false;
    const refDate = b.start_time || b.created_at || b.updated_at || new Date();
    return getLocalDateKey(refDate) === dateKey;
  }).length;
}

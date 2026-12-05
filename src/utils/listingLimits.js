const STORAGE_KEY = 'g2g-listing-daily-limits';
const SCHEDULE_STORAGE_KEY = 'g2g-listing-schedules';
const DELETED_LISTINGS_KEY = 'g2g-deleted-listings';

export const DEFAULT_MAX_DAILY_SESSIONS = 3;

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

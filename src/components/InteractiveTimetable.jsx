import { useMemo, useState } from 'react';
import {
  ChevronLeft, ChevronRight, Clock, Calendar, Check, User, Flag, ArrowUpRight, Phone, Mail
} from 'lucide-react';
import { getLocalDateKey, getListingSchedule, formatTime12h, getBookingContact, getBookingWindow, stripMetaTag } from '../utils/listingLimits.js';

const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DEFAULT_SLOTS = ['09:00', '11:00', '14:00', '16:00', '18:00', '20:00'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toLocalDateTimeInput(dateObj, hhmm) {
  const [hh, mm] = hhmm.split(':').map(Number);
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}T${pad2(hh)}:${pad2(mm || 0)}`;
}

function format12Hour(hhmm) {
  const [hStr, mStr = '00'] = hhmm.split(':');
  const h = Number(hStr);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${ampm}`;
}

function generateHourlySlots(startStr, endStr) {
  const [sh, sm = 0] = String(startStr || '09:00').split(':').map(Number);
  const [eh, em = 0] = String(endStr || '17:00').split(':').map(Number);
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  const slots = [];
  for (let m = startMin; m < endMin; m += 60) {
    const hh = Math.floor(m / 60);
    const mm = m % 60;
    slots.push(`${pad2(hh)}:${pad2(mm)}`);
  }
  return slots;
}

// ==========================================
// 1. BOOKING SLOT TIMETABLE (For ListingBookingModal)
// ==========================================
export function BookingSlotTimetable({
  scheduleSlots = [],
  availability = [],
  existingBookings = [],
  listingId,
  maxDailySessions = 3,
  selectedValue = '',
  onSelectSlot,
}) {
  const [weekOffset, setWeekOffset] = useState(0);

  const days = useMemo(() => {
    const list = [];
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    base.setDate(base.getDate() + weekOffset * 7);
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      list.push(d);
    }
    return list;
  }, [weekOffset]);

  const [selectedDayKey, setSelectedDayKey] = useState(() => {
    if (scheduleSlots.length > 0 && scheduleSlots[0]?.date) {
      return scheduleSlots[0].date;
    }
    return getLocalDateKey(new Date());
  });

  const activeDate = useMemo(() => {
    const found = days.find((d) => getLocalDateKey(d) === selectedDayKey);
    return found || days[0];
  }, [days, selectedDayKey]);

  const activeDateKey = getLocalDateKey(activeDate);

  // Index teacher's explicit scheduled listing slots by YYYY-MM-DD
  const scheduledByDate = useMemo(() => {
    const map = {};
    for (const s of scheduleSlots || []) {
      if (!s?.date || !s?.start_time) continue;
      if (!map[s.date]) map[s.date] = [];
      map[s.date].push(s);
    }
    return map;
  }, [scheduleSlots]);

  // Map dateKey -> count of taken sessions for this listing + set of booked HH:mm slots
  const bookedStatsByDay = useMemo(() => {
    const counts = {};
    const slotSet = {};
    for (const b of existingBookings || []) {
      if (!['REQUESTED', 'ACCEPTED', 'ACTIVE', 'TRIAL_ACTIVE', 'COMPLETED'].includes(b.status)) continue;
      const ref = b.start_time || b.created_at;
      if (!ref) continue;
      const dt = new Date(ref);
      if (Number.isNaN(dt.getTime())) continue;
      const dk = getLocalDateKey(dt);
      const hhmm = `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;

      if (!slotSet[dk]) slotSet[dk] = new Set();
      slotSet[dk].add(hhmm);

      if (listingId && b.listing_id === listingId && ['ACCEPTED', 'ACTIVE', 'TRIAL_ACTIVE', 'COMPLETED'].includes(b.status)) {
        counts[dk] = (counts[dk] || 0) + 1;
      }
    }
    return { counts, slotSet };
  }, [existingBookings, listingId]);

  const slotsForActiveDay = useMemo(() => {
    // 1. Prefer explicit teacher-scheduled date & time slots on this listing
    if ((scheduleSlots || []).length > 0) {
      const daySlots = scheduledByDate[activeDateKey] || [];
      const set = new Set();
      daySlots.forEach((s) => {
        const expanded = generateHourlySlots(s.start_time, s.end_time);
        if (expanded.length > 0) {
          expanded.forEach((t) => set.add(t));
        } else if (s.start_time) {
          set.add(s.start_time.slice(0, 5));
        }
      });
      return { slots: Array.from(set).sort(), isMentorSchedule: true };
    }

    // 2. Fallback to legacy weekly availability or flexible default slots
    const dow = activeDate.getDay();
    const matching = (availability || []).filter((s) => Number(s.day_of_week) === dow);
    if (matching.length > 0) {
      const set = new Set();
      matching.forEach((m) => {
        generateHourlySlots(m.start_time, m.end_time).forEach((t) => set.add(t));
      });
      const arr = Array.from(set).sort();
      if (arr.length > 0) return { slots: arr, isMentorSchedule: true };
    }
    return { slots: DEFAULT_SLOTS, isMentorSchedule: false };
  }, [activeDate, activeDateKey, scheduleSlots, scheduledByDate, availability]);

  const usedOnSelectedDay = bookedStatsByDay.counts[activeDateKey] || 0;
  const isDayFull = maxDailySessions > 0 && usedOnSelectedDay >= maxDailySessions;
  const now = new Date();
  const todayKey = getLocalDateKey(now);

  return (
    <div className="rounded-2xl bg-[#f8f8f6] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 p-4 space-y-3.5">
      {/* Header & Week Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" /> Interactive Slot Timetable
          </span>
          <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-0.5">
            {slotsForActiveDay.isMentorSchedule
              ? 'Showing mentor’s scheduled date & time slots'
              : 'Flexible schedule — tap any convenient slot'}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={weekOffset === 0}
            onClick={() => {
              const next = Math.max(0, weekOffset - 1);
              setWeekOffset(next);
            }}
            className="w-7 h-7 rounded-full bg-white dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-gray-300 disabled:opacity-35 cursor-pointer"
            title="Previous 7 days"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w + 1)}
            className="w-7 h-7 rounded-full bg-white dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-gray-300 cursor-pointer"
            title="Next 7 days"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 7-Day Selector Strip */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {days.map((d) => {
          const dk = getLocalDateKey(d);
          const isSelected = dk === activeDateKey;
          const used = bookedStatsByDay.counts[dk] || 0;
          const full = maxDailySessions > 0 && used >= maxDailySessions;
          const hasMentorSlot =
            (scheduledByDate[dk] || []).length > 0 ||
            ((scheduleSlots || []).length === 0 && (availability || []).some((s) => Number(s.day_of_week) === d.getDay()));

          return (
            <button
              key={dk}
              type="button"
              onClick={() => setSelectedDayKey(dk)}
              className={`py-2 px-1 rounded-xl flex flex-col items-center gap-0.5 transition cursor-pointer border ${
                isSelected
                  ? 'bg-[#111318] dark:bg-indigo-600 text-white border-transparent shadow-md'
                  : full
                  ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                  : 'bg-white dark:bg-white/5 text-slate-700 dark:text-gray-200 border-slate-200/70 dark:border-white/10 hover:border-indigo-400'
              }`}
            >
              <span className="text-[10px] font-bold uppercase opacity-75">
                {DAY_NAMES_SHORT[d.getDay()]}
              </span>
              <span className="text-sm font-extrabold leading-none">{d.getDate()}</span>
              <span className="text-[9px] font-bold opacity-75">
                {MONTH_NAMES_SHORT[d.getMonth()]}
              </span>
              <span
                className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                  full
                    ? 'bg-rose-500'
                    : hasMentorSlot
                    ? isSelected
                      ? 'bg-teal-300'
                      : 'bg-emerald-500'
                    : 'bg-slate-300 dark:bg-white/20'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Time Slots Grid */}
      {isDayFull ? (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-300 text-xs font-bold text-center">
          Daily cap reached ({usedOnSelectedDay}/{maxDailySessions} sessions) on {DAY_NAMES_SHORT[activeDate.getDay()]} {activeDate.getDate()}. Pick another day above.
        </div>
      ) : slotsForActiveDay.slots.length === 0 ? (
        <div className="p-3 rounded-xl bg-white/80 dark:bg-white/[0.04] border border-dashed border-slate-300 dark:border-white/15 text-slate-500 dark:text-gray-400 text-xs font-semibold text-center">
          No scheduled slot on {DAY_NAMES_SHORT[activeDate.getDay()]} {activeDate.getDate()}. Pick a green-dotted date above to book one of the mentor’s fixed slots.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {slotsForActiveDay.slots.map((hhmm) => {
            const isoLocal = toLocalDateTimeInput(activeDate, hhmm);
            const isPicked = selectedValue === isoLocal;
            const isBooked = bookedStatsByDay.slotSet[activeDateKey]?.has(hhmm);

            let isPast = false;
            if (activeDateKey === todayKey) {
              const [hh, mm] = hhmm.split(':').map(Number);
              if (hh * 60 + mm <= now.getHours() * 60 + now.getMinutes()) {
                isPast = true;
              }
            }

            return (
              <button
                key={hhmm}
                type="button"
                disabled={isBooked || isPast}
                onClick={() => onSelectSlot?.(isoLocal)}
                className={`py-2 px-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer border ${
                  isPicked
                    ? 'bg-teal-400 text-slate-950 border-teal-400 shadow-sm'
                    : isBooked
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 line-through cursor-not-allowed'
                    : isPast
                    ? 'bg-slate-100 dark:bg-white/[0.03] text-slate-400 dark:text-gray-600 border-transparent cursor-not-allowed'
                    : 'bg-white dark:bg-white/[0.06] text-slate-800 dark:text-gray-100 border-slate-200/80 dark:border-white/10 hover:border-indigo-500'
                }`}
              >
                {isPicked && <Check className="w-3.5 h-3.5 shrink-0" />}
                <span>{format12Hour(hhmm)}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Slot Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-semibold text-slate-500 dark:text-gray-400">
        <span>
          {maxDailySessions === 0
            ? 'Mentor allows unlimited sessions/day'
            : `${Math.max(0, maxDailySessions - usedOnSelectedDay)} of ${maxDailySessions} daily slots open on ${DAY_NAMES_SHORT[activeDate.getDay()]} ${activeDate.getDate()}`}
        </span>
        {selectedValue && (
          <span className="text-indigo-600 dark:text-indigo-300 font-extrabold">
            Selected: {new Date(selectedValue).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
          </span>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 2. SHARED WEEKLY TIMETABLE VIEW (For Bookings Tab — Mentor & Learner)
// ==========================================
export function BookingsScheduleTimetable({
  bookings = [],
  myListings = [],
  allListings = [],
  nowMs,
  formatLiveSessionTimer,
  formatTrialCountdown,
  updatingBookingId,
  onBookingAction,
  onOpenSettlement,
  onReport,
  onSelectListing,
}) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [acceptDuration, setAcceptDuration] = useState(60);

  // Build Mon-Sun week starting from current week's Monday
  const weekDays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const day = today.getDay(); // 0=Sun..6=Sat
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(today);
    monday.setDate(today.getDate() + diffToMonday + weekOffset * 7);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [weekOffset]);

  const todayKey = getLocalDateKey(new Date());

  const bookingsByDay = useMemo(() => {
    const map = {};
    for (const b of bookings) {
      const { startMs } = getBookingWindow(b, allListings);
      const ref = startMs || b.start_time || b.created_at || new Date();
      const dt = new Date(ref);
      const dk = Number.isNaN(dt.getTime()) ? todayKey : getLocalDateKey(dt);
      if (!map[dk]) map[dk] = [];
      map[dk].push(b);
    }
    Object.values(map).forEach((arr) =>
      arr.sort((a, b) => {
        const ta = getBookingWindow(a, allListings).startMs || new Date(a.start_time || a.created_at || 0).getTime();
        const tb = getBookingWindow(b, allListings).startMs || new Date(b.start_time || b.created_at || 0).getTime();
        return ta - tb;
      })
    );
    return map;
  }, [bookings, allListings, todayKey]);

  const scheduledSlotsByDay = useMemo(() => {
    const map = {};
    for (const lst of myListings || []) {
      const slots = getListingSchedule(lst);
      for (const s of slots) {
        if (!s?.date) continue;
        if (!map[s.date]) map[s.date] = [];
        map[s.date].push({ ...s, listing: lst });
      }
    }
    Object.values(map).forEach((arr) =>
      arr.sort((a, b) => String(a.start_time || '').localeCompare(String(b.start_time || '')))
    );
    return map;
  }, [myListings]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.booking_id === selectedBookingId) || null,
    [bookings, selectedBookingId]
  );

  const rangeLabel = `${MONTH_NAMES_SHORT[weekDays[0].getMonth()]} ${weekDays[0].getDate()} – ${MONTH_NAMES_SHORT[weekDays[6].getMonth()]} ${weekDays[6].getDate()}, ${weekDays[6].getFullYear()}`;

  return (
    <div className="space-y-4">
      {/* Week Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#141720] rounded-[1.5rem] px-5 py-3.5 border border-slate-200/70 dark:border-white/10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w - 1)}
            className="w-8 h-8 rounded-full bg-[#f4f4f1] dark:bg-white/10 flex items-center justify-center text-slate-700 dark:text-gray-200 hover:bg-slate-200 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset(0)}
            className="px-3.5 py-1.5 rounded-full bg-[#111318] dark:bg-indigo-600 text-white text-xs font-extrabold cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w + 1)}
            className="w-8 h-8 rounded-full bg-[#f4f4f1] dark:bg-white/10 flex items-center justify-center text-slate-700 dark:text-gray-200 hover:bg-slate-200 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="ml-2 text-sm font-extrabold text-slate-900 dark:text-white">
            {rangeLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-300">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Teaching
          </span>
          <span className="inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-300">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Learning
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-300">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Open Listing Slot
          </span>
        </div>
      </div>

      {/* 7-Column Weekly Timetable Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-3">
        {weekDays.map((d) => {
          const dk = getLocalDateKey(d);
          const isToday = dk === todayKey;
          const dayItems = bookingsByDay[dk] || [];
          const dayOpenSlots = scheduledSlotsByDay[dk] || [];
          const totalCount = dayItems.length + dayOpenSlots.length;

          return (
            <div
              key={dk}
              className={`rounded-[1.5rem] p-3.5 border min-h-[14rem] flex flex-col gap-2.5 ${
                isToday
                  ? 'bg-indigo-50/70 dark:bg-indigo-500/10 border-indigo-400/50'
                  : 'bg-white/85 dark:bg-[#141720] border-slate-200/70 dark:border-white/10'
              }`}
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-white/10">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    {DAY_NAMES_SHORT[d.getDay()]}
                  </p>
                  <p className={`text-lg font-extrabold leading-tight ${isToday ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-900 dark:text-white'}`}>
                    {d.getDate()}
                  </p>
                </div>
                {totalCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#111318] text-white dark:bg-white/15">
                    {totalCount}
                  </span>
                )}
              </div>

              {totalCount === 0 ? (
                <div className="flex-1 flex items-center justify-center text-[11px] font-medium text-slate-400 dark:text-gray-600 text-center">
                  Free day
                </div>
              ) : (
                <div className="space-y-2">
                  {dayOpenSlots.map((slot) => (
                    <button
                      key={`open-${slot.id}`}
                      type="button"
                      onClick={() => onSelectListing?.(slot.listing)}
                      className="w-full text-left p-2.5 rounded-2xl border border-amber-400/35 bg-amber-400/10 hover:bg-amber-400/20 transition cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold">
                        <span className="text-amber-700 dark:text-amber-300">
                          {formatTime12h(slot.start_time)}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-full bg-white/80 dark:bg-black/30 text-[9px] uppercase text-amber-800 dark:text-amber-200">
                          Open
                        </span>
                      </div>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-1">
                        {slot.listing.title}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-gray-300 line-clamp-1">
                        Scheduled · {slot.listing.skill_name}
                      </p>
                    </button>
                  ))}
                  {dayItems.map((b) => {
                    const isTeacher = b.role === 'TEACHER';
                    const peerName = isTeacher ? b.learner_name : b.teacher_name;
                    const isSelected = selectedBookingId === b.booking_id;
                    const { startMs } = getBookingWindow(b, allListings);
                    const startLabel = startMs
                      ? new Date(startMs).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
                      : 'Flexible';

                    return (
                      <button
                        key={b.booking_id}
                        type="button"
                        onClick={() => setSelectedBookingId(isSelected ? null : b.booking_id)}
                        className={`w-full text-left p-2.5 rounded-2xl border transition cursor-pointer space-y-1 ${
                          isSelected
                            ? 'ring-2 ring-indigo-500 bg-white dark:bg-white/10 border-indigo-500'
                            : isTeacher
                            ? 'bg-indigo-500/10 hover:bg-indigo-500/15 border-indigo-500/20'
                            : 'bg-sky-500/10 hover:bg-sky-500/15 border-sky-500/20'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold">
                          <span className={isTeacher ? 'text-indigo-700 dark:text-indigo-300' : 'text-sky-700 dark:text-sky-300'}>
                            {startLabel}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-full bg-white/80 dark:bg-black/30 text-[9px] uppercase text-slate-700 dark:text-gray-200">
                            {b.status === 'TRIAL_ACTIVE' ? 'Trial' : b.status}
                          </span>
                        </div>
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-1">
                          {b.listing_title}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-gray-300 line-clamp-1">
                          {isTeacher ? 'Teach' : 'Learn'} · {peerName}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive Quick-Manage Inspector Panel for Selected Timetable Booking */}
      {selectedBooking && (() => {
        const b = selectedBooking;
        const isTeacher = b.role === 'TEACHER';
        const peerName = isTeacher ? b.learner_name : b.teacher_name;
        const busy = updatingBookingId === b.booking_id;
        const isPaymentDone = b.payment_status === 'CONFIRMED';

        return (
          <div className="rounded-[1.85rem] bg-white dark:bg-[#141720] border border-indigo-500/30 p-5 sm:p-6 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${isTeacher ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300' : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'}`}>
                  {isTeacher ? 'Teaching Session' : 'Learning Session'}
                </span>
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-gray-200">
                  {b.status}
                </span>
                {(b.status === 'ACCEPTED' || b.status === 'ACTIVE') && (() => {
                  const timer = formatLiveSessionTimer(b, nowMs);
                  const isScheduled = timer?.phase === 'scheduled';
                  const label = typeof timer === 'string' ? timer : timer?.label;
                  return (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                        isScheduled
                          ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      <Clock className={`w-3 h-3 ${!isScheduled ? 'animate-spin' : ''}`} /> {label}
                    </span>
                  );
                })()}
                {b.status === 'TRIAL_ACTIVE' && (
                  <span className="text-[11px] font-extrabold text-teal-600 dark:text-teal-400">
                    {formatTrialCountdown(b.trial_end)}
                  </span>
                )}
              </div>

              <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">
                {b.listing_title} <span className="text-slate-400 font-bold text-sm">({b.skill_name})</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-gray-300 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1 font-bold">
                  <User className="w-3.5 h-3.5 text-indigo-500" /> {peerName}
                </span>
                <span>
                  {(() => {
                    const { startMs } = getBookingWindow(b, allListings);
                    return startMs
                      ? new Date(startMs).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
                      : 'Flexible timing';
                  })()}
                </span>
                <span className="font-extrabold text-slate-900 dark:text-white">
                  {Number(b.expected_amount) === 0 ? 'Free Swap' : `₹${Number(b.expected_amount).toFixed(0)}`}
                </span>
              </p>
              {stripMetaTag(b.learner_notes) && (
                <p className="text-xs italic text-slate-500 dark:text-gray-400">
                  “{stripMetaTag(b.learner_notes)}”
                </p>
              )}
              {(() => {
                const contact = getBookingContact(b, allListings);
                if (!contact.phone && !contact.email) return null;
                return (
                  <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs font-bold">
                    {contact.phone && (
                      <a
                        href={`tel:${contact.phone}`}
                        className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" /> {contact.phone}
                      </a>
                    )}
                    {contact.email && (
                      <a
                        href={`mailto:${contact.email}`}
                        className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-300 hover:underline"
                      >
                        <Mail className="w-3.5 h-3.5" /> {contact.email}
                      </a>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Role-Aware Quick Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {b.status === 'REQUESTED' && isTeacher && (
                <>
                  <select
                    value={acceptDuration}
                    onChange={(e) => setAcceptDuration(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl bg-[#f4f4f1] dark:bg-[#0d101d] text-xs font-extrabold text-slate-900 dark:text-white outline-none"
                    title="Session duration"
                  >
                    <option value={30}>30 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                    <option value={120}>120 min</option>
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onBookingAction(b.booking_id, 'ACCEPT', { duration_minutes: acceptDuration })}
                    className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onBookingAction(b.booking_id, 'REJECT')}
                    className="px-4 py-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
                  >
                    Decline
                  </button>
                </>
              )}

              {b.status === 'REQUESTED' && !isTeacher && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onBookingAction(b.booking_id, 'CANCEL')}
                  className="px-4 py-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
                >
                  Cancel Request
                </button>
              )}

              {b.status === 'TRIAL_ACTIVE' && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onBookingAction(b.booking_id, 'CONTINUE_TRIAL', { duration_minutes: acceptDuration })}
                    className="px-4 py-2 rounded-xl bg-[#111318] dark:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Continue Full Session
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onBookingAction(b.booking_id, 'CANCEL')}
                    className="px-4 py-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel Trial
                  </button>
                </>
              )}

              {(b.status === 'ACCEPTED' || b.status === 'ACTIVE') && (() => {
                const timer = formatLiveSessionTimer(b, nowMs);
                const isScheduled = timer?.phase === 'scheduled';
                return (
                  <>
                    {!isScheduled && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onBookingAction(b.booking_id, 'COMPLETE')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
                      >
                        End Session & Settle
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onBookingAction(b.booking_id, 'CANCEL')}
                      className="px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
                    >
                      {isScheduled ? 'Cancel Session' : 'Cancel'}
                    </button>
                  </>
                );
              })()}

              {b.status === 'COMPLETED' && (
                <>
                  {!isPaymentDone && (
                    <button
                      type="button"
                      onClick={() => onOpenSettlement(b, 'payment')}
                      className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      {isTeacher ? 'Confirm Payment' : 'Log Payment'}
                    </button>
                  )}
                  {!b.has_reviewed && (
                    <button
                      type="button"
                      onClick={() => onOpenSettlement(b, 'review')}
                      className="px-4 py-2 rounded-xl bg-[#111318] dark:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Rate {isTeacher ? 'Learner' : 'Mentor'}
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() =>
                  onReport?.({
                    reported_user_id: isTeacher ? b.learner_id : b.teacher_id,
                    listing_id: b.listing_id,
                    booking_id: b.booking_id,
                    label: `${b.listing_title} (${peerName})`,
                  })
                }
                className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                title="Report Session"
              >
                <Flag className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

// ==========================================
// 3. HOME TAB INTERACTIVE TIMETABLE WIDGET (Teacher + Student)
// ==========================================
export function HomeTimetableWidget({
  bookings = [],
  myListings = [],
  onOpenBookingsTimetable,
  onSelectListing,
}) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(() => getLocalDateKey(today));

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString([], {
    month: 'long',
    year: 'numeric',
  });

  // Build real calendar grid for viewYear/viewMonth (Sun-Sat)
  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startDow = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];
    for (let i = startDow - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, prevMonthDays - i);
      cells.push({ date: d, key: getLocalDateKey(d), muted: true });
    }
    for (let dNum = 1; dNum <= daysInMonth; dNum++) {
      const d = new Date(viewYear, viewMonth, dNum);
      cells.push({ date: d, key: getLocalDateKey(d), muted: false });
    }
    while (cells.length % 7 !== 0) {
      const nextIdx = cells.length - (startDow + daysInMonth) + 1;
      const d = new Date(viewYear, viewMonth + 1, nextIdx);
      cells.push({ date: d, key: getLocalDateKey(d), muted: true });
    }
    return cells;
  }, [viewYear, viewMonth]);

  // Index all events (teacher's scheduled slots + teaching/learning bookings) by YYYY-MM-DD
  const eventsByDay = useMemo(() => {
    const map = {};
    const push = (dk, item) => {
      if (!dk) return;
      if (!map[dk]) map[dk] = [];
      map[dk].push(item);
    };

    for (const lst of myListings || []) {
      for (const s of getListingSchedule(lst)) {
        if (!s?.date) continue;
        push(s.date, {
          id: `sched-${s.id}`,
          kind: 'SCHEDULED',
          time: formatTime12h(s.start_time),
          sortKey: s.start_time || '00:00',
          title: lst.title,
          subtitle: `Scheduled · ${lst.skill_name}`,
          listing: lst,
        });
      }
    }

    for (const b of bookings || []) {
      if (!['REQUESTED', 'ACCEPTED', 'ACTIVE', 'TRIAL_ACTIVE', 'COMPLETED'].includes(b.status)) continue;
      const { startMs } = getBookingWindow(b, myListings);
      const ref = startMs || b.start_time || b.created_at;
      if (!ref) continue;
      const dt = new Date(ref);
      if (Number.isNaN(dt.getTime())) continue;
      const dk = getLocalDateKey(dt);
      const isTeacher = b.role === 'TEACHER';
      push(dk, {
        id: `bk-${b.booking_id}`,
        kind: isTeacher ? 'TEACHING' : 'LEARNING',
        time: startMs || b.start_time ? dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Flexible',
        sortKey: `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`,
        title: b.listing_title,
        subtitle: `${isTeacher ? 'Teaching' : 'Learning'} with ${isTeacher ? b.learner_name : b.teacher_name}`,
        status: b.status,
      });
    }

    Object.values(map).forEach((arr) => arr.sort((a, b) => a.sortKey.localeCompare(b.sortKey)));
    return map;
  }, [bookings, myListings]);

  const selectedEvents = eventsByDay[selectedDateKey] || [];
  const todayKey = getLocalDateKey(today);

  const shiftMonth = (delta) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  return (
    <div className="rounded-[1.85rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold text-slate-400 block">
            Live Timetable & Schedule
          </span>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            {monthLabel}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="w-7 h-7 rounded-full bg-[#f4f4f1] dark:bg-white/10 flex items-center justify-center text-slate-700 dark:text-gray-200 cursor-pointer"
            title="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="w-7 h-7 rounded-full bg-[#f4f4f1] dark:bg-white/10 flex items-center justify-center text-slate-700 dark:text-gray-200 cursor-pointer"
            title="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenBookingsTimetable}
            className="w-8 h-8 rounded-full bg-[#111318] dark:bg-indigo-600 text-white flex items-center justify-center cursor-pointer"
            title="Open Full Timetable"
          >
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Day Headers */}
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-extrabold uppercase text-slate-400">
        {DAY_NAMES_SHORT.map((d) => (
          <span key={d}>{d.slice(0, 2)}</span>
        ))}
      </div>

      {/* Calendar Cells */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {calendarDays.map((cell) => {
          const isSelected = cell.key === selectedDateKey;
          const isToday = cell.key === todayKey;
          const evs = eventsByDay[cell.key] || [];
          const hasTeach = evs.some((e) => e.kind === 'TEACHING' || e.kind === 'SCHEDULED');
          const hasLearn = evs.some((e) => e.kind === 'LEARNING');

          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => setSelectedDateKey(cell.key)}
              className={`h-9 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition cursor-pointer ${
                cell.muted
                  ? 'text-slate-300 dark:text-gray-700'
                  : isSelected
                  ? 'bg-[#111318] dark:bg-indigo-600 text-white shadow-sm'
                  : isToday
                  ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 ring-1 ring-teal-500/40'
                  : 'text-slate-700 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <span className="leading-none">{cell.date.getDate()}</span>
              {(hasTeach || hasLearn) && (
                <span className="flex items-center gap-0.5 mt-1">
                  {hasTeach && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-amber-300' : 'bg-indigo-500'}`} />}
                  {hasLearn && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-teal-300' : 'bg-sky-500'}`} />}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Agenda */}
      <div className="pt-2 border-t border-slate-100 dark:border-white/10 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-500 dark:text-gray-400">
          <span>
            {new Date(`${selectedDateKey}T00:00:00`).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
          <span>{selectedEvents.length} item{selectedEvents.length === 1 ? '' : 's'}</span>
        </div>

        {selectedEvents.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-gray-500 py-1.5">
            No scheduled slots or bookings on this date.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {selectedEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => (ev.listing ? onSelectListing?.(ev.listing) : onOpenBookingsTimetable?.())}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                  ev.kind === 'SCHEDULED'
                    ? 'bg-amber-400/15 hover:bg-amber-400/25 text-slate-900 dark:text-white'
                    : ev.kind === 'TEACHING'
                    ? 'bg-indigo-500/10 hover:bg-indigo-500/20 text-slate-900 dark:text-white'
                    : 'bg-sky-500/10 hover:bg-sky-500/20 text-slate-900 dark:text-white'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-extrabold truncate">{ev.title}</p>
                  <p className="text-[10px] text-slate-500 dark:text-gray-400 truncate">{ev.subtitle}</p>
                </div>
                <span className="text-[10px] font-extrabold shrink-0 px-2 py-0.5 rounded-full bg-white/80 dark:bg-black/30">
                  {ev.time}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

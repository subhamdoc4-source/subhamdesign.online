const CAL_BASE = 'https://api.cal.com/v2';
const DEFAULT_EVENT_TYPE_ID = Number(process.env.CAL_EVENT_TYPE_ID) || 8325294;
const DEFAULT_TZ = 'Asia/Kolkata';

function getApiKey() {
  return process.env.CAL_API_KEY || '';
}

function formatDateInIST(dateObj) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: DEFAULT_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dateObj);
}

function formatHumanDate(isoStr, timeZone = DEFAULT_TZ) {
  const d = new Date(isoStr);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(d);
}

function formatHumanTime(isoStr, timeZone = DEFAULT_TZ) {
  const d = new Date(isoStr);
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
      .format(d)
      .toUpperCase() + (timeZone === DEFAULT_TZ ? ' IST' : '')
  );
}

function formatShortTime(isoStr, timeZone = DEFAULT_TZ) {
  const d = new Date(isoStr);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(d)
    .toUpperCase();
}

function normalizeTimeStr(t) {
  return String(t || '')
    .toUpperCase()
    .replace(/\bIST\b/g, '')
    .replace(/\s+/g, '')
    .replace(/^0/, '');
}

function parse24To12(t) {
  const m = String(t || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2];
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${min}${suffix}`;
}

async function getAvailableSlots({ startDate, endDate, timeZone = DEFAULT_TZ } = {}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { ok: false, error: 'CAL_API_KEY is not configured.' };
  }

  const now = new Date();
  const start =
    startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : formatDateInIST(now);

  let end =
    endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate)
      ? endDate
      : formatDateInIST(new Date(now.getTime() + 14 * 86400000));

  if (end < start) {
    end = formatDateInIST(new Date(new Date(start + 'T00:00:00Z').getTime() + 7 * 86400000));
  }

  const url =
    `${CAL_BASE}/slots?eventTypeId=${DEFAULT_EVENT_TYPE_ID}` +
    `&start=${encodeURIComponent(start)}` +
    `&end=${encodeURIComponent(end)}` +
    `&timeZone=${encodeURIComponent(timeZone)}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'cal-api-version': '2024-09-04',
    },
  });

  const data = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      error: data?.error?.message || `Cal.com slots request failed (${res.status})`,
    };
  }

  const rawByDate = data?.data || {};
  const dates = Object.keys(rawByDate)
    .sort()
    .map((dateKey) => {
      const slots = (rawByDate[dateKey] || []).map((s) => {
        const iso = typeof s === 'string' ? s : s.start || s.time;
        return {
          iso,
          shortTime: formatShortTime(iso, timeZone),
          timeLabel: formatHumanTime(iso, timeZone),
        };
      });
      return {
        date: dateKey,
        label: slots[0] ? formatHumanDate(slots[0].iso, timeZone) : dateKey,
        slots,
      };
    })
    .filter((d) => d.slots.length > 0);

  return {
    ok: true,
    timeZone,
    eventTitle: '30-Minute Discovery Call',
    dates,
  };
}

function buildTimeRanges(slots, timeZone = DEFAULT_TZ) {
  if (!slots || slots.length === 0) return [];
  const ranges = [];
  let rangeStart = slots[0];
  let prev = slots[0];

  for (let i = 1; i < slots.length; i++) {
    const curr = slots[i];
    const diffMin = Math.round((new Date(curr.iso) - new Date(prev.iso)) / 60000);
    if (diffMin <= 30) {
      prev = curr;
    } else {
      ranges.push(
        rangeStart === prev
          ? `${rangeStart.shortTime} IST`
          : `${rangeStart.shortTime} to ${prev.shortTime} IST`
      );
      rangeStart = curr;
      prev = curr;
    }
  }
  ranges.push(
    rangeStart === prev
      ? `${rangeStart.shortTime} IST`
      : `${rangeStart.shortTime} to ${prev.shortTime} IST`
  );
  return ranges;
}

// Compact token-efficient view for LLM tool responses (~150 tokens instead of ~4,500)
async function getCompactSlots({ startDate, endDate, timeZone = DEFAULT_TZ } = {}) {
  const full = await getAvailableSlots({ startDate, endDate, timeZone });
  if (!full.ok) return full;

  const limited = full.dates.slice(0, 6).map((d) => ({
    date: d.date,
    day: d.label,
    ranges_ist: buildTimeRanges(d.slots, timeZone),
    slot_interval_mins: 30,
  }));

  return {
    ok: true,
    timeZone: 'Asia/Kolkata (IST)',
    eventTitle: full.eventTitle,
    openDates: limited,
  };
}

async function resolveSlotIso({ date, time, start, timeZone = DEFAULT_TZ }) {
  if (start && !Number.isNaN(new Date(start).getTime())) {
    return { ok: true, iso: new Date(start).toISOString() };
  }

  if (!date || !time) {
    return { ok: false, error: 'Please provide both date (YYYY-MM-DD) and time (e.g. 4:00 PM).' };
  }

  const full = await getAvailableSlots({ startDate: date, endDate: date, timeZone });
  if (!full.ok) return full;

  const dayObj = full.dates.find((d) => d.date === date);
  if (!dayObj || dayObj.slots.length === 0) {
    return { ok: false, error: `No open slots found on ${date}.` };
  }

  const target1 = normalizeTimeStr(time);
  const target2 = normalizeTimeStr(parse24To12(time) || '');
  // Also handle shorthand like "4PM" -> "4:00PM"
  const target3 = target1.replace(/^(\d{1,2})(AM|PM)$/, '$1:00$2');

  const match = dayObj.slots.find((s) => {
    const norm = normalizeTimeStr(s.shortTime);
    return norm === target1 || norm === target2 || norm === target3;
  });

  if (!match) {
    const avail = dayObj.slots.slice(0, 5).map((s) => s.shortTime).join(', ');
    return {
      ok: false,
      error: `${time} is not available on ${dayObj.label}. Open times: ${avail} IST.`,
    };
  }

  return { ok: true, iso: new Date(match.iso).toISOString() };
}

async function createBooking({ date, time, start, name, email, notes = '', timeZone = DEFAULT_TZ }) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { ok: false, error: 'CAL_API_KEY is not configured.' };
  }

  if (!name || !email) {
    return { ok: false, error: 'Both full name and email address are required to book.' };
  }

  const resolved = await resolveSlotIso({ date, time, start, timeZone });
  if (!resolved.ok) return resolved;

  const payload = {
    eventTypeId: DEFAULT_EVENT_TYPE_ID,
    start: resolved.iso,
    attendee: {
      name: String(name).trim(),
      email: String(email).trim(),
      timeZone: timeZone || DEFAULT_TZ,
      language: 'en',
    },
  };

  if (notes && String(notes).trim()) {
    payload.bookingFieldsResponses = {
      notes: String(notes).trim().slice(0, 500),
    };
  }

  const res = await fetch(`${CAL_BASE}/bookings`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'cal-api-version': '2024-08-13',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: data?.error?.message || data?.message || 'Could not book that slot. It may no longer be available.',
    };
  }

  const booking = data?.data || data;
  const bookedStart = booking?.start || resolved.iso;

  return {
    ok: true,
    bookingId: booking?.id || booking?.uid || null,
    uid: booking?.uid || null,
    status: booking?.status || 'accepted',
    dateLabel: formatHumanDate(bookedStart, timeZone),
    timeLabel: formatHumanTime(bookedStart, timeZone),
    attendeeName: payload.attendee.name,
    attendeeEmail: payload.attendee.email,
    meetingUrl: booking?.meetingUrl || booking?.metadata?.videoCallUrl || null,
  };
}

async function findUpcomingBookingByEmail(email) {
  const apiKey = getApiKey();
  if (!apiKey) return { ok: false, error: 'CAL_API_KEY is not configured.' };
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return { ok: false, error: 'Email address is required to find your booking.' };

  const url = `${CAL_BASE}/bookings?status=upcoming&attendeeEmail=${encodeURIComponent(cleanEmail)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'cal-api-version': '2024-08-13',
    },
  });
  const data = await res.json();
  if (!res.ok) {
    return { ok: false, error: data?.error?.message || 'Could not look up upcoming bookings.' };
  }

  const list = Array.isArray(data?.data) ? data.data : [];
  const match =
    list.find((b) =>
      Array.isArray(b.attendees) &&
      b.attendees.some((a) => String(a.email || '').toLowerCase() === cleanEmail)
    ) || list[0];

  if (!match || !match.uid) {
    return { ok: false, error: `No upcoming booking found for ${cleanEmail}.` };
  }

  return { ok: true, booking: match };
}

async function cancelBooking({ email, reason = 'Cancelled via Ava assistant' }) {
  const apiKey = getApiKey();
  if (!apiKey) return { ok: false, error: 'CAL_API_KEY is not configured.' };

  const found = await findUpcomingBookingByEmail(email);
  if (!found.ok) return found;

  const uid = found.booking.uid;
  const res = await fetch(`${CAL_BASE}/bookings/${encodeURIComponent(uid)}/cancel`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'cal-api-version': '2024-08-13',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      cancellationReason: String(reason || 'Cancelled by attendee').slice(0, 300),
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      error: data?.error?.message || data?.message || 'Could not cancel the booking right now.',
    };
  }

  return {
    ok: true,
    uid,
    status: 'cancelled',
    email: String(email).trim(),
    dateLabel: found.booking.start ? formatHumanDate(found.booking.start) : '',
    timeLabel: found.booking.start ? formatHumanTime(found.booking.start) : '',
  };
}

async function rescheduleBooking({ email, date, time, reason = 'Rescheduled via Ava assistant', timeZone = DEFAULT_TZ }) {
  const apiKey = getApiKey();
  if (!apiKey) return { ok: false, error: 'CAL_API_KEY is not configured.' };

  const found = await findUpcomingBookingByEmail(email);
  if (!found.ok) return found;

  const resolved = await resolveSlotIso({ date, time, timeZone });
  if (!resolved.ok) return resolved;

  const uid = found.booking.uid;
  const res = await fetch(`${CAL_BASE}/bookings/${encodeURIComponent(uid)}/reschedule`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'cal-api-version': '2024-08-13',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      start: resolved.iso,
      reschedulingReason: String(reason || 'Rescheduled by attendee').slice(0, 300),
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      error: data?.error?.message || data?.message || 'Could not reschedule the booking.',
    };
  }

  const updated = data?.data || data;
  const newStart = updated?.start || resolved.iso;
  return {
    ok: true,
    uid: updated?.uid || uid,
    status: 'rescheduled',
    email: String(email).trim(),
    dateLabel: formatHumanDate(newStart, timeZone),
    timeLabel: formatHumanTime(newStart, timeZone),
  };
}

module.exports = {
  getAvailableSlots,
  getCompactSlots,
  createBooking,
  cancelBooking,
  rescheduleBooking,
  formatDateInIST,
  formatHumanDate,
  formatHumanTime,
  DEFAULT_TZ,
};

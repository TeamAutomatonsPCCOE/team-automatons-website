/*
 * Finance values used on both sides: the browser for forms and display, the
 * server for checking what comes in. Money is always held as whole paise, so
 * no total ever picks up a floating-point stray.
 */

export const ROLES = ['admin', 'viewer'];

export const MODES = [
    { value: 'upi', label: 'UPI' },
    { value: 'cash', label: 'Cash' },
    { value: 'bank', label: 'Bank transfer' },
    { value: 'card', label: 'Card' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'other', label: 'Other' },
];

/** Where money in comes from. */
export const SOURCES = ['Sponsorship', 'College funding', 'Prize money', 'Member contribution', 'Refund', 'Other'];

export const LIMITS = {
    text: 160,
    notes: 500,
    url: 300,
    /** ₹10 crore: well past anything the team will see, and safe as an integer. */
    maxPaise: 10_000_000_000,
};

const RUPEES = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });
const RUPEES_ROUND = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

/** ₹1,23,456.00, or rounded to the rupee for headline figures. */
export function formatMoney(paise, { round = false } = {}) {
    return (round ? RUPEES_ROUND : RUPEES).format((paise || 0) / 100);
}

/** "1,200.5" or 1200.5 to 120050 paise; null if it is not a positive amount with at most two decimals. */
export function toPaise(input) {
    const text = typeof input === 'number' ? String(input) : typeof input === 'string' ? input.replace(/[,\s₹]/g, '') : '';
    if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
    const [whole, fraction = ''] = text.split('.');
    const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return Number.isSafeInteger(paise) && paise > 0 && paise <= LIMITS.maxPaise ? paise : null;
}

/** 120050 paise to "1200.50", for filling a form back in. */
export function paiseToInput(paise) {
    return (paise / 100).toFixed(2).replace(/\.00$/, '');
}

const DAY = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const STAMP = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });

/** "2026-12-26" to "26 Dec 2026", read as a calendar day so no time zone moves it. */
export function formatDay(day) {
    return day ? DAY.format(new Date(`${day}T00:00:00Z`)) : '';
}

const DAY_NO_YEAR = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });

/** "10 Mar – 14 Mar 2027", or one day when there is no end. */
export function formatDayRange(start, end) {
    if (!start) return '';
    if (!end || end === start) return formatDay(start);
    const sameYear = start.slice(0, 4) === end.slice(0, 4);
    return `${sameYear ? DAY_NO_YEAR.format(new Date(`${start}T00:00:00Z`)) : formatDay(start)} – ${formatDay(end)}`;
}

/** An ISO timestamp as Pune clock time, for the activity log. */
export function formatStamp(iso) {
    return iso ? STAMP.format(new Date(iso)) : '';
}

/** Today as "YYYY-MM-DD" in India, the default date for a new entry. */
export function todayInIndia() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

export function modeLabel(value) {
    return MODES.find((mode) => mode.value === value)?.label ?? 'Other';
}

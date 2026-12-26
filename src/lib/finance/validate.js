import { LIMITS, MODES, SOURCES, toPaise } from './shared';
import { EMPTY_ESTIMATE, ESTIMATE_AMOUNTS, ESTIMATE_COUNTS, MAX_MEMBERS, TEAM, TRIP_CATEGORIES } from './trips';

/*
 * Turns what a form sent into a clean record, or says what is wrong. The
 * browser checks the same things first; these are the checks that count.
 */

/** One line of text: no control characters, trimmed, cut to length. */
function line(value, max = LIMITS.text) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
}

/** Free text that may keep its line breaks. */
function paragraph(value, max = LIMITS.notes) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, max);
}

function isDay(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    const year = date.getUTCFullYear();
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && year >= 2000 && year <= 2100;
}

/** An http(s) link, or empty. */
function link(value) {
    const text = line(value, LIMITS.url);
    if (!text) return { ok: true, value: '' };
    try {
        const url = new URL(text);
        return url.protocol === 'https:' || url.protocol === 'http:' ? { ok: true, value: url.toString() } : { ok: false };
    } catch {
        return { ok: false };
    }
}

/**
 * An entry in the ledger: a debit (money out, an expense filed under a
 * category) or a credit (money in, from a source).
 */
export function cleanEntry(body, budgets) {
    if (!body || typeof body !== 'object') return { error: 'Nothing was sent.' };
    const type = body.type === 'credit' ? 'credit' : body.type === 'debit' ? 'debit' : null;
    if (!type) return { error: 'Choose whether this is money out or money in.' };
    if (!isDay(body.date)) return { error: 'Give the date as a real day.' };
    const particulars = line(body.particulars);
    if (particulars.length < 2) return { error: 'Describe what this was for, under Particulars.' };
    const amount = toPaise(body.amount);
    if (amount === null) return { error: 'Enter an amount above zero, with at most two decimals.' };
    const mode = MODES.some((option) => option.value === body.mode) ? body.mode : 'other';
    const receipt = link(body.receipt);
    if (!receipt.ok) return { error: 'The receipt link has to be a web address starting with https://.' };

    let budgetId = '';
    let source = '';
    if (type === 'debit') {
        budgetId = typeof body.budgetId === 'string' ? body.budgetId : '';
        if (!budgetId) return { error: 'Choose a category for this expense.' };
        if (!budgets.some((budget) => budget.id === budgetId)) return { error: 'That category no longer exists. Pick another.' };
    } else {
        source = SOURCES.includes(body.source) ? body.source : 'Other';
    }

    return {
        value: {
            type,
            date: body.date,
            particulars,
            amount,
            budgetId,
            source,
            party: line(body.party),
            mode,
            reference: line(body.reference, 80),
            receipt: receipt.value,
            notes: paragraph(body.notes),
        },
    };
}

/** Empty or zero means no budget is set. */
function isNoAmount(value) {
    if (value === undefined || value === null) return true;
    const text = String(value).replace(/[,\s₹]/g, '');
    return text === '' || /^0+(\.0+)?$/.test(text);
}

/**
 * An expense category: a name, and optionally a budget (the amount set
 * aside for it). A built-in category keeps its own name.
 */
export function cleanBudget(body, { builtIn = false } = {}) {
    if (!body || typeof body !== 'object') return { error: 'Nothing was sent.' };
    const name = builtIn ? '' : line(body.name, 60);
    if (!builtIn && name.length < 2) return { error: 'Give the category a name.' };
    let amount = 0;
    if (!isNoAmount(body.amount)) {
        amount = toPaise(body.amount);
        if (amount === null) return { error: 'Enter the budget as an amount, or leave it empty for no budget.' };
    }
    return { value: { name, amount, notes: paragraph(body.notes, 300) } };
}

// ------------------------------------------------------------------ trips

/** An optional amount: empty or zero is 0, otherwise paise, or null if it is not an amount. */
function optionalAmount(value) {
    return isNoAmount(value) ? 0 : toPaise(value);
}

const COUNT_WORDS = { people: 'how many people are going', nights: 'how many nights', rooms: 'how many rooms' };
const AMOUNT_WORDS = { travel: 'the fare per person', stay: 'the room rate per night', food: 'food per person per day', local: 'local transport per day', other: 'registration and other costs' };

/** The trip estimate: whole counts, and amounts that may be left empty. */
export function cleanEstimate(raw) {
    const value = { ...EMPTY_ESTIMATE };
    if (!raw || typeof raw !== 'object') return { value };
    for (const [key, most] of Object.entries(ESTIMATE_COUNTS)) {
        const text = raw[key] === undefined || raw[key] === null ? '' : String(raw[key]).trim();
        if (text === '') continue;
        if (!/^\d{1,4}$/.test(text) || Number(text) > most) return { error: `Enter ${COUNT_WORDS[key]} as a whole number up to ${most}.` };
        value[key] = Number(text);
    }
    for (const key of ESTIMATE_AMOUNTS) {
        const amount = optionalAmount(raw[key]);
        if (amount === null) return { error: `Enter ${AMOUNT_WORDS[key]} as an amount, or leave it empty.` };
        value[key] = amount;
    }
    return { value };
}

/**
 * A trip: its name, place, dates, members, an optional budget and notes.
 * Members keep the id they were sent with; the route gives new ones an id.
 */
export function cleanTrip(body) {
    if (!body || typeof body !== 'object') return { error: 'Nothing was sent.' };
    const name = line(body.name, 80);
    if (name.length < 2) return { error: 'Give the trip a name.' };
    const start = typeof body.start === 'string' ? body.start : '';
    const end = typeof body.end === 'string' ? body.end : '';
    if (start && !isDay(start)) return { error: 'Give the start date as a real day.' };
    if (end && !isDay(end)) return { error: 'Give the return date as a real day.' };
    if (start && end && end < start) return { error: 'The trip cannot end before it starts.' };

    const members = (Array.isArray(body.members) ? body.members : [])
        .map((member) => ({ id: typeof member?.id === 'string' && /^[\w-]{1,64}$/.test(member.id) ? member.id : null, name: line(member?.name, 40) }))
        .filter((member) => member.name);
    if (members.length > MAX_MEMBERS) return { error: `A trip can have up to ${MAX_MEMBERS} members.` };
    const seen = new Set();
    for (const member of members) {
        const key = member.name.toLowerCase();
        if (seen.has(key)) return { error: `${member.name} is listed twice. Give each member a different name.` };
        seen.add(key);
    }

    const budget = optionalAmount(body.budget);
    if (budget === null) return { error: 'Enter the trip budget as an amount, or leave it empty.' };
    return { value: { name, place: line(body.place, 80), start, end: end || '', members, budget, notes: paragraph(body.notes) } };
}

/** One trip record: an expense, or a payment from one party to another. */
export function cleanTripItem(body, trip) {
    if (!body || typeof body !== 'object') return { error: 'Nothing was sent.' };
    const kind = body.kind === 'payment' ? 'payment' : body.kind === 'expense' ? 'expense' : null;
    if (!kind) return { error: 'Choose an expense or a payment.' };
    if (!isDay(body.date)) return { error: 'Give the date as a real day.' };
    const amount = toPaise(body.amount);
    if (amount === null) return { error: 'Enter an amount above zero, with at most two decimals.' };
    const mode = MODES.some((option) => option.value === body.mode) ? body.mode : 'other';
    const notes = paragraph(body.notes);
    const memberIds = new Set((trip.members ?? []).map((member) => member.id));
    const isParty = (id) => id === TEAM || memberIds.has(id);

    if (kind === 'payment') {
        if (!isParty(body.from) || !isParty(body.to)) return { error: 'Choose who paid and who received the money.' };
        if (body.from === body.to) return { error: 'A payment goes between two different people.' };
        return { value: { kind, date: body.date, amount, from: body.from, to: body.to, mode, notes } };
    }

    const particulars = line(body.particulars);
    if (particulars.length < 2) return { error: 'Describe the expense, under Particulars.' };
    const category = TRIP_CATEGORIES.some((option) => option.value === body.category) ? body.category : 'other';
    if (!isParty(body.paidBy)) return { error: 'Choose who paid for this.' };
    const split = body.split === 'members' ? 'members' : 'team';
    const sharedBy = split === 'members' ? [...new Set(Array.isArray(body.sharedBy) ? body.sharedBy : [])].filter((id) => memberIds.has(id)) : [];
    if (split === 'members' && sharedBy.length === 0) return { error: 'Pick at least one member to split this between.' };
    const receipt = link(body.receipt);
    if (!receipt.ok) return { error: 'The receipt link has to be a web address starting with https://.' };
    return { value: { kind, date: body.date, amount, particulars, category, paidBy: body.paidBy, split, sharedBy, mode, receipt: receipt.value, notes } };
}

/** The name someone signs in under, shown against what they add. */
export function cleanName(value) {
    return line(value, 40);
}

import { LIMITS, MODES, SOURCES, toPaise } from './shared';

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

/** The name someone signs in under, shown against what they add. */
export function cleanName(value) {
    return line(value, 40);
}

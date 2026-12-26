import { formatDay, modeLabel, paiseToInput } from '@/lib/finance/shared';
import { categoryOrder } from '@/lib/finance/categories';
import { TEAM, partyName, tripCategoryLabel } from '@/lib/finance/trips';

/*
 * The arithmetic behind the page, kept apart from the drawing: running
 * balance, totals, budget use, filtering and the CSV export.
 */

const byDateThenAdded = (a, b) => a.date.localeCompare(b.date) || (a.createdAt ?? '').localeCompare(b.createdAt ?? '');

/** Totals, and the balance after each entry in date order. */
export function buildLedger(entries) {
    const ordered = [...entries].sort(byDateThenAdded);
    const balanceById = new Map();
    let balance = 0;
    let moneyIn = 0;
    let moneyOut = 0;
    let countIn = 0;
    let countOut = 0;
    for (const entry of ordered) {
        if (entry.type === 'credit') {
            balance += entry.amount;
            moneyIn += entry.amount;
            countIn += 1;
        } else {
            balance -= entry.amount;
            moneyOut += entry.amount;
            countOut += 1;
        }
        balanceById.set(entry.id, balance);
    }
    return { ordered, balanceById, totals: { balance, moneyIn, moneyOut, countIn, countOut } };
}

/**
 * What each expense category has spent, against its budget where it has
 * one, plus anything from before categories that is filed under none.
 */
export function budgetUsage(budgets, entries) {
    const spent = new Map();
    let unbudgeted = 0;
    for (const entry of entries) {
        if (entry.type !== 'debit') continue;
        if (entry.budgetId) spent.set(entry.budgetId, (spent.get(entry.budgetId) ?? 0) + entry.amount);
        else unbudgeted += entry.amount;
    }
    const rows = [...budgets].sort(categoryOrder).map((budget) => {
        const used = spent.get(budget.id) ?? 0;
        const hasBudget = budget.amount > 0;
        return { budget, spent: used, hasBudget, remaining: budget.amount - used, ratio: hasBudget ? used / budget.amount : 0 };
    });
    // Budget totals count only the categories that have a budget set.
    const budgeted = rows.filter((row) => row.hasBudget);
    const allocated = budgeted.reduce((sum, row) => sum + row.budget.amount, 0);
    const used = budgeted.reduce((sum, row) => sum + row.spent, 0);
    return { rows, unbudgeted, allocated, used, remaining: allocated - used };
}

/** The category (money out) or source (money in) an entry is filed under, in words. */
export function headName(entry, budgetsById) {
    if (entry.type === 'credit') return entry.source || 'Other';
    return entry.budgetId ? budgetsById.get(entry.budgetId)?.name ?? 'Removed category' : 'Uncategorised';
}

export const EMPTY_FILTERS = { search: '', type: 'all', head: 'all', from: '', to: '', order: 'newest' };

export function isFiltered(filters) {
    return Boolean(filters.search || filters.type !== 'all' || filters.head !== 'all' || filters.from || filters.to);
}

export function filterEntries(ordered, filters, budgetsById) {
    const words = filters.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const rows = ordered.filter((entry) => {
        if (filters.type !== 'all' && entry.type !== filters.type) return false;
        if (filters.from && entry.date < filters.from) return false;
        if (filters.to && entry.date > filters.to) return false;
        if (filters.head !== 'all') {
            if (filters.head === 'unbudgeted' && !(entry.type === 'debit' && !entry.budgetId)) return false;
            if (filters.head.startsWith('budget:') && entry.budgetId !== filters.head.slice(7)) return false;
            if (filters.head.startsWith('source:') && !(entry.type === 'credit' && entry.source === filters.head.slice(7))) return false;
        }
        if (words.length) {
            const haystack = [entry.particulars, entry.party, entry.reference, entry.notes, headName(entry, budgetsById), entry.createdBy]
                .join(' ')
                .toLowerCase();
            if (!words.every((word) => haystack.includes(word))) return false;
        }
        return true;
    });
    return filters.order === 'newest' ? rows.reverse() : rows;
}

export function sumRows(rows) {
    let moneyIn = 0;
    let moneyOut = 0;
    for (const entry of rows) {
        if (entry.type === 'credit') moneyIn += entry.amount;
        else moneyOut += entry.amount;
    }
    return { moneyIn, moneyOut, net: moneyIn - moneyOut };
}

/** A spreadsheet cell: quoted, and never read as a formula. */
function cell(value) {
    let text = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
}

export function toCsv(rows, balanceById, budgetsById) {
    const header = ['Date', 'Type', 'Particulars', 'Category / source', 'Paid to / received from', 'Mode', 'Reference', 'Money out (INR)', 'Money in (INR)', 'Balance (INR)', 'Receipt', 'Notes', 'Added by'];
    const lines = rows.map((entry) =>
        [
            formatDay(entry.date),
            entry.type === 'debit' ? 'Money out' : 'Money in',
            entry.particulars,
            headName(entry, budgetsById),
            entry.party,
            modeLabel(entry.mode),
            entry.reference,
            entry.type === 'debit' ? paiseToInput(entry.amount) : '',
            entry.type === 'credit' ? paiseToInput(entry.amount) : '',
            (balanceById.get(entry.id) / 100).toFixed(2),
            entry.receipt,
            entry.notes,
            entry.updatedBy ? `${entry.createdBy} (edited by ${entry.updatedBy})` : entry.createdBy,
        ]
            .map(cell)
            .join(','),
    );
    // The byte-order mark makes Excel read the rupee sign and names correctly.
    return `\uFEFF${[header.map(cell).join(','), ...lines].join('\r\n')}`;
}

/** One trip's expenses and payments as a spreadsheet. */
export function tripCsv(trip, items) {
    const members = new Map(trip.members.map((member) => [member.id, member]));
    const name = (id) => partyName(id, members);
    const header = ['Date', 'Type', 'Particulars', 'Category', 'Amount (INR)', 'Paid by', 'Borne by / paid to', 'Mode', 'Receipt', 'Notes', 'Added by'];
    const lines = items.map((item) => {
        const payment = item.kind === 'payment';
        const bearer = item.split === 'members' ? `Split: ${item.sharedBy.map(name).join(', ')}` : name(TEAM);
        return [
            formatDay(item.date),
            payment ? 'Payment' : 'Expense',
            payment ? `${name(item.from)} paid ${name(item.to)}` : item.particulars,
            payment ? '' : tripCategoryLabel(item.category),
            paiseToInput(item.amount),
            name(payment ? item.from : item.paidBy),
            payment ? name(item.to) : bearer,
            modeLabel(item.mode),
            item.receipt ?? '',
            item.notes,
            item.updatedBy ? `${item.createdBy} (edited by ${item.updatedBy})` : item.createdBy,
        ]
            .map(cell)
            .join(',');
    });
    return `\uFEFF${[header.map(cell).join(','), ...lines].join('\r\n')}`;
}

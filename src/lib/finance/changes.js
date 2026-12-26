import { randomUUID } from 'node:crypto';
import { formatMoney } from './shared';

/** An id sent back by the page: short and plain, or null. */
export function cleanId(value) {
    return typeof value === 'string' && /^[\w-]{1,64}$/.test(value) ? value : null;
}

export const newId = () => randomUUID();

/** One line for the activity log. */
export function logLine(session, action, kind, summary) {
    return { id: randomUUID(), at: new Date().toISOString(), who: session.name, role: session.role, action, kind, summary };
}

export function describeEntry(entry) {
    return `${entry.type === 'debit' ? 'Expense' : 'Money in'} ${formatMoney(entry.amount)} · ${entry.particulars}`;
}

export function describeBudget(budget) {
    return `Category ${budget.name}${budget.amount > 0 ? ` · budget ${formatMoney(budget.amount)}` : ' · no budget'}`;
}

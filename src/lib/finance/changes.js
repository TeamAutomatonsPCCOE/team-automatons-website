import { randomUUID } from 'node:crypto';
import { formatMoney } from './shared';
import { partyName } from './trips';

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

export function describeTrip(trip) {
    return `Trip ${trip.name}${trip.place ? ` · ${trip.place}` : ''}`;
}

export function describeTripItem(item, trip) {
    if (item.kind === 'payment') {
        const members = new Map((trip.members ?? []).map((member) => [member.id, member]));
        return `Trip payment ${formatMoney(item.amount)} · ${partyName(item.from, members)} to ${partyName(item.to, members)} (${trip.name})`;
    }
    return `Trip expense ${formatMoney(item.amount)} · ${item.particulars} (${trip.name})`;
}

export function describeBudget(budget) {
    return `Category ${budget.name}${budget.amount > 0 ? ` · budget ${formatMoney(budget.amount)}` : ' · no budget'}`;
}

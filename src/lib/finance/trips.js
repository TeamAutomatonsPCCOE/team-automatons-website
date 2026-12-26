/*
 * Trips, used on both sides. A trip has members, an estimate, and records of
 * two kinds:
 *
 *   expense  something bought. It says who paid (a member, or the team fund)
 *            and who bears the cost: the team fund, or some of the members,
 *            split evenly between them.
 *   payment  money handed from one party to another: an advance from the
 *            team fund, a reimbursement, or one member paying another back.
 *
 * From those, every party's balance follows, and from the balances, the
 * fewest payments that settle the trip.
 */

/** Stands for the team's own money, as payer, receiver, or the one who bears a cost. */
export const TEAM = 'team';

export const TRIP_CATEGORIES = [
    { value: 'travel', label: 'Travel' },
    { value: 'stay', label: 'Stay' },
    { value: 'food', label: 'Food' },
    { value: 'local', label: 'Local transport' },
    { value: 'registration', label: 'Registration' },
    { value: 'shipping', label: 'Robot shipping' },
    { value: 'other', label: 'Other' },
];

export function tripCategoryLabel(value) {
    return TRIP_CATEGORIES.find((category) => category.value === value)?.label ?? 'Other';
}

export const MAX_MEMBERS = 50;

/** A member's name, or "Team fund". */
export function partyName(id, membersById) {
    if (id === TEAM) return 'Team fund';
    return membersById.get(id)?.name ?? 'Removed member';
}

/**
 * Splits an amount of paise evenly between ids, giving the odd paise to the
 * first few, so the parts always add back up to the whole.
 */
export function splitEvenly(amount, ids) {
    const parts = new Map();
    if (!ids.length) return parts;
    const base = Math.floor(amount / ids.length);
    let rest = amount - base * ids.length;
    for (const id of ids) {
        parts.set(id, (parts.get(id) ?? 0) + base + (rest > 0 ? 1 : 0));
        rest -= 1;
    }
    return parts;
}

/** Nights between two "YYYY-MM-DD" days, or null if either is missing. */
export function nightsBetween(start, end) {
    if (!start || !end) return null;
    const nights = Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000);
    return Number.isFinite(nights) && nights >= 0 ? nights : null;
}

/** "Upcoming", "On now" or "Done", from the trip's dates and today. */
export function tripStatus(trip, today) {
    if (!trip.start) return null;
    if (trip.start > today) return 'Upcoming';
    if ((trip.end || trip.start) >= today) return 'On now';
    return 'Done';
}

// ------------------------------------------------------------- estimate

/** Counts the estimate asks for, and the most each can be. */
export const ESTIMATE_COUNTS = { people: 500, nights: 60, rooms: 200 };
/** Amounts the estimate asks for, in paise once stored. */
export const ESTIMATE_AMOUNTS = ['travel', 'stay', 'food', 'local', 'other'];
export const EMPTY_ESTIMATE = { people: 0, nights: 0, rooms: 0, travel: 0, stay: 0, food: 0, local: 0, other: 0 };

/**
 * The estimated cost of a trip: fares for each person, rooms for each night,
 * food for each person each day, local transport for each day, and one-off
 * extras such as registration.
 */
export function estimateCost(estimate) {
    const e = { ...EMPTY_ESTIMATE, ...estimate };
    const days = e.nights + 1;
    const lines = [
        { key: 'travel', label: 'Travel', amount: e.travel * e.people, how: `${e.people} ${e.people === 1 ? 'person' : 'people'} × fare` },
        { key: 'stay', label: 'Stay', amount: e.stay * e.rooms * e.nights, how: `${e.rooms} ${e.rooms === 1 ? 'room' : 'rooms'} × ${e.nights} ${e.nights === 1 ? 'night' : 'nights'}` },
        { key: 'food', label: 'Food', amount: e.food * e.people * days, how: `${e.people} × ${days} ${days === 1 ? 'day' : 'days'}` },
        { key: 'local', label: 'Local transport', amount: e.local * days, how: `${days} ${days === 1 ? 'day' : 'days'}` },
        { key: 'other', label: 'Registration and other', amount: e.other, how: 'once' },
    ];
    const total = lines.reduce((sum, line) => sum + line.amount, 0);
    return { lines, total, perPerson: e.people > 0 ? Math.round(total / e.people) : 0, days };
}

// ------------------------------------------------------- balances, settling

function add(map, id, amount) {
    map.set(id, (map.get(id) ?? 0) + amount);
}

/** The fewest payments that bring every balance to zero, largest first. */
function settle(balance) {
    const owed = [];
    const owing = [];
    for (const [id, amount] of balance) {
        if (amount > 0) owed.push({ id, amount });
        else if (amount < 0) owing.push({ id, amount: -amount });
    }
    const byAmount = (a, b) => b.amount - a.amount || (a.id === TEAM ? -1 : b.id === TEAM ? 1 : 0);
    owed.sort(byAmount);
    owing.sort(byAmount);
    const transfers = [];
    let i = 0;
    let j = 0;
    while (i < owing.length && j < owed.length) {
        const amount = Math.min(owing[i].amount, owed[j].amount);
        transfers.push({ from: owing[i].id, to: owed[j].id, amount });
        owing[i].amount -= amount;
        owed[j].amount -= amount;
        if (owing[i].amount === 0) i += 1;
        if (owed[j].amount === 0) j += 1;
    }
    return transfers;
}

/**
 * Everything worked out for one trip. A balance above zero means that party
 * is owed money; below zero, it owes.
 */
export function tripSummary(trip, items) {
    const members = trip.members ?? [];
    const balance = new Map([[TEAM, 0], ...members.map((member) => [member.id, 0])]);
    const paid = new Map(members.map((member) => [member.id, 0]));
    const share = new Map(members.map((member) => [member.id, 0]));
    const categories = new Map();
    let spent = 0;
    let teamCost = 0;
    let membersCost = 0;
    let expenses = 0;
    let payments = 0;

    for (const item of items) {
        if (item.kind === 'payment') {
            payments += 1;
            add(balance, item.from, item.amount);
            add(balance, item.to, -item.amount);
            continue;
        }
        expenses += 1;
        spent += item.amount;
        add(categories, item.category, item.amount);
        add(balance, item.paidBy, item.amount);
        if (item.paidBy !== TEAM) add(paid, item.paidBy, item.amount);
        if (item.split === 'members' && item.sharedBy?.length) {
            membersCost += item.amount;
            for (const [id, part] of splitEvenly(item.amount, item.sharedBy)) {
                add(balance, id, -part);
                add(share, id, part);
            }
        } else {
            teamCost += item.amount;
            add(balance, TEAM, -item.amount);
        }
    }

    const byCategory = TRIP_CATEGORIES.map((category) => ({ ...category, amount: categories.get(category.value) ?? 0 })).filter((row) => row.amount > 0);
    return {
        spent,
        teamCost,
        membersCost,
        expenses,
        payments,
        perPerson: members.length ? Math.round(spent / members.length) : 0,
        byCategory,
        balance,
        paid,
        share,
        transfers: settle(balance),
    };
}

import { BUILT_IN_CATEGORIES } from '@/lib/finance/categories';
import { estimateCost } from '@/lib/finance/trips';

/*
 * The numbers behind the charts, kept apart from the drawing. Colours are the
 * validated dark-mode data palette, checked against the finance panel
 * (#101217): every adjacent pair stays apart under colour blindness.
 */

/** Categorical slots, always assigned in this order and never cycled. */
export const SERIES_COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
/** Folded-in "Other": a quiet grey that never passes for a category. */
export const OTHER_COLOR = '#7a7d8c';
/** Money in above the line, money out below it. */
export const FLOW_COLORS = { in: '#338ced', out: '#eb6263' };

const monthOf = (day) => day.slice(0, 7);

function monthsBetween(first, last) {
    const months = [];
    let [year, month] = first.split('-').map(Number);
    const [lastYear, lastMonth] = last.split('-').map(Number);
    while (year < lastYear || (year === lastYear && month <= lastMonth)) {
        months.push(`${year}-${String(month).padStart(2, '0')}`);
        month += 1;
        if (month > 12) {
            month = 1;
            year += 1;
        }
    }
    return months;
}

/** The months to chart: from the first entry to the last, the latest twelve at most. */
function chartMonths(entries) {
    if (!entries.length) return [];
    const days = entries.map((entry) => entry.date).sort();
    return monthsBetween(monthOf(days[0]), monthOf(days[days.length - 1])).slice(-12);
}

const MONTH_SHORT = new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'UTC' });
const MONTH_LONG = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** "Mar", with the year on the first month and on each January: "Jan ’27". */
function monthBand(month, index) {
    const date = new Date(`${month}-01T00:00:00Z`);
    const short = MONTH_SHORT.format(date);
    const withYear = index === 0 || month.endsWith('-01');
    return { key: month, label: withYear ? `${short} ’${month.slice(2, 4)}` : short, title: MONTH_LONG.format(date) };
}

/** The balance at the end of each day that has entries. `ordered` is oldest first. */
export function balancePoints(ordered) {
    const points = [];
    let balance = 0;
    for (const entry of ordered) {
        const change = entry.type === 'credit' ? entry.amount : -entry.amount;
        balance += change;
        const last = points[points.length - 1];
        if (last && last.date === entry.date) {
            last.value = balance;
            last.change += change;
        } else {
            points.push({ date: entry.date, value: balance, change });
        }
    }
    return points;
}

/** Money in and money out for each month. */
export function monthlyFlow(entries) {
    const months = chartMonths(entries);
    const index = new Map(months.map((month, i) => [month, i]));
    const bands = months.map((month, i) => ({ ...monthBand(month, i), values: { in: 0, out: 0 } }));
    for (const entry of entries) {
        const i = index.get(monthOf(entry.date));
        if (i === undefined) continue;
        bands[i].values[entry.type === 'credit' ? 'in' : 'out'] += entry.amount;
    }
    return bands;
}

/** Categories in colour order: the five built in, then added ones, oldest first. */
function categoriesInColorOrder(budgets) {
    const builtIn = BUILT_IN_CATEGORIES.map((category) => budgets.find((budget) => budget.id === category.id) ?? category);
    const added = budgets
        .filter((budget) => !BUILT_IN_CATEGORIES.some((category) => category.id === budget.id))
        .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.name.localeCompare(b.name));
    return [...builtIn, ...added];
}

/**
 * Each category's colour, fixed to the category: it never changes with what
 * is shown or how it ranks. Past the eighth, categories share the grey of
 * "Other".
 */
export function categoryColors(budgets) {
    return new Map(categoriesInColorOrder(budgets).map((category, i) => [category.id, SERIES_COLORS[i] ?? OTHER_COLOR]));
}

/** Money out per month, split by category, for a stacked column chart. */
export function monthlyByCategory(entries, budgets) {
    const months = chartMonths(entries);
    const index = new Map(months.map((month, i) => [month, i]));
    const colors = categoryColors(budgets);
    const ordered = categoriesInColorOrder(budgets);
    const named = ordered.filter((category) => colors.get(category.id) !== OTHER_COLOR);
    const namedIds = new Set(named.map((category) => category.id));
    const bands = months.map((month, i) => ({ ...monthBand(month, i), values: {} }));
    const totals = new Map();
    for (const entry of entries) {
        if (entry.type !== 'debit') continue;
        const i = index.get(monthOf(entry.date));
        if (i === undefined) continue;
        const key = namedIds.has(entry.budgetId) ? entry.budgetId : 'other';
        bands[i].values[key] = (bands[i].values[key] ?? 0) + entry.amount;
        totals.set(key, (totals.get(key) ?? 0) + entry.amount);
    }
    const series = [...named.map((category) => ({ key: category.id, label: category.name, color: colors.get(category.id) })), { key: 'other', label: 'Other', color: OTHER_COLOR }].filter(
        (item) => (totals.get(item.key) ?? 0) > 0,
    );
    return { bands, series };
}

/** A trip's running total of spending, one point per day with expenses. */
export function tripSpendPoints(items) {
    const expenses = items.filter((item) => item.kind === 'expense').sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt ?? '').localeCompare(b.createdAt ?? ''));
    const points = [];
    let total = 0;
    for (const item of expenses) {
        total += item.amount;
        const last = points[points.length - 1];
        if (last && last.date === item.date) {
            last.value = total;
            last.change += item.amount;
        } else {
            points.push({ date: item.date, value: total, change: item.amount });
        }
    }
    return points;
}

/** Spent against estimated, per line of the estimate. Registration, shipping and other spending meet the estimate's one-off line. */
export function estimateVsActual(trip, items) {
    const actual = { travel: 0, stay: 0, food: 0, local: 0, other: 0 };
    for (const item of items) {
        if (item.kind !== 'expense') continue;
        const key = item.category in actual ? item.category : 'other';
        actual[key] += item.amount;
    }
    return estimateCost(trip.estimate)
        .lines.map((line) => ({ key: line.key, label: line.label, actual: actual[line.key], target: line.amount }))
        .filter((row) => row.actual > 0 || row.target > 0);
}

/*
 * Expense categories. Five are built in and always there; admins can add
 * more as the team needs them. A category may also carry a budget, the
 * amount set aside for it; without one it simply collects its expenses.
 *
 * Built-in categories are not stored until someone sets a budget or a note
 * on them, so they exist from the first visit.
 */

export const BUILT_IN_CATEGORIES = [
    { id: 'arena', name: 'Arena' },
    { id: 'mechanical', name: 'Mechanical' },
    { id: 'electronics', name: 'Electronics' },
    { id: 'programming', name: 'Programming' },
    { id: 'misc', name: 'Miscellaneous' },
];

export const isBuiltIn = (id) => BUILT_IN_CATEGORIES.some((category) => category.id === id);

function rank(category) {
    if (category.id === 'misc') return 1000;
    const index = BUILT_IN_CATEGORIES.findIndex((builtIn) => builtIn.id === category.id);
    return index >= 0 ? index : 500;
}

/** The built-in four first, categories added later in between, Miscellaneous last. */
export function categoryOrder(a, b) {
    return rank(a) - rank(b) || a.name.localeCompare(b.name);
}

/** Stored categories plus every built-in one, in display order. */
export function withBuiltIns(stored) {
    const byId = new Map(stored.map((category) => [category.id, category]));
    const builtIns = BUILT_IN_CATEGORIES.map((category) => ({ amount: 0, notes: '', ...byId.get(category.id), id: category.id, name: category.name, builtIn: true }));
    const added = stored.filter((category) => !isBuiltIn(category.id)).map((category) => ({ ...category, builtIn: false }));
    return [...builtIns, ...added].sort(categoryOrder);
}

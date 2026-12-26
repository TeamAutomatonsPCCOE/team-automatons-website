'use client';

import { useState } from 'react';
import { Calculator, LoaderCircle, RotateCcw } from 'lucide-react';
import { formatMoney, paiseToInput, toPaise } from '@/lib/finance/shared';
import { EMPTY_ESTIMATE, ESTIMATE_COUNTS, estimateCost, nightsBetween } from '@/lib/finance/trips';
import { FIELD, TONE } from './ui';

const FIELDS = [
    { key: 'people', label: 'People', hint: 'travelling', count: true },
    { key: 'nights', label: 'Nights', hint: 'away', count: true },
    { key: 'rooms', label: 'Rooms', hint: 'each night', count: true },
    { key: 'travel', label: 'Fare', hint: 'per person, both ways' },
    { key: 'stay', label: 'Room rate', hint: 'per room, per night' },
    { key: 'food', label: 'Food', hint: 'per person, per day' },
    { key: 'local', label: 'Local travel', hint: 'per day, whole group' },
    { key: 'other', label: 'Registration, other', hint: 'one-off total' },
];

/** A stored estimate as text for the inputs; zero shows as empty. */
function toForm(estimate) {
    const e = { ...EMPTY_ESTIMATE, ...estimate };
    return Object.fromEntries(FIELDS.map(({ key, count }) => [key, e[key] ? (count ? String(e[key]) : paiseToInput(e[key])) : '']));
}

/** What the inputs say, worked into numbers, and which inputs make no sense. */
function parse(form) {
    const estimate = { ...EMPTY_ESTIMATE };
    const invalid = new Set();
    for (const { key, count } of FIELDS) {
        const text = form[key].trim();
        if (!text) continue;
        if (count) {
            if (/^\d{1,4}$/.test(text) && Number(text) <= ESTIMATE_COUNTS[key]) estimate[key] = Number(text);
            else invalid.add(key);
            continue;
        }
        const paise = toPaise(text);
        if (paise !== null) estimate[key] = paise;
        else if (!/^[0.,\s₹]+$/.test(text)) invalid.add(key);
    }
    return { estimate, invalid };
}

/**
 * A calculator for what a trip will cost. Anyone can try numbers in it; an
 * admin can save them as the trip's estimate.
 */
export function EstimatePanel({ trip, spent, isAdmin, onSave }) {
    const [saved, setSaved] = useState(() => toForm(trip.estimate));
    const [form, setForm] = useState(saved);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const { estimate, invalid } = parse(form);
    const result = estimateCost(estimate);
    const dirty = FIELDS.some(({ key }) => form[key] !== saved[key]);
    const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

    const nightsFromDates = nightsBetween(trip.start, trip.end);
    const hints = [];
    if (trip.members.length > 0 && estimate.people !== trip.members.length) {
        hints.push({ key: 'people', value: String(trip.members.length), label: `Use the ${trip.members.length} ${trip.members.length === 1 ? 'member' : 'members'}` });
    }
    if (nightsFromDates !== null && estimate.nights !== nightsFromDates) {
        hints.push({ key: 'nights', value: String(nightsFromDates), label: `Use ${nightsFromDates} ${nightsFromDates === 1 ? 'night' : 'nights'} from the dates` });
    }

    async function save() {
        if (invalid.size) return setError('Fix the fields marked in red first.');
        setBusy(true);
        setError('');
        const problem = await onSave(form);
        setBusy(false);
        if (problem) return setError(problem);
        const normal = toForm(estimate);
        setSaved(normal);
        setForm(normal);
        return undefined;
    }

    const budgetGap = trip.budget > 0 && result.total > 0 ? trip.budget - result.total : null;

    return (
        <section className="panel p-5 sm:p-6" aria-labelledby="estimate-title">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="eyebrow">Calculator</p>
                    <h3 id="estimate-title" className="mt-1 text-xl font-semibold tracking-tight">
                        Estimate the cost
                    </h3>
                </div>
                <Calculator className="h-5 w-5 text-signal-soft" aria-hidden />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4">
                {FIELDS.map(({ key, label, hint, count }) => (
                    <label key={key} className="block min-w-0">
                        <span className="block text-sm font-medium text-ink">{label}</span>
                        <span className="block truncate text-xs text-dim">{hint}</span>
                        <span className="relative mt-2 block">
                            {!count && (
                                <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-dim">
                                    ₹
                                </span>
                            )}
                            <input
                                inputMode={count ? 'numeric' : 'decimal'}
                                value={form[key]}
                                onChange={set(key)}
                                placeholder="0"
                                aria-invalid={invalid.has(key) || undefined}
                                className={`${FIELD} py-2.5! font-mono ${count ? 'px-3!' : 'pl-7! pr-3!'} ${invalid.has(key) ? 'border-red-400/70!' : ''}`}
                            />
                        </span>
                    </label>
                ))}
            </div>

            {hints.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                    {hints.map((hint) => (
                        <button
                            key={hint.key}
                            type="button"
                            onClick={() => setForm((current) => ({ ...current, [hint.key]: hint.value }))}
                            className="rounded-full border border-line px-3 py-1 text-xs text-signal-soft transition-colors hover:border-signal-soft/50"
                        >
                            {hint.label}
                        </button>
                    ))}
                </div>
            )}

            <div className="mt-6 overflow-hidden rounded-xl border border-line bg-void/40">
                <ul className="divide-y divide-line">
                    {result.lines.map((line) => (
                        <li key={line.key} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                            <span className="min-w-0">
                                <span className="text-ink">{line.label}</span>
                                <span className="ml-2 text-xs text-dim">{line.how}</span>
                            </span>
                            <span className="shrink-0 font-mono tabular-nums text-mute">{formatMoney(line.amount, { round: true })}</span>
                        </li>
                    ))}
                </ul>
                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line-strong bg-white/2 px-4 py-3">
                    <div>
                        <p className="eyebrow">Estimated total</p>
                        <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink">{formatMoney(result.total, { round: true })}</p>
                    </div>
                    <div className="text-right">
                        <p className="eyebrow">Per person</p>
                        <p className="mt-1 font-mono text-lg tabular-nums text-signal-soft">{estimate.people ? formatMoney(result.perPerson, { round: true }) : 'Add people'}</p>
                    </div>
                </div>
            </div>

            {(budgetGap !== null || (result.total > 0 && spent > 0)) && (
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
                    {budgetGap !== null && (
                        <span className={budgetGap < 0 ? TONE.debit : TONE.credit}>
                            {formatMoney(Math.abs(budgetGap), { round: true })} {budgetGap < 0 ? 'over' : 'under'} the {formatMoney(trip.budget, { round: true })} budget
                        </span>
                    )}
                    {result.total > 0 && spent > 0 && (
                        <span className="text-dim">
                            Spent so far {formatMoney(spent, { round: true })}, {Math.round((spent / result.total) * 100)}% of this estimate
                        </span>
                    )}
                </div>
            )}

            {isAdmin ? (
                dirty && (
                    <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                        <button type="button" onClick={() => setForm(saved)} disabled={busy} className="btn btn-ghost px-4! py-2! text-sm">
                            <RotateCcw className="h-4 w-4" aria-hidden />
                            Undo changes
                        </button>
                        <button type="button" onClick={save} disabled={busy} className="btn btn-primary px-4! py-2! text-sm disabled:opacity-70">
                            {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />}
                            Save estimate
                        </button>
                    </div>
                )
            ) : (
                <p className="mt-5 text-xs text-dim">Try your own numbers here. Only an admin can save them.</p>
            )}
            {error && (
                <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                    {error}
                </p>
            )}
        </section>
    );
}

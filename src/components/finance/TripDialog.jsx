'use client';

import { useState } from 'react';
import { LoaderCircle, Plus, Trash2, X } from 'lucide-react';
import { LIMITS, paiseToInput, toPaise } from '@/lib/finance/shared';
import { MAX_MEMBERS } from '@/lib/finance/trips';
import { Dialog, FIELD, LABEL } from './ui';

const isEmptyAmount = (value) => /^[\s,₹]*0*(\.0*)?\s*$/.test(value);

let lastKey = 0;
/** A React key for a member row not yet saved. */
const newKey = () => `new-${(lastKey += 1)}`;

/** "Aarav, Isha" or one name per line, as separate names. */
function splitNames(text) {
    return text
        .split(/[,\n]/)
        .map((name) => name.trim().slice(0, 40))
        .filter(Boolean);
}

/** The list with the typed names added, skipping any already on it. */
function withNames(list, text) {
    const known = new Set(list.map((member) => member.name.trim().toLowerCase()));
    const next = [...list];
    for (const name of splitNames(text)) {
        if (known.has(name.toLowerCase())) continue;
        known.add(name.toLowerCase());
        next.push({ id: null, name, key: newKey() });
    }
    return next;
}

/**
 * Add or change a trip: name, place, dates, members, an optional budget and
 * notes. A member already named on a record cannot be removed.
 */
export function TripDialog({ trip, usedIds, recordCount, onSave, onDelete, onClose }) {
    const [form, setForm] = useState(() => ({
        name: trip?.name ?? '',
        place: trip?.place ?? '',
        start: trip?.start ?? '',
        end: trip?.end ?? '',
        budget: trip?.budget > 0 ? paiseToInput(trip.budget) : '',
        notes: trip?.notes ?? '',
    }));
    const [members, setMembers] = useState(() => (trip?.members ?? []).map((member) => ({ ...member, key: member.id })));
    const [newNames, setNewNames] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

    function addNames() {
        setMembers((current) => withNames(current, newNames));
        setNewNames('');
    }

    const rename = (key) => (event) => setMembers((current) => current.map((member) => (member.key === key ? { ...member, name: event.target.value } : member)));

    async function save(event) {
        event.preventDefault();
        if (!isEmptyAmount(form.budget) && toPaise(form.budget) === null) return setError('Enter the trip budget as an amount, or leave it empty.');
        if (form.start && form.end && form.end < form.start) return setError('The trip cannot end before it starts.');
        // Names still in the box count too, so nobody is lost for want of pressing Add.
        const all = withNames(members, newNames).filter((member) => member.name.trim());
        const names = all.map((member) => member.name.trim().toLowerCase());
        const twice = all.find((member, index) => names.indexOf(member.name.trim().toLowerCase()) !== index);
        if (twice) return setError(`${twice.name.trim()} is listed twice. Give each member a different name.`);
        if (all.length > MAX_MEMBERS) return setError(`A trip can have up to ${MAX_MEMBERS} members.`);
        setMembers(all);
        setNewNames('');
        setBusy(true);
        setError('');
        const problem = await onSave({ ...form, id: trip?.id, members: all.map(({ id, name }) => ({ id, name: name.trim() })) });
        if (problem) {
            setError(problem);
            setBusy(false);
        }
        return undefined;
    }

    async function remove() {
        if (!confirming) {
            setConfirming(true);
            return;
        }
        setBusy(true);
        const problem = await onDelete(trip.id);
        if (problem) {
            setError(problem);
            setBusy(false);
            setConfirming(false);
        }
    }

    const footer = (
        <>
            {trip && (
                <button
                    type="button"
                    onClick={remove}
                    disabled={busy}
                    className={`btn mr-auto ${confirming ? 'bg-red-500/90 text-white hover:bg-red-500' : 'btn-ghost text-red-200 hover:border-red-400/60 hover:bg-red-500/10'}`}
                >
                    <Trash2 className="h-4 w-4" aria-hidden />
                    {confirming ? (recordCount ? `Yes, delete it and its ${recordCount} ${recordCount === 1 ? 'record' : 'records'}` : 'Yes, delete it') : 'Delete trip'}
                </button>
            )}
            <button type="button" onClick={onClose} className="btn btn-ghost">
                Cancel
            </button>
            <button type="submit" form="trip-form" disabled={busy} className="btn btn-primary disabled:opacity-70">
                {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />}
                {trip ? 'Save changes' : 'Add trip'}
            </button>
        </>
    );

    return (
        <Dialog title={trip ? trip.name : 'New trip'} eyebrow={trip ? 'Edit trip' : 'Plan a trip'} onClose={onClose} footer={footer}>
            <form id="trip-form" onSubmit={save}>
                <fieldset disabled={busy} className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="trip-name" className={LABEL}>
                                Trip
                            </label>
                            <input id="trip-name" className={FIELD} value={form.name} onChange={set('name')} maxLength={80} minLength={2} required placeholder="e.g. Robocon 2027 Nationals" />
                        </div>
                        <div>
                            <label htmlFor="trip-place" className={LABEL}>
                                Place
                            </label>
                            <input id="trip-place" className={FIELD} value={form.place} onChange={set('place')} maxLength={80} placeholder="e.g. New Delhi" />
                        </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-3">
                        <div>
                            <label htmlFor="trip-start" className={LABEL}>
                                Leaving
                            </label>
                            <input id="trip-start" type="date" className={FIELD} value={form.start} onChange={set('start')} />
                        </div>
                        <div>
                            <label htmlFor="trip-end" className={LABEL}>
                                Back
                            </label>
                            <input id="trip-end" type="date" className={FIELD} value={form.end} min={form.start || undefined} onChange={set('end')} />
                        </div>
                        <div>
                            <label htmlFor="trip-budget" className={LABEL}>
                                Budget (₹)
                            </label>
                            <input id="trip-budget" inputMode="decimal" className={`${FIELD} font-mono`} value={form.budget} onChange={set('budget')} placeholder="Optional" pattern="[0-9,]*(\.[0-9]{1,2})?" />
                        </div>
                    </div>

                    <div>
                        <p className={LABEL}>
                            Members{members.length > 0 && ` (${members.length})`}
                        </p>
                        {members.length > 0 && (
                            <ul className="mb-3 grid gap-2 sm:grid-cols-2">
                                {members.map((member) => {
                                    const locked = Boolean(member.id && usedIds.has(member.id));
                                    return (
                                        <li key={member.key} className="flex items-center gap-1.5">
                                            <input aria-label="Member name" className={`${FIELD} px-3! py-2!`} value={member.name} onChange={rename(member.key)} maxLength={40} required />
                                            <button
                                                type="button"
                                                onClick={() => setMembers((current) => current.filter((other) => other.key !== member.key))}
                                                disabled={locked}
                                                aria-label={`Remove ${member.name}`}
                                                title={locked ? 'On expenses or payments in this trip, so they stay' : 'Remove'}
                                                className="rounded-full p-2 text-dim transition-colors hover:bg-white/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        <div className="flex gap-2">
                            <input
                                aria-label="Add members"
                                className={FIELD}
                                value={newNames}
                                onChange={(event) => setNewNames(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault();
                                        addNames();
                                    }
                                }}
                                placeholder="Add names, separated by commas"
                            />
                            <button type="button" onClick={addNames} className="btn btn-ghost shrink-0 px-4!">
                                <Plus className="h-4 w-4" aria-hidden />
                                Add
                            </button>
                        </div>
                        <p className="mt-2 text-xs text-dim">Everyone going. They are who costs get split between and who gets paid back.</p>
                    </div>

                    <div>
                        <label htmlFor="trip-notes" className={LABEL}>
                            Notes
                        </label>
                        <textarea id="trip-notes" rows={2} className={`${FIELD} resize-y`} value={form.notes} onChange={set('notes')} maxLength={LIMITS.notes} placeholder="Event, venue, who approved the budget" />
                    </div>
                </fieldset>
                {error && (
                    <p role="alert" className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                        {error}
                    </p>
                )}
            </form>
        </Dialog>
    );
}

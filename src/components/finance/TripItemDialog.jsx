'use client';

import { useState } from 'react';
import { ArrowRightLeft, LoaderCircle, Receipt, Trash2 } from 'lucide-react';
import { LIMITS, MODES, formatMoney, formatStamp, paiseToInput, toPaise, todayInIndia } from '@/lib/finance/shared';
import { TEAM, TRIP_CATEGORIES, partyName, splitEvenly } from '@/lib/finance/trips';
import { Dialog, FIELD, LABEL } from './ui';

function blank(kind, trip, preset) {
    const memberIds = trip.members.map((member) => member.id);
    return {
        kind,
        date: todayInIndia(),
        amount: preset?.amount ? paiseToInput(preset.amount) : '',
        particulars: '',
        category: 'travel',
        paidBy: TEAM,
        split: 'team',
        sharedBy: memberIds,
        from: preset?.from ?? TEAM,
        to: preset?.to ?? memberIds[0] ?? TEAM,
        mode: 'upi',
        receipt: '',
        notes: '',
    };
}

function fromItem(item, trip) {
    const memberIds = trip.members.map((member) => member.id);
    return {
        kind: item.kind,
        date: item.date,
        amount: paiseToInput(item.amount),
        particulars: item.particulars ?? '',
        category: item.category ?? 'other',
        paidBy: item.paidBy ?? TEAM,
        split: item.split ?? 'team',
        sharedBy: item.split === 'members' ? item.sharedBy : memberIds,
        from: item.from ?? TEAM,
        to: item.to ?? memberIds[0] ?? TEAM,
        mode: item.mode ?? 'other',
        receipt: item.receipt ?? '',
        notes: item.notes ?? '',
    };
}

const KINDS = [
    { value: 'expense', label: 'Expense', hint: 'Something bought', icon: Receipt },
    { value: 'payment', label: 'Payment', hint: 'Advance or paying back', icon: ArrowRightLeft },
];

const BEARERS = [
    { value: 'team', label: 'Team fund', hint: 'The team pays for it' },
    { value: 'members', label: 'Split between members', hint: 'They share it evenly' },
];

/**
 * Add, change or (for viewers) read one trip record: an expense with who paid
 * and who bears it, or a payment from one party to another. `preset` fills in
 * a payment suggested by Settle up.
 */
export function TripItemDialog({ trip, item, kind = 'expense', preset, readOnly, onSave, onDelete, onClose }) {
    const [form, setForm] = useState(() => (item ? fromItem(item, trip) : blank(kind, trip, preset)));
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
    const membersById = new Map(trip.members.map((member) => [member.id, member]));
    const parties = [{ id: TEAM, name: 'Team fund' }, ...trip.members];
    const hasMembers = trip.members.length > 0;
    const payment = form.kind === 'payment';
    const paise = toPaise(form.amount);

    function toggleMember(id) {
        setForm((current) => ({
            ...current,
            sharedBy: current.sharedBy.includes(id) ? current.sharedBy.filter((other) => other !== id) : trip.members.map((member) => member.id).filter((other) => other === id || current.sharedBy.includes(other)),
        }));
    }

    async function save(event) {
        event.preventDefault();
        if (paise === null) return setError('Enter an amount above zero, with at most two decimals.');
        if (payment && form.from === form.to) return setError('A payment goes between two different people.');
        if (!payment && form.split === 'members' && form.sharedBy.length === 0) return setError('Pick at least one member to split this between.');
        setBusy(true);
        setError('');
        const problem = await onSave({ ...form, id: item?.id, tripId: trip.id });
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
        const problem = await onDelete(item.id);
        if (problem) {
            setError(problem);
            setBusy(false);
            setConfirming(false);
        }
    }

    const readTitle = item?.kind === 'payment' ? `${partyName(item.from, membersById)} paid ${partyName(item.to, membersById)}` : item?.particulars;
    const title = readOnly ? readTitle : item ? 'Edit record' : payment ? 'Record a payment' : 'Add a trip expense';
    const parts = !payment && form.split === 'members' && paise ? [...splitEvenly(paise, form.sharedBy).values()] : [];
    const even = parts.length > 0 && parts.every((part) => part === parts[0]);

    const footer = readOnly ? (
        <button type="button" onClick={onClose} className="btn btn-ghost">
            Close
        </button>
    ) : (
        <>
            {item && (
                <button
                    type="button"
                    onClick={remove}
                    disabled={busy}
                    className={`btn mr-auto ${confirming ? 'bg-red-500/90 text-white hover:bg-red-500' : 'btn-ghost text-red-200 hover:border-red-400/60 hover:bg-red-500/10'}`}
                >
                    <Trash2 className="h-4 w-4" aria-hidden />
                    {confirming ? 'Yes, delete it' : 'Delete'}
                </button>
            )}
            <button type="button" onClick={onClose} className="btn btn-ghost">
                Cancel
            </button>
            <button type="submit" form="trip-item-form" disabled={busy || (payment && !hasMembers)} className="btn btn-primary disabled:opacity-70">
                {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />}
                {item ? 'Save changes' : payment ? 'Record payment' : 'Add expense'}
            </button>
        </>
    );

    return (
        <Dialog title={title} eyebrow={trip.name} onClose={onClose} footer={footer}>
            <form id="trip-item-form" onSubmit={save}>
                <fieldset disabled={readOnly || busy} className="space-y-5">
                    {!readOnly && (
                        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-void/50 p-1.5" role="radiogroup" aria-label="Type of record">
                            {KINDS.map((option) => {
                                const active = form.kind === option.value;
                                const Icon = option.icon;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={active}
                                        onClick={() => setForm((current) => ({ ...current, kind: option.value }))}
                                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${active ? 'bg-signal/15 text-signal-soft' : 'text-mute hover:bg-white/5'}`}
                                    >
                                        <Icon className="h-4 w-4 shrink-0" aria-hidden />
                                        <span>
                                            <span className="block text-sm font-semibold">{option.label}</span>
                                            <span className="block text-xs opacity-75">{option.hint}</span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="trip-item-date" className={LABEL}>
                                Date
                            </label>
                            <input id="trip-item-date" type="date" className={FIELD} value={form.date} onChange={set('date')} required />
                        </div>
                        <div>
                            <label htmlFor="trip-item-amount" className={LABEL}>
                                Amount (₹)
                            </label>
                            <input
                                id="trip-item-amount"
                                inputMode="decimal"
                                className={`${FIELD} font-mono`}
                                value={form.amount}
                                onChange={set('amount')}
                                placeholder="0.00"
                                pattern="[0-9,]+(\.[0-9]{1,2})?"
                                required
                            />
                        </div>
                    </div>

                    {payment ? (
                        hasMembers ? (
                            <>
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="trip-item-from" className={LABEL}>
                                            Paid by
                                        </label>
                                        <select id="trip-item-from" className={FIELD} value={form.from} onChange={set('from')}>
                                            {parties.map((party) => (
                                                <option key={party.id} value={party.id}>
                                                    {party.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label htmlFor="trip-item-to" className={LABEL}>
                                            Paid to
                                        </label>
                                        <select id="trip-item-to" className={FIELD} value={form.to} onChange={set('to')}>
                                            {parties.map((party) => (
                                                <option key={party.id} value={party.id}>
                                                    {party.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                {!readOnly && <p className="-mt-2 text-xs text-dim">An advance from the team fund, a reimbursement from it, or one member paying another back.</p>}
                            </>
                        ) : (
                            <p className="rounded-xl border border-line bg-void/40 px-4 py-3 text-sm text-mute">Add members to the trip first: a payment goes between the team fund and a member, or between two members.</p>
                        )
                    ) : (
                        <>
                            <div>
                                <label htmlFor="trip-item-particulars" className={LABEL}>
                                    Particulars
                                </label>
                                <input
                                    id="trip-item-particulars"
                                    className={FIELD}
                                    value={form.particulars}
                                    onChange={set('particulars')}
                                    maxLength={LIMITS.text}
                                    minLength={2}
                                    required
                                    placeholder="e.g. Pune to Delhi train, 3AC × 6"
                                />
                            </div>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="trip-item-category" className={LABEL}>
                                        Category
                                    </label>
                                    <select id="trip-item-category" className={FIELD} value={form.category} onChange={set('category')}>
                                        {TRIP_CATEGORIES.map((category) => (
                                            <option key={category.value} value={category.value}>
                                                {category.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="trip-item-paid-by" className={LABEL}>
                                        Paid by
                                    </label>
                                    <select id="trip-item-paid-by" className={FIELD} value={form.paidBy} onChange={set('paidBy')}>
                                        {parties.map((party) => (
                                            <option key={party.id} value={party.id}>
                                                {party.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <p className={LABEL}>Who bears the cost</p>
                                <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Who bears the cost">
                                    {BEARERS.map((option) => {
                                        const active = form.split === option.value;
                                        const unavailable = option.value === 'members' && !hasMembers;
                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                role="radio"
                                                aria-checked={active}
                                                disabled={unavailable}
                                                onClick={() => setForm((current) => ({ ...current, split: option.value }))}
                                                className={`rounded-xl border px-4 py-3 text-left transition-colors disabled:opacity-40 ${
                                                    active ? 'border-signal-soft/50 bg-signal/10 text-ink' : 'border-line text-mute hover:border-line-strong'
                                                }`}
                                            >
                                                <span className="block text-sm font-semibold">{option.label}</span>
                                                <span className="block text-xs opacity-75">{option.hint}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                {form.split === 'members' && hasMembers && (
                                    <div className="mt-3 rounded-xl border border-line bg-void/40 p-3">
                                        <div className="flex items-center justify-between gap-3">
                                            <p className="text-xs text-mute">
                                                Split between {form.sharedBy.length} of {trip.members.length}
                                                {parts.length > 0 && (
                                                    <span className="text-ink">
                                                        {' '}
                                                        · {even ? '' : 'about '}
                                                        {formatMoney(parts[0])} each
                                                    </span>
                                                )}
                                            </p>
                                            {!readOnly && (
                                                <span className="flex gap-3 text-xs">
                                                    <button type="button" className="text-signal-soft hover:underline" onClick={() => setForm((current) => ({ ...current, sharedBy: trip.members.map((member) => member.id) }))}>
                                                        All
                                                    </button>
                                                    <button type="button" className="text-signal-soft hover:underline" onClick={() => setForm((current) => ({ ...current, sharedBy: [] }))}>
                                                        None
                                                    </button>
                                                </span>
                                            )}
                                        </div>
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            {trip.members.map((member) => {
                                                const on = form.sharedBy.includes(member.id);
                                                return (
                                                    <label
                                                        key={member.id}
                                                        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                                                            on ? 'border-signal-soft/50 bg-signal/10 text-ink' : 'border-line text-mute hover:border-line-strong'
                                                        }`}
                                                    >
                                                        <input type="checkbox" className="accent-signal" checked={on} onChange={() => toggleMember(member.id)} />
                                                        {member.name}
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="trip-item-mode" className={LABEL}>
                                Payment mode
                            </label>
                            <select id="trip-item-mode" className={FIELD} value={form.mode} onChange={set('mode')}>
                                {MODES.map((mode) => (
                                    <option key={mode.value} value={mode.value}>
                                        {mode.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        {!payment && (
                            <div>
                                <label htmlFor="trip-item-receipt" className={LABEL}>
                                    Receipt link
                                </label>
                                {readOnly && form.receipt ? (
                                    <a href={form.receipt} target="_blank" rel="noopener noreferrer" className="block truncate py-3 text-sm text-signal-soft underline underline-offset-4">
                                        {form.receipt}
                                    </a>
                                ) : (
                                    <input
                                        id="trip-item-receipt"
                                        type="url"
                                        className={FIELD}
                                        value={form.receipt}
                                        onChange={set('receipt')}
                                        maxLength={LIMITS.url}
                                        placeholder={readOnly ? 'None' : 'https:// link to the bill'}
                                    />
                                )}
                            </div>
                        )}
                    </div>

                    <div>
                        <label htmlFor="trip-item-notes" className={LABEL}>
                            Notes
                        </label>
                        <textarea id="trip-item-notes" rows={2} className={`${FIELD} resize-y`} value={form.notes} onChange={set('notes')} maxLength={LIMITS.notes} placeholder={readOnly ? 'None' : 'PNR, booking reference, anything worth knowing'} />
                    </div>
                </fieldset>

                {item && (
                    <p className="mt-5 text-xs text-dim">
                        Added by {item.createdBy} on {formatStamp(item.createdAt)}
                        {item.updatedBy && ` · last edited by ${item.updatedBy} on ${formatStamp(item.updatedAt)}`}
                    </p>
                )}
                {error && (
                    <p role="alert" className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                        {error}
                    </p>
                )}
            </form>
        </Dialog>
    );
}

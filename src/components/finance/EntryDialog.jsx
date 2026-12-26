'use client';

import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, LoaderCircle, Trash2 } from 'lucide-react';
import { LIMITS, MODES, SOURCES, formatMoney, formatStamp, paiseToInput, toPaise, todayInIndia } from '@/lib/finance/shared';
import { Dialog, FIELD, LABEL } from './ui';

function blank(type) {
    return { type, date: todayInIndia(), amount: '', particulars: '', budgetId: '', source: SOURCES[0], party: '', mode: 'upi', reference: '', receipt: '', notes: '' };
}

function fromEntry(entry) {
    return {
        type: entry.type,
        date: entry.date,
        amount: paiseToInput(entry.amount),
        particulars: entry.particulars,
        budgetId: entry.budgetId || '',
        source: entry.source || SOURCES[0],
        party: entry.party || '',
        mode: entry.mode || 'other',
        reference: entry.reference || '',
        receipt: entry.receipt || '',
        notes: entry.notes || '',
    };
}

/**
 * Add, change or (for viewers) read one ledger entry. `usage` gives each
 * category's remaining budget, shown beside it in the picker.
 */
export function EntryDialog({ entry, type = 'debit', budgets, usage, readOnly, onSave, onDelete, onClose }) {
    const [form, setForm] = useState(() => (entry ? fromEntry(entry) : blank(type)));
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
    const debit = form.type === 'debit';
    const remaining = new Map(usage.rows.filter((row) => row.hasBudget).map((row) => [row.budget.id, row.remaining]));

    async function save(event) {
        event.preventDefault();
        if (toPaise(form.amount) === null) {
            setError('Enter an amount above zero, with at most two decimals.');
            return;
        }
        setBusy(true);
        setError('');
        const problem = await onSave({ ...form, id: entry?.id });
        if (problem) {
            setError(problem);
            setBusy(false);
        }
    }

    async function remove() {
        if (!confirming) {
            setConfirming(true);
            return;
        }
        setBusy(true);
        const problem = await onDelete(entry.id);
        if (problem) {
            setError(problem);
            setBusy(false);
            setConfirming(false);
        }
    }

    const title = readOnly ? entry.particulars : entry ? 'Edit entry' : debit ? 'Add an expense' : 'Add money in';
    const footer = readOnly ? (
        <button type="button" onClick={onClose} className="btn btn-ghost">
            Close
        </button>
    ) : (
        <>
            {entry && (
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
            <button type="submit" form="entry-form" disabled={busy} className="btn btn-primary disabled:opacity-70">
                {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />}
                {entry ? 'Save changes' : 'Add entry'}
            </button>
        </>
    );

    return (
        <Dialog title={title} eyebrow={readOnly ? 'Entry' : 'Ledger'} onClose={onClose} footer={footer}>
            <form id="entry-form" onSubmit={save}>
                <fieldset disabled={readOnly || busy} className="space-y-5">
                    <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-void/50 p-1.5" role="radiogroup" aria-label="Type of entry">
                        {[
                            { value: 'debit', label: 'Money out', hint: 'An expense', icon: ArrowUpRight },
                            { value: 'credit', label: 'Money in', hint: 'Funds received', icon: ArrowDownLeft },
                        ].map((option) => {
                            const active = form.type === option.value;
                            const Icon = option.icon;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => setForm((current) => ({ ...current, type: option.value }))}
                                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                                        active ? (option.value === 'debit' ? 'bg-mars/15 text-mars-soft' : 'bg-emerald-400/15 text-emerald-200') : 'text-mute hover:bg-white/5'
                                    }`}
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

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="entry-date" className={LABEL}>
                                Date
                            </label>
                            <input id="entry-date" type="date" className={FIELD} value={form.date} onChange={set('date')} required />
                        </div>
                        <div>
                            <label htmlFor="entry-amount" className={LABEL}>
                                Amount (₹)
                            </label>
                            <input
                                id="entry-amount"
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

                    <div>
                        <label htmlFor="entry-particulars" className={LABEL}>
                            Particulars
                        </label>
                        <input
                            id="entry-particulars"
                            className={FIELD}
                            value={form.particulars}
                            onChange={set('particulars')}
                            maxLength={LIMITS.text}
                            minLength={2}
                            required
                            placeholder={debit ? 'e.g. 4 × BLDC motor drivers' : 'e.g. Sponsorship from Acme Robotics'}
                        />
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        {debit ? (
                            <div>
                                <label htmlFor="entry-head" className={LABEL}>
                                    Category
                                </label>
                                <select id="entry-head" className={FIELD} value={form.budgetId} onChange={set('budgetId')} required>
                                    <option value="" disabled>
                                        Choose a category
                                    </option>
                                    {budgets.map((budget) => {
                                        const left = remaining.get(budget.id);
                                        const budgetNote = left === undefined ? '' : left < 0 ? ` · ${formatMoney(-left, { round: true })} over budget` : ` · ${formatMoney(left, { round: true })} left`;
                                        return (
                                            <option key={budget.id} value={budget.id}>
                                                {budget.name}
                                                {budgetNote}
                                            </option>
                                        );
                                    })}
                                </select>
                            </div>
                        ) : (
                            <div>
                                <label htmlFor="entry-source" className={LABEL}>
                                    Source
                                </label>
                                <select id="entry-source" className={FIELD} value={form.source} onChange={set('source')}>
                                    {SOURCES.map((source) => (
                                        <option key={source}>{source}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                        <div>
                            <label htmlFor="entry-mode" className={LABEL}>
                                Payment mode
                            </label>
                            <select id="entry-mode" className={FIELD} value={form.mode} onChange={set('mode')}>
                                {MODES.map((mode) => (
                                    <option key={mode.value} value={mode.value}>
                                        {mode.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="entry-party" className={LABEL}>
                                {debit ? 'Paid to' : 'Received from'}
                            </label>
                            <input id="entry-party" className={FIELD} value={form.party} onChange={set('party')} maxLength={LIMITS.text} placeholder={debit ? 'Vendor or person' : 'Sponsor, college or person'} />
                        </div>
                        <div>
                            <label htmlFor="entry-reference" className={LABEL}>
                                Bill / reference no.
                            </label>
                            <input id="entry-reference" className={FIELD} value={form.reference} onChange={set('reference')} maxLength={80} placeholder="Invoice, UTR or cheque no." />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="entry-receipt" className={LABEL}>
                            Receipt link
                        </label>
                        {readOnly && form.receipt ? (
                            <a href={form.receipt} target="_blank" rel="noopener noreferrer" className="block truncate text-sm text-signal-soft underline underline-offset-4">
                                {form.receipt}
                            </a>
                        ) : (
                            <input
                                id="entry-receipt"
                                type="url"
                                className={FIELD}
                                value={form.receipt}
                                onChange={set('receipt')}
                                maxLength={LIMITS.url}
                                placeholder={readOnly ? 'None' : 'https:// link to the bill photo, e.g. on Drive'}
                            />
                        )}
                    </div>

                    <div>
                        <label htmlFor="entry-notes" className={LABEL}>
                            Notes
                        </label>
                        <textarea id="entry-notes" rows={3} className={`${FIELD} resize-y`} value={form.notes} onChange={set('notes')} maxLength={LIMITS.notes} placeholder={readOnly ? 'None' : 'Anything worth knowing later'} />
                    </div>
                </fieldset>

                {entry && (
                    <p className="mt-5 text-xs text-dim">
                        Added by {entry.createdBy} on {formatStamp(entry.createdAt)}
                        {entry.updatedBy && ` · last edited by ${entry.updatedBy} on ${formatStamp(entry.updatedAt)}`}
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

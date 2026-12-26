'use client';

import { useState } from 'react';
import { LoaderCircle, Trash2 } from 'lucide-react';
import { paiseToInput, toPaise } from '@/lib/finance/shared';
import { Dialog, FIELD, LABEL } from './ui';

const isEmptyAmount = (value) => /^[\s,₹]*0*(\.0*)?[\s]*$/.test(value);

/**
 * Add an expense category, or change one: its name (built-in categories
 * keep theirs), an optional budget and notes.
 */
export function BudgetDialog({ budget, onSave, onDelete, onClose }) {
    const builtIn = Boolean(budget?.builtIn);
    const [form, setForm] = useState(() => ({
        name: budget?.name ?? '',
        amount: budget?.amount > 0 ? paiseToInput(budget.amount) : '',
        notes: budget?.notes ?? '',
    }));
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

    async function save(event) {
        event.preventDefault();
        if (!isEmptyAmount(form.amount) && toPaise(form.amount) === null) {
            setError('Enter the budget as an amount, or leave it empty for no budget.');
            return;
        }
        setBusy(true);
        setError('');
        const problem = await onSave({ ...form, id: budget?.id });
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
        const problem = await onDelete(budget.id);
        if (problem) {
            setError(problem);
            setBusy(false);
            setConfirming(false);
        }
    }

    const footer = (
        <>
            {budget && !builtIn && (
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
            <button type="submit" form="budget-form" disabled={busy} className="btn btn-primary disabled:opacity-70">
                {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />}
                {budget ? 'Save changes' : 'Add category'}
            </button>
        </>
    );

    return (
        <Dialog title={budget ? budget.name : 'New category'} eyebrow={budget ? 'Expense category' : 'Add an expense category'} onClose={onClose} footer={footer} width="max-w-lg">
            <form id="budget-form" onSubmit={save}>
                <fieldset disabled={busy} className="space-y-5">
                    {!builtIn && (
                        <div>
                            <label htmlFor="budget-name" className={LABEL}>
                                Name
                            </label>
                            <input id="budget-name" className={FIELD} value={form.name} onChange={set('name')} maxLength={60} minLength={2} required placeholder="e.g. Travel, Outreach, Workshops" />
                        </div>
                    )}
                    <div>
                        <label htmlFor="budget-amount" className={LABEL}>
                            Budget (₹), optional
                        </label>
                        <input
                            id="budget-amount"
                            inputMode="decimal"
                            className={`${FIELD} font-mono`}
                            value={form.amount}
                            onChange={set('amount')}
                            placeholder="No budget"
                            pattern="[0-9,]*(\.[0-9]{1,2})?"
                        />
                        <p className="mt-2 text-xs text-dim">The amount set aside for this category. Leave it empty to just collect its expenses.</p>
                    </div>
                    <div>
                        <label htmlFor="budget-notes" className={LABEL}>
                            Notes
                        </label>
                        <textarea id="budget-notes" rows={2} className={`${FIELD} resize-y`} value={form.notes} onChange={set('notes')} maxLength={300} placeholder="What it covers, who approved the budget" />
                    </div>
                    {builtIn && <p className="text-xs text-dim">{budget.name} is one of the five built-in categories, so it keeps its name and cannot be deleted.</p>}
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

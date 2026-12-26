'use client';

import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Pencil, PiggyBank, Plus, Wallet } from 'lucide-react';
import { formatMoney, formatStamp } from '@/lib/finance/shared';
import { TONE } from './ui';

/** The four figures at the top: balance, money in, money out, budget left. */
export function Summary({ totals, usage }) {
    const usedShare = usage.allocated > 0 ? Math.round((usage.used / usage.allocated) * 100) : 0;
    const cards = [
        {
            label: 'Balance',
            value: formatMoney(totals.balance),
            note: 'Money in minus money out',
            icon: Wallet,
            tone: totals.balance < 0 ? TONE.debit : 'text-ink',
        },
        {
            label: 'Money in',
            value: formatMoney(totals.moneyIn),
            note: `${totals.countIn} ${totals.countIn === 1 ? 'credit' : 'credits'}`,
            icon: ArrowDownLeft,
            tone: TONE.credit,
        },
        {
            label: 'Money out',
            value: formatMoney(totals.moneyOut),
            note: `${totals.countOut} ${totals.countOut === 1 ? 'expense' : 'expenses'}`,
            icon: ArrowUpRight,
            tone: TONE.debit,
        },
        {
            label: 'Budget left',
            value: formatMoney(usage.remaining),
            note: usage.allocated > 0 ? `${usedShare}% of ${formatMoney(usage.allocated, { round: true })} used` : 'No category budgets set yet',
            icon: PiggyBank,
            tone: usage.remaining < 0 ? TONE.debit : 'text-signal-soft',
        },
    ];
    return (
        <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {cards.map((card) => {
                const Icon = card.icon;
                return (
                    <div key={card.label} className="panel p-4 sm:p-5">
                        <div className="flex items-center justify-between">
                            <p className="eyebrow">{card.label}</p>
                            <Icon className={`h-4 w-4 ${card.tone}`} aria-hidden />
                        </div>
                        <p className={`mt-3 whitespace-nowrap font-mono text-[0.95rem] font-semibold tracking-tight tabular-nums sm:text-2xl ${card.tone}`}>{card.value}</p>
                        <p className="mt-1 text-xs text-dim">{card.note}</p>
                    </div>
                );
            })}
        </section>
    );
}

/** Each expense category with what it has spent, against its budget where it has one. */
export function BudgetsPanel({ usage, isAdmin, onAdd, onEdit, onPick }) {
    return (
        <section className="panel p-5 sm:p-6" aria-labelledby="budgets-title">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="eyebrow">Expense categories</p>
                    <h2 id="budgets-title" className="mt-1 text-xl font-semibold tracking-tight">
                        Where the money goes
                    </h2>
                </div>
                {isAdmin && (
                    <button type="button" onClick={onAdd} className="btn btn-ghost shrink-0 px-4! py-2! text-sm" title="Add a category">
                        <Plus className="h-4 w-4" aria-hidden />
                        <span className="hidden sm:inline">New category</span>
                    </button>
                )}
            </div>

            <ul className="mt-5 space-y-3">
                {usage.rows.map(({ budget, spent, hasBudget, remaining, ratio }) => {
                    const over = hasBudget && remaining < 0;
                    return (
                        <li key={budget.id} className="rounded-xl border border-line bg-void/40 p-4">
                            <div className="flex items-start justify-between gap-3">
                                <button type="button" onClick={() => onPick(budget.id)} className="min-w-0 text-left" title="Show this category's expenses">
                                    <span className="block truncate font-medium text-ink hover:text-signal-soft">{budget.name}</span>
                                    <span className="mt-0.5 block font-mono text-xs text-dim">
                                        {hasBudget ? `${formatMoney(spent)} of ${formatMoney(budget.amount)}` : `${formatMoney(spent)} spent · no budget set`}
                                    </span>
                                </button>
                                <div className="flex shrink-0 items-center gap-1">
                                    {hasBudget && (
                                        <span className={`font-mono text-sm tabular-nums ${over ? TONE.debit : 'text-mute'}`}>
                                            {over ? `Over ${formatMoney(-remaining, { round: true })}` : `${formatMoney(remaining, { round: true })} left`}
                                        </span>
                                    )}
                                    {isAdmin && (
                                        <button
                                            type="button"
                                            onClick={() => onEdit(budget)}
                                            aria-label={`Edit ${budget.name}`}
                                            title={hasBudget ? 'Edit' : 'Set a budget'}
                                            className="rounded-full p-1.5 text-dim transition-colors hover:bg-white/5 hover:text-ink"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                            {hasBudget && (
                                <div
                                    className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/8"
                                    role="progressbar"
                                    aria-label={`${budget.name} budget spent`}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={Math.round(Math.min(ratio, 1) * 100)}
                                >
                                    <div className={`h-full rounded-full ${over ? 'bg-mars' : ratio > 0.85 ? 'bg-amber-300' : 'bg-signal'}`} style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>

            {usage.unbudgeted > 0 && (
                <button type="button" onClick={() => onPick('unbudgeted')} className="mt-3 flex w-full items-center justify-between rounded-xl border border-dashed border-line-strong px-4 py-3 text-left text-sm text-mute hover:text-ink">
                    <span>Not in any category</span>
                    <span className={`font-mono tabular-nums ${TONE.debit}`}>{formatMoney(usage.unbudgeted)}</span>
                </button>
            )}
        </section>
    );
}

const ACTION_WORD = { added: 'added', edited: 'edited', deleted: 'deleted' };

/** Who changed what, newest first. */
export function ActivityPanel({ log }) {
    const [all, setAll] = useState(false);
    const shown = all ? log : log.slice(0, 8);
    return (
        <section className="panel p-5 sm:p-6" aria-labelledby="activity-title">
            <p className="eyebrow">Activity</p>
            <h2 id="activity-title" className="mt-1 text-xl font-semibold tracking-tight">
                Recent changes
            </h2>
            {log.length === 0 ? (
                <p className="mt-5 text-sm text-mute">Nothing has been added yet.</p>
            ) : (
                <ol className="mt-5 space-y-3">
                    {shown.map((item) => (
                        <li key={item.id} className="border-l border-line-strong pl-3">
                            <p className="text-sm text-ink">
                                <span className="font-medium">{item.who}</span>
                                <span className={item.action === 'deleted' ? 'text-red-300' : 'text-mute'}> {ACTION_WORD[item.action] ?? item.action}</span>
                            </p>
                            <p className="mt-0.5 break-words text-sm text-mute">{item.summary}</p>
                            <p className="mt-0.5 font-mono text-[0.7rem] text-dim">{formatStamp(item.at)}</p>
                        </li>
                    ))}
                </ol>
            )}
            {log.length > 8 && (
                <button type="button" onClick={() => setAll((value) => !value)} className="mt-4 text-sm text-signal-soft hover:underline">
                    {all ? 'Show fewer' : `Show all ${log.length}`}
                </button>
            )}
        </section>
    );
}

'use client';

import { useMemo } from 'react';
import { ArrowLeft, ArrowRightLeft, Calculator, CalendarDays, CircleCheck, Download, MapPin, Pencil, PiggyBank, Plus, Receipt, Users } from 'lucide-react';
import { formatDay, formatDayRange, formatMoney, modeLabel, todayInIndia } from '@/lib/finance/shared';
import { TEAM, estimateCost, partyName, tripCategoryLabel, tripStatus, tripSummary } from '@/lib/finance/trips';
import { tripCsv } from './ledger';
import { EstimatePanel } from './EstimatePanel';
import { SERIES_COLORS, estimateVsActual, tripSpendPoints } from './chartData';
import { ChartCard, LineChart, TargetBars } from './charts';
import { FigureGrid, StatusBadge, TONE, downloadCsv } from './ui';

/** A file name made from the trip's name. */
function slug(name) {
    return (
        name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 40) || 'trip'
    );
}

/** One trip: its figures, records, estimate, who owes whom, and where the money went. */
export function TripDetail({ trip, items, isAdmin, today, onEdit, onAdd, onOpen, onSettle, onSaveEstimate }) {
    const membersById = useMemo(() => new Map(trip.members.map((member) => [member.id, member])), [trip]);
    const summary = useMemo(() => tripSummary(trip, items), [trip, items]);
    const estimate = useMemo(() => estimateCost(trip.estimate), [trip]);
    const records = useMemo(() => [...items].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt ?? '').localeCompare(a.createdAt ?? '')), [items]);
    const status = tripStatus(trip, today);
    const left = trip.budget - summary.spent;

    const cards = [
        {
            label: 'Estimate',
            value: estimate.total ? formatMoney(estimate.total, { round: true }) : 'Not set',
            note: estimate.total ? `${formatMoney(estimate.perPerson, { round: true })} per person` : 'Use the calculator below',
            icon: Calculator,
            tone: 'text-ink',
        },
        {
            label: 'Spent',
            value: formatMoney(summary.spent),
            note: `${summary.expenses} ${summary.expenses === 1 ? 'expense' : 'expenses'}`,
            icon: Receipt,
            tone: TONE.debit,
        },
        trip.budget > 0
            ? {
                  label: 'Budget left',
                  value: formatMoney(left),
                  note: `${Math.round((summary.spent / trip.budget) * 100)}% of ${formatMoney(trip.budget, { round: true })} used`,
                  icon: PiggyBank,
                  tone: left < 0 ? TONE.debit : 'text-signal-soft',
              }
            : {
                  label: 'Team fund bears',
                  value: formatMoney(summary.teamCost),
                  note: summary.membersCost ? `Members share ${formatMoney(summary.membersCost, { round: true })}` : 'No budget set for this trip',
                  icon: PiggyBank,
                  tone: 'text-signal-soft',
              },
        {
            label: 'Per person',
            value: formatMoney(summary.perPerson),
            note: trip.members.length ? `Spent across ${trip.members.length} ${trip.members.length === 1 ? 'member' : 'members'}` : 'No members yet',
            icon: Users,
            tone: 'text-ink',
        },
    ];

    return (
        <div>
            <a href="#trips" className="inline-flex items-center gap-1.5 text-sm text-mute transition-colors hover:text-ink">
                <ArrowLeft className="h-4 w-4" aria-hidden />
                All trips
            </a>

            <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{trip.name}</h2>
                        {status && <StatusBadge status={status} />}
                    </div>
                    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-mute">
                        {trip.place && (
                            <span className="inline-flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5" aria-hidden />
                                {trip.place}
                            </span>
                        )}
                        {trip.start && (
                            <span className="inline-flex items-center gap-1.5">
                                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                                {formatDayRange(trip.start, trip.end)}
                            </span>
                        )}
                        <span className="inline-flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5" aria-hidden />
                            {trip.members.length ? trip.members.map((member) => member.name).join(', ') : 'No members yet'}
                        </span>
                    </p>
                    {trip.notes && <p className="mt-2 max-w-2xl whitespace-pre-line text-sm text-dim">{trip.notes}</p>}
                </div>
                <div className="flex shrink-0 gap-2">
                    <button
                        type="button"
                        onClick={() => downloadCsv(tripCsv(trip, records), `team-arc-trip-${slug(trip.name)}-${todayInIndia()}.csv`)}
                        className="btn btn-ghost px-4! py-2! text-sm"
                        title="Download this trip's records as a spreadsheet"
                    >
                        <Download className="h-4 w-4" aria-hidden />
                        CSV
                    </button>
                    {isAdmin && (
                        <button type="button" onClick={onEdit} className="btn btn-ghost px-4! py-2! text-sm">
                            <Pencil className="h-4 w-4" aria-hidden />
                            Edit trip
                        </button>
                    )}
                </div>
            </div>

            <div className="mt-6">
                <FigureGrid label="Trip summary" cards={cards} />
            </div>

            <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="min-w-0 space-y-6">
                    <RecordsPanel records={records} summary={summary} membersById={membersById} isAdmin={isAdmin} hasMembers={trip.members.length > 0} onAdd={onAdd} onOpen={onOpen} />
                    <SpendingChart trip={trip} items={items} estimate={estimate.total} />
                    <EstimatePanel key={JSON.stringify(trip.estimate ?? {})} trip={trip} spent={summary.spent} isAdmin={isAdmin} onSave={onSaveEstimate} />
                </div>
                <div className="space-y-6">
                    <SettlePanel trip={trip} summary={summary} membersById={membersById} isAdmin={isAdmin} hasRecords={records.length > 0} onSettle={onSettle} />
                    <BreakdownPanel trip={trip} items={items} summary={summary} />
                </div>
            </div>
        </div>
    );
}

/** Every expense and payment on the trip, newest first. */
function RecordsPanel({ records, summary, membersById, isAdmin, hasMembers, onAdd, onOpen }) {
    return (
        <section className="panel min-w-0 p-5 sm:p-6" aria-labelledby="records-title">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="eyebrow">Expenses and payments</p>
                    <h3 id="records-title" className="mt-1 text-xl font-semibold tracking-tight">
                        What it cost
                    </h3>
                </div>
                {isAdmin && (
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => onAdd('expense')} className="btn btn-primary px-4! py-2! text-sm">
                            <Plus className="h-4 w-4" aria-hidden />
                            Add expense
                        </button>
                        <button
                            type="button"
                            onClick={() => onAdd('payment')}
                            disabled={!hasMembers}
                            title={hasMembers ? 'An advance, a reimbursement, or one member paying another back' : 'Add members to the trip first'}
                            className="btn btn-ghost px-4! py-2! text-sm disabled:opacity-50"
                        >
                            <ArrowRightLeft className="h-4 w-4" aria-hidden />
                            Record payment
                        </button>
                    </div>
                )}
            </div>

            {records.length === 0 ? (
                <p className="mt-6 text-sm text-mute">{isAdmin ? 'Nothing recorded yet. Add the first expense, such as the train tickets.' : 'Nothing recorded yet.'}</p>
            ) : (
                <ul className="mt-5 divide-y divide-line border-y border-line">
                    {records.map((item) => (
                        <li key={item.id}>
                            <RecordRow item={item} membersById={membersById} onOpen={onOpen} />
                        </li>
                    ))}
                </ul>
            )}

            {summary.expenses > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-mute">
                        {summary.expenses} {summary.expenses === 1 ? 'expense' : 'expenses'}
                        {summary.payments > 0 && ` · ${summary.payments} ${summary.payments === 1 ? 'payment' : 'payments'}`}
                    </span>
                    <span className="text-mute">
                        Total spent <span className={`font-mono tabular-nums ${TONE.debit}`}>{formatMoney(summary.spent)}</span>
                    </span>
                </div>
            )}
        </section>
    );
}

function RecordRow({ item, membersById, onOpen }) {
    const payment = item.kind === 'payment';
    const Icon = payment ? ArrowRightLeft : Receipt;
    const name = (id) => partyName(id, membersById);
    let detail;
    if (payment) {
        detail = [formatDay(item.date), 'Payment', modeLabel(item.mode)];
    } else {
        const everyone = item.sharedBy?.length === membersById.size;
        const bearer = item.split === 'members' ? (everyone ? `split ${item.sharedBy.length} ways` : `split: ${item.sharedBy.map(name).join(', ')}`) : 'team fund bears it';
        detail = [formatDay(item.date), tripCategoryLabel(item.category), `paid by ${name(item.paidBy)}`, bearer];
    }
    return (
        <button type="button" onClick={() => onOpen(item)} className="flex w-full items-start gap-3 px-1 py-3.5 text-left transition-colors hover:bg-white/3">
            <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border ${payment ? 'border-line-strong text-mute' : 'border-mars/30 text-mars-soft'}`}>
                <Icon className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-ink">{payment ? `${name(item.from)} paid ${name(item.to)}` : item.particulars}</span>
                <span className="mt-0.5 block text-xs text-dim">{detail.join(' · ')}</span>
            </span>
            <span className={`shrink-0 font-mono text-sm tabular-nums ${payment ? 'text-mute' : TONE.debit}`}>{formatMoney(item.amount)}</span>
        </button>
    );
}

/** The payments that would square everyone up, and each party's balance. */
function SettlePanel({ trip, summary, membersById, isAdmin, hasRecords, onSettle }) {
    const parties = [{ id: TEAM, name: 'Team fund' }, ...trip.members];
    const name = (id) => partyName(id, membersById);
    return (
        <section className="panel p-5 sm:p-6" aria-labelledby="settle-title">
            <p className="eyebrow">Settle up</p>
            <h3 id="settle-title" className="mt-1 text-xl font-semibold tracking-tight">
                Who owes whom
            </h3>

            {summary.transfers.length === 0 ? (
                <p className="mt-5 flex items-center gap-2 text-sm text-mute">
                    <CircleCheck className="h-4 w-4 text-emerald-300" aria-hidden />
                    {hasRecords ? 'Everyone is square.' : 'Nothing to settle yet.'}
                </p>
            ) : (
                <ul className="mt-5 space-y-2">
                    {summary.transfers.map((transfer) => (
                        <li key={`${transfer.from}-${transfer.to}`} className="rounded-xl border border-line bg-void/40 p-3">
                            <div className="flex items-center justify-between gap-3">
                                <p className="min-w-0 text-sm text-ink">
                                    <span className="font-medium">{name(transfer.from)}</span>
                                    <span className="text-mute"> pays </span>
                                    <span className="font-medium">{name(transfer.to)}</span>
                                </p>
                                <span className="shrink-0 font-mono text-sm tabular-nums text-ink">{formatMoney(transfer.amount)}</span>
                            </div>
                            {isAdmin && (
                                <button type="button" onClick={() => onSettle(transfer)} className="mt-1.5 text-xs text-signal-soft hover:underline">
                                    Record as paid
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            <p className="eyebrow mt-6">Balances</p>
            <ul className="mt-3 space-y-2">
                {parties.map((party) => {
                    const balance = summary.balance.get(party.id) ?? 0;
                    return (
                        <li key={party.id} className="flex items-center justify-between gap-3 text-sm">
                            <span className="truncate text-ink">{party.name}</span>
                            {balance === 0 ? (
                                <span className="shrink-0 text-xs text-dim">square</span>
                            ) : (
                                <span className="shrink-0 text-xs text-mute">
                                    {balance > 0 ? 'is owed ' : 'owes '}
                                    <span className={`font-mono text-sm tabular-nums ${balance > 0 ? TONE.credit : TONE.debit}`}>{formatMoney(Math.abs(balance))}</span>
                                </span>
                            )}
                        </li>
                    );
                })}
            </ul>
            <p className="mt-4 text-xs text-dim">The team fund owes members for team costs they paid themselves, and is owed back any advance they did not spend.</p>
        </section>
    );
}

/** Spending by category, and what each member paid against their own share. */
/** The running total of spending, against the estimate and the budget. */
function SpendingChart({ trip, items, estimate }) {
    const points = useMemo(() => tripSpendPoints(items), [items]);
    const refs = [
        { label: 'Estimate', value: estimate },
        { label: 'Budget', value: trip.budget },
    ].filter((mark) => mark.value > 0);
    return (
        <ChartCard
            eyebrow="Spending over the trip"
            title="Running total"
            empty={points.length === 0 ? 'The chart starts with the first expense.' : null}
            legend={[{ label: 'Spent so far', color: SERIES_COLORS[0], kind: 'line' }, ...(refs.length ? [{ label: refs.map((mark) => mark.label).join(' and '), color: '#9a9cad', kind: 'dash' }] : [])]}
            table={{
                columns: ['Date', 'Spent that day', 'Running total'],
                rows: points.map((point) => ({ key: point.date, cells: [formatDay(point.date), formatMoney(point.change), formatMoney(point.value)] })),
            }}
        >
            {points.length > 0 && <LineChart points={points} color={SERIES_COLORS[0]} name="Spent so far" refs={refs} endLabel />}
        </ChartCard>
    );
}

function BreakdownPanel({ trip, items, summary }) {
    const rows = useMemo(() => estimateVsActual(trip, items), [trip, items]);
    if (summary.expenses === 0) return null;
    return (
        <section className="panel p-5 sm:p-6" aria-labelledby="breakdown-title">
            <p className="eyebrow">Breakdown</p>
            <h3 id="breakdown-title" className="mt-1 text-xl font-semibold tracking-tight">
                Where it went
            </h3>
            <p className="mt-1 text-sm text-mute">{rows.some((row) => row.target > 0) ? 'Spent against the estimate, line by line.' : 'Spent by category.'}</p>
            {rows.some((row) => row.target > 0) && (
                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-mute">
                    <li className="inline-flex items-center gap-1.5">
                        <span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={{ background: SERIES_COLORS[0] }} />
                        Spent
                    </li>
                    <li className="inline-flex items-center gap-1.5">
                        <span aria-hidden className="w-3.5 border-t-[1.5px] border-dashed border-mute" />
                        Estimate
                    </li>
                </ul>
            )}
            <div className="mt-5">
                <TargetBars rows={rows} color={SERIES_COLORS[0]} />
            </div>

            {trip.members.length > 0 && (
                <>
                    <p className="eyebrow mt-6">By member</p>
                    <table className="mt-3 w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs text-dim">
                                <th scope="col" className="pb-2 font-normal">
                                    Name
                                </th>
                                <th scope="col" className="pb-2 text-right font-normal">
                                    Paid
                                </th>
                                <th scope="col" className="pb-2 text-right font-normal">
                                    Own share
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {trip.members.map((member) => (
                                <tr key={member.id} className="border-t border-line">
                                    <td className="max-w-0 truncate py-2 pr-2 text-ink">{member.name}</td>
                                    <td className="py-2 text-right font-mono tabular-nums text-mute">{formatMoney(summary.paid.get(member.id) ?? 0, { round: true })}</td>
                                    <td className="py-2 pl-3 text-right font-mono tabular-nums text-mute">{formatMoney(summary.share.get(member.id) ?? 0, { round: true })}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <p className="mt-3 text-xs text-dim">Paid is what they paid for, from their own money or an advance. Own share is their part of the costs split between members.</p>
                </>
            )}
        </section>
    );
}

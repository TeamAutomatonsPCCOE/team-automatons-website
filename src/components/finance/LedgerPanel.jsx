'use client';

import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Download, FileText, LoaderCircle, Paperclip, Plus, Search, X } from 'lucide-react';
import { SOURCES, formatDay, formatMoney, modeLabel, todayInIndia } from '@/lib/finance/shared';
import { EMPTY_FILTERS, headName, isFiltered, sumRows, toCsv } from './ledger';
import { FIELD, TONE, downloadBlob, downloadCsv } from './ui';

const SMALL_FIELD = FIELD.replace('px-4 py-3', 'px-3 py-2.5').replace('text-[0.95rem]', 'text-sm');

/** The ledger: every entry, filterable, with a running balance. */
export function LedgerPanel({ rows, allCount, filters, setFilters, balanceById, budgets, budgetsById, hasUncategorised, usage, totals, generatedBy, isAdmin, onAdd, onOpen, onNotice }) {
    const set = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }));
    const sums = sumRows(rows);
    const filtered = isFiltered(filters);

    const [makingPdf, setMakingPdf] = useState(false);

    function exportCsv() {
        downloadCsv(toCsv(rows, balanceById, budgetsById), `team-arc-finance-${todayInIndia()}.csv`);
    }

    // The PDF library is large, so it loads only when someone asks for a PDF.
    async function exportPdf() {
        setMakingPdf(true);
        try {
            const { makeLedgerPdf } = await import('./ledgerPdf');
            const blob = makeLedgerPdf({ rows, allCount, balanceById, budgetsById, usage, totals, filters, generatedBy });
            downloadBlob(blob, `team-arc-finance-${todayInIndia()}.pdf`);
        } catch {
            onNotice?.({ tone: 'error', text: 'The PDF could not be made. Check your connection and try again.' });
        } finally {
            setMakingPdf(false);
        }
    }

    return (
        <section className="panel min-w-0 p-5 sm:p-6" aria-labelledby="ledger-title">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="eyebrow">Ledger</p>
                    <h2 id="ledger-title" className="mt-1 text-xl font-semibold tracking-tight">
                        Every rupee, in and out
                    </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                    {isAdmin && (
                        <>
                            <button type="button" onClick={() => onAdd('debit')} className="btn btn-primary px-4! py-2.5! text-sm">
                                <ArrowUpRight className="h-4 w-4" aria-hidden />
                                Add expense
                            </button>
                            <button type="button" onClick={() => onAdd('credit')} className="btn btn-ghost px-4! py-2.5! text-sm">
                                <ArrowDownLeft className="h-4 w-4" aria-hidden />
                                Add money in
                            </button>
                        </>
                    )}
                    <button type="button" onClick={exportCsv} disabled={rows.length === 0} className="btn btn-ghost px-4! py-2.5! text-sm disabled:opacity-50" title="Download what is shown as a spreadsheet">
                        <Download className="h-4 w-4" aria-hidden />
                        CSV
                    </button>
                    <button
                        type="button"
                        onClick={exportPdf}
                        disabled={rows.length === 0 || makingPdf}
                        aria-busy={makingPdf}
                        className="btn btn-ghost px-4! py-2.5! text-sm disabled:opacity-50"
                        title="Download what is shown as a PDF statement"
                    >
                        {makingPdf ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <FileText className="h-4 w-4" aria-hidden />}
                        PDF
                    </button>
                </div>
            </div>

            {/* Filters. */}
            <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
                <label className="relative sm:col-span-2 lg:col-span-1">
                    <span className="sr-only">Search</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" aria-hidden />
                    <input className={`${SMALL_FIELD} pl-9`} value={filters.search} onChange={set('search')} placeholder="Search particulars, party, bill no." />
                </label>
                <label>
                    <span className="sr-only">Type</span>
                    <select className={SMALL_FIELD} value={filters.type} onChange={set('type')}>
                        <option value="all">In and out</option>
                        <option value="debit">Money out</option>
                        <option value="credit">Money in</option>
                    </select>
                </label>
                <label>
                    <span className="sr-only">Category or source</span>
                    <select className={SMALL_FIELD} value={filters.head} onChange={set('head')}>
                        <option value="all">All categories</option>
                        <optgroup label="Expense categories">
                            {budgets.map((budget) => (
                                <option key={budget.id} value={`budget:${budget.id}`}>
                                    {budget.name}
                                </option>
                            ))}
                            {hasUncategorised && <option value="unbudgeted">Uncategorised</option>}
                        </optgroup>
                        <optgroup label="Money in from">
                            {SOURCES.map((source) => (
                                <option key={source} value={`source:${source}`}>
                                    {source}
                                </option>
                            ))}
                        </optgroup>
                    </select>
                </label>
                <label>
                    <span className="eyebrow mb-1 block lg:hidden">From</span>
                    <input type="date" aria-label="From date" className={SMALL_FIELD} value={filters.from} onChange={set('from')} />
                </label>
                <label>
                    <span className="eyebrow mb-1 block lg:hidden">To</span>
                    <input type="date" aria-label="To date" className={SMALL_FIELD} value={filters.to} onChange={set('to')} />
                </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-dim">
                <p>
                    {filtered ? `${rows.length} of ${allCount} entries` : `${allCount} ${allCount === 1 ? 'entry' : 'entries'}`}
                    {filtered && (
                        <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="ml-3 inline-flex items-center gap-1 text-signal-soft hover:underline">
                            <X className="h-3 w-3" aria-hidden />
                            Clear filters
                        </button>
                    )}
                </p>
                <button type="button" onClick={() => setFilters((current) => ({ ...current, order: current.order === 'newest' ? 'oldest' : 'newest' }))} className="hover:text-ink">
                    {filters.order === 'newest' ? 'Newest first ↓' : 'Oldest first ↑'}
                </button>
            </div>

            {rows.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-line-strong px-4 py-10 text-center">
                    <p className="text-sm text-mute">{allCount === 0 ? 'No entries yet.' : 'Nothing matches these filters.'}</p>
                    {allCount === 0 && isAdmin && (
                        <button type="button" onClick={() => onAdd('debit')} className="btn btn-ghost mt-4 px-4! py-2! text-sm">
                            <Plus className="h-4 w-4" aria-hidden />
                            Add the first entry
                        </button>
                    )}
                </div>
            ) : (
                <>
                    {/* Phones: one card per entry. */}
                    <ul className="mt-4 space-y-2 md:hidden">
                        {rows.map((entry) => (
                            <li key={entry.id}>
                                <button type="button" onClick={() => onOpen(entry)} className="w-full rounded-xl border border-line bg-void/40 p-4 text-left transition-colors hover:border-line-strong">
                                    <div className="flex items-start justify-between gap-3">
                                        <span className="min-w-0 font-medium text-ink">{entry.particulars}</span>
                                        <span className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${TONE[entry.type]}`}>
                                            {entry.type === 'debit' ? '−' : '+'}
                                            {formatMoney(entry.amount)}
                                        </span>
                                    </div>
                                    <p className="mt-1.5 text-xs text-dim">
                                        {formatDay(entry.date)} · {headName(entry, budgetsById)} · {modeLabel(entry.mode)}
                                        {entry.receipt && <Paperclip className="ml-1.5 inline h-3 w-3" aria-label="Has a receipt" />}
                                    </p>
                                    <p className="mt-1 font-mono text-xs text-dim">Balance {formatMoney(balanceById.get(entry.id))}</p>
                                </button>
                            </li>
                        ))}
                    </ul>

                    {/* Wider screens: the ledger as a table. */}
                    <div className="mt-4 hidden overflow-x-auto md:block" data-lenis-prevent>
                        <table className="w-full min-w-[52rem] border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-line text-left">
                                    {['Date', 'Particulars', 'Category', 'Mode'].map((label) => (
                                        <th key={label} scope="col" className="eyebrow px-3 py-3 font-normal">
                                            {label}
                                        </th>
                                    ))}
                                    {['Money out', 'Money in', 'Balance'].map((label) => (
                                        <th key={label} scope="col" className="eyebrow px-3 py-3 text-right font-normal">
                                            {label}
                                        </th>
                                    ))}
                                    <th scope="col" className="w-10">
                                        <span className="sr-only">Open</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((entry) => {
                                    const balance = balanceById.get(entry.id);
                                    return (
                                        <tr key={entry.id} onClick={() => onOpen(entry)} className="cursor-pointer border-b border-line/60 transition-colors hover:bg-white/[0.03]">
                                            <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-mute">{formatDay(entry.date)}</td>
                                            <td className="max-w-[22rem] px-3 py-3">
                                                <p className="truncate text-ink">{entry.particulars}</p>
                                                {(entry.party || entry.reference || entry.receipt) && (
                                                    <p className="mt-0.5 truncate text-xs text-dim">
                                                        {[entry.party, entry.reference && `#${entry.reference}`].filter(Boolean).join(' · ')}
                                                        {entry.receipt && <Paperclip className="ml-1.5 inline h-3 w-3" aria-label="Has a receipt" />}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-3 py-3 text-mute">{headName(entry, budgetsById)}</td>
                                            <td className="whitespace-nowrap px-3 py-3 text-mute">{modeLabel(entry.mode)}</td>
                                            <td className={`whitespace-nowrap px-3 py-3 text-right font-mono tabular-nums ${TONE.debit}`}>{entry.type === 'debit' ? formatMoney(entry.amount) : ''}</td>
                                            <td className={`whitespace-nowrap px-3 py-3 text-right font-mono tabular-nums ${TONE.credit}`}>{entry.type === 'credit' ? formatMoney(entry.amount) : ''}</td>
                                            <td className={`whitespace-nowrap px-3 py-3 text-right font-mono tabular-nums ${balance < 0 ? TONE.debit : 'text-ink'}`}>{formatMoney(balance)}</td>
                                            <td className="px-2 py-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        onOpen(entry);
                                                    }}
                                                    aria-label={`${isAdmin ? 'Edit' : 'Open'} ${entry.particulars}`}
                                                    className="rounded-full p-1.5 text-dim transition-colors hover:bg-white/5 hover:text-ink"
                                                >
                                                    <ChevronRight className="h-4 w-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                            <tfoot>
                                <tr className="text-sm">
                                    <th scope="row" colSpan={4} className="px-3 pt-4 text-left font-normal text-mute">
                                        {filtered ? 'Total of what is shown' : 'Total'}
                                    </th>
                                    <td className={`px-3 pt-4 text-right font-mono font-semibold tabular-nums ${TONE.debit}`}>{formatMoney(sums.moneyOut)}</td>
                                    <td className={`px-3 pt-4 text-right font-mono font-semibold tabular-nums ${TONE.credit}`}>{formatMoney(sums.moneyIn)}</td>
                                    <td className="px-3 pt-4 text-right font-mono text-xs text-dim" colSpan={2}>
                                        Net {formatMoney(sums.net)}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {/* Phones: the totals under the cards. */}
                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-line bg-void/40 p-3 text-center md:hidden">
                        <div>
                            <p className="eyebrow">Out</p>
                            <p className={`mt-1 font-mono text-xs font-semibold ${TONE.debit}`}>{formatMoney(sums.moneyOut, { round: true })}</p>
                        </div>
                        <div>
                            <p className="eyebrow">In</p>
                            <p className={`mt-1 font-mono text-xs font-semibold ${TONE.credit}`}>{formatMoney(sums.moneyIn, { round: true })}</p>
                        </div>
                        <div>
                            <p className="eyebrow">Net</p>
                            <p className="mt-1 font-mono text-xs font-semibold text-ink">{formatMoney(sums.net, { round: true })}</p>
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}

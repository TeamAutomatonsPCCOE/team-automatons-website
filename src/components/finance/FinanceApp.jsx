'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, LoaderCircle, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import { categoryOrder } from '@/lib/finance/categories';
import { buildLedger, budgetUsage, EMPTY_FILTERS, filterEntries } from './ledger';
import { ActivityPanel, BudgetsPanel, Summary } from './panels';
import { LedgerPanel } from './LedgerPanel';
import { EntryDialog } from './EntryDialog';
import { BudgetDialog } from './BudgetDialog';
import { Logo, Notice } from './ui';

/**
 * The finance page once signed in. Everyone sees the same figures; only an
 * admin gets the buttons that change them, and the server checks the role on
 * every change regardless.
 */
export function FinanceApp({ session }) {
    const router = useRouter();
    const isAdmin = session.role === 'admin';
    const [data, setData] = useState(null);
    const [problem, setProblem] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [notice, setNotice] = useState(null);
    const [dialog, setDialog] = useState(null);
    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const clearNotice = useCallback(() => setNotice(null), []);

    const load = useCallback(async () => {
        try {
            const response = await fetch('/api/finance', { cache: 'no-store' });
            const body = await response.json().catch(() => ({}));
            if (response.status === 401) {
                router.refresh();
                return;
            }
            if (!response.ok) {
                setProblem(body.message || 'Could not load the ledger.');
                return;
            }
            setProblem('');
            setData(body);
        } catch {
            setProblem('Could not reach the server. Check your connection, then refresh.');
        } finally {
            setRefreshing(false);
        }
    }, [router]);

    useEffect(() => {
        load();
        // Pick up what others changed while this tab was in the background.
        const onVisible = () => document.visibilityState === 'visible' && load();
        document.addEventListener('visibilitychange', onVisible);
        return () => document.removeEventListener('visibilitychange', onVisible);
    }, [load]);

    const budgets = useMemo(() => [...(data?.budgets ?? [])].sort(categoryOrder), [data]);
    const budgetsById = useMemo(() => new Map(budgets.map((budget) => [budget.id, budget])), [budgets]);
    const ledger = useMemo(() => buildLedger(data?.entries ?? []), [data]);
    const usage = useMemo(() => budgetUsage(budgets, data?.entries ?? []), [budgets, data]);
    const rows = useMemo(() => filterEntries(ledger.ordered, filters, budgetsById), [ledger, filters, budgetsById]);

    /** Sends a change; returns an error message for the dialog, or nothing once saved. */
    const send = useCallback(
        async (url, method, body, done) => {
            try {
                const response = await fetch(url, {
                    method,
                    headers: body ? { 'Content-Type': 'application/json' } : undefined,
                    body: body ? JSON.stringify(body) : undefined,
                });
                const result = await response.json().catch(() => ({}));
                if (response.status === 401) {
                    router.refresh();
                    return 'Your session has ended. Sign in again.';
                }
                if (!response.ok) return result.message || 'That did not save. Try again.';
                setDialog(null);
                setNotice({ tone: 'ok', text: done });
                await load();
                return null;
            } catch {
                return 'Could not reach the server. Check your connection.';
            }
        },
        [load, router],
    );

    const saveEntry = (form) => send('/api/finance/entries', 'POST', form, form.id ? 'Entry updated.' : form.type === 'debit' ? 'Expense added.' : 'Money in added.');
    const deleteEntry = (id) => send(`/api/finance/entries?id=${encodeURIComponent(id)}`, 'DELETE', null, 'Entry deleted.');
    const saveBudget = (form) => send('/api/finance/budgets', 'POST', form, form.id ? 'Category updated.' : 'Category added.');
    const deleteBudget = (id) => send(`/api/finance/budgets?id=${encodeURIComponent(id)}`, 'DELETE', null, 'Category deleted.');

    async function signOut() {
        await fetch('/api/finance/session', { method: 'DELETE' }).catch(() => {});
        router.refresh();
    }

    function refresh() {
        setRefreshing(true);
        load();
    }

    /** Shows one category's expenses in the ledger, from the category list. */
    function pickHead(head) {
        setFilters({ ...EMPTY_FILTERS, head: head === 'unbudgeted' ? 'unbudgeted' : `budget:${head}` });
        document.getElementById('ledger-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    return (
        <div className="min-h-dvh">
            <header className="sticky top-0 z-30 border-b border-line bg-void/80 backdrop-blur-md">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex items-center gap-3">
                        <Logo />
                        <span aria-hidden className="h-6 w-px bg-line-strong" />
                        <span className="eyebrow text-ink">Finance</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span
                            className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs sm:inline-flex ${
                                isAdmin ? 'border-signal-soft/40 bg-signal/10 text-signal-soft' : 'border-line-strong text-mute'
                            }`}
                        >
                            {isAdmin ? <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> : <Eye className="h-3.5 w-3.5" aria-hidden />}
                            {isAdmin ? 'Admin' : 'View only'} · {session.name}
                        </span>
                        <button type="button" onClick={refresh} aria-label="Refresh" title="Refresh" className="rounded-full p-2 text-mute transition-colors hover:bg-white/5 hover:text-ink">
                            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                        </button>
                        <button type="button" onClick={signOut} className="btn btn-ghost px-3! py-1.5! text-xs">
                            <LogOut className="h-3.5 w-3.5" aria-hidden />
                            Sign out
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="eyebrow text-signal-soft">Team ARC</p>
                        <h1 className="display mt-2 text-4xl text-ink sm:text-5xl">Team finances</h1>
                    </div>
                    <p className={`rounded-full border px-3 py-1 text-xs sm:hidden ${isAdmin ? 'border-signal-soft/40 text-signal-soft' : 'border-line-strong text-mute'}`}>
                        {isAdmin ? 'Admin' : 'View only'} · {session.name}
                    </p>
                </div>

                {problem && (
                    <p role="alert" className="mt-6 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                        {problem}
                    </p>
                )}

                {!data && !problem ? (
                    <div className="mt-16 flex items-center justify-center gap-3 text-mute">
                        <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden />
                        Loading the ledger
                    </div>
                ) : data ? (
                    <div className="mt-8 space-y-6">
                        <Summary totals={ledger.totals} usage={usage} />
                        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                            <LedgerPanel
                                rows={rows}
                                allCount={ledger.ordered.length}
                                filters={filters}
                                setFilters={setFilters}
                                balanceById={ledger.balanceById}
                                budgets={budgets}
                                budgetsById={budgetsById}
                                hasUncategorised={usage.unbudgeted > 0}
                                isAdmin={isAdmin}
                                onAdd={(type) => setDialog({ kind: 'entry', type })}
                                onOpen={(entry) => setDialog({ kind: 'entry', entry })}
                            />
                            <div className="space-y-6">
                                <BudgetsPanel
                                    usage={usage}
                                    isAdmin={isAdmin}
                                    onAdd={() => setDialog({ kind: 'budget' })}
                                    onEdit={(budget) => setDialog({ kind: 'budget', budget })}
                                    onPick={pickHead}
                                />
                                <ActivityPanel log={data.log ?? []} />
                            </div>
                        </div>
                    </div>
                ) : null}
            </main>

            {dialog?.kind === 'entry' && (
                <EntryDialog
                    key={dialog.entry?.id ?? dialog.type}
                    entry={dialog.entry}
                    type={dialog.type}
                    budgets={budgets}
                    usage={usage}
                    readOnly={!isAdmin}
                    onSave={saveEntry}
                    onDelete={deleteEntry}
                    onClose={() => setDialog(null)}
                />
            )}
            {dialog?.kind === 'budget' && isAdmin && (
                <BudgetDialog key={dialog.budget?.id ?? 'new'} budget={dialog.budget} onSave={saveBudget} onDelete={deleteBudget} onClose={() => setDialog(null)} />
            )}
            <Notice notice={notice} onDone={clearNotice} />
        </div>
    );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CircleAlert, LoaderCircle, LockKeyhole } from 'lucide-react';
import { FIELD, LABEL, Logo } from './ui';

/** The way in: a name for the record, and the password that decides the role. */
export function FinanceLogin({ configured, showSetup }) {
    const router = useRouter();
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function signIn(event) {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            const response = await fetch('/api/finance/session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, password }),
            });
            const body = await response.json().catch(() => ({}));
            if (!response.ok) {
                setError(body.message || 'Could not sign in.');
                setBusy(false);
                return;
            }
            // The page itself checks the new cookie and swaps to the ledger.
            router.refresh();
        } catch {
            setError('Could not reach the server. Check your connection.');
            setBusy(false);
        }
    }

    return (
        <main className="grid min-h-dvh place-items-center px-4 py-16">
            <div className="w-full max-w-md">
                <div className="flex items-center justify-between">
                    <Logo />
                    <span className="eyebrow flex items-center gap-2">
                        <LockKeyhole className="h-3.5 w-3.5" aria-hidden />
                        Members only
                    </span>
                </div>

                <div className="panel mt-8 p-6 sm:p-8">
                    <p className="eyebrow text-signal-soft">Team ARC</p>
                    <h1 className="display mt-3 text-4xl text-ink">Finance</h1>
                    <p className="mt-3 text-sm leading-relaxed text-mute">
                        Budgets, expenses and money in for the team. Sign in with the password a team lead gave you.
                    </p>

                    {!configured ? (
                        <div className="mt-6 rounded-xl border border-line-strong bg-panel-2 p-4 text-sm text-mute">
                            <p>The finance page is not set up yet.</p>
                            {showSetup && (
                                <p className="mt-2 font-mono text-xs leading-relaxed text-dim">
                                    Set FINANCE_ADMIN_PASSWORD, FINANCE_VIEWER_PASSWORD (different from each other) and FINANCE_SESSION_SECRET (32+ characters) in
                                    .env.local, then restart the dev server.
                                </p>
                            )}
                        </div>
                    ) : (
                        <form onSubmit={signIn} className="mt-6 space-y-5">
                            <div>
                                <label htmlFor="finance-name" className={LABEL}>
                                    Your name
                                </label>
                                <input
                                    id="finance-name"
                                    className={FIELD}
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                    autoComplete="username"
                                    maxLength={40}
                                    required
                                    minLength={2}
                                    placeholder="Shown against what you add"
                                />
                            </div>
                            <div>
                                <label htmlFor="finance-password" className={LABEL}>
                                    Password
                                </label>
                                <input
                                    id="finance-password"
                                    type="password"
                                    className={FIELD}
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    autoComplete="current-password"
                                    required
                                />
                            </div>
                            {error && (
                                <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                                    <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                                    {error}
                                </p>
                            )}
                            <button type="submit" disabled={busy} className="btn btn-primary w-full disabled:opacity-70">
                                {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />}
                                {busy ? 'Signing in' : 'Sign in'}
                            </button>
                        </form>
                    )}
                </div>
                <p className="mt-6 text-center text-xs text-dim">Admins can add and change entries. Everyone else can view them.</p>
            </div>
        </main>
    );
}

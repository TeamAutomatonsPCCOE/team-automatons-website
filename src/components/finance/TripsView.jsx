'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CalendarDays, LoaderCircle, MapPin, Plus, Users } from 'lucide-react';
import { formatDayRange, formatMoney, todayInIndia } from '@/lib/finance/shared';
import { estimateCost, tripStatus, tripSummary } from '@/lib/finance/trips';
import { TripDetail } from './TripDetail';
import { TripDialog } from './TripDialog';
import { TripItemDialog } from './TripItemDialog';
import { StatusBadge, TONE } from './ui';

/** Ids of the members a trip's records name; those members cannot be removed. */
function membersInUse(items) {
    return new Set(items.flatMap((item) => (item.kind === 'payment' ? [item.from, item.to] : [item.paidBy, ...(item.sharedBy ?? [])])));
}

/** Every trip and trip record, or what went wrong getting them. */
async function fetchTrips() {
    try {
        const response = await fetch('/api/finance/trips', { cache: 'no-store' });
        const body = await response.json().catch(() => ({}));
        if (response.status === 401) return { signedOut: true };
        if (!response.ok) return { problem: body.message || 'Could not load the trips.' };
        return { data: body };
    } catch {
        return { problem: 'Could not reach the server. Check your connection, then refresh.' };
    }
}

/**
 * The trips section: a list of trips, or one trip when `tripId` is set (from
 * the address, #trips/<id>). It loads and saves on its own, apart from the
 * ledger.
 */
export function TripsView({ isAdmin, tripId, refreshKey, onNotice }) {
    const router = useRouter();
    const [data, setData] = useState(null);
    const [problem, setProblem] = useState('');
    const [dialog, setDialog] = useState(null);

    /** Applies what a fetch of the trips came back with. */
    const apply = useCallback(
        (outcome) => {
            if (outcome.signedOut) {
                router.refresh();
            } else if (outcome.problem) {
                setProblem(outcome.problem);
            } else {
                setProblem('');
                setData(outcome.data);
            }
        },
        [router],
    );

    const load = useCallback(() => fetchTrips().then(apply), [apply]);

    useEffect(() => {
        load();
        const onVisible = () => document.visibilityState === 'visible' && load();
        document.addEventListener('visibilitychange', onVisible);
        return () => document.removeEventListener('visibilitychange', onVisible);
    }, [load, refreshKey]);

    /** Sends a change; gives back { error } for the dialog, or { result } once saved. */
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
                    return { error: 'Your session has ended. Sign in again.' };
                }
                if (!response.ok) return { error: result.message || 'That did not save. Try again.' };
                setDialog(null);
                onNotice({ tone: 'ok', text: done });
                await load();
                return { result };
            } catch {
                return { error: 'Could not reach the server. Check your connection.' };
            }
        },
        [load, onNotice, router],
    );

    const today = todayInIndia();
    const trips = useMemo(() => [...(data?.trips ?? [])].sort((a, b) => (b.start || b.createdAt).localeCompare(a.start || a.createdAt)), [data]);
    const itemsByTrip = useMemo(() => {
        const map = new Map();
        for (const item of data?.items ?? []) {
            if (!map.has(item.tripId)) map.set(item.tripId, []);
            map.get(item.tripId).push(item);
        }
        return map;
    }, [data]);
    const trip = tripId ? trips.find((candidate) => candidate.id === tripId) : null;
    const tripItems = useMemo(() => (tripId ? itemsByTrip.get(tripId) ?? [] : []), [itemsByTrip, tripId]);

    async function saveTrip(form) {
        const { error, result } = await send('/api/finance/trips', 'POST', form, form.id ? 'Trip updated.' : 'Trip added.');
        if (error) return error;
        if (!form.id && result?.trip) window.location.hash = `trips/${result.trip.id}`;
        return null;
    }

    async function deleteTrip(id) {
        const { error } = await send(`/api/finance/trips?id=${encodeURIComponent(id)}`, 'DELETE', null, 'Trip deleted.');
        if (error) return error;
        window.location.hash = 'trips';
        return null;
    }

    const saveItem = async (form) => (await send('/api/finance/trips/items', 'POST', form, form.id ? 'Record updated.' : form.kind === 'payment' ? 'Payment recorded.' : 'Expense added.')).error ?? null;
    const deleteItem = async (id) => (await send(`/api/finance/trips/items?id=${encodeURIComponent(id)}`, 'DELETE', null, 'Record deleted.')).error ?? null;
    const saveEstimate = async (estimate) => (await send('/api/finance/trips/estimate', 'POST', { id: tripId, estimate }, 'Estimate saved.')).error ?? null;

    if (!data && !problem) {
        return (
            <div className="mt-16 flex items-center justify-center gap-3 text-mute">
                <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden />
                Loading trips
            </div>
        );
    }

    return (
        <>
            {problem && (
                <p role="alert" className="mb-6 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                    {problem}
                </p>
            )}

            {data &&
                (tripId ? (
                    trip ? (
                        <TripDetail
                            trip={trip}
                            items={tripItems}
                            isAdmin={isAdmin}
                            today={today}
                            onEdit={() => setDialog({ kind: 'trip', trip })}
                            onAdd={(type) => setDialog({ kind: 'item', type })}
                            onOpen={(item) => setDialog({ kind: 'item', item })}
                            onSettle={(transfer) => setDialog({ kind: 'item', type: 'payment', preset: transfer })}
                            onSaveEstimate={saveEstimate}
                        />
                    ) : (
                        <div className="panel p-8 text-center">
                            <p className="text-ink">That trip is not here any more.</p>
                            <a href="#trips" className="mt-3 inline-flex items-center gap-1.5 text-sm text-signal-soft hover:underline">
                                <ArrowLeft className="h-4 w-4" aria-hidden />
                                All trips
                            </a>
                        </div>
                    )
                ) : (
                    <TripList trips={trips} itemsByTrip={itemsByTrip} isAdmin={isAdmin} today={today} onAdd={() => setDialog({ kind: 'trip' })} />
                ))}

            {dialog?.kind === 'trip' && isAdmin && (
                <TripDialog
                    key={dialog.trip?.id ?? 'new'}
                    trip={dialog.trip}
                    usedIds={membersInUse(dialog.trip ? itemsByTrip.get(dialog.trip.id) ?? [] : [])}
                    recordCount={dialog.trip ? (itemsByTrip.get(dialog.trip.id) ?? []).length : 0}
                    onSave={saveTrip}
                    onDelete={deleteTrip}
                    onClose={() => setDialog(null)}
                />
            )}
            {dialog?.kind === 'item' && trip && (
                <TripItemDialog
                    key={dialog.item?.id ?? `${dialog.type}-${dialog.preset?.from ?? ''}-${dialog.preset?.to ?? ''}`}
                    trip={trip}
                    item={dialog.item}
                    kind={dialog.type}
                    preset={dialog.preset}
                    readOnly={!isAdmin}
                    onSave={saveItem}
                    onDelete={deleteItem}
                    onClose={() => setDialog(null)}
                />
            )}
        </>
    );
}

function TripList({ trips, itemsByTrip, isAdmin, today, onAdd }) {
    return (
        <section aria-labelledby="trips-title">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="eyebrow">Trip expense calculator</p>
                    <h2 id="trips-title" className="mt-1 text-2xl font-semibold tracking-tight">
                        Trips
                    </h2>
                    <p className="mt-2 max-w-xl text-sm text-mute">Estimate what a trip will cost, record what it really costs, and see who owes whom once it is over. Kept apart from the main ledger.</p>
                </div>
                {isAdmin && (
                    <button type="button" onClick={onAdd} className="btn btn-primary">
                        <Plus className="h-4 w-4" aria-hidden />
                        New trip
                    </button>
                )}
            </div>

            {trips.length === 0 ? (
                <div className="panel mt-6 p-10 text-center">
                    <p className="text-ink">No trips yet.</p>
                    <p className="mt-1 text-sm text-mute">{isAdmin ? 'Add one to start estimating what it will cost.' : 'An admin can add the first one.'}</p>
                </div>
            ) : (
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {trips.map((trip) => (
                        <li key={trip.id}>
                            <TripCard trip={trip} items={itemsByTrip.get(trip.id) ?? []} today={today} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function TripCard({ trip, items, today }) {
    const summary = tripSummary(trip, items);
    const estimate = estimateCost(trip.estimate).total;
    const target = trip.budget > 0 ? trip.budget : estimate;
    const ratio = target > 0 ? summary.spent / target : 0;
    const status = tripStatus(trip, today);
    return (
        <a href={`#trips/${trip.id}`} className="panel group block h-full p-5 transition-colors hover:border-line-strong">
            <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 text-lg font-semibold tracking-tight text-ink transition-colors group-hover:text-signal-soft">{trip.name}</h3>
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
                    {trip.members.length} {trip.members.length === 1 ? 'member' : 'members'}
                </span>
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-3">
                <div>
                    <dt className="eyebrow">Estimate</dt>
                    <dd className="mt-1 font-mono text-sm tabular-nums text-ink">{estimate ? formatMoney(estimate, { round: true }) : 'Not set'}</dd>
                </div>
                <div>
                    <dt className="eyebrow">Spent</dt>
                    <dd className={`mt-1 font-mono text-sm tabular-nums ${TONE.debit}`}>{formatMoney(summary.spent, { round: true })}</dd>
                </div>
            </dl>
            {target > 0 && (
                <div className="mt-4">
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/8">
                        <div className={`h-full rounded-full ${ratio > 1 ? 'bg-mars' : ratio > 0.85 ? 'bg-amber-300' : 'bg-signal'}`} style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
                    </div>
                    <p className="mt-1.5 text-xs text-dim">
                        {Math.round(ratio * 100)}% of the {trip.budget > 0 ? 'budget' : 'estimate'} spent
                    </p>
                </div>
            )}
        </a>
    );
}

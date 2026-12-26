import { authorise, failure, reply } from '@/lib/finance/http';
import { cleanTripItem } from '@/lib/finance/validate';
import { cleanId, describeTripItem, logLine, newId } from '@/lib/finance/changes';
import { deleteTripItem, getTrip, getTripItem, saveTripItem } from '@/lib/finance/store';

/** Add a trip expense or payment, or change one when the body carries its id. Admins only. */
export async function POST(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const body = await request.json().catch(() => null);
        const id = cleanId(body?.id);
        const existing = id ? await getTripItem(id) : null;
        if (id && !existing) return reply({ message: 'That record no longer exists.' }, 404);
        const tripId = existing?.tripId ?? cleanId(body?.tripId);
        const trip = tripId ? await getTrip(tripId) : null;
        if (!trip) return reply({ message: 'That trip no longer exists.' }, 404);

        const { value, error } = cleanTripItem(body, trip);
        if (error) return reply({ message: error }, 400);

        const now = new Date().toISOString();
        // Built afresh each time, so a record switched between expense and payment keeps no stray fields.
        const item = existing
            ? { id, tripId, ...value, createdBy: existing.createdBy, createdAt: existing.createdAt, updatedBy: session.name, updatedAt: now }
            : { id: newId(), tripId, ...value, createdBy: session.name, createdAt: now };
        await saveTripItem(item, logLine(session, existing ? 'edited' : 'added', 'trip', describeTripItem(item, trip)));
        return reply({ item }, existing ? 200 : 201);
    } catch (error) {
        return failure(error);
    }
}

/** Delete a trip record: /api/finance/trips/items?id=… Admins only. */
export async function DELETE(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const id = cleanId(new URL(request.url).searchParams.get('id'));
        const existing = id ? await getTripItem(id) : null;
        if (!existing) return reply({ message: 'That record no longer exists.' }, 404);
        const trip = (await getTrip(existing.tripId)) ?? { name: 'a removed trip', members: [] };
        await deleteTripItem(id, logLine(session, 'deleted', 'trip', describeTripItem(existing, trip)));
        return reply({ ok: true });
    } catch (error) {
        return failure(error);
    }
}

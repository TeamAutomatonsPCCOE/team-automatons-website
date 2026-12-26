import { authorise, failure, reply } from '@/lib/finance/http';
import { cleanTrip } from '@/lib/finance/validate';
import { cleanId, describeTrip, logLine, newId } from '@/lib/finance/changes';
import { EMPTY_ESTIMATE, nightsBetween } from '@/lib/finance/trips';
import { deleteTripAndItems, getTrip, readTrips, saveTrip } from '@/lib/finance/store';

/*
 * Trips: kept apart from the ledger. Anyone signed in can read them; only an
 * admin can add, change or delete one.
 */

/** Every trip and every trip record. Any signed-in role. */
export async function GET(request) {
    const { denied } = await authorise(request);
    if (denied) return denied;
    try {
        return reply(await readTrips());
    } catch (error) {
        return failure(error);
    }
}

/** Ids of the members a trip's records name. */
function membersInUse(items) {
    return new Set(items.flatMap((item) => (item.kind === 'payment' ? [item.from, item.to] : [item.paidBy, ...(item.sharedBy ?? [])])));
}

/** Add a trip, or change one when the body carries its id. Admins only. */
export async function POST(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const body = await request.json().catch(() => null);
        const id = cleanId(body?.id);
        const existing = id ? await getTrip(id) : null;
        if (id && !existing) return reply({ message: 'That trip no longer exists.' }, 404);

        const { value, error } = cleanTrip(body);
        if (error) return reply({ message: error }, 400);

        // Members keep their id, so their expenses stay theirs through a rename.
        const knownIds = new Set((existing?.members ?? []).map((member) => member.id));
        const members = value.members.map((member) => ({ id: member.id && knownIds.has(member.id) ? member.id : newId(), name: member.name }));

        if (existing) {
            const kept = new Set(members.map((member) => member.id));
            const { items } = await readTrips();
            const used = membersInUse(items.filter((item) => item.tripId === id));
            const blocked = existing.members.filter((member) => !kept.has(member.id) && used.has(member.id));
            if (blocked.length) {
                const names = blocked.map((member) => member.name).join(', ');
                return reply({ message: `${names} ${blocked.length === 1 ? 'is' : 'are'} on expenses or payments in this trip, so they cannot be removed. Change those records first.` }, 409);
            }
        }

        const now = new Date().toISOString();
        const trip = existing
            ? { ...existing, ...value, members, updatedBy: session.name, updatedAt: now }
            : {
                  id: newId(),
                  ...value,
                  members,
                  estimate: { ...EMPTY_ESTIMATE, people: members.length, nights: nightsBetween(value.start, value.end) ?? 0, rooms: Math.ceil(members.length / 3) },
                  createdBy: session.name,
                  createdAt: now,
              };
        await saveTrip(trip, logLine(session, existing ? 'edited' : 'added', 'trip', describeTrip(trip)));
        return reply({ trip }, existing ? 200 : 201);
    } catch (error) {
        return failure(error);
    }
}

/** Delete a trip and all of its records: /api/finance/trips?id=… Admins only. */
export async function DELETE(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const id = cleanId(new URL(request.url).searchParams.get('id'));
        const existing = id ? await getTrip(id) : null;
        if (!existing) return reply({ message: 'That trip no longer exists.' }, 404);
        const { items } = await readTrips();
        const itemIds = items.filter((item) => item.tripId === id).map((item) => item.id);
        const count = itemIds.length;
        const summary = `${describeTrip(existing)}${count ? `, with its ${count} ${count === 1 ? 'record' : 'records'}` : ''}`;
        await deleteTripAndItems(id, itemIds, logLine(session, 'deleted', 'trip', summary));
        return reply({ ok: true });
    } catch (error) {
        return failure(error);
    }
}

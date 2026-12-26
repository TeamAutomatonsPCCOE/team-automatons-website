import { authorise, failure, reply } from '@/lib/finance/http';
import { cleanEstimate } from '@/lib/finance/validate';
import { cleanId, logLine } from '@/lib/finance/changes';
import { formatMoney } from '@/lib/finance/shared';
import { estimateCost } from '@/lib/finance/trips';
import { getTrip, saveTrip } from '@/lib/finance/store';

/** Save a trip's cost estimate on its own, so it never overwrites other changes to the trip. Admins only. */
export async function POST(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const body = await request.json().catch(() => null);
        const id = cleanId(body?.id);
        const trip = id ? await getTrip(id) : null;
        if (!trip) return reply({ message: 'That trip no longer exists.' }, 404);
        const { value, error } = cleanEstimate(body?.estimate);
        if (error) return reply({ message: error }, 400);
        const saved = { ...trip, estimate: value, updatedBy: session.name, updatedAt: new Date().toISOString() };
        await saveTrip(saved, logLine(session, 'edited', 'trip', `Estimate for ${trip.name} · ${formatMoney(estimateCost(value).total)}`));
        return reply({ trip: saved });
    } catch (error) {
        return failure(error);
    }
}

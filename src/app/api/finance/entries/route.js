import { authorise, failure, reply } from '@/lib/finance/http';
import { cleanEntry } from '@/lib/finance/validate';
import { cleanId, describeEntry, logLine, newId } from '@/lib/finance/changes';
import { deleteEntry, getBudget, getEntry, saveEntry } from '@/lib/finance/store';

/** Add an entry, or change one when the body carries its id. Admins only. */
export async function POST(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const body = await request.json().catch(() => null);
        const budgetId = cleanId(body?.budgetId);
        const budget = budgetId ? await getBudget(budgetId) : null;
        const { value, error } = cleanEntry(body, budget ? [budget] : []);
        if (error) return reply({ message: error }, 400);

        const now = new Date().toISOString();
        const id = cleanId(body?.id);
        let entry;
        if (id) {
            const existing = await getEntry(id);
            if (!existing) return reply({ message: 'That entry no longer exists.' }, 404);
            entry = { ...existing, ...value, updatedBy: session.name, updatedAt: now };
        } else {
            entry = { id: newId(), ...value, createdBy: session.name, createdAt: now };
        }
        await saveEntry(entry, logLine(session, id ? 'edited' : 'added', 'entry', describeEntry(entry)));
        return reply({ entry }, id ? 200 : 201);
    } catch (error) {
        return failure(error);
    }
}

/** Delete an entry: /api/finance/entries?id=… Admins only. */
export async function DELETE(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const id = cleanId(new URL(request.url).searchParams.get('id'));
        const existing = id ? await getEntry(id) : null;
        if (!existing) return reply({ message: 'That entry no longer exists.' }, 404);
        await deleteEntry(id, logLine(session, 'deleted', 'entry', describeEntry(existing)));
        return reply({ ok: true });
    } catch (error) {
        return failure(error);
    }
}

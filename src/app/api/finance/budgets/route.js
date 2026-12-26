import { authorise, failure, reply } from '@/lib/finance/http';
import { cleanBudget } from '@/lib/finance/validate';
import { cleanId, describeBudget, logLine, newId } from '@/lib/finance/changes';
import { deleteBudget, getBudget, readAll, saveBudget } from '@/lib/finance/store';

/** Add a budget head, or change one when the body carries its id. Admins only. */
export async function POST(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const body = await request.json().catch(() => null);
        const { value, error } = cleanBudget(body);
        if (error) return reply({ message: error }, 400);

        const now = new Date().toISOString();
        const id = cleanId(body?.id);
        let budget;
        if (id) {
            const existing = await getBudget(id);
            if (!existing) return reply({ message: 'That budget head no longer exists.' }, 404);
            budget = { ...existing, ...value, updatedBy: session.name, updatedAt: now };
        } else {
            budget = { id: newId(), ...value, createdBy: session.name, createdAt: now };
        }
        await saveBudget(budget, logLine(session, id ? 'edited' : 'added', 'budget', describeBudget(budget)));
        return reply({ budget }, id ? 200 : 201);
    } catch (error) {
        return failure(error);
    }
}

/** Delete a budget head with nothing filed under it: /api/finance/budgets?id=… Admins only. */
export async function DELETE(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const id = cleanId(new URL(request.url).searchParams.get('id'));
        const existing = id ? await getBudget(id) : null;
        if (!existing) return reply({ message: 'That budget head no longer exists.' }, 404);
        const { entries } = await readAll();
        const filed = entries.filter((entry) => entry.budgetId === id).length;
        if (filed > 0) {
            return reply({ message: `${filed} ${filed === 1 ? 'entry is' : 'entries are'} filed under this head. Move ${filed === 1 ? 'it' : 'them'} to another head first.` }, 409);
        }
        await deleteBudget(id, logLine(session, 'deleted', 'budget', describeBudget(existing)));
        return reply({ ok: true });
    } catch (error) {
        return failure(error);
    }
}

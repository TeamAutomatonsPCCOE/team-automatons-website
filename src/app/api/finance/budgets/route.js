import { authorise, failure, reply } from '@/lib/finance/http';
import { cleanBudget } from '@/lib/finance/validate';
import { cleanId, describeBudget, logLine, newId } from '@/lib/finance/changes';
import { isBuiltIn } from '@/lib/finance/categories';
import { deleteBudget, getBudget, readAll, saveBudget } from '@/lib/finance/store';

/*
 * Expense categories (stored as budgets: a category with its optional
 * budget). The five built-in ones can have a budget and notes set but keep
 * their names and cannot be deleted.
 */

/** Add a category, or change one when the body carries its id. Admins only. */
export async function POST(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const body = await request.json().catch(() => null);
        const id = cleanId(body?.id);
        const existing = id ? await getBudget(id) : null;
        if (id && !existing) return reply({ message: 'That category no longer exists.' }, 404);
        const builtIn = Boolean(existing?.builtIn);

        const { value, error } = cleanBudget(body, { builtIn });
        if (error) return reply({ message: error }, 400);
        if (!builtIn) {
            const { budgets } = await readAll();
            const clash = budgets.find((category) => category.id !== id && category.name.toLowerCase() === value.name.toLowerCase());
            if (clash) return reply({ message: `There is already a category called ${clash.name}.` }, 409);
        }

        const now = new Date().toISOString();
        let category;
        if (existing) {
            category = { ...existing, ...value, name: builtIn ? existing.name : value.name, updatedBy: session.name, updatedAt: now };
        } else {
            category = { id: newId(), ...value, createdBy: session.name, createdAt: now };
        }
        delete category.builtIn;
        await saveBudget(category, logLine(session, existing ? 'edited' : 'added', 'budget', describeBudget(category)));
        return reply({ budget: category }, existing ? 200 : 201);
    } catch (error) {
        return failure(error);
    }
}

/** Delete an added category with nothing filed under it: /api/finance/budgets?id=… Admins only. */
export async function DELETE(request) {
    const { session, denied } = await authorise(request, { write: true });
    if (denied) return denied;
    try {
        const id = cleanId(new URL(request.url).searchParams.get('id'));
        if (id && isBuiltIn(id)) return reply({ message: 'The five built-in categories stay. You can clear their budget instead.' }, 400);
        const existing = id ? await getBudget(id) : null;
        if (!existing) return reply({ message: 'That category no longer exists.' }, 404);
        const { entries } = await readAll();
        const filed = entries.filter((entry) => entry.budgetId === id).length;
        if (filed > 0) {
            return reply({ message: `${filed} ${filed === 1 ? 'expense is' : 'expenses are'} filed under this category. Move ${filed === 1 ? 'it' : 'them'} to another category first.` }, 409);
        }
        await deleteBudget(id, logLine(session, 'deleted', 'budget', describeBudget(existing)));
        return reply({ ok: true });
    } catch (error) {
        return failure(error);
    }
}

import { authorise, failure, reply } from '@/lib/finance/http';
import { readAll } from '@/lib/finance/store';

/** Everything on the finance page: entries, budget heads and recent changes. Any signed-in role. */
export async function GET(request) {
    const { session, denied } = await authorise(request);
    if (denied) return denied;
    try {
        const data = await readAll();
        return reply({ ...data, session: { role: session.role, name: session.name } });
    } catch (error) {
        return failure(error);
    }
}

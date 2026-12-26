import { closeSession, isConfigured, openSession, readSession, roleForPassword } from '@/lib/finance/session';
import { clearFailedSignIns, countFailedSignIn, failedSignIns } from '@/lib/finance/store';
import { cleanName } from '@/lib/finance/validate';
import { clientAddress, reply } from '@/lib/finance/http';

/** Wrong passwords allowed from one address in 15 minutes. */
const MAX_FAILED = 8;

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET() {
    const session = await readSession();
    return reply({ session: session && { role: session.role, name: session.name } });
}

/** Sign in: the password decides the role. */
export async function POST(request) {
    if (!isConfigured()) return reply({ message: 'Finance is not set up yet.' }, 503);
    const who = clientAddress(request);

    let tooMany = false;
    try {
        tooMany = (await failedSignIns(who)) >= MAX_FAILED;
    } catch (error) {
        console.error('[finance] sign-in counter', error);
    }
    if (tooMany) return reply({ message: 'Too many wrong passwords. Wait 15 minutes, then try again.' }, 429);

    const body = await request.json().catch(() => null);
    const name = cleanName(body?.name);
    if (name.length < 2) return reply({ message: 'Enter your name, so entries show who made them.' }, 400);

    const role = roleForPassword(body?.password);
    if (!role) {
        try {
            await countFailedSignIn(who);
        } catch (error) {
            console.error('[finance] sign-in counter', error);
        }
        // A little wait makes guessing slow without bothering a person.
        await pause(600);
        return reply({ message: 'That password is not right.' }, 401);
    }

    try {
        await clearFailedSignIns(who);
    } catch (error) {
        console.error('[finance] sign-in counter', error);
    }
    const session = await openSession(role, name);
    return reply({ session: { role: session.role, name: session.name } });
}

/** Sign out. */
export async function DELETE() {
    await closeSession();
    return reply({ ok: true });
}

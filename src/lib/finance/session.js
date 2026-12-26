import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

/*
 * Who is signed in to the finance page. There are no accounts: one password
 * for admins (read and write) and one for everyone else (view only), set in
 * the environment. A session is a signed cookie holding the role, the name
 * the person gave and an expiry. It also carries a stamp of the password it
 * was opened with, so changing a role's password signs that role out
 * everywhere.
 */

export const SESSION_COOKIE = 'arc_finance';
const MAX_AGE_SECONDS = 60 * 60 * 12;

function secret() {
    const value = process.env.FINANCE_SESSION_SECRET;
    return value && value.length >= 32 ? value : null;
}

function passwordFor(role) {
    return role === 'admin' ? process.env.FINANCE_ADMIN_PASSWORD : process.env.FINANCE_VIEWER_PASSWORD;
}

/** True once both passwords and the signing secret are set, and the passwords differ. */
export function isConfigured() {
    const admin = passwordFor('admin');
    const viewer = passwordFor('viewer');
    return Boolean(secret() && admin && viewer && admin !== viewer);
}

const digest = (value) => createHash('sha256').update(String(value)).digest();

/** The role a password opens, or null. Both are checked in full, in constant time. */
export function roleForPassword(password) {
    if (!isConfigured() || typeof password !== 'string' || !password) return null;
    const given = digest(password);
    const admin = timingSafeEqual(given, digest(passwordFor('admin')));
    const viewer = timingSafeEqual(given, digest(passwordFor('viewer')));
    return admin ? 'admin' : viewer ? 'viewer' : null;
}

function stamp(role) {
    return createHmac('sha256', secret()).update(`${role}:${passwordFor(role)}`).digest('base64url').slice(0, 16);
}

function sign(body) {
    return createHmac('sha256', secret()).update(body).digest('base64url');
}

function encode(session) {
    const body = Buffer.from(JSON.stringify(session)).toString('base64url');
    return `${body}.${sign(body)}`;
}

function decode(token) {
    if (!isConfigured() || typeof token !== 'string') return null;
    const [body, signature] = token.split('.');
    if (!body || !signature) return null;
    const expected = Buffer.from(sign(body));
    const given = Buffer.from(signature);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    try {
        const session = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
        if (!session || !['admin', 'viewer'].includes(session.role)) return null;
        if (typeof session.exp !== 'number' || session.exp < Date.now()) return null;
        if (session.stamp !== stamp(session.role)) return null;
        return { role: session.role, name: session.name, exp: session.exp };
    } catch {
        return null;
    }
}

/** The signed-in session for this request, or null. */
export async function readSession() {
    const store = await cookies();
    return decode(store.get(SESSION_COOKIE)?.value);
}

/** Opens a session: sets the cookie on the response being built. */
export async function openSession(role, name) {
    const exp = Date.now() + MAX_AGE_SECONDS * 1000;
    const store = await cookies();
    store.set(SESSION_COOKIE, encode({ role, name, exp, stamp: stamp(role) }), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: MAX_AGE_SECONDS,
    });
    return { role, name, exp };
}

export async function closeSession() {
    const store = await cookies();
    store.delete(SESSION_COOKIE);
}

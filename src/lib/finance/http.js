import { NextResponse } from 'next/server';
import { readSession } from './session';
import { StorageMissingError } from './store';

/*
 * Shared pieces of the finance API routes: answers that are never cached,
 * the role check every route starts with, and one way of reporting failure.
 */

export function reply(data, status = 200) {
    return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

/** A change has to come from this site's own pages, not a form elsewhere. */
function fromThisSite(request) {
    const origin = request.headers.get('origin');
    if (!origin) return true;
    try {
        return new URL(origin).host === request.headers.get('host');
    } catch {
        return false;
    }
}

/**
 * The session for this request if it may do this, or the response to send
 * instead. `write` needs the admin role and a same-site request.
 */
export async function authorise(request, { write = false } = {}) {
    const session = await readSession();
    if (!session) return { denied: reply({ message: 'Your session has ended. Sign in again.' }, 401) };
    if (write && session.role !== 'admin') return { denied: reply({ message: 'Your access is view only.' }, 403) };
    if (write && !fromThisSite(request)) return { denied: reply({ message: 'This change did not come from the finance page.' }, 403) };
    return { session };
}

export function failure(error) {
    if (error instanceof StorageMissingError) {
        return reply({ message: 'The finance storage is not connected yet. A site admin needs to connect it on Vercel.' }, 503);
    }
    console.error('[finance]', error);
    return reply({ message: 'Something went wrong on the server. Try again in a moment.' }, 500);
}

/** The visitor's address as Vercel reports it, for counting failed sign-ins. */
export function clientAddress(request) {
    const forwarded = request.headers.get('x-forwarded-for');
    return (forwarded?.split(',')[0] || request.headers.get('x-real-ip') || 'local').trim().slice(0, 64);
}

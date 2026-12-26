import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { isBuiltIn, withBuiltIns } from './categories';

/*
 * Where the ledger lives. On the live site that is Upstash Redis, reached
 * over its REST API (Vercel → Storage → Upstash for Redis fills in the two
 * environment variables). Entries and categories are each a field of a
 * hash, so two people saving different rows never overwrite each other.
 * Budgets here are the expense categories: the built-in five are always
 * added to what is stored (see categories.js). Trips and their records
 * (expenses and payments) are two more hashes, kept apart from the ledger.
 *
 * In local development, with no Redis set, everything goes to
 * .data/finance.json instead. That file is never used on Vercel, whose disk
 * does not keep writes.
 */

const KEYS = {
    entries: 'arc:finance:entries',
    budgets: 'arc:finance:budgets',
    trips: 'arc:finance:trips',
    tripItems: 'arc:finance:trip-items',
    log: 'arc:finance:log',
    attempts: (who) => `arc:finance:attempts:${who}`,
};
const LOG_LENGTH = 200;
const ATTEMPT_WINDOW_SECONDS = 15 * 60;

function redisConfig() {
    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
    return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

/** "redis", "file" in local development, or "missing" on a deployment with no Redis connected. */
export function storageKind() {
    if (redisConfig()) return 'redis';
    return process.env.VERCEL ? 'missing' : 'file';
}

export class StorageMissingError extends Error {
    constructor() {
        super('Finance storage is not connected.');
    }
}

// ------------------------------------------------------------------ Redis

async function redis(commands) {
    const config = redisConfig();
    const response = await fetch(`${config.url}/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(commands),
        cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Redis answered ${response.status}`);
    const results = await response.json();
    const failed = results.find((result) => result.error);
    if (failed) throw new Error(`Redis: ${failed.error}`);
    return results.map((result) => result.result);
}

/** HGETALL comes back as [field, value, field, value, ...]. */
function hashValues(flat) {
    const values = [];
    for (let i = 1; i < (flat?.length ?? 0); i += 2) {
        try {
            values.push(JSON.parse(flat[i]));
        } catch {
            // A damaged row is skipped rather than taking the page down.
        }
    }
    return values;
}

// ------------------------------------------------------------- local file

const FILE = path.join(process.cwd(), '.data', 'finance.json');
let queue = Promise.resolve();
const attemptsInMemory = new Map();

async function readFileStore() {
    try {
        const data = JSON.parse(await readFile(FILE, 'utf8'));
        return { entries: data.entries ?? {}, budgets: data.budgets ?? {}, trips: data.trips ?? {}, tripItems: data.tripItems ?? {}, log: data.log ?? [] };
    } catch {
        return { entries: {}, budgets: {}, trips: {}, tripItems: {}, log: [] };
    }
}

/** Read, change and write the file one change at a time. */
function changeFileStore(change) {
    const next = queue.then(async () => {
        const data = await readFileStore();
        const result = change(data);
        await mkdir(path.dirname(FILE), { recursive: true });
        await writeFile(`${FILE}.tmp`, JSON.stringify(data, null, 2));
        await rename(`${FILE}.tmp`, FILE);
        return result;
    });
    queue = next.catch(() => {});
    return next;
}

// ------------------------------------------------------------------ API

function ensure() {
    const kind = storageKind();
    if (kind === 'missing') throw new StorageMissingError();
    return kind;
}

export async function readAll() {
    if (ensure() === 'redis') {
        const [entries, budgets, log] = await redis([
            ['HGETALL', KEYS.entries],
            ['HGETALL', KEYS.budgets],
            ['LRANGE', KEYS.log, 0, LOG_LENGTH - 1],
        ]);
        return {
            entries: hashValues(entries),
            budgets: withBuiltIns(hashValues(budgets)),
            log: (log ?? []).flatMap((line) => {
                try {
                    return [JSON.parse(line)];
                } catch {
                    return [];
                }
            }),
        };
    }
    const data = await readFileStore();
    return { entries: Object.values(data.entries), budgets: withBuiltIns(Object.values(data.budgets)), log: data.log };
}

async function getOne(kind, id) {
    if (ensure() === 'redis') {
        const [value] = await redis([['HGET', KEYS[kind], id]]);
        return value ? JSON.parse(value) : null;
    }
    const data = await readFileStore();
    return data[kind][id] ?? null;
}

async function putOne(kind, record, logLine) {
    if (ensure() === 'redis') {
        await redis([
            ['HSET', KEYS[kind], record.id, JSON.stringify(record)],
            ['LPUSH', KEYS.log, JSON.stringify(logLine)],
            ['LTRIM', KEYS.log, 0, LOG_LENGTH - 1],
        ]);
        return;
    }
    await changeFileStore((data) => {
        data[kind][record.id] = record;
        data.log = [logLine, ...data.log].slice(0, LOG_LENGTH);
    });
}

async function removeOne(kind, id, logLine) {
    if (ensure() === 'redis') {
        await redis([
            ['HDEL', KEYS[kind], id],
            ['LPUSH', KEYS.log, JSON.stringify(logLine)],
            ['LTRIM', KEYS.log, 0, LOG_LENGTH - 1],
        ]);
        return;
    }
    await changeFileStore((data) => {
        delete data[kind][id];
        data.log = [logLine, ...data.log].slice(0, LOG_LENGTH);
    });
}

export const getEntry = (id) => getOne('entries', id);
export const saveEntry = (entry, logLine) => putOne('entries', entry, logLine);
export const deleteEntry = (id, logLine) => removeOne('entries', id, logLine);
/** A category by id; a built-in one exists even before anything is stored for it. */
export async function getBudget(id) {
    const stored = await getOne('budgets', id);
    if (!isBuiltIn(id)) return stored;
    return withBuiltIns(stored ? [stored] : []).find((category) => category.id === id);
}
export const saveBudget = (budget, logLine) => putOne('budgets', budget, logLine);
export const deleteBudget = (id, logLine) => removeOne('budgets', id, logLine);

/** Every trip and every trip record. */
export async function readTrips() {
    if (ensure() === 'redis') {
        const [trips, items] = await redis([
            ['HGETALL', KEYS.trips],
            ['HGETALL', KEYS.tripItems],
        ]);
        return { trips: hashValues(trips), items: hashValues(items) };
    }
    const data = await readFileStore();
    return { trips: Object.values(data.trips), items: Object.values(data.tripItems) };
}

export const getTrip = (id) => getOne('trips', id);
export const saveTrip = (trip, logLine) => putOne('trips', trip, logLine);
export const getTripItem = (id) => getOne('tripItems', id);
export const saveTripItem = (item, logLine) => putOne('tripItems', item, logLine);
export const deleteTripItem = (id, logLine) => removeOne('tripItems', id, logLine);

/** Deletes a trip together with all of its records. */
export async function deleteTripAndItems(id, itemIds, logLine) {
    if (ensure() === 'redis') {
        await redis([
            ['HDEL', KEYS.trips, id],
            ...(itemIds.length ? [['HDEL', KEYS.tripItems, ...itemIds]] : []),
            ['LPUSH', KEYS.log, JSON.stringify(logLine)],
            ['LTRIM', KEYS.log, 0, LOG_LENGTH - 1],
        ]);
        return;
    }
    await changeFileStore((data) => {
        delete data.trips[id];
        for (const itemId of itemIds) delete data.tripItems[itemId];
        data.log = [logLine, ...data.log].slice(0, LOG_LENGTH);
    });
}

/**
 * Counts a failed sign-in from this address and returns how many there have
 * been in the last 15 minutes.
 */
export async function countFailedSignIn(who) {
    if (storageKind() === 'redis') {
        const key = KEYS.attempts(who);
        const [, count] = await redis([
            ['SET', key, '0', 'EX', ATTEMPT_WINDOW_SECONDS, 'NX'],
            ['INCR', key],
        ]);
        return Number(count);
    }
    const now = Date.now();
    const recent = (attemptsInMemory.get(who) ?? []).filter((at) => now - at < ATTEMPT_WINDOW_SECONDS * 1000);
    recent.push(now);
    attemptsInMemory.set(who, recent);
    return recent.length;
}

/** How many failed sign-ins this address has in the window, without adding one. */
export async function failedSignIns(who) {
    if (storageKind() === 'redis') {
        const [count] = await redis([['GET', KEYS.attempts(who)]]);
        return Number(count ?? 0);
    }
    const now = Date.now();
    return (attemptsInMemory.get(who) ?? []).filter((at) => now - at < ATTEMPT_WINDOW_SECONDS * 1000).length;
}

export async function clearFailedSignIns(who) {
    if (storageKind() === 'redis') {
        await redis([['DEL', KEYS.attempts(who)]]);
        return;
    }
    attemptsInMemory.delete(who);
}

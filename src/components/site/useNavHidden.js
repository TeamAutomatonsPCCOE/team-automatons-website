'use client';

import { useSyncExternalStore } from 'react';

/*
 * Whether the navbar is tucked away: hidden while the reader scrolls down
 * past the hero, shown again on the way up or near the top. Shared, so
 * anything that sits under the navbar (the team page's year bar) moves with it.
 *
 * Small steps add up before they count: smooth scrolling settles in steps of
 * a pixel or two, and those must not flip the bar back and forth.
 */
const TOP = 240;
const STEP = 6;

let hidden = false;
let anchor = 0;
const listeners = new Set();

function update() {
    const y = window.scrollY;
    let next = hidden;
    if (y <= TOP) {
        next = false;
        anchor = y;
    } else if (y - anchor > STEP) {
        next = true;
        anchor = y;
    } else if (anchor - y > STEP) {
        next = false;
        anchor = y;
    }
    if (next !== hidden) {
        hidden = next;
        listeners.forEach((listener) => listener());
    }
}

function subscribe(listener) {
    if (listeners.size === 0) {
        anchor = window.scrollY;
        window.addEventListener('scroll', update, { passive: true });
        update();
    }
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('scroll', update);
    };
}

export function useNavHidden() {
    return useSyncExternalStore(
        subscribe,
        () => hidden,
        () => false,
    );
}

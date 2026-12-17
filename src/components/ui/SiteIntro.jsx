'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useReducedMotion } from 'motion/react';
import { INTRO_TIMING as T, SEEN_KEY } from '@/components/intro/introLayout';

/*
 * The first-visit intro: the team's intro film, drawn live by IntroScene,
 * then a fade into the page. It plays once per browser; Skip, or Escape,
 * ends it early.
 *
 * Before the page hydrates, a script in the layout marks <html> with
 * data-intro for a first visit, which covers the page (see globals.css) so
 * it does not flash before the intro starts.
 */

const IntroScene = dynamic(() => import('@/components/intro/IntroScene'), { ssr: false });

const TAGLINE = 'Rising to the challenge, raised by dreams.';

/* Whether this browser has yet to see the intro: read on the client only. */
const listeners = new Set();
let dismissed = false;

function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function isPending() {
    if (dismissed) return false;
    try {
        return !window.localStorage.getItem(SEEN_KEY);
    } catch {
        return false;
    }
}

const notPendingOnServer = () => false;

function dismiss() {
    dismissed = true;
    try {
        window.localStorage.setItem(SEEN_KEY, 'true');
    } catch {
        // Private modes can refuse storage; the intro simply plays again next time.
    }
    document.documentElement.removeAttribute('data-intro');
    listeners.forEach((listener) => listener());
}

function IntroOverlay() {
    const reduced = useReducedMotion() ?? false;
    const [started, setStarted] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const begin = useCallback(() => setStarted(true), []);
    const leave = useCallback(() => setLeaving(true), []);

    // Start with the canvas's first frame, or without it if it is slow to come.
    useEffect(() => {
        const id = window.setTimeout(begin, 2500);
        return () => window.clearTimeout(id);
    }, [begin]);

    useEffect(() => {
        if (!started) return undefined;
        const id = window.setTimeout(leave, (reduced ? T.reducedLeaveAt : T.leaveAt) * 1000);
        return () => window.clearTimeout(id);
    }, [started, reduced, leave]);

    useEffect(() => {
        if (!leaving) return undefined;
        const id = window.setTimeout(dismiss, T.fade * 1000);
        return () => window.clearTimeout(id);
    }, [leaving]);

    useEffect(() => {
        const onKey = (event) => {
            if (event.key === 'Escape') leave();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [leave]);

    const timing = { '--intro-fade': `${T.fade}s` };

    return (
        <div
            className="site-intro"
            role="dialog"
            aria-modal="true"
            aria-label="Team Automatons"
            data-lenis-prevent
            data-started={started || undefined}
            data-leaving={leaving || undefined}
            style={timing}
        >
            <div className="site-intro__stage">
                <IntroScene reduced={reduced} onReady={begin} />
                <p className="sr-only">{TAGLINE}</p>
            </div>

            <button type="button" onClick={leave} className="site-intro__skip btn btn-ghost">
                Skip intro
            </button>
        </div>
    );
}

export default function SiteIntro() {
    const pending = useSyncExternalStore(subscribe, isPending, notPendingOnServer);
    return pending ? <IntroOverlay /> : null;
}

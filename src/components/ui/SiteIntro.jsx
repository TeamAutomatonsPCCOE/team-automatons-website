'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useReducedMotion } from 'motion/react';
import { INTRO_TIMING as T } from '@/components/intro/introLayout';

/*
 * The intro: the team's intro film, drawn live by IntroScene, then a fade
 * into the page. Skip, or Escape, ends it early.
 *
 * Whether a load plays it is decided before the page hydrates, by a script
 * in the layout: the home page plays it, up to three times in five minutes
 * (INTRO_REPLAYS). That script marks <html> with data-intro, which covers
 * the page (see globals.css) so it does not flash before the intro starts;
 * the overlay shows while the mark is there.
 */

const IntroScene = dynamic(() => import('@/components/intro/IntroScene'), { ssr: false });

const TAGLINE = 'Rising to the challenge, raised by dreams.';

/* Whether this load is to play the intro: read on the client only. */
const listeners = new Set();

function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function isPending() {
    return document.documentElement.dataset.intro === '1';
}

const notPendingOnServer = () => false;

function dismiss() {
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

'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';

/* Small pieces shared across the finance page, in the site's own style. */

export const FIELD =
    'w-full rounded-xl border border-line bg-void/60 px-4 py-3 text-[0.95rem] text-ink placeholder:text-dim transition-[border-color,box-shadow,background-color] duration-300 hover:border-line-strong focus:border-signal-soft/60 focus:bg-void focus:outline-none! focus:ring-2 focus:ring-signal-soft/30 disabled:cursor-default disabled:opacity-80 disabled:hover:border-line';

export const LABEL = 'eyebrow mb-2 block';

/** Money out reads warm, money in reads green, everywhere on the page. */
export const TONE = {
    debit: 'text-mars-soft',
    credit: 'text-emerald-300',
};

export function Logo() {
    return (
        <Image src="/arc-logo.png" alt="Team ARC" width={1200} height={461} priority className="h-8 w-auto brightness-0 invert" />
    );
}

/**
 * A modal over the page: the browser's own dialog, so focus stays inside it
 * and Escape closes it.
 */
export function Dialog({ title, eyebrow, onClose, children, footer, width = 'max-w-xl' }) {
    const ref = useRef(null);

    useEffect(() => {
        const dialog = ref.current;
        dialog?.showModal();
        return () => dialog?.close();
    }, []);

    return (
        <dialog
            ref={ref}
            data-lenis-prevent
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            className={`m-auto w-[calc(100vw-1.5rem)] ${width} max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-line-strong bg-panel p-0 text-ink shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm`}
        >
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
                <div>
                    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
                    <h2 className="mt-1 text-xl font-semibold tracking-tight">{title}</h2>
                </div>
                <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-mute transition-colors hover:bg-white/5 hover:text-ink">
                    <X className="h-5 w-5" />
                </button>
            </div>
            <div className="px-5 py-5 sm:px-6">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-5 py-4 sm:px-6">{footer}</div>}
        </dialog>
    );
}

/** A short message that says what just happened, or what went wrong. */
export function Notice({ notice, onDone }) {
    useEffect(() => {
        if (!notice) return undefined;
        const timer = setTimeout(onDone, notice.tone === 'error' ? 6000 : 3200);
        return () => clearTimeout(timer);
    }, [notice, onDone]);

    if (!notice) return null;
    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4" aria-live="polite">
            <p
                className={`rounded-full border px-5 py-2.5 text-sm font-medium shadow-xl backdrop-blur-md ${
                    notice.tone === 'error' ? 'border-red-400/30 bg-red-950/80 text-red-100' : 'border-signal-soft/30 bg-panel-2/90 text-ink'
                }`}
            >
                {notice.text}
            </p>
        </div>
    );
}

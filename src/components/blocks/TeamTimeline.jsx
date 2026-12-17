'use client';

import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useNavHidden } from '@/components/site/useNavHidden';
import { TEAM_CATEGORIES, TEAM_DATA } from '@/data/team';

/**
 * Every year the roster can show, in ascending order: the years with a group
 * photo or member profiles on file. A year added to the team data appears here.
 */
export const TEAM_YEARS = Object.keys(TEAM_DATA)
    .map(Number)
    .filter((year) => TEAM_DATA[year].groupPhoto || TEAM_CATEGORIES.some((category) => TEAM_DATA[year][category]?.length))
    .sort((a, b) => a - b);

/**
 * The sticky year selector for the team roster: a segmented mono control
 * with a sliding indicator. Arrow keys, Home and End move between years.
 */
export function TeamTimeline({ selectedYear, onYearSelect, years = TEAM_YEARS, panelId }) {
    const scrollerRef = useRef(null);
    const reduced = useReducedMotion();
    const tucked = useNavHidden();

    // Keep the chosen year in view when the bar scrolls sideways on small screens.
    useEffect(() => {
        const container = scrollerRef.current;
        if (!container) return;
        const active = container.querySelector('[data-active="true"]');
        if (!active) return;
        const left = active.offsetLeft - container.clientWidth / 2 + active.clientWidth / 2;
        container.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
    }, [selectedYear, reduced]);

    const choose = (year) => {
        onYearSelect(year);
        scrollerRef.current?.querySelector(`[data-year="${year}"]`)?.focus({ preventScroll: true });
    };

    const onKeyDown = (event) => {
        const at = years.indexOf(selectedYear);
        let next = null;
        if (event.key === 'ArrowRight') next = years[Math.min(at + 1, years.length - 1)];
        else if (event.key === 'ArrowLeft') next = years[Math.max(at - 1, 0)];
        else if (event.key === 'Home') next = years[0];
        else if (event.key === 'End') next = years[years.length - 1];
        if (next == null) return;
        event.preventDefault();
        if (next !== selectedYear) choose(next);
    };

    return (
        <div
            className={`sticky z-30 transition-[top] duration-500 ease-out-expo ${
                tucked ? 'top-3' : 'top-[4.75rem] md:top-[5.75rem]'
            }`}
        >
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                {/* Measured as its own layout root so the indicator slides cleanly while the page scrolls. */}
                <motion.div layoutRoot className="flex items-center gap-3 rounded-full border border-line bg-void/80 p-1.5 backdrop-blur-xl">
                    <span className="eyebrow hidden shrink-0 items-center gap-2.5 pl-4 pr-2 md:flex">
                        <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-signal animate-signal" />
                        Year
                    </span>
                    <span aria-hidden className="hidden h-5 w-px shrink-0 bg-line-strong md:block" />
                    <motion.div
                        ref={scrollerRef}
                        layoutScroll
                        role="tablist"
                        aria-label="Team year"
                        onKeyDown={onKeyDown}
                        className="relative flex min-w-0 flex-1 items-center overflow-x-auto [scrollbar-width:none] max-md:[mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%_-_20px),transparent)] [&::-webkit-scrollbar]:hidden"
                    >
                        {years.map((year) => {
                            const isActive = selectedYear === year;
                            return (
                                <button
                                    key={year}
                                    type="button"
                                    role="tab"
                                    id={`team-year-${year}`}
                                    aria-selected={isActive}
                                    aria-controls={panelId}
                                    tabIndex={isActive ? 0 : -1}
                                    data-year={year}
                                    data-active={isActive}
                                    onClick={() => onYearSelect(year)}
                                    className={`relative shrink-0 rounded-full px-3.5 py-2 font-mono text-[0.75rem] tracking-[0.12em] tabular-nums transition-colors duration-300 md:px-4 ${
                                        isActive ? 'text-ink' : 'text-mute hover:text-ink'
                                    }`}
                                >
                                    {isActive && (
                                        <motion.span
                                            layoutId="team-year-indicator"
                                            aria-hidden
                                            className="absolute inset-0 rounded-full bg-signal/15 ring-1 ring-inset ring-signal-soft/40"
                                            transition={reduced ? { duration: 0 } : { type: 'spring', bounce: 0.15, duration: 0.5 }}
                                        />
                                    )}
                                    <span className="relative">{year}</span>
                                </button>
                            );
                        })}
                    </motion.div>
                </motion.div>
            </div>
        </div>
    );
}

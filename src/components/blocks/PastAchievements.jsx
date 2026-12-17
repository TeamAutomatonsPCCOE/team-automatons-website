'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll } from 'motion/react';
import { ArrowUpRight, Play } from 'lucide-react';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Reveal } from '@/components/site/Reveal';
import { useNavHidden } from '@/components/site/useNavHidden';
import { RECORD_COUNT, SEASONS } from '@/data/achievements';

const pad = (n) => String(n).padStart(2, '0');
const yearId = (year) => `year-${year}`;
const FIRST_YEAR = SEASONS[SEASONS.length - 1]?.year;
const LATEST_YEAR = SEASONS[0]?.year;

/** A record's photograph, uncovered from the bottom edge as it scrolls in. */
function Plate({ record, className = '' }) {
    const reduced = useReducedMotion();
    const frame = `group relative overflow-hidden rounded-xl border border-line bg-panel ${className}`;
    const photo = (
        <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={record.image}
                alt={record.title}
                loading="lazy"
                decoding="async"
                className="block h-auto max-h-[78vh] w-full object-cover transition-transform duration-1000 ease-out-expo group-hover:scale-[1.03]"
            />
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/45 via-transparent to-transparent" />
            <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-60" />
        </>
    );

    if (reduced) return <figure className={frame}>{photo}</figure>;
    return (
        <motion.figure
            className={frame}
            initial={{ opacity: 0, clipPath: 'inset(0% 0% 18% 0% round 0.75rem)' }}
            whileInView={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 0.75rem)' }}
            viewport={{ once: true, margin: '0px 0px -12% 0px' }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        >
            {photo}
        </motion.figure>
    );
}

/** One entry: photograph and text side by side, the sides swapping down the page. */
function Record({ record, year, flip }) {
    return (
        <article className="grid items-center gap-8 md:grid-cols-12 md:gap-10">
            <Plate record={record} className={`md:col-span-7 ${flip ? 'md:order-2' : ''}`} />
            <div className={`md:col-span-5 ${flip ? 'md:order-1' : ''}`}>
                <Reveal>
                    <p className="flex items-center gap-3 font-mono text-[0.6875rem] uppercase tracking-[0.22em] text-mute">
                        <span className="text-signal-soft">No. {pad(record.number)}</span>
                        <span aria-hidden className="h-px w-6 bg-line-strong" />
                        <span>{year}</span>
                    </p>
                </Reveal>
                <Reveal delay={0.06}>
                    <h4 className="display mt-5 text-4xl text-ink xl:text-5xl">{record.title}</h4>
                </Reveal>
                <Reveal delay={0.12}>
                    <p className="mt-6 text-base leading-relaxed text-mute md:text-[1.05rem] [&_strong]:mt-4 [&_strong]:block [&_strong]:font-medium [&_strong]:text-ink">
                        {record.description}
                    </p>
                </Reveal>
                {record.videoLink && (
                    <Reveal delay={0.18}>
                        <a
                            href={record.videoLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost mt-8"
                            aria-label={`Watch ${record.title} on YouTube`}
                        >
                            <Play aria-hidden className="h-3.5 w-3.5" />
                            Watch on YouTube
                            <ArrowUpRight aria-hidden className="h-4 w-4 opacity-60" />
                        </a>
                    </Reveal>
                )}
            </div>
        </article>
    );
}

/**
 * The achievement page's record: every season from the newest down, with a
 * sticky index of years on wide screens that follows the reader and jumps
 * between seasons.
 */
const PastAchievements = () => {
    const [activeYear, setActiveYear] = useState(LATEST_YEAR);
    const recordRef = useRef(null);
    const reduced = useReducedMotion();
    const tucked = useNavHidden();
    const { scrollYProgress } = useScroll({ target: recordRef, offset: ['start 50%', 'end 50%'] });

    // The season crossing the middle of the screen is the one being read.
    useEffect(() => {
        const root = recordRef.current;
        if (!root) return undefined;
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) setActiveYear(entry.target.dataset.year);
                });
            },
            { rootMargin: '-48% 0px -48% 0px' },
        );
        root.querySelectorAll('[data-year]').forEach((section) => observer.observe(section));
        return () => observer.disconnect();
    }, []);

    const jump = (event, year) => {
        const target = document.getElementById(yearId(year));
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    };

    const activeIndex = Math.max(0, SEASONS.findIndex((season) => season.year === activeYear));

    return (
        <section id="record" aria-labelledby="record-title" className="scroll-mt-20 border-t border-line py-24 md:py-32">
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
                    <SectionHeading
                        index="01"
                        eyebrow="The record"
                        title={
                            <span id="record-title">
                                Our <span className="text-signal-soft">Legacy</span>
                            </span>
                        }
                        intro="A decade of excellence, innovation, and engineering marvels."
                    />
                    <Reveal delay={0.2}>
                        <p className="flex items-center gap-3 font-mono text-[0.6875rem] uppercase tracking-[0.22em] text-mute md:pb-2">
                            <span className="text-ink">{pad(RECORD_COUNT)}</span> entries
                            <span aria-hidden className="h-px w-6 bg-line-strong" />
                            {FIRST_YEAR} – {LATEST_YEAR}
                        </p>
                    </Reveal>
                </div>

                <div className="mt-16 grid gap-10 md:mt-24 lg:grid-cols-12 lg:gap-12">
                    {/* Year index */}
                    <aside className="hidden lg:col-span-3 lg:block">
                        <nav
                            aria-label="Seasons"
                            className={`sticky transition-[top] duration-500 ease-out-expo ${tucked ? 'top-10' : 'top-28'}`}
                        >
                            <p className="eyebrow">Season index</p>
                            <div className="relative mt-6 pl-5">
                                <span aria-hidden className="absolute inset-y-0 left-0 w-px bg-line" />
                                <motion.span
                                    aria-hidden
                                    className="absolute inset-y-0 left-0 w-px origin-top bg-signal"
                                    style={{ scaleY: scrollYProgress }}
                                />
                                <ol>
                                    {SEASONS.map((season) => {
                                        const active = season.year === activeYear;
                                        return (
                                            <li key={season.year}>
                                                <a
                                                    href={`#${yearId(season.year)}`}
                                                    onClick={(event) => jump(event, season.year)}
                                                    aria-current={active ? 'location' : undefined}
                                                    className={`group flex items-center gap-3 py-1.5 font-mono text-sm tabular-nums transition-colors duration-300 ${
                                                        active ? 'text-ink' : 'text-dim hover:text-mute'
                                                    }`}
                                                >
                                                    <span
                                                        aria-hidden
                                                        className={`h-px transition-all duration-500 ease-out-expo ${
                                                            active ? 'w-6 bg-signal-soft' : 'w-3 bg-line-strong group-hover:w-4'
                                                        }`}
                                                    />
                                                    {season.year}
                                                    {season.records.length > 1 && (
                                                        <span className="text-[0.625rem] tracking-[0.16em] text-dim">
                                                            ×{season.records.length}
                                                        </span>
                                                    )}
                                                </a>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </div>
                            <p className="eyebrow mt-8 tabular-nums">
                                Season <span className="text-ink">{pad(activeIndex + 1)}</span> / {pad(SEASONS.length)}
                            </p>
                        </nav>
                    </aside>

                    {/* Seasons */}
                    <div ref={recordRef} className="relative lg:col-span-9">
                        {SEASONS.map((season) => {
                            const active = season.year === activeYear;
                            return (
                                <section
                                    key={season.year}
                                    id={yearId(season.year)}
                                    data-year={season.year}
                                    aria-labelledby={`${yearId(season.year)}-label`}
                                    className="scroll-mt-24 border-t border-line pb-20 pt-8 md:pb-28 md:pt-10"
                                >
                                    <header className="flex items-end justify-between gap-6">
                                        <h3
                                            id={`${yearId(season.year)}-label`}
                                            className={`font-mono text-6xl font-medium leading-none tracking-[-0.07em] tabular-nums transition-colors duration-700 md:text-8xl ${
                                                active ? 'text-ink' : 'text-ink/25'
                                            }`}
                                        >
                                            {season.year}
                                        </h3>
                                        <p className="eyebrow pb-1 md:pb-2">
                                            {season.records.length === 1 ? '1 entry' : `${season.records.length} entries`}
                                        </p>
                                    </header>
                                    <div className="mt-10 space-y-16 md:mt-14 md:space-y-24">
                                        {season.records.map((record) => (
                                            <Record
                                                key={record.title}
                                                record={record}
                                                year={season.year}
                                                flip={record.number % 2 === 0}
                                            />
                                        ))}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default PastAchievements;

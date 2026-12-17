'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Reveal } from '@/components/site/Reveal';

const images = [
    '/gallery/img1.jpg',
    '/gallery/img2.png',
    '/gallery/img3.jpg',
    '/gallery/img4.jpg',
    '/gallery/img5.jpg',
];

const statement =
    'We are Team Automatons, the robotics research and development team of Pimpri Chinchwad College of Engineering, Pune, India. Our team is run by undergraduate students coming from different disciplines of Engineering. Our team participates in International Robotics Competition ABU ROBOCON and International Rover Challenge (IRC) annually, apart from this we conduct various workshops for students to help them explore the field of robotics.';

/** The three things the statement names, as ways into the rest of the site. */
const tracks = [
    { index: '01', label: 'ABU Robocon', meta: 'International Robotics Competition', href: '/robocon' },
    { index: '02', label: 'International Rover Challenge', meta: 'IRC', href: '/irc' },
    { index: '03', label: 'Workshops', meta: 'For students exploring robotics', href: '/activities/workshops' },
];

const SLIDE_MS = 4200;

/** One word of the statement, lit as the reader scrolls past it. */
function Word({ children, progress, range }) {
    const opacity = useTransform(progress, range, [0.16, 1]);
    return (
        <motion.span style={{ opacity }} className="inline">
            {children}{' '}
        </motion.span>
    );
}

function Statement() {
    const ref = useRef(null);
    const reduced = useReducedMotion();
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.4'] });
    const words = statement.split(' ');

    if (reduced) {
        return <p className="text-2xl font-medium leading-[1.35] tracking-tight text-ink md:text-[2.1rem]">{statement}</p>;
    }
    return (
        <p ref={ref} className="text-2xl font-medium leading-[1.35] tracking-tight text-ink md:text-[2.1rem]">
            {words.map((word, i) => (
                <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
                    {word}
                </Word>
            ))}
        </p>
    );
}

/** The team through the years: a slow crossfade with a counter and a progress hairline. */
function Reel() {
    const [index, setIndex] = useState(0);
    const [running, setRunning] = useState(false);
    const frame = useRef(null);
    const reduced = useReducedMotion();

    useEffect(() => {
        const node = frame.current;
        if (!node) return undefined;
        const observer = new IntersectionObserver(([entry]) => setRunning(entry.isIntersecting), { threshold: 0.25 });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!running) return undefined;
        const timer = setTimeout(() => setIndex((i) => (i + 1) % images.length), SLIDE_MS);
        return () => clearTimeout(timer);
    }, [running, index]);

    return (
        <div>
            <div
                ref={frame}
                className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-panel"
            >
                <AnimatePresence initial={false}>
                    <motion.img
                        key={images[index]}
                        src={images[index]}
                        alt={`Team Automatons, photo ${index + 1} of ${images.length}`}
                        className="absolute inset-0 h-full w-full object-cover"
                        initial={{ opacity: 0, scale: reduced ? 1 : 1.06 }}
                        animate={{ opacity: 1, scale: reduced ? 1 : 1.0 }}
                        exit={{ opacity: 0 }}
                        transition={{ opacity: { duration: 1.1, ease: 'easeOut' }, scale: { duration: SLIDE_MS / 1000 + 1.2, ease: 'linear' } }}
                    />
                </AnimatePresence>
                <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/70 via-transparent to-transparent" />
                <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-xl opacity-70" />
                <div className="absolute inset-x-5 bottom-4 flex items-end justify-between font-mono text-[0.68rem] uppercase tracking-[0.2em] text-ink/80">
                    <span>Team Automatons · PCCOE</span>
                    <span>
                        <span className="text-ink">{String(index + 1).padStart(2, '0')}</span>
                        <span className="text-ink/45"> / {String(images.length).padStart(2, '0')}</span>
                    </span>
                </div>
            </div>
            <div className="mt-4 grid grid-cols-5 gap-2" role="tablist" aria-label="Choose a photo">
                {images.map((src, i) => (
                    <button
                        key={src}
                        type="button"
                        role="tab"
                        aria-selected={i === index}
                        aria-label={`Show photo ${i + 1}`}
                        onClick={() => setIndex(i)}
                        className="group relative h-6 cursor-pointer"
                    >
                        <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line-strong" />
                        {i === index && (
                            <motion.span
                                key={`bar-${index}-${running}`}
                                className="absolute left-0 top-1/2 h-px -translate-y-1/2 bg-signal-soft"
                                initial={{ width: reduced || !running ? '100%' : '0%' }}
                                animate={{ width: '100%' }}
                                transition={{ duration: reduced || !running ? 0 : SLIDE_MS / 1000, ease: 'linear' }}
                            />
                        )}
                        {i < index && <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-ink/40" />}
                    </button>
                ))}
            </div>
        </div>
    );
}

export function WhatWeDo() {
    return (
        <section id="about" className="relative border-t border-line bg-void py-24 md:py-36">
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                <SectionHeading index="01" eyebrow="About the team" title="What We Do" />

                <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-12 lg:gap-16">
                    <div className="lg:col-span-7">
                        <Statement />
                    </div>
                    <div className="lg:col-span-5">
                        <Reveal>
                            <Reel />
                        </Reveal>
                    </div>
                </div>

                <ul className="mt-20 grid border-t border-line md:grid-cols-3">
                    {tracks.map((track, i) => (
                        <Reveal as="li" key={track.href} delay={i * 0.08} className="border-b border-line md:border-b-0 md:border-r md:last:border-r-0">
                            <Link
                                href={track.href}
                                className="group flex h-full items-start justify-between gap-6 py-8 transition-colors md:px-8 md:first:pl-0"
                            >
                                <span>
                                    <span className="font-mono text-xs text-signal-soft">{track.index}</span>
                                    <span className="mt-4 block text-xl font-medium tracking-tight text-ink">{track.label}</span>
                                    <span className="mt-1 block text-sm text-mute">{track.meta}</span>
                                </span>
                                <ArrowUpRight className="mt-8 size-5 shrink-0 text-dim transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal-soft" />
                            </Link>
                        </Reveal>
                    ))}
                </ul>
            </div>
        </section>
    );
}

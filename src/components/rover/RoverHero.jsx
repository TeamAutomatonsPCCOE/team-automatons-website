'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ArrowDown } from 'lucide-react';
import { Navbar } from '@/components/ui/navbar';

const RoverCanvas = dynamic(() => import('./RoverCanvas'), { ssr: false });

/**
 * The home page's opening: Kartikeya 2.0, the team's IRC rover, on a
 * turntable. It scans in from a hologram as it loads; scrolling through the
 * hero swings the camera round and scans it back to a blueprint.
 */
export function RoverHero() {
    const section = useRef(null);
    const progress = useRef(0);
    const reduced = useReducedMotion() ?? false;
    const [active, setActive] = useState(true);
    const [loading, setLoading] = useState({ value: 0, done: false });

    const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
    const headlineOpacity = useTransform(scrollYProgress, [0, 0.28], [1, 0]);
    const headlineY = useTransform(scrollYProgress, [0, 0.28], [0, -80]);
    const captionOpacity = useTransform(scrollYProgress, [0.4, 0.62, 0.92, 1], [0, 1, 1, 0.6]);
    const captionY = useTransform(scrollYProgress, [0.4, 0.62], [40, 0]);
    const cueOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0]);

    useEffect(() => scrollYProgress.on('change', (value) => (progress.current = value)), [scrollYProgress]);

    // Only render while the hero is on screen.
    useEffect(() => {
        const el = section.current;
        if (!el) return undefined;
        const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: '120px' });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const onProgress = useCallback((value, busy) => {
        setLoading({ value: Math.round(value), done: !busy && value >= 100 });
    }, []);

    return (
        <section ref={section} className="relative h-[230vh] bg-void" aria-label="Team Automatons">
            <Navbar />
            <div className="sticky top-0 h-svh overflow-hidden">
                <div className="absolute inset-0">
                    <RoverCanvas progress={progress} active={active} reducedMotion={reduced} onProgress={onProgress} />
                </div>
                {/* Legibility: a wash behind the headline on the left, and the floor fading into the page below. */}
                <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(5_6_10/0.7),transparent_45%)] lg:bg-[linear-gradient(to_right,rgb(5_6_10/0.78),rgb(5_6_10/0.2)_48%,transparent_70%)]" />
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-void to-transparent" />

                <motion.div
                    style={reduced ? undefined : { opacity: headlineOpacity, y: headlineY }}
                    className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-start px-6 pt-28 md:px-10 lg:justify-center lg:pt-0"
                >
                    <motion.p
                        className="eyebrow flex items-center gap-3"
                        initial={reduced ? false : { opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-signal animate-signal" />
                        Robotics R&amp;D · PCCOE, Pune
                    </motion.p>
                    <h1 className="display mt-6 text-[clamp(3.2rem,8.6vw,8.5rem)] text-ink">
                        {['Team', 'Automatons'].map((word, index) => (
                            <span key={word} className="block overflow-hidden pb-[0.06em]">
                                <motion.span
                                    className={`block ${index === 1 ? 'bg-gradient-to-r from-ink via-signal-soft to-signal bg-clip-text text-transparent' : ''}`}
                                    initial={reduced ? false : { y: '105%' }}
                                    animate={{ y: '0%' }}
                                    transition={{ delay: 0.3 + index * 0.12, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                                >
                                    {word}
                                </motion.span>
                            </span>
                        ))}
                    </h1>
                    <motion.p
                        className="mt-6 max-w-md text-lg leading-relaxed text-mute md:text-xl"
                        initial={reduced ? false : { opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.65, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                    >
                        Rising to the challenge raised by dreams.
                    </motion.p>
                    <motion.div
                        className="mt-9 flex flex-wrap gap-3"
                        initial={reduced ? false : { opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <Link href="/robocon" className="btn btn-primary">
                            Robocon <ArrowRight className="h-4 w-4" />
                        </Link>
                        <Link href="/irc" className="btn btn-ghost">
                            IRC <ArrowRight className="h-4 w-4" />
                        </Link>
                    </motion.div>
                </motion.div>

                {/* Second beat: the rover introduces itself as the camera moves in. */}
                <motion.div
                    style={reduced ? { opacity: 0 } : { opacity: captionOpacity, y: captionY }}
                    className="pointer-events-none absolute inset-x-0 bottom-16 z-10 mx-auto max-w-7xl px-6 md:bottom-20 md:px-10"
                >
                    <p className="eyebrow text-signal-soft">IRC rover</p>
                    <p className="display mt-3 text-5xl text-ink md:text-7xl">Kartikeya 2.0</p>
                    <p className="mt-4 max-w-md text-mute">Engineered for extreme terrain and autonomous exploration.</p>
                </motion.div>

                {/* Status line and scroll cue. */}
                <motion.div
                    style={reduced ? undefined : { opacity: cueOpacity }}
                    className="absolute inset-x-0 bottom-6 z-10 mx-auto flex max-w-7xl items-end justify-between px-6 md:px-10"
                >
                    <span className="eyebrow flex items-center gap-2">
                        <ArrowDown className="h-3.5 w-3.5 animate-bounce" /> Scroll
                    </span>
                    <span className="eyebrow text-right" aria-live="polite">
                        {loading.done ? 'Kartikeya 2.0 · IRC rover' : `Loading Kartikeya 2.0 · ${loading.value}%`}
                    </span>
                </motion.div>
            </div>
        </section>
    );
}

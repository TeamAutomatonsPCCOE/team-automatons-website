'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Play } from 'lucide-react';
import { getCloudinaryUrl } from '@/lib/cloudinary';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Reveal } from '@/components/site/Reveal';

const IMAGES = [
    "/irc/IRC 25 Day1 [DoPy] 18.jpg",
    "/irc/IRC 25 Day1 [DoPy] 21.jpg",
    "/irc/IRC 25 Day1 [DoPy] 37.jpg",
    "/irc/IRC 25 Day1 [DoPy] 39.jpg",
    "/irc/IRC 25 Day1 [DoPy] 84.jpg",
    "/irc/IRC 25 Day2 [DoPy] 4.jpg",
    "/irc/image.png"
];

const AFTER_MOVIE = 'https://youtu.be/7J0k4ZvheAQ?si=NBAhqw9iMOgBI1e7';
const SLIDE_MS = 4000;
const pad = (n) => String(n).padStart(2, '0');

/**
 * IRC 2025 in photos: a slow crossfade that runs only while it is on screen
 * and not under the cursor, with a counter and a hairline per photo.
 * Portrait and landscape shots both sit whole in the frame, over a soft blur
 * of themselves.
 */
function Slideshow() {
    const frame = useRef(null);
    const reduced = useReducedMotion();
    const [index, setIndex] = useState(0);
    const [visible, setVisible] = useState(false);
    const [hovered, setHovered] = useState(false);
    const running = visible && !hovered && !reduced;

    useEffect(() => {
        const node = frame.current;
        if (!node) return undefined;
        const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.25 });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!running) return undefined;
        const timer = setTimeout(() => setIndex((i) => (i + 1) % IMAGES.length), SLIDE_MS);
        return () => clearTimeout(timer);
    }, [running, index]);

    return (
        <div onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
            <div ref={frame} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-panel">
                <div className="absolute inset-0 transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]">
                    {IMAGES.map((imgSrc, i) => (
                        <div
                            key={imgSrc}
                            aria-hidden={i !== index}
                            className={`absolute inset-0 transition-opacity duration-1000 ease-out ${i === index ? 'opacity-100' : 'opacity-0'}`}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={getCloudinaryUrl(imgSrc)} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl" />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={getCloudinaryUrl(imgSrc)} alt={`Our Experience ${i + 1}`} className="relative h-full w-full object-contain" />
                        </div>
                    ))}
                </div>
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-void/80 to-transparent" />
                <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-70" />
                <div className="absolute inset-x-5 bottom-4 flex items-end justify-between font-mono text-[0.68rem] uppercase tracking-[0.2em] text-ink/80">
                    <span>IRC 2025 · Team Automatons</span>
                    <span aria-live="polite">
                        <span className="text-ink">{pad(index + 1)}</span>
                        <span className="text-ink/45"> / {pad(IMAGES.length)}</span>
                    </span>
                </div>
            </div>

            <div className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${IMAGES.length}, minmax(0, 1fr))` }} role="group" aria-label="Choose a photo">
                {IMAGES.map((imgSrc, i) => (
                    <button
                        key={imgSrc}
                        type="button"
                        aria-label={`Show photo ${i + 1}`}
                        aria-pressed={i === index}
                        onClick={() => setIndex(i)}
                        className="relative h-6 cursor-pointer"
                    >
                        <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line-strong" />
                        {i < index && <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-ink/40" />}
                        {i === index && (
                            <motion.span
                                key={`bar-${index}-${running}`}
                                className="absolute left-0 top-1/2 h-px -translate-y-1/2 bg-signal-soft"
                                initial={{ width: running ? '0%' : '100%' }}
                                animate={{ width: '100%' }}
                                transition={{ duration: running ? SLIDE_MS / 1000 : 0, ease: 'linear' }}
                            />
                        )}
                    </button>
                ))}
            </div>
        </div>
    );
}

/** The team's first IRC, in photos and in its own words. */
export function OurExperienceSection() {
    return (
        <section id="experience" className="relative border-t border-line bg-void py-24 md:py-32">
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                <SectionHeading index="03" eyebrow="IRC 2025" title="Our experience" />

                <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-12 lg:gap-16">
                    <Reveal className="lg:col-span-7">
                        <div className="lg:sticky lg:top-28">
                            <Slideshow />
                        </div>
                    </Reveal>

                    <div className="space-y-7 lg:col-span-5">
                        <Reveal>
                            <p className="text-xl leading-relaxed text-ink">
                                Team Automatons boldly entered the International Rover Challenge (IRC) 2025, ready to test our rover on tough terrain that resembled Martian conditions, with sandy dunes and rocky craters. We faced teams from around the world in this prestigious space robotics competition, where participants worked to build advanced machines capable of planetary tasks such as sample handling and obstacle navigation.
                            </p>
                        </Reveal>
                        <Reveal delay={0.06}>
                            <p className="text-lg leading-relaxed text-mute">
                                Our rover was engineered for durability and precision, featuring robust grippers, wheels capable of traversing sharp rocks, and intelligent onboard computing systems that enabled safe path planning and hazard avoidance.
                            </p>
                        </Reveal>
                        <Reveal delay={0.08}>
                            <p className="text-lg leading-relaxed text-mute">
                                Countless hours were spent in the lab refining sensors, tuning control systems for smooth motion, and integrating vision systems with mechanical components to achieve reliable autonomous operation.
                                Challenges were frequent—components failed, code malfunctioned, and systems required repeated calibration—but each setback strengthened our teamwork.
                            </p>
                        </Reveal>
                        <Reveal delay={0.1}>
                            <p className="text-lg leading-relaxed text-mute">
                                By collaborating across mechanical, electronics, and software domains, we learned the importance of resilience, coordination, and problem-solving under pressure. These experiences not only improved our technical capabilities but also reinforced our unity as a team.
                                With valuable insights gained in autonomous navigation and real-world testing, we now look ahead to IRC 2026 with renewed confidence. Equipped with experience and determination, Team Automatons is committed to returning with a more capable rover and a stronger competitive edge, aiming for the top position.
                            </p>
                        </Reveal>
                        <Reveal delay={0.12}>
                            <div className="flex flex-wrap items-center gap-4 border-t border-line pt-7">
                                <span className="eyebrow">Watch our journey here:</span>
                                <a href={AFTER_MOVIE} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                                    <Play className="h-4 w-4 text-mars-soft" /> IRC 2025 after movie
                                </a>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </div>
        </section>
    );
}

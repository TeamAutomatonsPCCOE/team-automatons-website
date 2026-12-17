'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Reveal } from '@/components/site/Reveal';

export const exhibitions = [
    {
        id: "Exhibition - 01",
        title: "Empowering Innovation at MSME Vendor Development Expo",
        subtitle: "Empowering Innovation at MSME Vendor Development Expo",
        description: "Proud to participate as an exhibitor in the MSME & IIF Vendor Development Programme cum Exhibition held at PCCOE Pune, a vibrant platform fostering industry–academia collaboration. The two-day event featured insightful sessions by DRDO experts, highlighting innovation, indigenous manufacturing, and opportunities for MSMEs and student innovators. As Team Automatons, we showcased our in-house developed solutions and gained valuable feedback from industry professionals. Grateful to our mentors and PCCOE for the opportunity to learn, connect, and grow at this prestigious expo.",
        images: ["/events/image.png", "/events/image copy.png", "/events/image copy 2.png", "/events/image copy 3.png"] // Placeholder slideshow
    },
    {
        id: "Exhibition - 02",
        title: "ROSCon India 2025: Exploring the Future of Robotics with ROS",
        subtitle: "ROSCon India 2025: Exploring the Future of Robotics with ROS",
        description: "Attending ROSCon India 2025 was an inspiring two-day journey into the evolving ROS and ROS 2 ecosystem, filled with deep technical insights and real-world applications. The conference brought together researchers, startups, industry leaders, and students, fostering meaningful discussions on robotics architecture, perception, scalability, and emerging middleware technologies. Live robot demonstrations and startup-focused sessions offered valuable exposure to innovation and investment perspectives in deep-tech robotics. Grateful for the learnings, connections, and inspiration to apply these insights in future robotics projects.",
        images: ["/events/image copy 4.png", "/events/image copy 5.png", "/events/image copy 6.png", "/events/image copy 7.png", "/events/image copy 8.png"]
    },
    {
        id: "Exhibition - 03",
        title: "Tech Summit",
        subtitle: "Collegiate Clubs Exhibition: Exploring Opportunities Beyond the Classroom",
        description: "An exhibition was organized by the collegiate clubs to introduce first-year students to the diverse technical, cultural, and professional clubs on campus. The event provided an excellent platform for FY students to explore club activities, ongoing projects, and opportunities for skill development. Interactive stalls and engaging demonstrations helped students gain clarity about their interests and avenues for involvement. Overall, the exhibition played a key role in encouraging participation, collaboration, and holistic growth from the very beginning of college life.",
        images: ["/events/image copy 9.png", "/events/image copy 10.png", "/events/image copy 11.png", "/events/image copy 12.png"]
    },
    {
        id: "Exhibition - 04",
        title: "MSME Defence Exhibition 2024: Showcasing Innovation & Indigenous Capability",
        subtitle: "MSME Defence Exhibition 2024: Showcasing Innovation & Indigenous Capability",
        description: "The MSME Defence Exhibition 2024 served as a dynamic platform highlighting innovation, indigenous manufacturing, and advanced technologies in the defence sector. The exhibition brought together MSMEs, industry experts, policymakers, and innovators to explore collaboration and vendor development opportunities. It offered valuable insights into defence requirements, emerging technologies, and the growing role of MSMEs in strengthening India’s self-reliant defence ecosystem.",
        images: ["/events/image copy 13.png", "/events/image copy 14.png"]
    },
    {
        id: "Exhibition - 05",
        title: "MSME Defence Exhibition 2024: Showcasing Innovation & Indigenous Capability",
        subtitle: "National Science Day: College-Level Science & Innovation Exhibition",
        description: "The National Science Day College Exhibition celebrated scientific curiosity, innovation, and research-driven thinking among students. The event provided a platform to showcase creative projects, experiments, and technological solutions across diverse domains of science and engineering. It encouraged knowledge sharing, interdisciplinary learning, and inspired students to explore the impact of science on society and national development.",
        images: ["/events/image copy 15.png"]
    }

];

const pad = (n) => String(n).padStart(2, '0');

/**
 * A cross-fading set of photos. Each photo is shown whole (portrait and
 * landscape shots are mixed) over a blurred copy of itself. It advances on
 * its own only while on screen, pauses under the pointer or keyboard focus,
 * and stays put for reduced motion; the bars below pick a photo directly.
 */
function Slideshow({ images, label }) {
    const ref = useRef(null);
    const inView = useInView(ref, { amount: 0.35 });
    const reduced = useReducedMotion();
    const [current, setCurrent] = useState(0);
    const [paused, setPaused] = useState(false);
    const count = images.length;

    useEffect(() => {
        if (!inView || paused || reduced || count < 2) return;
        const timer = setInterval(() => {
            setCurrent((prev) => (prev + 1) % count);
        }, 3500);
        return () => clearInterval(timer);
    }, [inView, paused, reduced, count]);

    return (
        <div
            ref={ref}
            className="group"
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-panel">
                {images.map((src, idx) => (
                    <div
                        key={src}
                        aria-hidden={idx !== current}
                        className={`absolute inset-0 transition-opacity duration-1000 ease-out-expo ${idx === current ? 'opacity-100' : 'opacity-0'}`}
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={src}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={src}
                            alt={`${label}, photo ${idx + 1} of ${count}`}
                            loading="lazy"
                            decoding="async"
                            className="relative h-full w-full object-contain transition-transform duration-1000 ease-out-expo group-hover:scale-[1.02]"
                        />
                    </div>
                ))}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-void/60 to-transparent" />
                <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-70" />
                <span className="absolute bottom-4 left-5 font-mono text-[0.6875rem] uppercase tracking-[0.22em] text-ink/80 tabular-nums">
                    {pad(current + 1)} <span className="text-dim">/</span> {pad(count)}
                </span>
            </div>

            {count > 1 && (
                <div className="mt-3 flex items-center gap-1">
                    {images.map((src, idx) => (
                        <button
                            key={src}
                            type="button"
                            onClick={() => setCurrent(idx)}
                            aria-label={`Show photo ${idx + 1} of ${count}`}
                            aria-pressed={idx === current}
                            className="group/dot flex h-6 items-center px-1"
                        >
                            <span
                                className={`block h-px transition-all duration-500 ease-out-expo ${idx === current ? 'w-10 bg-signal-soft' : 'w-5 bg-line-strong group-hover/dot:bg-mute'}`}
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

/** One exhibition: the slideshow beside its number, heading and write-up. */
function ExhibitionRow({ item, isAlternate }) {
    return (
        <article className="grid items-center gap-10 border-t border-line pt-12 md:pt-16 lg:grid-cols-12 lg:gap-16">
            <Reveal className={`lg:col-span-7 ${isAlternate ? 'lg:order-2' : ''}`}>
                <Slideshow images={item.images} label={item.subtitle} />
            </Reveal>

            <div className="lg:col-span-5">
                <Reveal>
                    <p className="eyebrow flex items-center gap-3">
                        <span aria-hidden className="h-px w-8 bg-signal-soft/60" />
                        <span className="text-signal-soft">{item.id}</span>
                    </p>
                </Reveal>
                <Reveal delay={0.06}>
                    <h3 className="mt-5 text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-balance text-ink md:text-4xl">
                        {item.subtitle}
                    </h3>
                </Reveal>
                <Reveal delay={0.12}>
                    <p className="mt-6 leading-relaxed text-mute md:text-[1.05rem]">{item.description}</p>
                </Reveal>
                <Reveal delay={0.18}>
                    <p className="mt-8 font-mono text-[0.6875rem] uppercase tracking-[0.18em] text-dim">
                        <span className="text-mute">{pad(item.images.length)}</span> {item.images.length === 1 ? 'photo' : 'photos'}
                    </p>
                </Reveal>
            </div>
        </article>
    );
}

export function ExhibitionSection({ index = '01' }) {
    return (
        <section id="exhibitions" className="scroll-mt-20 py-24 md:py-32">
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                <SectionHeading
                    index={index}
                    eyebrow={`${pad(exhibitions.length)} events`}
                    title="Exhibitions"
                />
                <div className="mt-14 space-y-16 md:mt-20 md:space-y-24">
                    {exhibitions.map((item, idx) => (
                        <ExhibitionRow key={item.id} item={item} isAlternate={idx % 2 !== 0} />
                    ))}
                </div>
            </div>
        </section>
    );
}

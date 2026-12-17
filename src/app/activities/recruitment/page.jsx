'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/ui/footer-section';
import { PageHero } from '@/components/site/PageHero';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Panel } from '@/components/site/Panel';
import { Reveal } from '@/components/site/Reveal';

const steps = [
    {
        title: "Round 1",
        subtitle: "Aptitude Test",
        description: "Aptitude Test consists of logical reasoning and the basic technical ability based on 10th and 12th knowledge.",
        color: "#d780ff"
    },
    {
        title: "Round 2",
        subtitle: "Technical + HR Interview",
        description: "The interview consists of knowing the ability of student and his/her interest in Robotics. In this interview the behaviour and the thinking process of a student is also determined.",
        color: "#5227FF"
    },
    {
        title: "Final Step",
        subtitle: "Confirmation of Selection",
        description: "Confirmation after the two rounds of recruitment process will be shared to your personal contact number.",
        color: "#4ade80" // Greenish for success
    }
];

const EASE = [0.16, 1, 0.3, 1];

const pad = (n) => String(n).padStart(2, '0');

export default function RecruitmentPage() {
    const reduced = useReducedMotion();

    // The track draws its rail first, then lights each step in turn.
    const track = {
        hidden: {},
        visible: { transition: reduced ? {} : { staggerChildren: 0.32, delayChildren: 0.15 } },
    };
    const railX = {
        hidden: { scaleX: reduced ? 1 : 0 },
        visible: { scaleX: 1, transition: { duration: reduced ? 0 : 1.5, ease: EASE } },
    };
    const railY = {
        hidden: { scaleY: reduced ? 1 : 0 },
        visible: { scaleY: 1, transition: { duration: reduced ? 0 : 1.5, ease: EASE } },
    };
    const step = {
        hidden: reduced ? { opacity: 1 } : { opacity: 0, y: 24, filter: 'blur(6px)' },
        visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: reduced ? 0 : 0.9, ease: EASE } },
    };

    return (
        <main className="min-h-screen overflow-x-clip bg-void text-ink">
            <Navbar />

            <PageHero
                eyebrow="Recruitment"
                title={
                    <>
                        Joining <span className="text-signal-soft">the Team</span>
                    </>
                }
                intro="Our team constantly needs adequate members to keep the research and development work going at a constant pace. Joining the team helps individuals become a better person with time, gain practical knowledge, explore the newest technology, and enjoy this journey as we make robots for a better tomorrow."
                scene="field"
                colors={{ background: '#05060a', primary: '#c4b5fd', secondary: '#8b5cf6' }}
                focus={[0.72, 0.6]}
            >
                <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
                    <a href="#process" className="btn btn-primary">
                        See the process
                        <span aria-hidden>↓</span>
                    </a>
                    <p className="font-mono text-[0.75rem] uppercase tracking-[0.18em] text-mute">
                        <span className="text-ink">{pad(steps.length)}</span> steps to selection
                    </p>
                </div>
            </PageHero>

            {/* 01: the recruitment process. */}
            <section id="process" className="scroll-mt-20 py-24 md:py-32">
                <div className="mx-auto max-w-7xl px-6 md:px-10">
                    <SectionHeading index="01" eyebrow={`${pad(steps.length)} steps`} title="Recruitment Process" />

                    <motion.ol
                        variants={track}
                        initial="hidden"
                        whileInView="visible"
                        viewport={{ once: true, amount: 0.3 }}
                        className="relative mt-14 grid gap-8 md:mt-20 md:grid-cols-3 md:gap-6 lg:gap-8"
                    >
                        {/* Rail: across the nodes on desktop, down the left on mobile. */}
                        <span aria-hidden className="absolute inset-x-0 top-[1.375rem] hidden h-px bg-line md:block" />
                        <motion.span
                            aria-hidden
                            variants={railX}
                            className="absolute inset-x-0 top-[1.375rem] hidden h-px origin-left bg-gradient-to-r from-signal-soft via-signal/70 to-signal-soft/10 md:block"
                        />
                        <span aria-hidden className="absolute bottom-6 left-[1.375rem] top-6 w-px bg-line md:hidden" />
                        <motion.span
                            aria-hidden
                            variants={railY}
                            className="absolute bottom-6 left-[1.375rem] top-6 w-px origin-top bg-gradient-to-b from-signal-soft via-signal/70 to-signal-soft/10 md:hidden"
                        />

                        {steps.map((item, idx) => (
                            <motion.li key={item.title} variants={step} className="relative flex flex-col pl-16 md:pl-0">
                                <span
                                    aria-hidden
                                    className="absolute left-0 top-0 z-10 grid h-11 w-11 place-items-center rounded-full border border-signal-soft/40 bg-void font-mono text-[0.75rem] tracking-[0.12em] text-signal-soft md:relative"
                                >
                                    {pad(idx + 1)}
                                </span>
                                <Panel className="flex-1 p-7 md:mt-8 md:p-8">
                                    <p className="eyebrow flex items-center gap-3">
                                        <span className="sr-only">Step {idx + 1}: </span>
                                        {item.title}
                                    </p>
                                    <h3 className="mt-4 text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[1.75rem]">
                                        {item.subtitle}
                                    </h3>
                                    <p className="mt-4 leading-relaxed text-mute">{item.description}</p>
                                </Panel>
                            </motion.li>
                        ))}
                    </motion.ol>
                </div>
            </section>

            {/* Closing: where to ask. */}
            <section className="border-t border-line py-24 md:py-32">
                <div className="mx-auto max-w-7xl px-6 md:px-10">
                    <Reveal>
                        <Panel className="p-8 md:p-14">
                            <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
                                <div className="max-w-2xl">
                                    <p className="eyebrow flex items-center gap-3">
                                        <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-signal animate-signal" />
                                        Questions
                                    </p>
                                    <h2 className="display mt-5 text-4xl text-ink md:text-5xl">
                                        Want to know more about <span className="text-signal-soft">joining?</span>
                                    </h2>
                                </div>
                                <Link href="/contact" className="btn btn-primary shrink-0 self-start md:self-auto">
                                    Get in touch
                                    <ArrowRight aria-hidden className="size-4" />
                                </Link>
                            </div>
                        </Panel>
                    </Reveal>
                </div>
            </section>

            <Footer />
        </main>
    );
}

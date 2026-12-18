"use client";

import { useRef } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/ui/footer-section';
import { PageHero } from '@/components/site/PageHero';
import { MustikaSanctuary } from '@/components/heroes';
import { TowerSection } from '@/components/blocks/TowerSection';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Panel } from '@/components/site/Panel';
import { Reveal } from '@/components/site/Reveal';

const stages = [
    {
        title: "Stage 1: Solution ideas submission",
        description: "All teams are required to submit detailed technical documentation which includes the robot's designs and the justifications behind those design choices. The documentation is evaluated out of 100 points.",
        when: "Concept note due 31 Jan 2027 · shortlist 15 Feb",
    },
    {
        title: "Stage 2: Proof of Concept submission",
        description: "Teams are evaluated based on videos showcasing robots performing the competition tasks according to the rulebook guidelines.",
        when: "Video due 15 May 2027 · shortlist 31 May",
    },
    {
        title: "Stage 3: Finals",
        description: "Based on the Stage 1 and Stage 2 scores, top 50 teams are selected for the final one-on-one competition at the national host college.",
        when: "Final event 1–4 July 2027",
    },
];

/** The contest at a glance, as the story below tells it. */
const facts = [
    { label: 'Founded', value: '2002' },
    { label: 'Region', value: 'Asia–Oceania' },
    { label: 'Robots', value: 'Autonomous + manual' },
];

/** ABU Robocon 2027, from its rulebook (V1.1). */
const robots = [
    { name: 'TR', role: 'Transporter Robot', control: 'Manual or automatic' },
    { name: 'BR', role: 'Builder Robot', control: 'Fully automatic' },
];
const numbers = [
    { label: 'Match', value: '3 minutes' },
    { label: 'Mustika', value: '250 points' },
    { label: 'Field', value: '11 × 11 m' },
    { label: 'Both robots', value: '60 kg at most' },
];
const THEME_PAGE = 'https://aburobocon2027.id/theme';
const pad = (n) => String(n).padStart(2, '0');
/** "Stage 1: Finals" → ["Stage 1", "Finals"]. */
const splitStage = (title) => {
    const at = title.indexOf(': ');
    return at === -1 ? ['', title] : [title.slice(0, at), title.slice(at + 2)];
};

/** A photo in a hairline frame with registration marks, easing in a touch on hover. */
function Photo({ src, alt, caption, meta, className = '' }) {
    return (
        <figure>
            <div className={`group relative overflow-hidden rounded-xl border border-line bg-panel ${className}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={src}
                    alt={alt}
                    className="h-full w-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                />
                <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-70" />
            </div>
            {(caption || meta) && (
                <figcaption className="mt-4 flex items-center justify-between gap-4 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-dim">
                    <span>{caption}</span>
                    <span>{meta}</span>
                </figcaption>
            )}
        </figure>
    );
}

/** The reading line: a stage lights, and the rail below it fills, as it crosses this height. */
const READING_LINE = 0.62;

/**
 * One stage on the track: a numbered node that lights as it reaches the
 * reading line, its card, and the length of rail down to the next node,
 * which fills as the reader scrolls along it.
 */
function Stage({ stage, index, last }) {
    const [label, name] = splitStage(stage.title);
    const segment = useRef(null);
    const reduced = useReducedMotion();
    // The last stage has no rail below it, so nothing to track.
    const { scrollYProgress } = useScroll(last ? {} : { target: segment, offset: [`start ${READING_LINE}`, `end ${READING_LINE}`] });
    const fill = useSpring(scrollYProgress, { stiffness: 160, damping: 32, mass: 0.4 });

    return (
        <li className="relative pb-10 pl-16 last:pb-0 md:pb-14 md:pl-24">
            {!last && (
                <>
                    <span ref={segment} aria-hidden className="absolute -bottom-7 left-[19.5px] top-[4.25rem] w-px bg-line-strong md:-bottom-9 md:top-[4.75rem]" />
                    <motion.span
                        aria-hidden
                        style={reduced ? undefined : { scaleY: fill }}
                        className="absolute -bottom-7 left-[19.5px] top-[4.25rem] w-px origin-top bg-gradient-to-b from-signal-soft to-signal md:-bottom-9 md:top-[4.75rem]"
                    />
                </>
            )}
            <motion.span
                aria-hidden
                className="absolute left-0 top-7 grid h-10 w-10 place-items-center rounded-full border bg-void font-mono text-xs md:top-9"
                initial={{ borderColor: 'rgb(255 255 255 / 0.16)', color: '#626578', boxShadow: '0 0 0 0px rgb(139 92 246 / 0)' }}
                whileInView={{ borderColor: 'rgb(196 181 253 / 0.8)', color: '#c4b5fd', boxShadow: '0 0 0 6px rgb(139 92 246 / 0.12)' }}
                viewport={{ once: true, margin: `0px 0px -${Math.round((1 - READING_LINE) * 100)}% 0px` }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
                {pad(index + 1)}
            </motion.span>
            <Reveal delay={0.06}>
                <Panel className="p-7 md:p-9">
                    <p className="eyebrow text-signal-soft">{label}</p>
                    <h3 className="mt-4 text-2xl font-semibold tracking-tight text-ink md:text-3xl">{name}</h3>
                    <p className="mt-4 max-w-2xl leading-relaxed text-mute">{stage.description}</p>
                    {stage.when && <p className="mt-6 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-signal-soft/80">{stage.when}</p>}
                </Panel>
            </Reveal>
        </li>
    );
}

/** The three stages as a numbered vertical track that lights up as the reader moves down it. */
function RoadToVictory() {
    return (
        <ol className="relative">
            {stages.map((stage, index) => (
                <Stage key={stage.title} stage={stage} index={index} last={index === stages.length - 1} />
            ))}
        </ol>
    );
}

export default function RoboconPage() {
    return (
        <main className="min-h-screen bg-void text-ink">
            <Navbar />

            <PageHero
                eyebrow="Asia-Pacific Broadcasting Union Robot Contest"
                title={
                    <>
                        ABU <span className="text-signal-soft">Robocon</span>
                    </>
                }
                intro="The Ultimate Playground for Engineering Excellence"
                backdrop={<MustikaSanctuary />}
            >
                <div className="mt-10 flex flex-wrap gap-3">
                    <a href="#road" className="btn btn-primary">
                        Road to Victory <ArrowDown className="h-4 w-4" />
                    </a>
                    <a href="#theme" className="btn btn-ghost">
                        Theme 2027
                    </a>
                </div>
            </PageHero>

            {/* 01 · What is Robocon? */}
            <section id="about" className="relative scroll-mt-20 py-24 md:py-32">
                <div className="mx-auto grid max-w-7xl gap-14 px-6 md:px-10 lg:grid-cols-12 lg:items-center lg:gap-20">
                    <div className="lg:col-span-6">
                        <SectionHeading index="01" eyebrow="The contest" title="What is Robocon?" />
                        <Reveal delay={0.1}>
                            <p className="mt-10 text-lg leading-relaxed text-ink/90">
                                ABU Robocon (Asia-Pacific Broadcasting Union Robot Contest) is an Asian-Oceanian college robot competition. Founded in 2002, it acts as a platform for engineering students to demonstrate their technical skills, innovation, and teamwork.
                            </p>
                        </Reveal>
                        <Reveal delay={0.16}>
                            <p className="mt-6 text-lg leading-relaxed text-mute">
                                Each year, a unique theme is announced, presenting a complex challenge that requires teams to build autonomous and manual robots to complete specific tasks within a time limit.
                            </p>
                        </Reveal>
                        <Reveal delay={0.22}>
                            <dl className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
                                {facts.map((fact) => (
                                    <div key={fact.label} className="bg-void p-5 md:p-6">
                                        <dt className="eyebrow">{fact.label}</dt>
                                        <dd className="mt-3 font-medium tracking-tight text-ink">{fact.value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </Reveal>
                    </div>
                    <Reveal delay={0.1} className="lg:col-span-6">
                        <Photo src="/achievements/mr2_2019.jpg" alt="Robocon Arena" caption="Robocon Arena" meta="ABU Robocon" className="aspect-[4/3]" />
                    </Reveal>
                </div>
            </section>

            {/* 02 · Road to Victory */}
            <section id="road" className="relative scroll-mt-20 border-t border-line py-24 md:py-32">
                <div className="mx-auto grid max-w-7xl gap-14 px-6 md:px-10 lg:grid-cols-12 lg:gap-20">
                    <div className="lg:col-span-5">
                        <div className="lg:sticky lg:top-32">
                            <SectionHeading index="02" eyebrow="The format" title="Road to Victory" />
                            <Reveal delay={0.1}>
                                <p className="mt-8 max-w-md leading-relaxed text-mute">
                                    DD Robocon India 2027, run by IIT Delhi with Prasar Bharati and STPI, is the national qualifier: its winner represents India at ABU Robocon 2027 in Solo, Indonesia.
                                </p>
                            </Reveal>
                            <Reveal delay={0.16}>
                                <ol className="mt-10 hidden space-y-3 font-mono text-[0.72rem] uppercase tracking-[0.18em] text-dim lg:block">
                                    {stages.map((stage, index) => (
                                        <li key={stage.title} className="flex items-center gap-4">
                                            <span className="text-signal-soft">{pad(index + 1)}</span>
                                            <span aria-hidden className="h-px w-6 bg-line-strong" />
                                            <span>{splitStage(stage.title)[1]}</span>
                                        </li>
                                    ))}
                                </ol>
                            </Reveal>
                        </div>
                    </div>
                    <div className="lg:col-span-7">
                        <RoadToVictory />
                    </div>
                </div>
            </section>

            {/* 03 · Theme 2027 */}
            <section id="theme" className="relative isolate scroll-mt-20 overflow-hidden border-t border-line py-24 md:py-32">
                <div
                    aria-hidden
                    className="grid-lines absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_28%_45%,black,transparent_65%)]"
                />
                <div className="mx-auto grid max-w-7xl gap-14 px-6 md:px-10 lg:grid-cols-12 lg:items-center lg:gap-20">
                    <Reveal className="lg:col-span-6">
                        <figure>
                            <div className="relative overflow-hidden rounded-xl border border-line bg-panel p-5 md:p-8">
                                <TowerSection />
                                <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-70" />
                            </div>
                            <figcaption className="mt-4 flex items-center justify-between gap-4 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-dim">
                                <span>Section through the field · mm</span>
                                <span>Rulebook V1.1</span>
                            </figcaption>
                        </figure>
                    </Reveal>

                    <div className="lg:col-span-6">
                        <SectionHeading index="03" eyebrow="Theme 2027" title="The Pursuit of Mustika Nusantara" />
                        <Reveal delay={0.1}>
                            <p className="mt-10 text-lg leading-relaxed text-ink/90">
                                The theme for ABU Robocon 2027, hosted in Solo, Indonesia, is “The Pursuit of Mustika Nusantara”, merging Indonesian culture with robotics. Its legend tells of ancient engineers whose temple circuits formed an energy grid across the archipelago, crowned by the Mustika, a radiant artifact. Teams must rebuild that sacred architecture and bring the grid back to life.
                            </p>
                        </Reveal>
                        <Reveal delay={0.16}>
                            <p className="mt-6 text-lg leading-relaxed text-mute">
                                In a three-minute match, the Transporter Robot gathers Earth Blocks and Sky Blocks on the ground and hands them over at the Transfer Area. The fully automatic Builder Robot stacks two Earth Blocks and a Sky Block into towers on Level 1 and Level 2. Once a team has two Complete Towers standing, one of them in a shared area, it may carry the Mustika up to the Central Pillar.
                            </p>
                        </Reveal>
                        <Reveal delay={0.22}>
                            <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
                                {robots.map((robot) => (
                                    <div key={robot.name} className="bg-void p-5 md:p-6">
                                        <dt className="eyebrow text-signal-soft">{robot.name}</dt>
                                        <dd className="mt-3 font-medium tracking-tight text-ink">{robot.role}</dd>
                                        <dd className="mt-1 text-sm text-mute">{robot.control}</dd>
                                    </div>
                                ))}
                            </dl>
                        </Reveal>
                        <Reveal delay={0.26}>
                            <dl className="mt-px grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
                                {numbers.map((item) => (
                                    <div key={item.label} className="bg-void p-5">
                                        <dt className="eyebrow">{item.label}</dt>
                                        <dd className="mt-2 font-medium tracking-tight text-ink">{item.value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </Reveal>
                        <Reveal delay={0.3}>
                            <div className="mt-10 flex flex-wrap items-center gap-3">
                                <a href={THEME_PAGE} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                                    Theme &amp; rules <ArrowUpRight className="h-4 w-4" />
                                </a>
                                <span className="inline-flex items-center gap-2.5 rounded-full border border-line-strong px-4 py-2.5 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-mute">
                                    <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-signal animate-signal" />
                                    Solo, Indonesia · 29 Aug 2027
                                </span>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* Onward: the team's other competition. */}
            <section className="border-t border-line">
                <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-20">
                    <Reveal>
                        <Link href="/irc" className="group flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
                            <div>
                                <p className="eyebrow">Next</p>
                                <p className="display mt-4 text-4xl text-ink transition-colors duration-500 group-hover:text-signal-soft md:text-6xl">
                                    International Rover Challenge
                                </p>
                            </div>
                            <span className="btn btn-ghost self-start md:self-auto">
                                IRC <ArrowUpRight className="h-4 w-4 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                            </span>
                        </Link>
                    </Reveal>
                </div>
            </section>

            <Footer />
        </main>
    );
}

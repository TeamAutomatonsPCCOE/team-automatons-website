'use client';

import { ArrowUpRight } from 'lucide-react';
import { getCloudinaryUrl } from '@/lib/cloudinary';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Reveal } from '@/components/site/Reveal';
import { Panel } from '@/components/site/Panel';
import { ShaderBackdrop } from '@/components/scene/ShaderBackdrop';

const RULE_BOOK = 'https://roverchallenge.org/wp-content/uploads/2025/10/IRC-2026-Rulebook.pdf';

const MARS = { background: '#05060a', primary: '#ff6b3d', secondary: '#ffb08f' };

/** What IRC is, then the event's date and venue over a Martian horizon. */
export function IRCInfoSection() {
    return (
        <section id="about-irc" className="relative border-t border-line bg-void">
            <div className="mx-auto grid max-w-7xl gap-14 px-6 py-24 md:px-10 md:py-32 lg:grid-cols-12 lg:items-center lg:gap-20">
                {/* Image */}
                <Reveal className="lg:col-span-6">
                    <figure>
                        <div className="group relative overflow-hidden rounded-xl border border-line bg-panel">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={getCloudinaryUrl('/irc/lighthouse.jpg')}
                                alt="Lighthouse at Udupi"
                                className="h-auto w-full object-contain transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                            />
                            <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-70" />
                        </div>
                        <figcaption className="mt-4 flex items-center justify-between font-mono text-[0.68rem] uppercase tracking-[0.2em] text-dim">
                            <span>Lighthouse at Udupi</span>
                            <span>Udupi · Karnataka</span>
                        </figcaption>
                    </figure>
                </Reveal>

                {/* Copy */}
                <div className="lg:col-span-6">
                    <SectionHeading index="01" eyebrow="Welcome to IRC" title="Discover the innovator in you" />

                    <div className="mt-10 space-y-6 text-lg leading-relaxed text-mute">
                        <Reveal delay={0.1}>
                            <p>
                                <span className="font-medium text-ink">SPROS IRC</span> is a space robotics engineering competition. It challenges university students to conceptualise, design, develop and operate an{' '}
                                <span className="text-ink">astronaut-assistive next-generation space Rover</span> and perform specific missions in Mars simulated conditions.
                            </p>
                        </Reveal>
                        <Reveal delay={0.16}>
                            <p>
                                The objective of the competition is to provide students with a real-world interdisciplinary engineering experience, combining{' '}
                                <span className="text-ink">practical engineering skills</span> with soft skills, including business planning and project management.
                            </p>
                        </Reveal>
                    </div>

                    <Reveal delay={0.22}>
                        <Panel className="mt-10 p-6 md:p-7" glow={false}>
                            <div className="flex gap-4">
                                <span aria-hidden className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-mars animate-signal" />
                                <div>
                                    <p className="eyebrow text-mars-soft">New this year</p>
                                    <p className="mt-3 text-base leading-relaxed text-mute">
                                        Commencing this year, teams will get the opportunity to perform autonomous operations in{' '}
                                        <span className="font-medium text-ink">Delivery Mission</span>.
                                    </p>
                                </div>
                            </div>
                        </Panel>
                    </Reveal>
                </div>
            </div>

            {/* Mars horizon band: the event at a glance. */}
            <div className="relative isolate overflow-hidden border-t border-line">
                <ShaderBackdrop scene="ridges" colors={MARS} focus={[0.74, 0.64]} className="absolute inset-0 -z-10" />
                <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(5_6_10/0.82),rgb(5_6_10/0.35)_55%,transparent)]" />
                <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-24 bg-gradient-to-b from-void to-transparent" />
                <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-28 bg-gradient-to-t from-void to-transparent" />

                <div className="mx-auto max-w-7xl px-6 pb-40 pt-20 md:px-10 md:pb-56 md:pt-24">
                    <Reveal>
                        <p className="eyebrow flex items-center gap-3">
                            <span className="text-mars-soft">IRC 2026</span>
                            <span aria-hidden className="h-px w-8 bg-line-strong" />
                            <span>The event</span>
                        </p>
                    </Reveal>

                    <dl className="mt-10 grid max-w-3xl gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
                        <Reveal delay={0.06} className="bg-void/70 p-6 backdrop-blur-sm md:p-8">
                            <dt className="eyebrow">Date</dt>
                            <dd className="mt-4">
                                <span className="block text-2xl font-medium tracking-tight text-ink md:text-3xl">Jan 28 – Feb 2</span>
                                <span className="mt-1 block font-mono text-sm text-mute">2026</span>
                            </dd>
                        </Reveal>
                        <Reveal delay={0.12} className="bg-void/70 p-6 backdrop-blur-sm md:p-8">
                            <dt className="eyebrow">Venue</dt>
                            <dd className="mt-4">
                                <span className="block text-2xl font-medium tracking-tight text-ink md:text-3xl">Udupi, Karnataka</span>
                                <span className="mt-1 block text-sm text-mute">India</span>
                            </dd>
                        </Reveal>
                    </dl>

                    <Reveal delay={0.18}>
                        <a href={RULE_BOOK} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-10">
                            Download rule book <ArrowUpRight className="h-4 w-4" />
                        </a>
                    </Reveal>
                </div>
            </div>
        </section>
    );
}

'use client';

import dynamic from 'next/dynamic';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/ui/footer-section';
import { Reveal } from '@/components/site/Reveal';
import { IRCInfoSection } from '@/components/blocks/IRCInfoSection';
import { IRCApproachSection } from '@/components/blocks/IRCApproachSection';
import { OurExperienceSection } from '@/components/blocks/OurExperienceSection';

const RULE_BOOK = 'https://roverchallenge.org/wp-content/uploads/2025/10/IRC-2026-Rulebook.pdf';

// The 3D viewer and three.js load on the client only, after the page.
const RoverViewer = dynamic(() => import('@/components/rover/RoverViewer'), {
    ssr: false,
    loading: () => (
        <div className="relative h-full w-full bg-[radial-gradient(ellipse_at_70%_62%,rgb(255_107_61/0.1),transparent_60%)]">
            <div className="absolute inset-x-0 bottom-6 mx-auto flex max-w-7xl justify-end px-6 md:bottom-8 md:px-10">
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-mute">Loading Kartikeya 2.0</p>
            </div>
        </div>
    ),
});

export default function IRCPage() {
    return (
        <main className="min-h-screen bg-void text-ink">
            <Navbar />

            {/* Hero: Kartikeya 2.0 fills the frame and stays draggable; the copy sits over it on the left. */}
            <section className="relative isolate h-[90svh] min-h-[620px] overflow-hidden bg-void" aria-label="Kartikeya 2.0">
                <div className="absolute inset-0">
                    <RoverViewer />
                </div>

                {/* Legibility: a wash under the navbar, and behind the copy on the left. */}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-void/80 to-transparent" />
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(5_6_10/0.78),rgb(5_6_10/0.25)_48%,transparent_62%)] lg:bg-[linear-gradient(to_right,rgb(5_6_10/0.88),rgb(5_6_10/0.45)_38%,transparent_58%)]"
                />

                <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-start px-6 pt-28 md:px-10 md:pt-36 lg:justify-center lg:pt-0">
                    <div className="max-w-xl">
                        <Reveal>
                            <p className="eyebrow flex items-center gap-3">
                                <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-mars animate-signal" />
                                International Rover Challenge
                            </p>
                        </Reveal>
                        <Reveal delay={0.08}>
                            <h1 className="display mt-6 text-5xl text-ink sm:text-6xl md:text-7xl xl:text-8xl">
                                Traversing the
                                <br />
                                <span className="text-mars-soft">Red Planet.</span>
                            </h1>
                        </Reveal>
                        <Reveal delay={0.16}>
                            <p className="mt-7 max-w-md text-lg leading-relaxed text-mute md:text-xl">
                                Presenting <span className="font-medium text-ink">Kartikeya 2.0</span>. Engineered for extreme terrain and autonomous exploration.
                            </p>
                        </Reveal>
                        <Reveal delay={0.24}>
                            <div className="mt-9 flex flex-wrap gap-3">
                                <a href="#approach" className="btn btn-primary pointer-events-auto">
                                    Our approach to missions <ArrowDown className="h-4 w-4" />
                                </a>
                                <a href={RULE_BOOK} target="_blank" rel="noopener noreferrer" className="btn btn-ghost pointer-events-auto">
                                    Rule book <ArrowUpRight className="h-4 w-4" />
                                </a>
                            </div>
                        </Reveal>
                    </div>
                </div>

                <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 mx-auto hidden max-w-7xl px-6 sm:block md:bottom-8 md:px-10">
                    <p className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-dim">Kartikeya 2.0 · IRC rover</p>
                </div>
            </section>

            <IRCInfoSection />
            <IRCApproachSection />
            <OurExperienceSection />

            <Footer />
        </main>
    );
}

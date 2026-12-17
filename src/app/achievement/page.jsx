import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/ui/footer-section';
import { PageHero } from '@/components/site/PageHero';
import { Reveal } from '@/components/site/Reveal';
import PastAchievements from '@/components/blocks/PastAchievements';
import { SEASONS } from '@/data/achievements';

const HERO_COLORS = { background: '#05060a', primary: '#8b5cf6', secondary: '#e9d5ff' };
const ROBOCON_2024 = SEASONS.flatMap((season) => season.records).find((record) => record.title === 'ROBOCON 2024');

export default function AchievementPage() {
    return (
        <main className="min-h-screen bg-void text-ink">
            <Navbar />

            <PageHero
                eyebrow="Achievement"
                title={
                    <>
                        AIR 2{' '}
                        <span className="mt-3 block text-3xl font-medium tracking-[-0.03em] text-mute sm:text-4xl md:mt-5 md:text-5xl">
                            in <span className="text-signal-soft">Robocon 2024</span>
                        </span>
                    </>
                }
                scene="monolith"
                colors={HERO_COLORS}
                focus={[0.76, 0.5]}
            >
                <div className="mt-10 flex flex-wrap items-center gap-3">
                    <a href="#record" className="btn btn-primary">
                        Browse the record
                        <ArrowDown aria-hidden className="h-4 w-4" />
                    </a>
                    {ROBOCON_2024?.videoLink && (
                        <a href={ROBOCON_2024.videoLink} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                            Watch Robocon 2024
                            <ArrowUpRight aria-hidden className="h-4 w-4 opacity-60" />
                        </a>
                    )}
                </div>
            </PageHero>

            {/* The Robocon 2024 team */}
            <section aria-label="Team Automatons at Robocon 2024" className="pb-24 md:pb-32">
                <div className="mx-auto max-w-7xl px-6 md:px-10">
                    <Reveal>
                        <figure className="group relative overflow-hidden rounded-xl border border-line bg-panel">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src="/achievements/robocon-team.jpg"
                                alt="Team Automatons"
                                width={1024}
                                height={559}
                                className="block h-auto w-full transition-transform duration-1000 ease-out-expo group-hover:scale-[1.02]"
                            />
                            <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/70 via-transparent to-transparent" />
                            <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-70" />
                            <figcaption className="absolute inset-x-5 bottom-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 font-mono text-[0.6875rem] uppercase tracking-[0.22em] text-ink/80 md:inset-x-7 md:bottom-6">
                                <span>Team Automatons</span>
                                <span className="text-signal-soft">AIR 2 · Robocon 2024</span>
                            </figcaption>
                        </figure>
                    </Reveal>
                </div>
            </section>

            <PastAchievements />
            <Footer />
        </main>
    );
}

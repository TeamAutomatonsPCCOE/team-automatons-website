import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/ui/footer-section';
import { Reveal } from '@/components/site/Reveal';
import PastAchievements from '@/components/blocks/PastAchievements';
import { SEASONS } from '@/data/achievements';

const ROBOCON_2024 = SEASONS.flatMap((season) => season.records).find((record) => record.title === 'ROBOCON 2024');

export default function AchievementPage() {
    return (
        <main className="min-h-screen bg-void text-ink">
            <Navbar />

            {/* The hero is the result itself: the Robocon 2024 team that finished second in India. */}
            <section className="relative isolate overflow-hidden pb-20 pt-36 md:pb-28 md:pt-44">
                <div aria-hidden className="grid-lines absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_70%)]" />
                <div
                    aria-hidden
                    className="absolute -z-10 h-[38rem] w-[38rem] rounded-full opacity-60 blur-3xl max-lg:left-1/2 max-lg:top-1/2 max-lg:-translate-x-1/2 lg:right-[6%] lg:top-24"
                    style={{ background: 'radial-gradient(circle, rgb(139 92 246 / 0.28), transparent 65%)' }}
                />
                <div className="mx-auto grid max-w-7xl items-end gap-14 px-6 md:px-10 lg:grid-cols-12 lg:gap-12">
                    <div className="lg:col-span-5 lg:pb-6">
                        <Reveal>
                            <p className="eyebrow flex items-center gap-3">
                                <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-signal animate-signal" />
                                Achievement
                            </p>
                        </Reveal>
                        <Reveal delay={0.08}>
                            <h1 className="display mt-6 text-6xl text-ink sm:text-7xl md:text-8xl">
                                AIR 2
                                <span className="mt-3 block text-3xl font-medium tracking-[-0.03em] text-mute sm:text-4xl md:mt-5 md:text-5xl">
                                    in <span className="text-signal-soft">Robocon 2024</span>
                                </span>
                            </h1>
                        </Reveal>
                        <Reveal delay={0.16}>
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
                        </Reveal>
                    </div>

                    <div className="lg:col-span-7">
                        <Reveal delay={0.12} y={40}>
                            <figure className="group relative overflow-hidden rounded-2xl border border-line-strong bg-panel">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src="/achievements/robocon-team.jpg"
                                    alt="Team Automatons"
                                    width={1024}
                                    height={559}
                                    fetchPriority="high"
                                    className="block h-auto w-full transition-transform duration-[1.6s] ease-out-expo group-hover:scale-[1.03]"
                                />
                                <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/75 via-transparent to-transparent" />
                                <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-xl opacity-70" />
                                <figcaption className="absolute inset-x-5 bottom-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 font-mono text-[0.6875rem] uppercase tracking-[0.22em] text-ink/85 md:inset-x-7 md:bottom-6">
                                    <span>Team Automatons</span>
                                    <span className="text-signal-soft">AIR 2 · Robocon 2024</span>
                                </figcaption>
                            </figure>
                        </Reveal>
                    </div>
                </div>
            </section>

            <PastAchievements />
            <Footer />
        </main>
    );
}

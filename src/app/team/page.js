'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/ui/footer-section';
import { PageHero } from '@/components/site/PageHero';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Reveal } from '@/components/site/Reveal';
import { TeamTimeline, TEAM_YEARS } from '@/components/blocks/TeamTimeline';
import { TeamProfileCard } from '@/components/ui/TeamProfileCard';
import { OpenSourceSection } from '@/components/blocks/OpenSourceSection';
import { getCloudinaryUrl } from '@/lib/cloudinary';
import { TEAM_CATEGORIES, TEAM_DATA } from '@/data/team';

const EMPTY_YEAR = { "BTech Members": [], "TY Members": [], "SY Members": [] };
const LATEST_YEAR = Math.max(...TEAM_YEARS);
const PANEL_ID = 'team-roster';

const pad = (n) => String(n).padStart(2, '0');

function countMembers(yearData) {
    return TEAM_CATEGORIES.reduce((total, category) => total + (yearData[category]?.length ?? 0), 0);
}

/** The year's group photo, falling back to a quiet blueprint frame if it will not load. */
function GroupPhoto({ src, year }) {
    const [failed, setFailed] = useState(false);
    return (
        <figure className="group relative aspect-[16/9] overflow-hidden rounded-xl border border-line bg-panel">
            {failed ? (
                <div className="grid-lines flex h-full w-full items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/arc-logo.png" alt="" width={1200} height={461} className="h-16 w-auto opacity-20 brightness-0 invert" />
                </div>
            ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={getCloudinaryUrl(src, 'w_1920')}
                    alt={`Team ARC ${year}`}
                    width={1920}
                    height={1080}
                    loading="lazy"
                    decoding="async"
                    onError={() => setFailed(true)}
                    className="h-full w-full object-cover transition-transform duration-1000 ease-out-expo group-hover:scale-[1.02]"
                />
            )}
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/50 via-transparent to-transparent" />
            <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-70" />
            <figcaption className="absolute bottom-4 left-5 font-mono text-[0.6875rem] uppercase tracking-[0.22em] text-ink/80">
                Team photo · {year}
            </figcaption>
        </figure>
    );
}

export default function TeamPage() {
    const [selectedYear, setSelectedYear] = useState(LATEST_YEAR);
    const rosterRef = useRef(null);
    const reduced = useReducedMotion();

    const yearData = TEAM_DATA[selectedYear] || EMPTY_YEAR;
    const groups = TEAM_CATEGORIES.map((category) => ({ category, members: yearData[category] || [] })).filter(
        (group) => group.members.length > 0,
    );
    const total = countMembers(yearData);
    const latestTotal = countMembers(TEAM_DATA[LATEST_YEAR] || EMPTY_YEAR);

    // Changing year from deep in a long roster brings the reader back to its top.
    const selectYear = (year) => {
        setSelectedYear(year);
        const section = rosterRef.current;
        if (section && section.getBoundingClientRect().top < 0) {
            section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }
    };

    const swap = reduced
        ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
        : {
              initial: { opacity: 0, y: 24 },
              animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
              exit: { opacity: 0, y: -12, transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } },
          };

    return (
        <main className="min-h-screen overflow-x-clip bg-void text-ink">
            <Navbar />

            <PageHero
                eyebrow="Our Team"
                title={
                    <>
                        The people behind <span className="text-signal-soft">the machines</span>
                    </>
                }
                intro="Admins, heads and engineers across mechanical, electronics and programming, grouped by cohort. Pick a year to see who was on the team."
                scene="contours"
                colors={{ background: '#05060a', primary: '#8b5cf6', secondary: '#c4b5fd' }}
                focus={[0.76, 0.45]}
            >
                <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
                    <a href={`#${PANEL_ID}`} className="btn btn-primary">
                        Meet the {LATEST_YEAR} team
                        <span aria-hidden>↓</span>
                    </a>
                    <p className="font-mono text-[0.75rem] uppercase tracking-[0.18em] text-mute">
                        <span className="text-ink">{pad(latestTotal)}</span> members
                        <span aria-hidden className="mx-3 text-dim">/</span>
                        <span className="text-ink">{pad(TEAM_CATEGORIES.length)}</span> cohorts
                    </p>
                </div>
            </PageHero>

            <section ref={rosterRef} className="relative scroll-mt-16 pb-24 md:scroll-mt-20 md:pb-32">
                <TeamTimeline selectedYear={selectedYear} onYearSelect={selectYear} panelId={PANEL_ID} />

                <div
                    id={PANEL_ID}
                    role="tabpanel"
                    aria-labelledby={`team-year-${selectedYear}`}
                    className="mx-auto mt-16 min-h-[60vh] max-w-7xl scroll-mt-40 px-6 md:mt-24 md:px-10"
                >
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div key={selectedYear} {...swap}>
                            {/* Year header: the year, its cohorts and the group photo. */}
                            <div className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
                                <div className={yearData.groupPhoto ? 'lg:col-span-4' : 'lg:col-span-12'}>
                                    <Reveal>
                                        <p className="eyebrow flex items-center gap-3">
                                            <span className="text-signal-soft">Roster</span>
                                            <span aria-hidden className="h-px w-8 bg-line-strong" />
                                            <span>{selectedYear}</span>
                                        </p>
                                    </Reveal>
                                    <Reveal delay={0.06}>
                                        <h2 className="display mt-5 text-5xl text-ink md:text-7xl">
                                            Team <span className="font-mono font-medium tracking-tight text-signal-soft">{selectedYear}</span>
                                        </h2>
                                    </Reveal>
                                    <Reveal delay={0.12}>
                                        <p className="mt-5 text-lg text-mute">Building the Future Together</p>
                                    </Reveal>
                                    <Reveal delay={0.18}>
                                        {total > 0 ? (
                                            <dl className="mt-10 divide-y divide-line border-y border-line font-mono text-[0.75rem] uppercase tracking-[0.16em]">
                                                {TEAM_CATEGORIES.map((category) => (
                                                    <div key={category} className="flex items-center justify-between py-3">
                                                        <dt className="text-mute">{category}</dt>
                                                        <dd className="tabular-nums text-ink">{pad(yearData[category]?.length ?? 0)}</dd>
                                                    </div>
                                                ))}
                                                <div className="flex items-center justify-between py-3">
                                                    <dt className="text-signal-soft">Total</dt>
                                                    <dd className="tabular-nums text-ink">{pad(total)}</dd>
                                                </div>
                                            </dl>
                                        ) : (
                                            <p className="mt-10 border-y border-line py-4 font-mono text-[0.75rem] uppercase tracking-[0.16em] text-mute">
                                                No member profiles on file for {selectedYear}
                                            </p>
                                        )}
                                    </Reveal>
                                </div>

                                {yearData.groupPhoto && (
                                    <Reveal delay={0.1} className="lg:col-span-8">
                                        <GroupPhoto src={yearData.groupPhoto} year={selectedYear} />
                                    </Reveal>
                                )}
                            </div>

                            {/* Cohorts. */}
                            {groups.map(({ category, members }, groupIndex) => (
                                <div key={category} className="mt-24 border-t border-line pt-16 md:mt-32 md:pt-20">
                                    <SectionHeading
                                        index={pad(groupIndex + 1)}
                                        eyebrow={`${pad(members.length)} members`}
                                        title={category}
                                    />
                                    <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:mt-16 md:grid-cols-3 lg:grid-cols-4 lg:gap-y-14">
                                        {members.map((member, index) => (
                                            <Reveal key={member.id} delay={(index % 4) * 0.06} y={20}>
                                                <TeamProfileCard
                                                    name={member.name}
                                                    role={member.role}
                                                    photo={member.photo}
                                                    email={member.email}
                                                    linkedin={member.linkedin}
                                                    companyRole={member.companyRole}
                                                    index={pad(index + 1)}
                                                />
                                            </Reveal>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </section>

            <OpenSourceSection />
            <Footer />
        </main>
    );
}

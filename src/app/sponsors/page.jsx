'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/ui/footer-section';
import { PageHero } from '@/components/site/PageHero';
import { SponsorRing } from '@/components/heroes';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Panel } from '@/components/site/Panel';
import { Reveal } from '@/components/site/Reveal';
import { getCloudinaryUrl } from '@/lib/cloudinary';

const SPONSORS = {
    title: [
        // { name: '3deology', logo: '/sponsors/3deology.png' },
        { name: 'PCCOE ', logo: 'logos/pccoe-logo-new-removebg-preview.png', href: "https://www.pccoepune.com/" }
    ],
    platinum: [
        { name: '3deology', logo: '/logos/3deology.png', href: "https://www.3deology.co.in/" },
        { name: 'MAHLE', logo: '/logos/image copy 6.png', href: "https://mahle.com/" },
        { name: 'Solidworks', logo: '/logos/image copy 2.png', href: "https://www.solidworks.com/" },
        { name: 'Altium', logo: '/logos/download-removebg-preview copy.png', href: "https://altium.com/", scale: 2 },
        { name: 'TechnoWings', logo: '/logos/image copy 9.png', href: "https://technowingsind.com/" },
        { name: 'Odrive', logo: '/logos/image copy 4.png', href: "https://odriverobotics.com/" },
        { name: 'Slamtec', logo: '/logos/header-logo-removebg-preview.png', href: "https://www.slamtec.com/en?gad_source=1&gad_campaignid=22761052052&gclid=CjwKCAiAjojLBhAlEiwAcjhrDu-3GhE6CfJO7UHLjn3WiTVN9Xs7dnYXhkFhsIRMCwAY4wXTbIwoCRoCcygQAvD_BwE" },
    ],
    gold: [
        { name: 'Arihant ', logo: 'logos/arihant-removebg-preview.png', href: "https://www.google.com/maps/place/Arihant+Electrical+Services,+Mahindra+Gate+2,+Maharashtra+410501/data=!4m2!3m1!1s0x3bc2b71f8aa53579:0x2ae99224ae170c37?utm_source=mstt_1&entry=gps&lucs=47068609&g_ep=CAESCTExLjgzLjMwMRgAINeCAyoINDcwNjg2MDlCAklO" },
        { name: 'YOJAK', logo: '/logos/image copy 5.png', href: "https://yojak.org/" },
        { name: 'CYTRON', logo: '/logos/image copy 7.png', href: "https://www.cytron.io/" },
        { name: 'SEQURE', logo: '/logos/image copy 8.png', href: "https://sequremall.com/" },
        { name: 'Polymaker', logo: 'logos/ploymaker.png', href: "https://polymaker.com/" },

    ],
    silver: [
        { name: 'Ashok Laser', logo: '/logos/ashok laser.jpg', href: "https://ashoklaser.com/" },
        { name: 'Baker', logo: '/logos/baker.png', href: "https://bakergauges.com/" },
        { name: 'Tulesh industries', logo: '/logos/himanshu industries.png', href: "https://maps.app.goo.gl/fajtt3vJf8Siwttb8", scale: 2, translateY: '-30px', translateX: '-10px' },
        { name: 'pranita industries', logo: '/logos/pranita industries.png', href: "https://maps.app.goo.gl/M28mNYkEC5WHgn5S8" },
        { name: 'SK Tooling', logo: '/logos/image copy 11.png', href: "https://maps.app.goo.gl/aVtCzpCbYfgwKoHh9" },
        { name: 'MOLEX', logo: '/logos/copy image 13.png', href: "https://www.molex.com/en-us/home" },
        { name: 'Only Screws', logo: '/logos/image copy 12.png', href: "https://www.onlyscrews.in/" },
        { name: 'Microlaser', logo: '/logos/microlaser.PNG', href: "https://microlaser.com" },
        { name: 'Sourcepoint', logo: 'logos/image copy 15.png', href: 'https://www.sourcepointindia.com/' },
    ],
    bronze: [
        { name: 'Santosh Engineering Work', logo: 'logos/image copy.png', href: "https://maps.app.goo.gl/QpUiN9akvKrxq7po6" },
        { name: 'Fabxotic', logo: '/logos/image copy 10.png', href: "https://www.fabxotic.com/" },

        { name: 'Dhanashree Lathe ', logo: '/logos/dhan-removebg-preview.png', href: "https://maps.app.goo.gl/LdXgyBqwPoz2zK2r9" },
        { name: 'VR Coatings', logo: 'logos/image copy 14.png', href: 'https://www.vrcoatings.net/' },
        { name: 'Tech Star', logo: 'logos/tech-removebg-preview.png', href: 'https://maps.app.goo.gl/ToVJDgKjR2dfNbdM7' },


    ]
};

/*
 * Each tier's label and how large its tiles are. The logos sit on light tiles
 * because most of them are dark on transparent; the tile size steps down with
 * the tier. The old per-logo `scale`/`translate` hints were tuned for the
 * previous card and are not applied: every logo now fills its padded tile.
 */
const TIER_CONFIG = {
    title: {
        label: 'Title Sponsors',
        grid: 'grid-cols-1',
        tile: 'h-52 p-10 md:h-64 md:p-12',
    },
    platinum: {
        label: 'Platinum Sponsors',
        grid: 'grid-cols-2 sm:grid-cols-3',
        tile: 'h-28 p-6 md:h-36 md:p-8',
    },
    gold: {
        label: 'Gold Sponsors',
        grid: 'grid-cols-2 sm:grid-cols-3',
        tile: 'h-28 p-6 md:h-32 md:p-7',
    },
    silver: {
        label: 'Silver Sponsors',
        grid: 'grid-cols-2 sm:grid-cols-3',
        tile: 'h-24 p-5 md:h-28 md:p-6',
    },
    bronze: {
        label: 'Bronze Sponsors',
        grid: 'grid-cols-2 sm:grid-cols-3',
        tile: 'h-24 p-5 md:h-28 md:p-6',
    },
};

// White-on-transparent logos that would vanish on a light tile; inverted so they read dark.
const INVERTED_LOGOS = new Set(['/logos/image copy 4.png', '/logos/download-removebg-preview copy.png']);

const TIERS = Object.keys(SPONSORS);
const TOTAL = TIERS.reduce((sum, tier) => sum + SPONSORS[tier].length, 0);

const pad = (n) => String(n).padStart(2, '0');

/** Every partner's logo, tier by tier, for the ring in the hero. */
const RING_LOGOS = TIERS.flatMap((tier) =>
    SPONSORS[tier].map((sponsor) => ({
        src: `/${sponsor.logo.replace(/^\//, '')}`,
        inverted: INVERTED_LOGOS.has(sponsor.logo),
    })),
);

function SponsorTile({ sponsor, tileClass }) {
    const name = sponsor.name.trim();
    const Tag = sponsor.href ? 'a' : 'div';
    const linkProps = sponsor.href
        ? { href: sponsor.href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${name} (opens in a new tab)` }
        : {};

    return (
        <Tag {...linkProps} className="group block">
            <div
                className={`flex items-center justify-center rounded-xl border border-white/10 bg-[#ededf2] transition duration-500 ease-out-expo group-hover:-translate-y-1 group-hover:bg-white ${tileClass}`}
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={getCloudinaryUrl(sponsor.logo)}
                    alt={name}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className={`h-full w-full object-contain mix-blend-multiply ${INVERTED_LOGOS.has(sponsor.logo) ? 'invert' : ''}`}
                />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
                <span className="truncate font-mono text-[0.6875rem] uppercase tracking-[0.18em] text-mute transition-colors duration-300 group-hover:text-ink">
                    {name}
                </span>
                {sponsor.href && (
                    <ArrowUpRight
                        aria-hidden
                        className="size-3.5 shrink-0 text-dim transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal-soft"
                    />
                )}
            </div>
        </Tag>
    );
}

export default function SponsorsPage() {
    return (
        <main className="min-h-screen overflow-x-clip bg-void text-ink">
            <Navbar />

            <PageHero
                eyebrow="Sponsors"
                title={
                    <>
                        Backed by <span className="text-signal-soft">our partners</span>
                    </>
                }
                intro="The companies and institutions that support Team Automatons, tier by tier."
                backdrop={<SponsorRing logos={RING_LOGOS} />}
            >
                <div className="mt-10">
                    <nav aria-label="Sponsor tiers" className="flex flex-wrap gap-2">
                        {TIERS.map((tier, index) => (
                            <a
                                key={tier}
                                href={`#tier-${tier}`}
                                className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-void/40 px-4 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.18em] text-mute backdrop-blur-sm transition-colors duration-300 hover:border-signal-soft/60 hover:text-ink"
                            >
                                <span className="text-signal-soft">{pad(index + 1)}</span>
                                {TIER_CONFIG[tier].label.replace(' Sponsors', '')}
                            </a>
                        ))}
                    </nav>
                    <p className="mt-6 font-mono text-[0.75rem] uppercase tracking-[0.18em] text-mute">
                        <span className="text-ink">{pad(TOTAL)}</span> partners
                        <span aria-hidden className="mx-3 text-dim">/</span>
                        <span className="text-ink">{pad(TIERS.length)}</span> tiers
                    </p>
                </div>
            </PageHero>

            {TIERS.map((tier, tierIndex) => {
                const config = TIER_CONFIG[tier];
                const sponsors = SPONSORS[tier];
                return (
                    <section
                        key={tier}
                        id={`tier-${tier}`}
                        aria-label={config.label}
                        className="scroll-mt-20 border-t border-line py-20 md:py-28"
                    >
                        <div className="mx-auto grid max-w-7xl gap-12 px-6 md:px-10 lg:grid-cols-12 lg:gap-16">
                            <div className="lg:col-span-4">
                                <div className="lg:sticky lg:top-28">
                                    <SectionHeading
                                        index={pad(tierIndex + 1)}
                                        eyebrow={`${pad(sponsors.length)} ${sponsors.length === 1 ? 'partner' : 'partners'}`}
                                        title={config.label}
                                    />
                                </div>
                            </div>

                            <ul className={`grid gap-x-4 gap-y-8 md:gap-x-5 lg:col-span-8 ${config.grid}`}>
                                {sponsors.map((sponsor, index) => (
                                    <Reveal key={sponsor.name} as="li" delay={(index % 3) * 0.06} y={20}>
                                        <SponsorTile sponsor={sponsor} tileClass={config.tile} />
                                    </Reveal>
                                ))}
                            </ul>
                        </div>
                    </section>
                );
            })}

            <section className="border-t border-line py-24 md:py-32">
                <div className="mx-auto max-w-7xl px-6 md:px-10">
                    <Reveal>
                        <Panel className="p-8 md:p-14">
                            <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
                                <div className="max-w-2xl">
                                    <p className="eyebrow flex items-center gap-3">
                                        <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-signal animate-signal" />
                                        Partner with us
                                    </p>
                                    <h2 className="display mt-5 text-4xl text-ink md:text-5xl">
                                        Interested in supporting <span className="text-signal-soft">the team?</span>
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

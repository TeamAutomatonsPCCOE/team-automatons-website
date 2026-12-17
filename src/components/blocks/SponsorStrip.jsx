'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import LogoLoop from '@/components/ui/LogoLoop';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Reveal } from '@/components/site/Reveal';

/**
 * The sponsors, drifting past on light tiles: many of the logos are dark on
 * transparent, and every one of them should read.
 */
export function SponsorStrip({ logos }) {
    const renderTile = (item) => (
        <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.alt.trim()}
            title={item.alt.trim()}
            className="flex h-20 w-44 items-center justify-center rounded-xl border border-white/10 bg-[#ededf2]/90 px-6 transition duration-300 hover:-translate-y-1 hover:bg-[#ededf2] md:h-24 md:w-52"
        >
            <img src={item.src} alt={item.alt.trim()} loading="lazy" decoding="async" draggable={false} className="max-w-full object-contain" />
        </a>
    );

    return (
        <section className="relative border-t border-line bg-void py-24 md:py-32">
            <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 md:flex-row md:items-end md:justify-between md:px-10">
                <SectionHeading index="03" eyebrow="Partners" title="Our Sponsors" />
                <Reveal delay={0.1}>
                    <Link href="/sponsors" className="btn btn-ghost">
                        <span>All sponsors</span>
                        <ArrowRight className="size-4" />
                    </Link>
                </Reveal>
            </div>
            <div className="mt-14 md:mt-20">
                <LogoLoop
                    logos={logos}
                    speed={48}
                    direction="left"
                    logoHeight={40}
                    gap={16}
                    pauseOnHover
                    fadeOut
                    fadeOutColor="#05060a"
                    renderItem={renderTile}
                    ariaLabel="Our sponsors"
                />
            </div>
        </section>
    );
}

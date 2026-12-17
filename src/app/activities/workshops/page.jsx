'use client';

import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/ui/footer-section';
import { PageHero } from '@/components/site/PageHero';
import { ExhibitionSection, exhibitions } from '@/components/blocks/ExhibitionSection';
import { WorkshopSection, workshops } from '@/components/blocks/WorkshopSection';

const pad = (n) => String(n).padStart(2, '0');

export default function WorkshopPage() {
    return (
        <main className="min-h-screen overflow-x-clip bg-void text-ink">
            <Navbar />

            <PageHero
                eyebrow="Activities"
                title={
                    <>
                        Workshops &amp; <span className="text-signal-soft">Exhibitions</span>
                    </>
                }
                intro="The exhibitions and expos the team has taken part in, and the hands-on workshops on robotics, embedded systems, automation and manufacturing."
                scene="ridges"
                colors={{ background: '#05060a', primary: '#8b5cf6', secondary: '#c4b5fd' }}
                focus={[0.74, 0.5]}
            >
                <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
                    <div className="flex flex-wrap gap-3">
                        <a href="#exhibitions" className="btn btn-primary">
                            Exhibitions
                            <span aria-hidden>↓</span>
                        </a>
                        <a href="#workshops" className="btn btn-ghost">
                            Workshops
                            <span aria-hidden>↓</span>
                        </a>
                    </div>
                    <p className="font-mono text-[0.75rem] uppercase tracking-[0.18em] text-mute">
                        <span className="text-ink">{pad(exhibitions.length)}</span> exhibitions
                        <span aria-hidden className="mx-3 text-dim">/</span>
                        <span className="text-ink">{pad(workshops.length)}</span> workshops
                    </p>
                </div>
            </PageHero>

            <ExhibitionSection index="01" />

            <WorkshopSection index="02" />

            <Footer />
        </main>
    );
}

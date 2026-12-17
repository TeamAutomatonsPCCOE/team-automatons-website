'use client';

import { Telescope, Target } from 'lucide-react';
import { ShaderBackdrop } from '@/components/scene/ShaderBackdrop';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Panel } from '@/components/site/Panel';
import { Reveal } from '@/components/site/Reveal';

const statements = [
    {
        title: 'Vision',
        icon: Telescope,
        text: 'To become a team that builds robots with capabilities of solving problems of our society and thus creating a better tomorrow.',
    },
    {
        title: 'Mission',
        icon: Target,
        text: 'To make India a Global representative in the field of robotics by working relentlessly as a team and taking every effort that counts in making this aim come true.',
    },
];

/**
 * Vision and Mission, over a slowly turning globe: the mission is to put
 * India on the world's robotics map.
 */
export const VisionMission = () => {
    return (
        <section className="relative isolate overflow-hidden border-t border-line bg-void py-24 md:py-36">
            <ShaderBackdrop
                scene="globe"
                colors={{ background: '#05060a', primary: '#8b5cf6', secondary: '#c4b5fd' }}
                focus={[0.78, 0.5]}
                className="absolute inset-0 -z-10 opacity-80"
            />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-void via-void/80 to-transparent" />
            <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-void to-transparent" />
            <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-void to-transparent" />

            <div className="mx-auto max-w-7xl px-6 md:px-10">
                <SectionHeading index="02" eyebrow="Why we build" title="Vision & Mission" />
                <div className="mt-14 grid max-w-3xl gap-5 md:mt-20">
                    {statements.map(({ title, icon: Icon, text }, i) => (
                        <Reveal key={title} delay={i * 0.1}>
                            <Panel className="bg-panel/70 p-8 backdrop-blur-md md:p-12">
                                <div className="flex items-center justify-between">
                                    <p className="eyebrow flex items-center gap-3">
                                        <span className="text-signal-soft">{String(i + 1).padStart(2, '0')}</span>
                                        <span aria-hidden className="h-px w-6 bg-line-strong" />
                                        <span>{title}</span>
                                    </p>
                                    <Icon className="size-5 text-signal-soft" strokeWidth={1.5} />
                                </div>
                                <h3 className="sr-only">{title}</h3>
                                <p className="mt-8 text-2xl font-medium leading-snug tracking-tight text-ink md:text-[2rem] md:leading-[1.25]">
                                    {text}
                                </p>
                            </Panel>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
};

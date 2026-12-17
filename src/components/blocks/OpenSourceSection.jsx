'use client';

import { ArrowUpRight, Github, Star } from 'lucide-react';
import { Panel } from '@/components/site/Panel';
import { Reveal } from '@/components/site/Reveal';

const REPO = 'https://github.com/TeamAutomatonsPCCOE/team-automatons-website';

export function OpenSourceSection() {
    return (
        <section className="relative bg-void px-6 py-24 md:px-10 md:py-32">
            <div className="mx-auto max-w-7xl">
                <Reveal>
                    <Panel className="grid-lines p-6 md:p-12" glow>
                        <div className="grid items-center gap-12 lg:grid-cols-2">
                            <div>
                                <p className="eyebrow flex items-center gap-3">
                                    <Github className="size-3.5 text-signal-soft" />
                                    <span>GitHub · TeamAutomatonsPCCOE</span>
                                </p>
                                <h2 className="display mt-6 text-4xl text-ink md:text-6xl">Open Source Project</h2>
                                <p className="mt-6 max-w-md text-lg leading-relaxed text-mute">
                                    We have made this project open source and available on GitHub.
                                    Feel free to contribute! Don&apos;t forget to star us on GitHub! ✨
                                </p>
                                <div className="mt-10 flex flex-wrap gap-3">
                                    <a href={REPO} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                                        <Github className="size-4" />
                                        <span>View on GitHub</span>
                                    </a>
                                    <a href={REPO} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                                        <span>Star</span>
                                        <Star className="size-4 fill-signal-soft text-signal-soft" />
                                    </a>
                                </div>
                            </div>

                            <a
                                href={REPO}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group relative block overflow-hidden rounded-xl border border-line-strong bg-panel-2"
                            >
                                <div className="flex items-center gap-2 border-b border-line px-4 py-3">
                                    <span className="size-2 rounded-full bg-ink/20" />
                                    <span className="size-2 rounded-full bg-ink/20" />
                                    <span className="size-2 rounded-full bg-ink/20" />
                                    <span className="ml-3 truncate font-mono text-[0.68rem] text-dim">
                                        github.com/TeamAutomatonsPCCOE/team-automatons-website
                                    </span>
                                    <ArrowUpRight className="ml-auto size-4 shrink-0 text-dim transition group-hover:text-signal-soft" />
                                </div>
                                <img
                                    src="/repo-screenshot.png"
                                    alt="GitHub Repository Preview"
                                    className="h-auto w-full object-cover opacity-90 transition duration-700 group-hover:scale-[1.02] group-hover:opacity-100"
                                />
                            </a>
                        </div>
                    </Panel>
                </Reveal>
            </div>
        </section>
    );
}

'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, FacebookIcon, InstagramIcon, LinkedinIcon, YoutubeIcon } from 'lucide-react';
// import { Hallmark } from '@/components/site/Hallmark';

const footerLinks = [
    {
        label: 'Pages',
        links: [
            { title: 'Home', href: '/' },
            { title: 'Robocon', href: '/robocon' },
            { title: 'IRC', href: '/irc' },
        ],
    },
    {
        label: 'Company',
        links: [
            { title: 'About Us', href: '/' },
            { title: 'Contact Us', href: '/contact' },
            { title: 'Sponsors', href: '/sponsors' },
        ],
    },
    {
        label: 'Social Links',
        links: [
            { title: 'Facebook', href: 'https://www.facebook.com/teamautomatons', icon: FacebookIcon },
            { title: 'Instagram', href: 'https://www.instagram.com/team_automatons/', icon: InstagramIcon },
            { title: 'Youtube', href: 'https://www.youtube.com/c/TeamAutomatonsPCCOE', icon: YoutubeIcon },
            { title: 'LinkedIn', href: 'https://www.linkedin.com/company/team-automatons/posts/?feedView=all', icon: LinkedinIcon },
        ],
    },
];

export function Footer() {
    const reduced = useReducedMotion();
    return (
        <footer className="relative isolate overflow-hidden border-t border-line bg-void text-ink">
            <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 -z-10 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 -z-10 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-signal to-transparent" />
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 -z-10 h-64 w-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal/15 blur-3xl" />

            <div className="mx-auto max-w-7xl px-6 pt-20 md:px-10 md:pt-28">
                <div className="grid gap-14 lg:grid-cols-[1.2fr_2fr]">
                    <div>
                        <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/arc-logo.png" alt="Team ARC Logo" className="h-10 w-auto brightness-0 invert" />
                            <span className="text-xl font-semibold tracking-tight">Team ARC</span>
                        </div>
                        <p className="mt-6 max-w-sm text-2xl font-medium leading-snug tracking-tight text-ink/90">
                            Rising to the challenge raised by dreams.
                        </p>
                        <p className="eyebrow mt-6">PCCOE · Pune · India</p>
                    </div>

                    <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
                        {footerLinks.map((section) => (
                            <div key={section.label}>
                                <h3 className="eyebrow text-signal-soft">{section.label}</h3>
                                <ul className="mt-5 space-y-3">
                                    {section.links.map((link) => {
                                        const external = link.href.startsWith('http');
                                        const Icon = link.icon;
                                        const className = 'group inline-flex items-center gap-2 text-[0.95rem] text-mute transition-colors hover:text-ink';
                                        const body = (
                                            <>
                                                {Icon && <Icon className="h-4 w-4" />}
                                                <span>{link.title}</span>
                                                {external && <ArrowUpRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-60" />}
                                            </>
                                        );
                                        return (
                                            <li key={link.title}>
                                                {external ? (
                                                    <a href={link.href} target="_blank" rel="noopener noreferrer" className={className}>
                                                        {body}
                                                    </a>
                                                ) : (
                                                    <Link href={link.href} className={className}>
                                                        {body}
                                                    </Link>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-20 flex flex-col justify-between gap-4 border-t border-line py-6 text-sm text-dim sm:flex-row">
                    <p>© {new Date().getFullYear()} Team ARC. All rights reserved.</p>
                    <button
                        type="button"
                        onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })}
                        className="eyebrow self-start transition-colors hover:text-ink sm:self-auto"
                    >
                        Back to top ↑
                    </button>
                </div>
            </div>

            {/* The name, set across the full width as a sign-off. */}
            <motion.p
                aria-hidden
                className="pointer-events-none select-none whitespace-nowrap text-center text-[19.5vw] font-semibold leading-[0.78] tracking-[-0.06em] text-transparent [-webkit-text-stroke:1px_rgb(196_181_253_/_0.28)]"
                // Rise from half its own height: a fixed offset can push it
                // wholly out of the clipped footer on a phone, so it never
                // comes into view to start.
                initial={reduced ? false : { opacity: 0, y: '50%' }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            >
                TEAM ARC
            </motion.p>
            {/* <div className="flex justify-end px-6 pb-4 pt-3 md:px-10 md:pb-5">
                <Hallmark className="h-2.5 w-auto fill-[rgb(196_181_253_/_0.11)]" />
            </div> */}
        </footer>
    );
}

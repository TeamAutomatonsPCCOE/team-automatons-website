'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { useNavHidden } from '@/components/site/useNavHidden';

const navItems = [
    { label: 'Home', href: '/' },
    { label: 'Robocon', href: '/robocon' },
    { label: 'IRC', href: '/irc' },
    { label: 'Achievement', href: '/achievement' },
    {
        label: 'Activities',
        href: '/activities',
        dropdown: [
            { label: 'Workshops & Exhibitions', href: '/activities/workshops' },
            { label: 'Recruitment', href: '/activities/recruitment' },
        ],
    },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Sponsors', href: '/sponsors' },
    { label: 'Contact Us', href: '/contact' },
    { label: 'Our Team', href: '/team' },
];

/** Flattened for the mobile menu, which lists every destination. */
const mobileItems = navItems.flatMap((item) => (item.dropdown ? item.dropdown : [item]));

export function Navbar() {
    const pathname = usePathname();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const hidden = useNavHidden();

    // Glass once the page moves. Tucking away on the way down is shared: see useNavHidden.
    useEffect(() => {
        const onScroll = () => {
            const y = window.scrollY;
            setScrolled(y > 24);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // The open menu holds the page still and closes on Escape.
    useEffect(() => {
        if (!isMenuOpen) return undefined;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (event) => event.key === 'Escape' && setIsMenuOpen(false);
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener('keydown', onKey);
        };
    }, [isMenuOpen]);

    const isActive = (href) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

    return (
        <>
            <nav
                className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    hidden && !isMenuOpen ? '-translate-y-full' : 'translate-y-0'
                } ${
                    scrolled || isMenuOpen
                        ? 'border-b border-line bg-void/75 backdrop-blur-xl'
                        : 'border-b border-transparent bg-transparent'
                }`}
            >
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-6 md:h-20 md:px-10">
                    <Link href="/" className="group flex items-center gap-3" onClick={() => setIsMenuOpen(false)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/logo.png" alt="Team Automatons Logo" className="h-8 w-auto brightness-0 invert md:h-9" />
                        <span className="hidden font-mono text-[0.7rem] uppercase leading-tight tracking-[0.22em] text-mute transition-colors group-hover:text-ink sm:block">
                            Team
                            <br />
                            Automatons
                        </span>
                    </Link>

                    {/* Desktop */}
                    <div className="hidden items-center gap-1 lg:flex">
                        {navItems.map((item) =>
                            item.dropdown ? (
                                <div key={item.label} className="group relative">
                                    <button
                                        type="button"
                                        aria-haspopup="true"
                                        className={`flex items-center gap-1 rounded-full px-3 py-2 text-[0.85rem] transition-colors ${
                                            isActive(item.href) ? 'text-ink' : 'text-mute hover:text-ink'
                                        }`}
                                    >
                                        {item.label}
                                        <ChevronDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-180" />
                                    </button>
                                    <div className="invisible absolute left-1/2 top-full w-64 -translate-x-1/2 pt-3 opacity-0 transition-all duration-300 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                                        <div className="panel overflow-hidden p-1.5 shadow-2xl shadow-black/60">
                                            {item.dropdown.map((sub) => (
                                                <Link
                                                    key={sub.label}
                                                    href={sub.href}
                                                    className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm transition-colors ${
                                                        isActive(sub.href) ? 'bg-white/[0.06] text-ink' : 'text-mute hover:bg-white/[0.04] hover:text-ink'
                                                    }`}
                                                >
                                                    {sub.label}
                                                    <ArrowUpRight className="h-3.5 w-3.5 opacity-50" />
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    className={`relative rounded-full px-3 py-2 text-[0.85rem] transition-colors ${
                                        isActive(item.href) ? 'text-ink' : 'text-mute hover:text-ink'
                                    }`}
                                >
                                    {item.label}
                                    {isActive(item.href) && (
                                        <motion.span
                                            layoutId="nav-active"
                                            className="absolute inset-x-3 -bottom-0.5 h-px bg-signal-soft"
                                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                        />
                                    )}
                                </Link>
                            ),
                        )}
                    </div>

                    {/* Mobile toggle */}
                    <button
                        type="button"
                        className="flex h-10 items-center gap-3 rounded-full border border-line-strong px-4 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-ink lg:hidden"
                        aria-expanded={isMenuOpen}
                        aria-controls="mobile-menu"
                        onClick={() => setIsMenuOpen((open) => !open)}
                    >
                        {isMenuOpen ? 'Close' : 'Menu'}
                        <span aria-hidden className="relative block h-2.5 w-4">
                            <span className={`absolute left-0 top-0 h-px w-4 bg-current transition-transform duration-300 ${isMenuOpen ? 'translate-y-[5px] rotate-45' : ''}`} />
                            <span className={`absolute bottom-0 left-0 h-px w-4 bg-current transition-transform duration-300 ${isMenuOpen ? '-translate-y-[4px] -rotate-45' : ''}`} />
                        </span>
                    </button>
                </div>
            </nav>

            {/* Mobile menu */}
            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        id="mobile-menu"
                        className="fixed inset-0 z-40 overflow-y-auto bg-void/95 px-6 pb-10 pt-24 backdrop-blur-2xl lg:hidden"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        data-lenis-prevent
                    >
                        <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 opacity-40" />
                        <ul className="relative space-y-1">
                            {mobileItems.map((item, index) => (
                                <motion.li
                                    key={item.href}
                                    initial={{ opacity: 0, y: 16 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.04 * index, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                                >
                                    <Link
                                        href={item.href}
                                        onClick={() => setIsMenuOpen(false)}
                                        className={`flex items-baseline gap-4 border-b border-line py-3.5 transition-colors ${
                                            isActive(item.href) ? 'text-ink' : 'text-mute hover:text-ink'
                                        }`}
                                    >
                                        <span className="font-mono text-[0.7rem] text-signal-soft">{String(index + 1).padStart(2, '0')}</span>
                                        <span className="text-3xl font-semibold tracking-tight">{item.label}</span>
                                    </Link>
                                </motion.li>
                            ))}
                        </ul>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}

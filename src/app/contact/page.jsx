'use client';

import { useState } from 'react';
import { ArrowRight, CircleAlert, CircleCheck, LoaderCircle, Mail, MapPin, Phone } from 'lucide-react';
import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/ui/footer-section';
import { PageHero } from '@/components/site/PageHero';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Panel } from '@/components/site/Panel';
import { Reveal } from '@/components/site/Reveal';
import ProfileCard from '@/components/ui/ProfileCard';

// Faculty co-ordinators.
const ROW_1 = [
    { name: 'Dr. Sanjay B. Matekar', title: 'Faculty Co-ordinator', handle: '', status: 'Offline', avatarUrl: '/contact/matekar sir.png', email: 'https://mail.google.com/mail/?view=cm&fs=1&to=sanjay.matekar@pccoepune.org', linkedin: 'https://www.linkedin.com/in/sanjay-matekar-72253b149/' },
    { name: 'Dr. Varsha S. Bendre', title: 'Faculty Co-ordinator', handle: ' ', status: 'Offline', avatarUrl: '/contact/avatar_new.png', email: 'https://mail.google.com/mail/?view=cm&fs=1&to=varsha.bendre@pccoepune.org', linkedin: 'https://www.linkedin.com/in/dr-varsha-s-bendre-590b633b/' }
];

// Managing directors.
const ROW_2 = [
    { name: 'Piyush Patil', title: 'Managing Director', handle: 'member.one', status: 'Offline', avatarUrl: '/team/2026/Piyush.webp', email: 'https://mail.google.com/mail/?view=cm&fs=1&to=piyushspatil225@gmail.com', linkedin: 'https://www.linkedin.com/in/piyush-patil-8630ab292?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app' },
    { name: 'Vardhan Khinvasara', title: 'Co-Managing Director ', handle: 'member.two', status: 'Offline', avatarUrl: '/team/2026/Vardhan.webp', email: 'https://mail.google.com/mail/?view=cm&fs=1&to=vardhansk18115@gmail.com', linkedin: 'https://www.linkedin.com/in/vardhan-santosh-khinvasara-9a79a8296/' },
    { name: 'Atharva Junghare', title: 'Co-Managing Director', handle: 'member.three', status: 'Offline', avatarUrl: '/team/2026/Atharva.webp', email: 'https://mail.google.com/mail/?view=cm&fs=1&to=%20atharva.junghare2005@gmail.com', linkedin: 'https://www.linkedin.com/in/atharva-junghare-681782278?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=ios_app' }
];

const PEOPLE = [
    { label: 'Faculty Co-ordinators', people: ROW_1 },
    { label: 'Managing Directors', people: ROW_2 },
];

const EMAIL = 'automatons.robotics@gmail.com';
const EMAIL_HREF = 'https://mail.google.com/mail/?view=cm&fs=1&to=automatons.robotics@gmail.com';

const DETAILS = [
    {
        icon: MapPin,
        label: 'Visit Us',
        value: 'Innovation Centre, Sector No. 26, Nigdi, Pune, Maharashtra 411044',
    },
    {
        icon: Mail,
        label: 'Email Us',
        value: EMAIL,
        href: EMAIL_HREF,
        external: true,
    },
    {
        icon: Phone,
        label: 'Call Us',
        value: '+91 9561014589',
        href: 'tel:+919561014589',
    },
];

const MAP_SRC =
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3780.273180556708!2d73.75940707595306!3d18.651728382467364!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bc2b9e76c8fa205%3A0x1b210131915734fd!2sInnovation%20Centre!5e0!3m2!1sen!2sin!4v1709623849500!5m2!1sen!2sin';

const pad = (n) => String(n).padStart(2, '0');

const FIELD =
    'w-full rounded-xl border border-line bg-void/60 px-4 py-3.5 text-[0.95rem] text-ink placeholder:text-dim transition-[border-color,box-shadow,background-color] duration-300 hover:border-line-strong focus:border-signal-soft/60 focus:bg-void focus:outline-none! focus:ring-2 focus:ring-signal-soft/30';

const LABEL = 'eyebrow block';

const STATUS_TONE = {
    pending: { className: 'border-line-strong bg-panel-2 text-mute', icon: LoaderCircle, spin: true },
    success: { className: 'border-signal-soft/30 bg-signal/10 text-signal-soft', icon: CircleCheck },
    error: { className: 'border-red-400/30 bg-red-500/10 text-red-200', icon: CircleAlert },
};

export default function ContactPage() {
    const [formData, setFormData] = useState({ name: '', email: '', message: '' });
    const [status, setStatus] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setStatus('Sending...');

        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (res.ok) {
                setStatus('Message sent successfully!');
                setFormData({ name: '', email: '', message: '' });
            } else {
                setStatus('Failed to send message. Please try again.');
            }
        } catch (error) {
            console.error(error);
            setStatus('An error occurred.');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const tone = loading ? 'pending' : status.includes('success') ? 'success' : 'error';
    const StatusIcon = STATUS_TONE[tone].icon;

    return (
        <main className="min-h-screen overflow-x-clip bg-void text-ink">
            <Navbar />

            <PageHero
                eyebrow="Contact"
                title={
                    <>
                        Feel free to <span className="text-signal-soft">contact us</span>
                    </>
                }
                intro="We are always open to discussing new projects, creative ideas or opportunities to be part of your visions."
                scene="globe"
                colors={{ background: '#05060a', primary: '#8b5cf6', secondary: '#c4b5fd' }}
                focus={[0.76, 0.5]}
            >
                <div className="mt-10 flex flex-wrap items-center gap-3">
                    <a href="#message" className="btn btn-primary">
                        Send us a Message
                        <span aria-hidden>↓</span>
                    </a>
                    <a href={EMAIL_HREF} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                        <Mail aria-hidden className="size-4" />
                        {EMAIL}
                    </a>
                </div>
            </PageHero>

            {/* 01: contact details and the message form. */}
            <section className="py-24 md:py-32">
                <div className="mx-auto max-w-7xl px-6 md:px-10">
                    <SectionHeading
                        index="01"
                        eyebrow="Reach us"
                        title="Get in Touch"
                    />

                    <div className="mt-14 grid gap-6 md:mt-20 lg:grid-cols-12 lg:gap-8">
                        {/* Details and map. */}
                        <div className="flex flex-col gap-4 lg:col-span-5">
                            {DETAILS.map(({ icon: Icon, label, value, href, external }, index) => (
                                <Reveal key={label} delay={index * 0.06} y={20}>
                                    <Panel className="p-6 md:p-7">
                                        <div className="flex items-start gap-5">
                                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line-strong bg-void/60 text-signal-soft">
                                                <Icon aria-hidden className="size-5" strokeWidth={1.6} />
                                            </span>
                                            <div className="min-w-0 pt-0.5">
                                                <h3 className="eyebrow">{label}</h3>
                                                {href ? (
                                                    <a
                                                        href={href}
                                                        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                                        className="mt-2 inline-block break-words text-lg leading-snug text-ink transition-colors duration-300 hover:text-signal-soft"
                                                    >
                                                        {value}
                                                    </a>
                                                ) : (
                                                    <p className="mt-2 text-lg leading-snug text-ink">{value}</p>
                                                )}
                                            </div>
                                        </div>
                                    </Panel>
                                </Reveal>
                            ))}

                            <Reveal delay={0.18} y={20} className="flex-1">
                                <figure className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-line bg-panel">
                                    <iframe
                                        src={MAP_SRC}
                                        title="Map: Innovation Centre, Nigdi, Pune"
                                        width="100%"
                                        height="100%"
                                        style={{ border: 0 }}
                                        allowFullScreen
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                        className="absolute inset-0 h-full w-full grayscale invert contrast-90 opacity-80 transition-opacity duration-500 hover:opacity-95"
                                    />
                                    <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-60" />
                                    <figcaption className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full border border-line bg-void/75 px-3 py-1.5 font-mono text-[0.625rem] uppercase tracking-[0.18em] text-mute backdrop-blur-sm">
                                        <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-signal animate-signal" />
                                        Innovation Centre, Nigdi
                                    </figcaption>
                                </figure>
                            </Reveal>
                        </div>

                        {/* Message form. */}
                        <Reveal delay={0.1} y={20} className="lg:col-span-7">
                            <Panel glow={false} className="h-full scroll-mt-28 p-7 md:p-10" id="message">
                                <p className="eyebrow flex items-center gap-3">
                                    <span className="text-signal-soft">Message</span>
                                    <span aria-hidden className="h-px w-8 bg-line-strong" />
                                    <span>All fields required</span>
                                </p>
                                <h3 className="display mt-5 text-3xl text-ink md:text-4xl">Send us a Message</h3>

                                <form onSubmit={handleSubmit} className="mt-10 space-y-6">
                                    <div className="grid gap-6 md:grid-cols-2">
                                        <div className="space-y-2.5">
                                            <label htmlFor="contact-name" className={LABEL}>Your Name</label>
                                            <input
                                                id="contact-name"
                                                type="text"
                                                name="name"
                                                autoComplete="name"
                                                value={formData.name}
                                                onChange={handleChange}
                                                required
                                                className={FIELD}
                                                placeholder="John Doe"
                                            />
                                        </div>

                                        <div className="space-y-2.5">
                                            <label htmlFor="contact-email" className={LABEL}>Email Address</label>
                                            <input
                                                id="contact-email"
                                                type="email"
                                                name="email"
                                                autoComplete="email"
                                                value={formData.email}
                                                onChange={handleChange}
                                                required
                                                className={FIELD}
                                                placeholder="john@example.com"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2.5">
                                        <label htmlFor="contact-message" className={LABEL}>Message</label>
                                        <textarea
                                            id="contact-message"
                                            name="message"
                                            value={formData.message}
                                            onChange={handleChange}
                                            required
                                            rows={6}
                                            className={`${FIELD} resize-none`}
                                            placeholder="How can we help you?"
                                        />
                                    </div>

                                    <div className="pt-2">
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="btn btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                        >
                                            {loading ? (
                                                <>
                                                    <LoaderCircle aria-hidden className="size-4 animate-spin" />
                                                    Sending Message...
                                                </>
                                            ) : (
                                                <>
                                                    Send Message
                                                    <ArrowRight aria-hidden className="size-4" />
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    <div role="status" aria-live="polite">
                                        {status && (
                                            <div className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-sm font-medium ${STATUS_TONE[tone].className}`}>
                                                <StatusIcon aria-hidden className={`size-4 shrink-0 ${STATUS_TONE[tone].spin ? 'animate-spin' : ''}`} />
                                                {status}
                                            </div>
                                        )}
                                    </div>
                                </form>
                            </Panel>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* 02: the people to contact. */}
            <section className="border-t border-line py-24 md:py-32">
                <div className="mx-auto max-w-7xl px-6 md:px-10">
                    <SectionHeading
                        index="02"
                        eyebrow="People"
                        title={
                            <>
                                Faculty co-ordinators <span className="text-signal-soft">and team leads</span>
                            </>
                        }
                    />

                    <div className="mt-14 space-y-16 md:mt-20 md:space-y-20">
                        {PEOPLE.map(({ label, people }) => (
                            <div key={label} className="grid gap-8 border-t border-line pt-8 lg:grid-cols-12 lg:gap-12">
                                <div className="lg:col-span-3">
                                    <Reveal>
                                        <p className="eyebrow flex items-center gap-3 lg:flex-col lg:items-start lg:gap-4">
                                            <span className="text-signal-soft">{pad(people.length)}</span>
                                            <span>{label}</span>
                                        </p>
                                    </Reveal>
                                </div>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:col-span-9">
                                    {people.map((person, index) => (
                                        <Reveal key={person.name} delay={index * 0.08} y={20}>
                                            <ProfileCard
                                                name={person.name}
                                                title={person.title}
                                                avatarUrl={person.avatarUrl}
                                                email={person.email}
                                                linkedin={person.linkedin}
                                                index={pad(index + 1)}
                                            />
                                        </Reveal>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <Footer />
        </main>
    );
}

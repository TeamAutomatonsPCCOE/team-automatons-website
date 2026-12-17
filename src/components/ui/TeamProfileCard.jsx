'use client';

import { useState } from 'react';
import { getCloudinaryUrl } from '@/lib/cloudinary';

const MailIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
);

const LinkedinIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect width="4" height="12" x="2" y="9" /><circle cx="4" cy="4" r="2" /></svg>
);

const iconButton =
    'inline-flex h-8 w-8 items-center justify-center rounded-full border border-line-strong bg-void/60 text-ink/80 backdrop-blur-md transition-colors duration-300 hover:border-signal-soft/60 hover:bg-signal-deep/70 hover:text-ink';

function initialsOf(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}

/**
 * A member card: a portrait in a hairline frame that warms to full colour on
 * hover, the name, the role in mono, and small links to mail and LinkedIn.
 */
export function TeamProfileCard({ name, role, companyRole, photo, email, linkedin, index }) {
    const [failed, setFailed] = useState(false);
    const optimizedPhoto = getCloudinaryUrl(photo);
    const displayName = name.trim();
    const mailIsWeb = email?.startsWith('http');

    return (
        <article className="group">
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-line bg-panel">
                {failed ? (
                    <div className="grid-lines flex h-full w-full items-center justify-center">
                        <span className="font-mono text-2xl tracking-[0.2em] text-dim">{initialsOf(name)}</span>
                    </div>
                ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={optimizedPhoto || '/team/member.jpg'}
                        alt={displayName}
                        width={500}
                        height={625}
                        loading="lazy"
                        decoding="async"
                        onError={() => setFailed(true)}
                        className="h-full w-full object-cover object-top grayscale-[45%] transition-[transform,filter] duration-700 ease-out-expo group-hover:scale-[1.04] group-hover:grayscale-0"
                    />
                )}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-void/60 to-transparent" />
                {(email || linkedin) && (
                    <div className="absolute bottom-3 right-3 flex gap-1.5">
                        {email && (
                            <a
                                href={mailIsWeb ? email : `mailto:${email}`}
                                {...(mailIsWeb ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                aria-label={`Email ${displayName}`}
                                className={iconButton}
                            >
                                <MailIcon />
                            </a>
                        )}
                        {linkedin && (
                            <a
                                href={linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${displayName} on LinkedIn`}
                                className={iconButton}
                            >
                                <LinkedinIcon />
                            </a>
                        )}
                    </div>
                )}
                {index && (
                    <span aria-hidden className="absolute left-3 top-3 rounded-full bg-void/60 px-2 py-0.5 font-mono text-[0.625rem] tracking-[0.18em] text-mute backdrop-blur-sm">
                        {index}
                    </span>
                )}
            </div>

            <div className="mt-4">
                <h3 className="text-[0.95rem] font-medium leading-snug tracking-tight text-ink">{displayName}</h3>
                <p className="mt-1.5 font-mono text-[0.6875rem] uppercase leading-relaxed tracking-[0.12em] text-mute">{role.trim()}</p>
                {companyRole?.trim() && <p className="mt-2 text-xs leading-relaxed text-mute/80">{companyRole.trim()}</p>}
            </div>
        </article>
    );
}

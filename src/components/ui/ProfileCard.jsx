'use client';

import { useState } from 'react';
import { Mail, Linkedin } from 'lucide-react';

// A faint violet light from above, so cut-out portraits sit on something.
const PORTRAIT_BACKDROP =
    'radial-gradient(120% 80% at 50% 0%, rgb(139 92 246 / 0.16), transparent 60%), linear-gradient(180deg, #11141c, #0b0d13)';

const iconButton =
    'inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-strong text-ink/80 transition-colors duration-300 hover:border-signal-soft/60 hover:bg-signal-deep/60 hover:text-ink';

function initialsOf(name) {
    return name
        .replace(/^Dr\.\s*/i, '')
        .trim()
        .split(/\s+/)
        .filter((part) => /^[a-z]/i.test(part))
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}

/**
 * A contact person: a portrait in a hairline frame that warms to full colour
 * on hover, the name, the role in mono, and links to mail and LinkedIn.
 * `email` may be a web compose link or a bare address.
 */
export default function ProfileCard({ name = '', title = '', avatarUrl, email, linkedin, index, className = '' }) {
    const [failed, setFailed] = useState(false);
    const displayName = name.trim();
    const role = title.trim();
    const mailIsWeb = email?.startsWith('http');

    return (
        <article className={`group ${className}`.trim()}>
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-line bg-panel" style={{ backgroundImage: PORTRAIT_BACKDROP }}>
                {failed || !avatarUrl ? (
                    <div className="grid-lines flex h-full w-full items-center justify-center">
                        <span className="font-mono text-2xl tracking-[0.2em] text-dim">{initialsOf(displayName)}</span>
                    </div>
                ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={avatarUrl}
                        alt={displayName}
                        loading="lazy"
                        decoding="async"
                        onError={() => setFailed(true)}
                        className="h-full w-full object-cover object-top grayscale-[40%] transition-[transform,filter] duration-700 ease-out-expo group-hover:scale-[1.04] group-hover:grayscale-0"
                    />
                )}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-void/70 to-transparent" />
                <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-60" />
                {index && (
                    <span aria-hidden className="absolute left-4 top-4 rounded-full bg-void/60 px-2 py-0.5 font-mono text-[0.625rem] tracking-[0.18em] text-mute backdrop-blur-sm">
                        {index}
                    </span>
                )}
            </div>

            <div className="mt-5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h3 className="text-base font-medium leading-snug tracking-tight text-ink">{displayName}</h3>
                    <p className="mt-1.5 font-mono text-[0.6875rem] uppercase leading-relaxed tracking-[0.14em] text-mute">{role}</p>
                </div>
                {(email || linkedin) && (
                    <div className="flex shrink-0 gap-1.5">
                        {email && (
                            <a
                                href={mailIsWeb ? email : `mailto:${email}`}
                                {...(mailIsWeb ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                aria-label={`Email ${displayName}`}
                                className={iconButton}
                            >
                                <Mail aria-hidden className="size-4" />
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
                                <Linkedin aria-hidden className="size-4" />
                            </a>
                        )}
                    </div>
                )}
            </div>
        </article>
    );
}

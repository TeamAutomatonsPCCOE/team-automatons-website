'use client';

import dynamic from 'next/dynamic';

/*
 * The page heroes, loaded in the browser only and after the page itself:
 * each is a WebGL scene that has nothing to show before then.
 */
export const MustikaSanctuary = dynamic(() => import('./MustikaSanctuary'), { ssr: false });
export const JoinParticles = dynamic(() => import('./JoinParticles'), { ssr: false });
export const SponsorRing = dynamic(() => import('./SponsorRing'), { ssr: false });

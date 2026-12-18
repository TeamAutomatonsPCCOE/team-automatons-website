import { Oswald } from 'next/font/google';

/*
 * The intro film's face for the tagline, a condensed sans drawn into the
 * intro's canvas. Only the intro uses it, so nothing preloads it on every
 * page.
 */

export const taglineFont = Oswald({ weight: '600', subsets: ['latin'], display: 'block', preload: false });

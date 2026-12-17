import { Open_Sans, Oswald } from 'next/font/google';

/*
 * The intro film's two faces, drawn into the intro's canvas: a semibold
 * sans for the wordmark and a condensed one for the tagline. Only the intro
 * uses them, so nothing preloads them on every page.
 */

export const wordFont = Open_Sans({ weight: '600', subsets: ['latin'], display: 'block', preload: false });

export const taglineFont = Oswald({ weight: '600', subsets: ['latin'], display: 'block', preload: false });

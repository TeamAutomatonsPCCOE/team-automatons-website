/*
 * The intro, rebuilt from the team's intro film (1920 by 1080, 4.87 s): when
 * each beat lands, and where everything sits in a frame of that size. The
 * scene scales that frame to the screen.
 */

/**
 * The intro plays on each load of the home page, but no more than `max`
 * times in any `withinMs`: a browser keeps the times it played under `key`.
 */
export const INTRO_REPLAYS = { key: 'introPlays', max: 3, withinMs: 5 * 60 * 1000 };

/** Seconds from the first frame. */
export const INTRO_TIMING = {
    /** The film's length: by now the mark and the tagline stand alone. */
    end: 4.87,
    /** The overlay starts to fade, revealing the page. */
    leaveAt: 5.15,
    /** How long that fade takes. */
    fade: 0.8,
    /** Under reduced motion: no smoke, the final frame, a short hold. */
    reducedLeaveAt: 2.4,
};

/** The film's frame, in its own pixels. */
export const FRAME = { width: 1920, height: 1080 };

/** Where the type sits in the film's frame, in its pixels. */
export const LAYOUT = {
    /** The mark: logo.png's top rows (see teamMark.js), stretched to this box. */
    mark: { left: 825.5, top: 401, width: 403, height: 252 },
    /** "AUTOMATONS" under it, set from its left edge. */
    word: { text: 'AUTOMATONS', left: 825, capTop: 652, capHeight: 27, width: 266 },
    /** The tagline, centred, in condensed capitals leaning forward. */
    tagline: {
        text: '"RISING TO THE CHALLENGE, RAISED BY DREAMS."',
        centre: 957,
        capTop: 735,
        capHeight: 36,
        width: 1030,
        lean: 0.2,
    },
};

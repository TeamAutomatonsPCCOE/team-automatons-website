/*
 * The team's marks, for the scenes that draw them. arc-logo.png is the ARC
 * logo, white on transparent, drawn whole. logo.png is the earlier
 * Automatons logo, kept where the wide ARC logo will not fit: its top rows
 * hold the mark, the rows under them a wordmark too small to draw from.
 */

export const ARC_LOGO_SRC = '/arc-logo.png';
export const LOGO_SRC = '/logo.png';
export const MARK_ROWS = 74;

const loaded = new Map();

/** A logo, loaded once for every scene that draws it. */
function loadLogo(src) {
    if (!loaded.has(src)) {
        const promise = new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = src;
        });
        promise.catch(() => loaded.delete(src));
        loaded.set(src, promise);
    }
    return loaded.get(src);
}

export const loadArcLogo = () => loadLogo(ARC_LOGO_SRC);
export const loadTeamLogo = () => loadLogo(LOGO_SRC);

/** The rows of `image` that hold its mark: the top of logo.png, all of any other. */
const markRows = (image) => (new URL(image.src).pathname === LOGO_SRC ? MARK_ROWS : image.naturalHeight);

/** The mark's width over its height. */
export const markAspect = (image) => image.naturalWidth / markRows(image);

/**
 * `count` points inside the mark, `width` units wide, centred on the origin
 * and given a little depth. `random` returns numbers in [0, 1).
 */
export function sampleMark(image, { count, width, depth = 0.25, random }) {
    const scale = 5;
    const w = image.naturalWidth * scale;
    const h = markRows(image) * scale;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.imageSmoothingEnabled = true;
    context.drawImage(image, 0, 0, image.naturalWidth * scale, image.naturalHeight * scale);
    const { data } = context.getImageData(0, 0, w, h);
    const inside = [];
    for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
            if (data[(y * w + x) * 4 + 3] > 150) inside.push(x, y);
        }
    }
    const points = new Float32Array(count * 3);
    const unit = width / w;
    for (let i = 0; i < count; i += 1) {
        const k = Math.floor(random() * (inside.length / 2)) * 2;
        points[i * 3] = (inside[k] + random() - w / 2) * unit;
        points[i * 3 + 1] = -(inside[k + 1] + random() - h / 2) * unit;
        points[i * 3 + 2] = (random() - 0.5) * depth;
    }
    return points;
}

const smoothstep = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
};

/**
 * The mark in white, `width` pixels wide and sharp-edged. A small logo is
 * enlarged smoothly and its soft edge cut again.
 */
export function crispMark(image, width) {
    const height = Math.round(width / markAspect(image));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, image.naturalWidth, markRows(image), 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height);
    const { data } = pixels;
    for (let i = 0; i < data.length; i += 4) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        data[i + 3] = Math.round(smoothstep(96, 168, data[i + 3]) * 255);
    }
    context.putImageData(pixels, 0, 0);
    return canvas;
}

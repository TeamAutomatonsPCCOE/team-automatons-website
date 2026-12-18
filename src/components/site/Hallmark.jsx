/*
 * A maker's mark: a few columns of dots, drawn faint in the corner of the
 * footer's sign-off, where it reads as texture until you look closely.
 * Each pair of hex digits is one column, its bits the dots from the top.
 */

const COLUMNS = '1f2040201f46494949317f0814224100427f40003649494936';
const ROWS = 7;
const PER_GLYPH = 5;
const PITCH = 2;
const DOT = 1.4;

const dots = [];
for (let i = 0; i < COLUMNS.length / 2; i += 1) {
    const bits = parseInt(COLUMNS.slice(i * 2, i * 2 + 2), 16);
    const x = (i + Math.floor(i / PER_GLYPH)) * PITCH;
    for (let row = 0; row < ROWS; row += 1) {
        if (bits & (1 << row)) dots.push([x, row * PITCH]);
    }
}
const GLYPHS = COLUMNS.length / 2 / PER_GLYPH;
const WIDTH = (GLYPHS * (PER_GLYPH + 1) - 1) * PITCH;
const HEIGHT = ROWS * PITCH;

export function Hallmark({ className = '' }) {
    return (
        <svg
            aria-hidden
            focusable="false"
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
            className={`pointer-events-none select-none ${className}`}
        >
            {dots.map(([x, y]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width={DOT} height={DOT} />
            ))}
        </svg>
    );
}

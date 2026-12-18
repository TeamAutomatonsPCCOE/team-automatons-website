/*
 * A section through the ABU Robocon 2027 field, from its edge to its centre
 * line, at 0.18 px to the millimetre both ways (rulebook V1.1): Level 1 and
 * Level 2, a Complete Tower on each, and the Central Pillar with the Mustika.
 */

const S = 0.18;
const GROUND = 400;
const CENTRE = 680;
const mm = (n) => n * S;

const L1_TOP = GROUND - mm(600);
const L2_TOP = GROUND - mm(900);
const PILLAR_TOP = L2_TOP - mm(800);
const EARTH = mm(350);
const SKY = mm(200);
const BALL = mm(105);

/** A Complete Tower standing on `floor`: two Earth Blocks and a Sky Block with `top` colour up. */
function Tower({ x, floor, top }) {
    return (
        <g>
            <line x1={x - mm(250)} x2={x + mm(250)} y1={floor} y2={floor} className="stroke-emerald-400" strokeWidth="3" />
            {[0, 1].map((i) => (
                <rect
                    key={i}
                    x={x - EARTH / 2}
                    y={floor - EARTH * (i + 1)}
                    width={EARTH}
                    height={EARTH}
                    fill="#7c6a55"
                    fillOpacity="0.55"
                    stroke="#e7d8bf"
                    strokeOpacity="0.35"
                />
            ))}
            <rect x={x - SKY / 2} y={floor - 2 * EARTH - SKY} width={SKY} height={SKY} fill="#a58f72" fillOpacity="0.7" stroke="#e7d8bf" strokeOpacity="0.35" />
            <rect x={x - SKY / 2} y={floor - 2 * EARTH - SKY} width={SKY} height="4" fill={top} />
        </g>
    );
}

function Label({ x, y, children, anchor = 'start', strong = false }) {
    return (
        <text x={x} y={y} textAnchor={anchor} className={strong ? 'fill-signal-soft' : 'fill-mute'} fontSize="15" letterSpacing="1">
            {children}
        </text>
    );
}

export function TowerSection({ className = '' }) {
    const l1Tower = CENTRE - mm(1900);
    const l2Tower = CENTRE - mm(1100);
    return (
        <svg viewBox="0 0 740 430" role="img" aria-labelledby="tower-section-title" className={`h-auto w-full font-mono ${className}`}>
            <title id="tower-section-title">
                Section through the ABU Robocon 2027 field: Level 1 at 600 mm, Level 2 at 900 mm, a tower of two 350 mm Earth Blocks
                and a 200 mm Sky Block on each, and the 800 mm Central Pillar holding the 210 mm Mustika.
            </title>
            <defs>
                <radialGradient id="mustika-glow">
                    <stop offset="0%" stopColor="#f5f3ff" />
                    <stop offset="55%" stopColor="#c4b5fd" />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                </radialGradient>
            </defs>

            {/* The centre line of the field. */}
            <line x1={CENTRE} x2={CENTRE} y1="28" y2="416" className="stroke-signal" strokeOpacity="0.5" strokeDasharray="14 5 3 5" />
            <Label x={CENTRE + 8} y="424">CENTRE</Label>

            {/* Ground, Level 1 and Level 2. */}
            <line x1="0" x2="740" y1={GROUND} y2={GROUND} className="stroke-line-strong" strokeWidth="1.5" />
            <rect x={CENTRE - mm(3000)} y={L1_TOP} width={mm(3000) + 60} height={mm(600)} fill="white" fillOpacity="0.03" className="stroke-signal-soft" strokeOpacity="0.45" />
            <rect x={CENTRE - mm(1500)} y={L2_TOP} width={mm(1500) + 60} height={mm(300)} fill="white" fillOpacity="0.06" className="stroke-signal-soft" strokeOpacity="0.6" />
            <Label x="12" y={GROUND - 12}>GROUND</Label>
            <Label x={CENTRE - mm(3000) + 14} y={GROUND - 16}>LEVEL 1 · 600</Label>
            <Label x={CENTRE - mm(1500) + 14} y={L1_TOP - 14}>LEVEL 2 · 900</Label>

            {/* A tower on each level. */}
            <Tower x={l1Tower} floor={L1_TOP} top="#e2475d" />
            <Tower x={l2Tower} floor={L2_TOP} top="#4f7bf0" />
            <Label x={l1Tower - EARTH / 2 - 10} y={L1_TOP - EARTH + 5} anchor="end">EARTH 350</Label>
            <Label x={l1Tower - SKY / 2 - 10} y={L1_TOP - 2 * EARTH - SKY / 2 + 5} anchor="end">SKY 200</Label>
            <Label x={l1Tower} y={L1_TOP + 22} anchor="middle">SPOT 500</Label>

            {/* The Central Pillar and the Mustika, enshrined. */}
            <rect x={CENTRE - mm(135)} y={PILLAR_TOP} width={mm(270)} height={mm(800)} fill="white" fillOpacity="0.05" className="stroke-signal-soft" strokeOpacity="0.7" />
            <circle cx={CENTRE} cy={PILLAR_TOP - BALL + mm(60)} r={BALL * 2.6} fill="url(#mustika-glow)" opacity="0.35" />
            <circle cx={CENTRE} cy={PILLAR_TOP - BALL + mm(60)} r={BALL} fill="url(#mustika-glow)" />
            <Label x={CENTRE - mm(135) - 10} y={PILLAR_TOP + mm(400)} anchor="end">PILLAR 800</Label>
            <Label x={CENTRE - 10} y={PILLAR_TOP - 2 * BALL - 14} anchor="end" strong>MUSTIKA Ø210</Label>
        </svg>
    );
}

'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges, Environment, Grid, Lightformer, Line } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { useReducedMotion } from 'motion/react';
import { Vector3 } from 'three';
import { HeroCanvas, ViewShift, clamp01, easeOutCubic, usePointer } from './HeroCanvas';

/*
 * ABU Robocon 2027, "The Pursuit of Mustika Nusantara", in metres from the
 * rulebook (V1.1): a 6 m Level 1 standing 600 mm up, a 3 m Level 2 on it at
 * 900 mm, and the 800 mm Central Pillar at its heart. Towers rise on the
 * Building Spots, two Earth Blocks (350 mm) under a Sky Block (200 mm) with
 * red or blue face up, and each lights a line of the old energy grid. Then
 * the Mustika (a 210 mm sphere) crosses from its pillar on the ground to the
 * Central Pillar and the whole grid comes back on. Sizes are the rulebook's;
 * where things stand on the field is drawn freely.
 */

const BACKGROUND = '#05060a';
const FIELD = 5.5;
const L1 = { half: 3, top: 0.6 };
const L2 = { half: 1.5, top: 0.9 };
const PILLAR = { radius: 0.135, height: 0.8 };
const MUSTIKA = 0.105;
/** The ball sits a little way into the pillar's receptacle. */
const SEAT = L2.top + PILLAR.height + MUSTIKA - 0.06;
const GROUND_PILLAR = { z: -4.3, height: 0.5 };
const GROUND_SEAT = GROUND_PILLAR.height + MUSTIKA - 0.06;
const EARTH = 0.35;
const SKY = 0.2;
const SPOT = 0.5;
const RED = '#e2475d';
const BLUE = '#4f7bf0';
const STONE = '#7c6a55';
const CARD = '#a58f72';

/** The towers, in the order they are built: where, on which level, and which colour ends up on top. */
const TOWERS = [
    { x: -1.9, z: 1.7, level: L1.top, red: true },
    { x: 1.9, z: 1.7, level: L1.top, red: false },
    { x: 0, z: 2.25, level: L1.top, red: true, flips: true },
    { x: -0.85, z: 0.85, level: L2.top, red: false },
    { x: 0.85, z: -0.85, level: L2.top, red: true },
];
const EMPTY_SPOTS = [
    [-1.9, -1.7, L1.top],
    [1.9, -1.7, L1.top],
    [0.85, 0.85, L2.top],
    [-0.85, -0.85, L2.top],
];

/* The timeline, in seconds. */
const RISE = 0.2;
const BUILD = 1.8;
const TOWER_GAP = 1;
const BLOCK_GAP = 0.32;
const DROP = 0.45;
const towerStart = (i) => BUILD + i * TOWER_GAP;
const towerDone = (i) => towerStart(i) + 2 * BLOCK_GAP + DROP;
const CARRY = towerDone(TOWERS.length - 1) + 0.4;
const CARRY_TIME = 1.4;
const ENSHRINE = CARRY + CARRY_TIME;
const FLIP_START = ENSHRINE + 2.5;
const FLIP_EVERY = 7;
const FLIP_TIME = 0.7;
const PULSE_SPEED = 1.5;
const RIPPLE_EVERY = 3.2;

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** A Manhattan trace from a tower's spot to the foot of the Central Pillar, up the face of Level 2 if it must. */
function gridPath({ x, z, level }) {
    const lift = 0.014;
    const points = [new Vector3(x, level + lift, z)];
    let px = x;
    let pz = z;
    if (level < L2.top) {
        px = Math.max(-L2.half, Math.min(L2.half, x));
        points.push(new Vector3(px, L1.top + lift, pz));
        pz = Math.max(-L2.half, Math.min(L2.half, z));
        points.push(new Vector3(px, L1.top + lift, pz));
        points.push(new Vector3(px, L2.top + lift, pz));
    }
    if (Math.abs(px) >= Math.abs(pz)) {
        points.push(new Vector3(px, L2.top + lift, 0));
        points.push(new Vector3(Math.sign(px) * PILLAR.radius, L2.top + lift, 0));
    } else {
        points.push(new Vector3(0, L2.top + lift, pz));
        points.push(new Vector3(0, L2.top + lift, Math.sign(pz) * PILLAR.radius));
    }
    const lengths = [0];
    for (let i = 1; i < points.length; i += 1) lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
    return { points, lengths, total: lengths[lengths.length - 1] };
}

function pointAlong(path, distance, out) {
    const { points, lengths } = path;
    let i = 1;
    while (i < lengths.length - 1 && lengths[i] < distance) i += 1;
    const span = lengths[i] - lengths[i - 1] || 1;
    return out.lerpVectors(points[i - 1], points[i], clamp01((distance - lengths[i - 1]) / span));
}

const groundSeat = new Vector3(0, GROUND_SEAT, GROUND_PILLAR.z);
const pillarSeat = new Vector3(0, SEAT, 0);
const carryControl = new Vector3(0, 3.4, -2.4);
const cameraTarget = new Vector3(0, 0.8, 0);
const scratch = new Vector3();

/** Where the carried Mustika is, `p` of the way along its arc from the ground pillar to the Central Pillar. */
function carryPoint(p, out) {
    const a = 1 - p;
    return out
        .copy(groundSeat)
        .multiplyScalar(a * a)
        .addScaledVector(carryControl, 2 * a * p)
        .addScaledVector(pillarSeat, p * p);
}

/** One frame: the platforms, the towers, the grid, the Mustika and the camera. */
function advance({ time, delta, reduced, refs, paths, camera, size, pointer, motion }) {
    const t = reduced ? 99 : time;
    const wide = size.width / size.height > 1.1;
    const { level1, level2, blocks, skies, lines, pulses, carried, spare, glow, ripple } = refs;

    if (level1) level1.position.y = (easeOutCubic(clamp01((t - RISE) / 1)) - 1) * L1.top;
    if (level2) level2.position.y = (easeOutCubic(clamp01((t - RISE - 0.35) / 1)) - 1) * L2.top;

    // Each tower: two Earth Blocks, then its Sky Block, set down from above.
    TOWERS.forEach((tower, i) => {
        for (let b = 0; b < 3; b += 1) {
            const block = b < 2 ? blocks[i * 2 + b] : skies[i];
            if (!block) continue;
            const p = easeOutCubic(clamp01((t - towerStart(i) - b * BLOCK_GAP) / DROP));
            const rest = b < 2 ? tower.level + EARTH * (b + 0.5) : tower.level + 2 * EARTH + SKY / 2;
            block.visible = p > 0;
            block.position.y = rest + (1 - p) * 1.4;
        }
    });

    // One shared tower changes hands now and then: its Sky Block is lifted, turned over and set back.
    const flipping = skies[TOWERS.findIndex((tower) => tower.flips)];
    if (flipping) {
        const since = t - FLIP_START;
        const turns = !reduced && since > 0 ? Math.floor(since / FLIP_EVERY) : 0;
        const p = !reduced && since > 0 ? clamp01((since % FLIP_EVERY) / FLIP_TIME) : 0;
        flipping.rotation.x = (turns + easeInOut(p)) * Math.PI;
        if (t >= towerDone(2)) flipping.position.y += Math.sin(p * Math.PI) * 0.28;
    }

    // The grid: a faint trace once a tower stands, all of it bright once the Mustika is home.
    const online = clamp01((t - ENSHRINE) / 0.6);
    lines.forEach((line, i) => {
        if (!line) return;
        const built = clamp01((t - towerDone(i)) / 0.4);
        line.material.opacity = built * 0.3 + online * 0.55;
    });
    pulses.forEach((pulse, i) => {
        if (!pulse) return;
        const path = paths[i];
        const period = path.total / PULSE_SPEED + 0.7;
        const run = t - ENSHRINE - i * 0.37;
        pulse.visible = !reduced && run > 0 && run % period < path.total / PULSE_SPEED;
        if (pulse.visible) pulse.position.copy(pointAlong(path, (run % period) * PULSE_SPEED, scratch));
    });

    // The Mustika: lifted from its pillar on the ground and carried over to the Central Pillar.
    const carry = easeInOut(clamp01((t - CARRY) / CARRY_TIME));
    if (carried) carryPoint(carry, carried.position);
    // The ground pillar is kept supplied with a new one.
    if (spare) spare.scale.setScalar(Math.max(0.0001, easeOutCubic(clamp01((t - ENSHRINE - 0.6) / 0.8))));
    const breathe = reduced ? 0 : Math.sin(t * 2.2) * 0.5;
    if (glow) {
        glow.position.copy(carried ? carried.position : pillarSeat);
        glow.intensity = 1.5 + online * (5 + breathe * 2);
    }
    if (carried) carried.material.emissiveIntensity = 1.4 + online * (1.6 + breathe);

    // A ripple out across Level 2 as the grid wakes, and every so often after.
    if (ripple) {
        const since = t - ENSHRINE;
        const p = !reduced && since > 0 ? (since % RIPPLE_EVERY) / RIPPLE_EVERY : 1;
        ripple.scale.setScalar(0.2 + p * 2.4);
        ripple.material.opacity = since > 0 ? (1 - p) ** 2 * 0.7 : 0;
    }

    // A slow drift around the field that leans with the cursor.
    const ease = 1 - Math.exp(-delta * 2.2);
    motion.x += ((pointer.inside ? pointer.x : 0) - motion.x) * ease;
    motion.y += ((pointer.inside ? pointer.y : 0) - motion.y) * ease;
    const azimuth = 0.62 + (reduced ? 0 : Math.sin(t * 0.07) * 0.22) + motion.x * 0.16;
    const elevation = 0.52 + motion.y * 0.05;
    const radius = wide ? 22 : 26;
    camera.position.set(
        Math.sin(azimuth) * Math.cos(elevation) * radius,
        Math.sin(elevation) * radius,
        Math.cos(azimuth) * Math.cos(elevation) * radius,
    );
    camera.lookAt(cameraTarget);
}

/** A closed outline on a surface, as [x, z] corners at height y. */
function Outline({ corners, y, color, opacity = 0.7, width = 1.2 }) {
    const points = [...corners, corners[0]].map(([x, z]) => [x, y, z]);
    return <Line points={points} color={color} lineWidth={width} transparent opacity={opacity} />;
}

const square = (x, z, half) => [
    [x - half, z - half],
    [x + half, z - half],
    [x + half, z + half],
    [x - half, z + half],
];

function EarthBlock({ position }) {
    return (
        <mesh position={position}>
            <boxGeometry args={[EARTH, EARTH, EARTH]} />
            <meshStandardMaterial color={STONE} roughness={0.85} metalness={0} />
            <Edges threshold={20} color="#e7d8bf" transparent opacity={0.22} />
        </mesh>
    );
}

/** A Sky Block: card sides, one face red and the opposite face blue. */
function SkyBlock({ red, ...rest }) {
    return (
        <mesh {...rest}>
            <boxGeometry args={[SKY, SKY, SKY]} />
            {[CARD, CARD, red ? RED : BLUE, red ? BLUE : RED, CARD, CARD].map((color, i) => (
                <meshStandardMaterial
                    key={i}
                    attach={`material-${i}`}
                    color={color}
                    roughness={0.6}
                    emissive={i === 2 ? color : '#000000'}
                    emissiveIntensity={i === 2 ? 0.35 : 0}
                />
            ))}
        </mesh>
    );
}

/** The stepped platforms: Level 1 with its stairs and ramps, Level 2, and the Central Pillar. */
function Platforms({ level1, level2 }) {
    const ramp = Math.hypot(3.5, L1.top);
    const slope = Math.atan2(L1.top, 3.5);
    return (
        <>
            <group ref={level1}>
                <mesh position={[0, L1.top / 2, 0]}>
                    <boxGeometry args={[L1.half * 2, L1.top, L1.half * 2]} />
                    <meshStandardMaterial color="#1b1f2f" roughness={0.6} metalness={0.15} />
                    <Edges threshold={20} color="#c4b5fd" transparent opacity={0.45} />
                </mesh>
                {/* Stairs on each side: 150 mm steps, 300 mm deep, 1 m wide. */}
                {[-0.9, 0.9].flatMap((x) =>
                    [1, 2, 3].map((k) => (
                        <mesh key={`${x}-${k}`} position={[x, (0.15 * k) / 2, L1.half + (3 - k) * 0.3 + 0.15]}>
                            <boxGeometry args={[1, 0.15 * k, 0.3]} />
                            <meshStandardMaterial color="#1b1f2f" roughness={0.6} metalness={0.15} />
                            <Edges threshold={20} color="#c4b5fd" transparent opacity={0.3} />
                        </mesh>
                    )),
                )}
                {/* A 3.5 m ramp up each side. */}
                {[-1, 1].map((side) => (
                    <mesh key={side} position={[side * (L1.half + 0.5), L1.top / 2 - 0.03, -0.75]} rotation-x={-slope}>
                        <boxGeometry args={[1, 0.06, ramp]} />
                        <meshStandardMaterial color="#1b1f2f" roughness={0.6} metalness={0.15} />
                        <Edges threshold={20} color="#c4b5fd" transparent opacity={0.3} />
                    </mesh>
                ))}
                {EMPTY_SPOTS.filter(([, , y]) => y === L1.top).map(([x, z]) => (
                    <Outline key={`${x}${z}`} corners={square(x, z, SPOT / 2)} y={L1.top + 0.012} color="#34d399" opacity={0.45} />
                ))}
                {TOWERS.filter((tower) => tower.level === L1.top).map((tower) => (
                    <Outline key={`${tower.x}${tower.z}`} corners={square(tower.x, tower.z, SPOT / 2)} y={L1.top + 0.012} color="#34d399" />
                ))}
                {/* The centre divider across Level 1, either side of Level 2. */}
                <Line points={[[0, L1.top + 0.012, -L1.half], [0, L1.top + 0.012, -L2.half]]} color="#c4b5fd" lineWidth={1} transparent opacity={0.35} />
            </group>

            <group ref={level2}>
                <mesh position={[0, L1.top + (L2.top - L1.top) / 2, 0]}>
                    <boxGeometry args={[L2.half * 2, L2.top - L1.top, L2.half * 2]} />
                    <meshStandardMaterial color="#232840" roughness={0.55} metalness={0.15} />
                    <Edges threshold={20} color="#c4b5fd" transparent opacity={0.6} />
                </mesh>
                <mesh position={[0, L2.top + PILLAR.height / 2, 0]}>
                    <cylinderGeometry args={[PILLAR.radius, PILLAR.radius, PILLAR.height, 40]} />
                    <meshStandardMaterial color="#2c3250" roughness={0.4} metalness={0.3} />
                    <Edges threshold={30} color="#c4b5fd" transparent opacity={0.6} />
                </mesh>
                {EMPTY_SPOTS.filter(([, , y]) => y === L2.top).map(([x, z]) => (
                    <Outline key={`${x}${z}`} corners={square(x, z, SPOT / 2)} y={L2.top + 0.012} color="#34d399" opacity={0.45} />
                ))}
                {TOWERS.filter((tower) => tower.level === L2.top).map((tower) => (
                    <Outline key={`${tower.x}${tower.z}`} corners={square(tower.x, tower.z, SPOT / 2)} y={L2.top + 0.012} color="#34d399" />
                ))}
            </group>
        </>
    );
}

/** The ground: the field's edge, each team's 20 Earth Blocks, the 12 Sky Blocks and the Mustika's own pillar. */
function Ground() {
    const y = 0.012;
    return (
        <group>
            <Outline corners={square(0, 0, FIELD)} y={y} color="#8b5cf6" opacity={0.7} width={1.4} />
            <Line points={[[0, y, -FIELD], [0, y, GROUND_PILLAR.z - 0.5]]} color="#c4b5fd" lineWidth={1} transparent opacity={0.35} />
            <Line points={[[0, y, GROUND_PILLAR.z + 0.5], [0, y, -L1.half]]} color="#c4b5fd" lineWidth={1} transparent opacity={0.35} />

            {/* Storage Areas, 1 m by 2 m: twenty Earth Blocks each, in two layers. */}
            {[-1, 1].map((side) => (
                <group key={side} position={[side * 3.3, 0, 4.2]}>
                    <Outline corners={[[-1, -0.5], [1, -0.5], [1, 0.5], [-1, 0.5]]} y={y} color={side < 0 ? RED : BLUE} opacity={0.6} />
                    {Array.from({ length: 20 }, (_, i) => {
                        const column = i % 5;
                        const row = Math.floor(i / 5) % 2;
                        const layer = Math.floor(i / 10);
                        return <EarthBlock key={i} position={[(column - 2) * 0.39, EARTH * (layer + 0.5), (row - 0.5) * 0.4]} />;
                    })}
                </group>
            ))}

            {/* The Ground Shared Area: twelve Sky Blocks, colours alternating. */}
            <Outline corners={square(0, 4.85, 0.6)} y={y} color="#c4b5fd" opacity={0.55} />
            {Array.from({ length: 12 }, (_, i) => {
                const column = i % 4;
                const row = Math.floor(i / 4);
                return <SkyBlock key={i} red={(column + row) % 2 === 0} position={[(column - 1.5) * 0.3, SKY / 2, 4.55 + row * 0.3]} />;
            })}

            {/* The Mustika Pillar and the shared square around it. */}
            <Outline corners={square(0, GROUND_PILLAR.z, 0.5)} y={y} color="#c4b5fd" opacity={0.55} />
            <mesh position={[0, GROUND_PILLAR.height / 2, GROUND_PILLAR.z]}>
                <cylinderGeometry args={[PILLAR.radius, PILLAR.radius, GROUND_PILLAR.height, 40]} />
                <meshStandardMaterial color="#2c3250" roughness={0.4} metalness={0.3} />
                <Edges threshold={30} color="#c4b5fd" transparent opacity={0.5} />
            </mesh>
        </group>
    );
}

function Sanctuary({ reduced }) {
    const level1 = useRef(null);
    const level2 = useRef(null);
    const blocks = useRef([]);
    const skies = useRef([]);
    const lines = useRef([]);
    const pulses = useRef([]);
    const carried = useRef(null);
    const spare = useRef(null);
    const glow = useRef(null);
    const ripple = useRef(null);
    const motion = useRef({ x: 0, y: 0 });
    const pointer = usePointer();
    const paths = useMemo(() => TOWERS.map(gridPath), []);
    const traces = useMemo(() => paths.map((path) => path.points.map((p) => [p.x, p.y, p.z])), [paths]);

    useFrame((state, delta) => {
        advance({
            time: state.clock.elapsedTime,
            delta,
            reduced,
            refs: {
                level1: level1.current,
                level2: level2.current,
                blocks: blocks.current,
                skies: skies.current,
                lines: lines.current,
                pulses: pulses.current,
                carried: carried.current,
                spare: spare.current,
                glow: glow.current,
                ripple: ripple.current,
            },
            paths,
            camera: state.camera,
            size: state.size,
            pointer: pointer.current,
            motion: motion.current,
        });
    });

    return (
        <group>
            <Ground />
            <Platforms level1={level1} level2={level2} />

            {TOWERS.map((tower, i) => (
                <group key={i}>
                    {[0, 1].map((b) => (
                        <group key={b} ref={(node) => (blocks.current[i * 2 + b] = node)} position={[tower.x, 0, tower.z]} visible={false}>
                            <EarthBlock position={[0, 0, 0]} />
                        </group>
                    ))}
                    <group ref={(node) => (skies.current[i] = node)} position={[tower.x, 0, tower.z]} visible={false}>
                        <SkyBlock red={tower.red} />
                    </group>
                </group>
            ))}

            {traces.map((points, i) => (
                <Line key={i} ref={(node) => (lines.current[i] = node)} points={points} color="#a78bfa" lineWidth={1.6} transparent opacity={0} />
            ))}
            {paths.map((_, i) => (
                <mesh key={i} ref={(node) => (pulses.current[i] = node)} visible={false}>
                    <sphereGeometry args={[0.045, 16, 16]} />
                    <meshBasicMaterial color="#efe7ff" toneMapped={false} />
                </mesh>
            ))}

            <mesh ref={ripple} position={[0, L2.top + 0.02, 0]} rotation-x={-Math.PI / 2}>
                <ringGeometry args={[0.92, 1, 96]} />
                <meshBasicMaterial color="#c4b5fd" transparent opacity={0} toneMapped={false} depthWrite={false} />
            </mesh>

            <mesh ref={carried} position={groundSeat.toArray()}>
                <sphereGeometry args={[MUSTIKA, 40, 40]} />
                <meshStandardMaterial color="#f5f3ff" emissive="#a78bfa" emissiveIntensity={1.4} roughness={0.35} toneMapped={false} />
            </mesh>
            <mesh ref={spare} position={groundSeat.toArray()} scale={0.0001}>
                <sphereGeometry args={[MUSTIKA, 40, 40]} />
                <meshStandardMaterial color="#f5f3ff" emissive="#8b5cf6" emissiveIntensity={0.9} roughness={0.35} toneMapped={false} />
            </mesh>
            <pointLight ref={glow} color="#a78bfa" intensity={1.5} distance={4} decay={2} />
        </group>
    );
}

/** The Robocon hero: the 2027 field, right of the headline. */
export default function MustikaSanctuary() {
    const reduced = useReducedMotion() ?? false;
    return (
        <HeroCanvas camera={{ fov: 30, near: 0.1, far: 120, position: [12, 9, 14] }}>
            <color attach="background" args={[BACKGROUND]} />
            <fog attach="fog" args={[BACKGROUND, 22, 44]} />
            <ViewShift x={0.26} />

            <Environment resolution={256} frames={1}>
                <Lightformer form="rect" intensity={1.6} color="#ffffff" position={[0, 8, 2]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
                <Lightformer form="rect" intensity={2.2} color="#8b5cf6" position={[-8, 2, -3]} rotation-y={Math.PI / 3} scale={[10, 2, 1]} />
                <Lightformer form="rect" intensity={1.2} color="#c7d2fe" position={[8, 2, 4]} rotation-y={-Math.PI / 3} scale={[6, 3, 1]} />
            </Environment>
            <ambientLight intensity={0.18} color="#c4b5fd" />
            <directionalLight position={[-5, 9, 6]} intensity={2} color="#ede9fe" />
            <directionalLight position={[8, 4, -6]} intensity={1.1} color="#8b5cf6" />

            <mesh rotation-x={-Math.PI / 2} position={[0, -0.001, 0]}>
                <planeGeometry args={[120, 120]} />
                <meshStandardMaterial color="#07080d" roughness={0.9} metalness={0} />
            </mesh>
            <Grid
                position={[0, 0.001, 0]}
                args={[60, 60]}
                cellSize={0.5}
                cellThickness={0.5}
                cellColor="#1c2032"
                sectionSize={1}
                sectionThickness={0.9}
                sectionColor="#3d3170"
                fadeDistance={28}
                fadeStrength={1.6}
                infiniteGrid
            />

            <Sanctuary reduced={reduced} />

            <EffectComposer multisampling={4}>
                <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.82} luminanceSmoothing={0.2} radius={0.6} />
                <ToneMapping />
                <Vignette offset={0.3} darkness={0.65} />
            </EffectComposer>
        </HeroCanvas>
    );
}

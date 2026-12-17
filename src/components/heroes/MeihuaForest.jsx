'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges, Environment, Grid, Lightformer, Line } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { useReducedMotion } from 'motion/react';
import { MathUtils, Vector3 } from 'three';
import { HeroCanvas, ViewShift, clamp01, easeOutCubic, usePointer } from './HeroCanvas';

/*
 * The Meihua Forest from ABU Robocon 2026, "Kung Fu Quest": twelve blocks
 * of three heights in a three-by-four grid, with Kung Fu scrolls waiting on
 * some of them. The blocks rise into place, then a robot (a point of light)
 * climbs a route across them and collects each scroll it passes.
 */

const BACKGROUND = '#05060a';
const CELL = 1.25;
const GAP = 0.06;
const LEVELS = [0.42, 0.84, 1.26];
/** Block heights by row (front to back) and column, as indices into LEVELS. */
const LAYOUT = [
    [0, 1, 0],
    [1, 2, 1],
    [2, 0, 1],
    [1, 1, 2],
];
const SCROLLS = [
    [0, 2],
    [1, 0],
    [2, 1],
    [3, 2],
];
const ROUTE = [
    [0, 1],
    [0, 2],
    [1, 2],
    [1, 1],
    [1, 0],
    [2, 0],
    [2, 1],
    [3, 1],
    [3, 2],
];
/** The robot's speed along its route, in scene units a second, and the rest between runs. */
const SPEED = 1.15;
const REST = 1.6;
const RISE_START = 0.2;
const ROUTE_START = 2.4;
const DOT_LIFT = 0.09;

const cellCentre = (row, col) => ({
    x: (col - 1) * CELL,
    z: (1.5 - row) * CELL,
    h: LEVELS[LAYOUT[row][col]],
});

/** A stepped route: across each block's top, down or up at the shared edge. */
function buildRoute() {
    const first = cellCentre(...ROUTE[0]);
    const points = [new Vector3(first.x, DOT_LIFT, first.z + CELL * 1.1)];
    let previous = { x: first.x, z: first.z + CELL, h: 0 };
    ROUTE.forEach(([row, col]) => {
        const cell = cellCentre(row, col);
        const edgeX = (previous.x + cell.x) / 2;
        const edgeZ = (previous.z + cell.z) / 2;
        points.push(new Vector3(edgeX, previous.h + DOT_LIFT, edgeZ));
        points.push(new Vector3(edgeX, cell.h + DOT_LIFT, edgeZ));
        points.push(new Vector3(cell.x, cell.h + DOT_LIFT, cell.z));
        previous = cell;
    });
    const lengths = [0];
    for (let i = 1; i < points.length; i += 1) lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
    return { points, lengths, total: lengths[lengths.length - 1] };
}

function pointAlong(route, distance, out) {
    const { points, lengths } = route;
    let i = 1;
    while (i < lengths.length - 1 && lengths[i] < distance) i += 1;
    const span = lengths[i] - lengths[i - 1] || 1;
    return out.lerpVectors(points[i - 1], points[i], clamp01((distance - lengths[i - 1]) / span));
}

/** How far along the route each scroll's block lies, so it is collected as the robot arrives. */
function scrollStops(route) {
    return SCROLLS.map(([row, col]) => {
        const cell = cellCentre(row, col);
        let best = 0;
        let bestDistance = Infinity;
        route.points.forEach((point, i) => {
            const d = Math.hypot(point.x - cell.x, point.z - cell.z) + Math.abs(point.y - cell.h - DOT_LIFT);
            if (d < bestDistance) {
                bestDistance = d;
                best = route.lengths[i];
            }
        });
        return best;
    });
}

const cameraTarget = new Vector3(0, 0.55, 0);
const dotPosition = new Vector3();

/** One frame: the blocks rising, the scrolls, the robot on its route, and the camera. */
function advance({ time, delta, reduced, blocks, scrolls, dot, light, camera, size, pointer, route, stops, motion }) {
    const t = reduced ? 99 : time;
    const wide = size.width / size.height > 1.1;

    blocks.forEach((block, i) => {
        if (!block) return;
        const [row, col] = [Math.floor(i / 3), i % 3];
        const rise = easeOutCubic(clamp01((t - RISE_START - (row + col) * 0.11) / 1.1));
        block.position.y = (rise - 1) * LEVELS[LAYOUT[row][col]];
    });

    // The robot's run: start, climb, rest, again.
    const runTime = route.total / SPEED;
    const elapsed = t - ROUTE_START;
    const phase = elapsed > 0 ? elapsed % (runTime + REST) : 0;
    const along = reduced ? 0 : Math.min(route.total, phase * SPEED);
    // While the robot rests at the end, the scrolls grow back for the next run.
    const regrow = !reduced && elapsed > 0 && phase > runTime ? easeOutCubic(clamp01((phase - runTime - 0.3) / 0.9)) : 0;
    pointAlong(route, along, dotPosition);
    if (dot) {
        dot.position.copy(dotPosition);
        dot.visible = elapsed > 0 || reduced;
    }
    if (light) {
        light.position.set(dotPosition.x, dotPosition.y + 0.35, dotPosition.z);
        light.intensity = elapsed > 0 && !reduced ? 9 : 0;
    }

    scrolls.forEach((scroll, i) => {
        if (!scroll) return;
        const [row, col] = SCROLLS[i];
        const top = LEVELS[LAYOUT[row][col]];
        const appear = easeOutCubic(clamp01((t - 1.3 - i * 0.12) / 0.8));
        // Collected once the robot has passed its block in this run.
        const taken = !reduced && elapsed > 0 ? easeOutCubic(clamp01((along - stops[i]) / 0.5)) : 0;
        const scale = appear * Math.max(1 - taken, regrow);
        scroll.scale.setScalar(Math.max(scale, 0.0001));
        scroll.position.y = top + 0.26 + Math.sin(t * 1.4 + i) * 0.04 + taken * (1 - regrow) * 0.6;
        scroll.rotation.y = t * 0.5 + i;
    });

    // A slow drift around the forest that leans with the cursor.
    const ease = 1 - Math.exp(-delta * 2.2);
    motion.x += ((pointer.inside ? pointer.x : 0) - motion.x) * ease;
    motion.y += ((pointer.inside ? pointer.y : 0) - motion.y) * ease;
    const azimuth = 0.62 + (reduced ? 0 : Math.sin(t * 0.07) * 0.22) + motion.x * 0.16;
    const elevation = 0.5 + motion.y * 0.05;
    const radius = wide ? 14 : 18;
    camera.position.set(
        Math.sin(azimuth) * Math.cos(elevation) * radius,
        Math.sin(elevation) * radius,
        Math.cos(azimuth) * Math.cos(elevation) * radius,
    );
    camera.lookAt(cameraTarget);
}

function Forest({ reduced }) {
    const blocks = useRef([]);
    const scrolls = useRef([]);
    const dot = useRef(null);
    const light = useRef(null);
    const motion = useRef({ x: 0, y: 0 });
    const pointer = usePointer();
    const route = useMemo(() => buildRoute(), []);
    const stops = useMemo(() => scrollStops(route), [route]);
    const routeLine = useMemo(() => route.points.map((p) => [p.x, p.y - DOT_LIFT + 0.015, p.z]), [route]);

    useFrame((state, delta) => {
        advance({
            time: state.clock.elapsedTime,
            delta,
            reduced,
            blocks: blocks.current,
            scrolls: scrolls.current,
            dot: dot.current,
            light: light.current,
            camera: state.camera,
            size: state.size,
            pointer: pointer.current,
            route,
            stops,
            motion: motion.current,
        });
    });

    return (
        <group>
            {LAYOUT.flatMap((row, r) =>
                row.map((level, c) => {
                    const { x, z } = cellCentre(r, c);
                    const h = LEVELS[level];
                    const i = r * 3 + c;
                    return (
                        <group key={i} position={[x, -h, z]} ref={(node) => (blocks.current[i] = node)}>
                            <mesh position={[0, h / 2, 0]}>
                                <boxGeometry args={[CELL - GAP, h, CELL - GAP]} />
                                <meshStandardMaterial attach="material" color="#1e2233" roughness={0.55} metalness={0.15} envMapIntensity={1} />
                                <Edges threshold={20} color="#c4b5fd" transparent opacity={0.5} />
                            </mesh>
                            {/* A lighter top, where the robots stand. */}
                            <mesh position={[0, h + 0.002, 0]} rotation-x={-Math.PI / 2}>
                                <planeGeometry args={[CELL - GAP - 0.08, CELL - GAP - 0.08]} />
                                <meshStandardMaterial color="#4a4f6b" emissive="#1d1638" emissiveIntensity={0.6} roughness={0.35} metalness={0.1} />
                            </mesh>
                        </group>
                    );
                }),
            )}

            {SCROLLS.map(([row, col], i) => {
                const { x, z } = cellCentre(row, col);
                return (
                    <group key={i} position={[x, 0, z]} ref={(node) => (scrolls.current[i] = node)} scale={0.0001}>
                        <mesh rotation-z={Math.PI / 2}>
                            <cylinderGeometry args={[0.1, 0.1, 0.5, 24]} />
                            <meshStandardMaterial color="#efe7ff" emissive="#8b5cf6" emissiveIntensity={1.4} roughness={0.4} toneMapped={false} />
                        </mesh>
                        {[-1, 1].map((side) => (
                            <mesh key={side} position={[side * 0.28, 0, 0]} rotation-z={Math.PI / 2}>
                                <cylinderGeometry args={[0.125, 0.125, 0.06, 24]} />
                                <meshStandardMaterial color="#2a2140" roughness={0.5} metalness={0.4} />
                            </mesh>
                        ))}
                    </group>
                );
            })}

            <Line points={routeLine} color="#8b5cf6" lineWidth={1.2} dashed dashSize={0.12} gapSize={0.09} transparent opacity={0.55} />

            <mesh ref={dot} visible={false}>
                <sphereGeometry args={[0.085, 24, 24]} />
                <meshBasicMaterial color="#e9d5ff" toneMapped={false} />
            </mesh>
            <pointLight ref={light} color="#a78bfa" intensity={0} distance={3.2} decay={2} />
        </group>
    );
}

/** The forest's boundary and the start zone the robot sets off from, marked on the floor. */
function ArenaMarkings() {
    const x = 1.5 * CELL + 0.45;
    const front = 2 * CELL + 0.45;
    const back = -2 * CELL - 0.45;
    const y = 0.012;
    const start = { x: 0, z: 2 * CELL + 1.15, half: 0.42 };
    return (
        <group>
            <Line
                points={[[-x, y, front], [x, y, front], [x, y, back], [-x, y, back], [-x, y, front]]}
                color="#8b5cf6"
                lineWidth={1.4}
                transparent
                opacity={0.7}
            />
            <Line
                points={[
                    [start.x - start.half, y, start.z - start.half],
                    [start.x + start.half, y, start.z - start.half],
                    [start.x + start.half, y, start.z + start.half],
                    [start.x - start.half, y, start.z + start.half],
                    [start.x - start.half, y, start.z - start.half],
                ]}
                color="#c4b5fd"
                lineWidth={1.4}
                transparent
                opacity={0.8}
            />
        </group>
    );
}

/** The Robocon hero: the Meihua Forest, right of the headline. */
export default function MeihuaForest() {
    const reduced = useReducedMotion() ?? false;
    return (
        <HeroCanvas camera={{ fov: 30, near: 0.1, far: 80, position: [6, 5, 8] }}>
            <color attach="background" args={[BACKGROUND]} />
            <fog attach="fog" args={[BACKGROUND, 16, 32]} />
            <ViewShift x={0.24} />

            <Environment resolution={256} frames={1}>
                <Lightformer form="rect" intensity={1.6} color="#ffffff" position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
                <Lightformer form="rect" intensity={2.2} color="#8b5cf6" position={[-6, 2, -3]} rotation-y={Math.PI / 3} scale={[8, 2, 1]} />
                <Lightformer form="rect" intensity={1.2} color="#c7d2fe" position={[6, 2, 4]} rotation-y={-Math.PI / 3} scale={[5, 3, 1]} />
            </Environment>
            <ambientLight intensity={0.15} color="#c4b5fd" />
            <directionalLight position={[-4, 7, 5]} intensity={2} color="#ede9fe" />
            <directionalLight position={[6, 3, -5]} intensity={1.1} color="#8b5cf6" />

            {/* The arena floor: dark, with the field's grid fading into the distance. */}
            <mesh rotation-x={-Math.PI / 2} position={[0, -0.001, 0]}>
                <planeGeometry args={[80, 80]} />
                <meshStandardMaterial color="#07080d" roughness={0.9} metalness={0} />
            </mesh>
            <Grid
                position={[0, 0.001, 0]}
                args={[40, 40]}
                cellSize={CELL / 2}
                cellThickness={0.5}
                cellColor="#202436"
                sectionSize={CELL}
                sectionThickness={0.9}
                sectionColor="#4a3a86"
                fadeDistance={20}
                fadeStrength={1.6}
                infiniteGrid
            />

            <ArenaMarkings />
            <Forest reduced={reduced} />

            <EffectComposer multisampling={4}>
                <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.82} luminanceSmoothing={0.2} radius={0.6} />
                <ToneMapping />
                <Vignette offset={0.3} darkness={0.65} />
            </EffectComposer>
        </HeroCanvas>
    );
}

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useReducedMotion } from 'motion/react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { loadTeamLogo, sampleMark } from '@/components/scene/teamMark';
import { HeroCanvas, ViewShift, seeded, usePointer } from './HeroCanvas';

/*
 * Joining the team: points of light drift in from every side and settle into
 * the Team Automatons mark. The cursor parts them as it passes; they close
 * again behind it.
 */

const BACKGROUND = '#05060a';
const COUNT = 7000;
/** The mark's width in scene units. */
const WIDTH = 5.6;

/** Points inside the mark, in scene units, centred on the origin. */
async function sampleTargets() {
    const image = await loadTeamLogo();
    return sampleMark(image, { count: COUNT, width: WIDTH, random: seeded(11) });
}

function buildGeometry(targets) {
    const random = seeded(29);
    const starts = new Float32Array(COUNT * 3);
    const delays = new Float32Array(COUNT);
    const seeds = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i += 1) {
        // From all around: a wide shell, mostly to the sides and behind.
        const theta = random() * Math.PI * 2;
        const phi = Math.acos(random() * 2 - 1);
        const r = 7 + random() * 9;
        starts[i * 3] = Math.sin(phi) * Math.cos(theta) * r * 1.4;
        starts[i * 3 + 1] = Math.cos(phi) * r * 0.7;
        starts[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r - 4;
        // Arrive in a loose sweep from the left edge of the mark to the right.
        delays[i] = (targets[i * 3] / WIDTH + 0.5) * 0.9 + random() * 0.9;
        seeds[i] = random();
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(targets, 3));
    geometry.setAttribute('aStart', new BufferAttribute(starts, 3));
    geometry.setAttribute('aDelay', new BufferAttribute(delays, 1));
    geometry.setAttribute('aSeed', new BufferAttribute(seeds, 1));
    return geometry;
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixel;
  uniform vec3 uPointer;
  uniform float uPush;
  attribute vec3 aStart;
  attribute float aDelay;
  attribute float aSeed;
  varying float vSettle;
  varying float vShade;

  void main() {
    float t = clamp((uTime - aDelay) / 2.4, 0.0, 1.0);
    float settle = 1.0 - pow(1.0 - t, 4.0);
    vec3 p = mix(aStart, position, settle);

    // Never quite still: a slow shimmer once settled, a wider drift on the way in.
    float s = aSeed * 6.2831;
    p += vec3(sin(uTime * 0.7 + s), cos(uTime * 0.6 + s * 1.7), sin(uTime * 0.5 + s * 0.6)) * mix(0.4, 0.03, settle);

    // The cursor parts the points it passes.
    vec2 away = p.xy - uPointer.xy;
    float d = length(away);
    p.xy += normalize(away + 1e-4) * uPush * exp(-d * d * 1.6) * 0.75 * settle;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (0.7 + fract(aSeed * 13.7) * 1.1) * uPixel * 30.0 / -mv.z;
    vSettle = settle;
    vShade = clamp(position.y / 4.0 + 0.5, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uLow;
  uniform vec3 uHigh;
  varying float vSettle;
  varying float vShade;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    float disc = smoothstep(0.5, 0.0, r);
    float core = smoothstep(0.18, 0.0, r);
    vec3 color = mix(uLow, uHigh, vShade) + core * 0.5;
    gl_FragColor = vec4(color, disc * (0.35 + 0.65 * vSettle));
  }
`;

const plane = new Plane(new Vector3(0, 0, 1), 0);
const raycaster = new Raycaster();
const ndc = new Vector2();
const hit = new Vector3();

/** One frame: time, the cursor's place on the mark's plane, and how hard it pushes. */
function advance({ material, start, clock, reduced, pointer, camera, motion, delta, group }) {
    const uniforms = material.uniforms;
    uniforms.uTime.value = reduced ? 99 : clock - start;
    const active = pointer.inside && !reduced;
    if (active) {
        ndc.set(pointer.x, pointer.y);
        raycaster.setFromCamera(ndc, camera);
        if (raycaster.ray.intersectPlane(plane, hit)) uniforms.uPointer.value.lerp(hit, 1 - Math.exp(-delta * 10));
    }
    const target = active ? 1 : 0;
    uniforms.uPush.value += (target - uniforms.uPush.value) * (1 - Math.exp(-delta * 3));
    // A gentle turn toward the cursor.
    motion.x += ((active ? pointer.x : 0) - motion.x) * (1 - Math.exp(-delta * 2));
    motion.y += ((active ? pointer.y : 0) - motion.y) * (1 - Math.exp(-delta * 2));
    if (group) {
        group.rotation.y = motion.x * 0.18;
        group.rotation.x = -motion.y * 0.1;
    }
}

function Mark({ reduced }) {
    const [targets, setTargets] = useState(null);
    const material = useRef(null);
    const group = useRef(null);
    const start = useRef(null);
    const motion = useRef({ x: 0, y: 0 });
    const pointer = usePointer();

    useEffect(() => {
        let cancelled = false;
        sampleTargets()
            .then((points) => !cancelled && setTargets(points))
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    const geometry = useMemo(() => (targets ? buildGeometry(targets) : null), [targets]);
    useEffect(() => () => geometry?.dispose(), [geometry]);

    const uniforms = useMemo(
        () => ({
            uTime: { value: 0 },
            uPixel: { value: 1 },
            uPointer: { value: new Vector3(99, 99, 0) },
            uPush: { value: 0 },
            uLow: { value: new Color('#7c3aed') },
            uHigh: { value: new Color('#ede9fe') },
        }),
        [],
    );

    useFrame((state, delta) => {
        if (!material.current) return;
        if (start.current === null) start.current = state.clock.elapsedTime;
        material.current.uniforms.uPixel.value = state.gl.getPixelRatio();
        advance({
            material: material.current,
            start: start.current,
            clock: state.clock.elapsedTime,
            reduced,
            pointer: pointer.current,
            camera: state.camera,
            motion: motion.current,
            delta,
            group: group.current,
        });
    });

    if (!geometry) return null;
    return (
        <group ref={group}>
            <points geometry={geometry} frustumCulled={false}>
                <shaderMaterial
                    ref={material}
                    uniforms={uniforms}
                    vertexShader={vertexShader}
                    fragmentShader={fragmentShader}
                    transparent
                    depthWrite={false}
                    blending={AdditiveBlending}
                />
            </points>
        </group>
    );
}

/** The Recruitment hero. */
export default function JoinParticles() {
    const reduced = useReducedMotion() ?? false;
    return (
        <HeroCanvas camera={{ fov: 35, near: 0.1, far: 80, position: [0, 0, 12] }}>
            <color attach="background" args={[BACKGROUND]} />
            <ViewShift x={0.28} />
            <Mark reduced={reduced} />
        </HeroCanvas>
    );
}

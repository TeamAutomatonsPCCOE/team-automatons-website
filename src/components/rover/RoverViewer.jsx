'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF, useProgress } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { useReducedMotion } from 'motion/react';
import { Box3, MathUtils, Mesh, Vector3 } from 'three';
import { applyScanToMaterial, createHologramMaterial, createScanUniforms } from './materials';

const ROVER_URL = '/irc/kartikeya.glb';
const BACKGROUND = '#05060a';
/** The rover's length in scene units once normalised. */
const ROVER_LENGTH = 4.2;
/** The point the camera orbits: about halfway up the rover (it stands about 2.1 units tall). */
const TARGET = [0, 1, 0];
/** Turntable speed once the visitor lets go (OrbitControls units, about two minutes a turn). */
const SPIN = 0.5;
/** How long the turntable waits after a drag before it starts again, in seconds. */
const SPIN_DELAY = 1.6;

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Clones the rover, leaves out the carpet and label it was modelled on,
 * gives every mesh a hologram twin for the opening scan, and normalises it:
 * longest horizontal side to ROVER_LENGTH, centred, wheels on y = 0.
 */
function prepareRover(scene, uniforms) {
    const copy = scene.clone(true);
    const hologram = createHologramMaterial(uniforms);

    // Collect first, then change: the twins added below are meshes too, and
    // adding them while traversing would never end.
    const meshes = [];
    copy.traverse((child) => {
        if (child.isMesh) meshes.push(child);
    });
    const hidden = [];
    meshes.forEach((child) => {
        if (/fabric|^text/i.test(child.name)) {
            hidden.push(child);
            return;
        }
        child.material = Array.isArray(child.material) ? child.material.map((m) => m.clone()) : child.material.clone();
        (Array.isArray(child.material) ? child.material : [child.material]).forEach((m) => {
            m.envMapIntensity = 1.2;
            applyScanToMaterial(m, uniforms);
        });
        child.castShadow = false;
        child.receiveShadow = false;
        const twin = new Mesh(child.geometry, hologram);
        twin.name = `${child.name}-hologram`;
        twin.frustumCulled = false;
        twin.renderOrder = 2;
        child.add(twin);
    });
    // Removed rather than hidden, so they do not count towards the bounding box.
    hidden.forEach((mesh) => mesh.removeFromParent());

    copy.updateMatrixWorld(true);
    const box = new Box3().setFromObject(copy, true);
    const size = box.getSize(new Vector3());
    copy.scale.setScalar(ROVER_LENGTH / Math.max(size.x, size.z));
    copy.updateMatrixWorld(true);
    box.setFromObject(copy, true);
    const centre = box.getCenter(new Vector3());
    copy.position.set(-centre.x, -box.min.y, -centre.z);
    copy.updateMatrixWorld(true);
    box.setFromObject(copy, true);

    // The scan runs along the rover's length.
    const scaled = box.getSize(new Vector3());
    const alongX = scaled.x >= scaled.z;
    uniforms.uAxis.value.set(alongX ? 1 : 0, 0, alongX ? 0 : 1);
    uniforms.uRange.value.set(alongX ? box.min.x : box.min.z, alongX ? box.max.x : box.max.z, 0);
    return { object: copy, hologram };
}

/** One frame of the opening scan, hologram to machine. */
function advanceScan(uniforms, intro, root, delta) {
    uniforms.uTime.value += delta;
    uniforms.uScan.value = easeInOut(intro);
    if (root) uniforms.uRootInverse.value.copy(root.matrixWorld).invert();
}

/**
 * Keeps the rover framed as the canvas changes size. On wide screens the
 * view is shifted so the rover stands right of the headline; on narrow ones
 * it drops below the copy and the camera steps back until it fits. The fog
 * follows the camera, so the floor always fades out just behind the rover.
 */
const orbitDirection = new Vector3();
const orbitTarget = new Vector3(...TARGET);
function frameCamera(camera, scene, width, height) {
    if (!width || !height) return;
    const aspect = width / height;
    const wide = aspect > 1.1;
    const tanHalf = Math.tan(MathUtils.degToRad(camera.fov / 2));
    // Room for the rover's length as it turns, in the share of the screen it gets.
    const byWidth = 5.4 / (2 * tanHalf * aspect * (wide ? 0.5 : 0.8));
    const byHeight = 3.2 / (2 * tanHalf * (wide ? 0.62 : 0.5));
    const distance = Math.max(byWidth, byHeight);

    orbitDirection.copy(camera.position).sub(orbitTarget);
    if (orbitDirection.lengthSq() < 1e-6) orbitDirection.set(0.55, 0.31, 0.78);
    orbitDirection.normalize();
    camera.position.copy(orbitTarget).addScaledVector(orbitDirection, distance);
    camera.setViewOffset(width, height, wide ? -width * 0.2 : 0, wide ? 0 : -height * 0.24, width, height);

    if (scene.fog) {
        scene.fog.near = distance + 1.5;
        scene.fog.far = distance + 16;
    }
}

/**
 * Eases the turntable to a stop while the visitor drags and back up a moment
 * after they let go. Touch keeps vertical swipes for scrolling the page:
 * a horizontal swipe turns the rover, a vertical one moves on down.
 */
function steerControls(controls, spin, delta, held, sinceRelease, reducedMotion) {
    if (!controls) return;
    const element = controls.domElement;
    if (element && element.style.touchAction !== 'pan-y') element.style.touchAction = 'pan-y';
    const wanted = !reducedMotion && !held && sinceRelease > SPIN_DELAY ? 1 : 0;
    spin.current += (wanted - spin.current) * Math.min(1, delta * (wanted ? 0.9 : 6));
    controls.autoRotate = !reducedMotion;
    // OrbitControls turns a fixed angle each frame; scale it so the pace holds at any refresh rate.
    controls.autoRotateSpeed = SPIN * spin.current * Math.min(delta * 60, 3);
}

function Rover({ uniforms, reducedMotion, onReady }) {
    const { scene } = useGLTF(ROVER_URL);
    const root = useRef(null);
    const intro = useRef(reducedMotion ? 1 : 0);
    const model = useMemo(() => prepareRover(scene, uniforms), [scene, uniforms]);

    useEffect(() => () => model.hologram.dispose(), [model]);
    useEffect(() => {
        onReady?.();
    }, [onReady]);

    useFrame((_, rawDelta) => {
        const delta = Math.min(rawDelta, 0.05);
        if (intro.current < 1) intro.current = Math.min(1, intro.current + delta / 2.6);
        advanceScan(uniforms, intro.current, root.current, delta);
    });

    return (
        <group ref={root}>
            <primitive object={model.object} />
        </group>
    );
}

function Framing() {
    const camera = useThree((state) => state.camera);
    const scene = useThree((state) => state.scene);
    const width = useThree((state) => state.size.width);
    const height = useThree((state) => state.size.height);
    useEffect(() => {
        frameCamera(camera, scene, width, height);
    }, [camera, scene, width, height]);
    return null;
}

function Controls({ reducedMotion }) {
    const controls = useRef(null);
    const spin = useRef(0);
    const held = useRef(false);
    const releasedAt = useRef(-Infinity);

    useFrame((_, rawDelta) => {
        const sinceRelease = performance.now() / 1000 - releasedAt.current;
        steerControls(controls.current, spin, Math.min(rawDelta, 0.05), held.current, sinceRelease, reducedMotion);
    });

    return (
        <OrbitControls
            ref={controls}
            makeDefault
            target={TARGET}
            enableZoom={false}
            enablePan={false}
            enableDamping
            dampingFactor={0.07}
            rotateSpeed={0.6}
            minPolarAngle={0.5}
            maxPolarAngle={1.42}
            onStart={() => {
                held.current = true;
            }}
            onEnd={() => {
                held.current = false;
                releasedAt.current = performance.now() / 1000;
            }}
        />
    );
}

/** A dark ground lit warm by the low sun, fading into the fog. */
function Ground() {
    return (
        <mesh rotation-x={-Math.PI / 2}>
            <circleGeometry args={[60, 72]} />
            <meshStandardMaterial color="#120d0c" roughness={0.94} metalness={0} envMapIntensity={0.35} />
        </mesh>
    );
}

/** Mars at dusk, built in place so nothing is fetched for it. */
function Dusk() {
    return (
        <>
            <Environment resolution={256} frames={1}>
                <Lightformer form="rect" intensity={1.1} color="#ffd9c7" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[9, 9, 1]} />
                <Lightformer form="rect" intensity={4.2} color="#ff6b3d" position={[-7, 1.4, -4]} rotation-y={Math.PI / 3} scale={[10, 1.8, 1]} />
                <Lightformer form="rect" intensity={1.4} color="#ffb08f" position={[0, 2, -8]} scale={[9, 2, 1]} />
                <Lightformer form="rect" intensity={1.5} color="#9aa8ff" position={[7, 2.5, 4]} rotation-y={-Math.PI / 3} scale={[6, 3, 1]} />
                <Lightformer form="ring" intensity={0.8} color="#8b5cf6" position={[6, 1, -6]} scale={3} />
            </Environment>
            <ambientLight intensity={0.12} color="#c7d2fe" />
            {/* Warm rim from the setting sun, behind and to the left. */}
            <directionalLight position={[-6, 2.4, -6]} intensity={3.2} color="#ff6b3d" />
            {/* Soft key from the front. */}
            <directionalLight position={[5, 7, 5]} intensity={1.25} color="#ffd2bd" />
            {/* Cool fill from the sky on the other side. */}
            <directionalLight position={[-6, 4, 6]} intensity={0.7} color="#8a9bff" />
        </>
    );
}

/**
 * Kartikeya 2.0 on a Martian floor at dusk. Drag to turn it; it turns slowly
 * on its own otherwise. It renders only while on screen, and holds still for
 * visitors who prefer reduced motion.
 */
export default function RoverViewer({ className = '' }) {
    const wrap = useRef(null);
    const reducedMotion = useReducedMotion() ?? false;
    const [active, setActive] = useState(true);
    const [ready, setReady] = useState(false);
    const { progress } = useProgress();

    const uniforms = useMemo(() => {
        const scan = createScanUniforms(reducedMotion ? 1 : 0);
        // A Mars-orange seam where hologram turns to machine.
        scan.uEdge.value.set('#ffb08f');
        return scan;
    }, [reducedMotion]);

    useEffect(() => {
        const el = wrap.current;
        if (!el) return undefined;
        const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: '120px' });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const onReady = useCallback(() => setReady(true), []);

    return (
        <div ref={wrap} className={`relative h-full w-full ${className}`}>
            <Canvas
                dpr={[1, 1.6]}
                frameloop={active ? 'always' : 'never'}
                gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }}
                camera={{ fov: 30, near: 0.1, far: 120, position: [6.2, 3.8, 8.6] }}
                className="cursor-grab active:cursor-grabbing"
                role="img"
                aria-label="Kartikeya 2.0, the team's rover, in 3D. Drag to turn it."
                fallback={<div className="h-full w-full bg-[radial-gradient(ellipse_at_70%_60%,rgb(255_107_61/0.16),transparent_60%)]" />}
            >
                <color attach="background" args={[BACKGROUND]} />
                <fog attach="fog" args={[BACKGROUND, 12, 28]} />
                <Dusk />
                <Ground />
                <Suspense fallback={null}>
                    <Rover uniforms={uniforms} reducedMotion={reducedMotion} onReady={onReady} />
                    {/* Inside the same boundary, so its single frame is drawn with the rover in place. */}
                    <ContactShadows position={[0, 0.005, 0]} scale={9} resolution={512} blur={2.6} far={2.4} opacity={0.8} color="#000000" frames={1} />
                </Suspense>
                <Framing />
                <Controls reducedMotion={reducedMotion} />
                <EffectComposer multisampling={4}>
                    <Bloom mipmapBlur intensity={0.7} luminanceThreshold={0.86} luminanceSmoothing={0.18} radius={0.65} />
                    <ToneMapping />
                    <Vignette offset={0.28} darkness={0.7} />
                </EffectComposer>
            </Canvas>

            {/* The floor fades into the page, and the status line sits on top of it. */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-void to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto flex max-w-7xl justify-end px-6 md:bottom-8 md:px-10">
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-mute">
                    {ready ? (
                        <span className="flex items-center gap-2.5">
                            <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-mars" />
                            Drag to rotate
                        </span>
                    ) : (
                        `Loading Kartikeya 2.0 · ${Math.round(progress)}%`
                    )}
                </p>
            </div>
        </div>
    );
}

useGLTF.preload(ROVER_URL);

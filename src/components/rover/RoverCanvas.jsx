'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF, useProgress } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { AdditiveBlending, Box3, Color, MathUtils, Mesh, Vector3 } from 'three';
import { applyScanToMaterial, createHologramMaterial, createScanUniforms } from './materials';

export const ROVER_URL = '/irc/kartikeya.glb';
const BACKGROUND = '#05060a';
/** The rover's length in scene units once normalised. */
const ROVER_LENGTH = 4.2;

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * The rover, normalised to a known size and standing on the floor, with its
 * hologram twin. The carpet and the label it was modelled on are left out.
 */
function Rover({ uniforms, onReady }) {
    const { scene } = useGLTF(ROVER_URL);
    const root = useRef(null);

    const model = useMemo(() => {
        const copy = scene.clone(true);
        const hologram = createHologramMaterial(uniforms);
        // Collect first: the hologram twins added below are meshes too, and
        // traversing while adding them would never end.
        const meshes = [];
        copy.traverse((child) => child.isMesh && meshes.push(child));
        const hidden = [];
        meshes.forEach((child) => {
            if (/fabric|^text/i.test(child.name)) {
                hidden.push(child);
                return;
            }
            child.material = Array.isArray(child.material) ? child.material.map((m) => m.clone()) : child.material.clone();
            (Array.isArray(child.material) ? child.material : [child.material]).forEach((m) => {
                m.envMapIntensity = 1.15;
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
        hidden.forEach((mesh) => mesh.removeFromParent());

        // Normalise: longest horizontal side to ROVER_LENGTH, centred, wheels on y = 0.
        copy.updateMatrixWorld(true);
        const box = new Box3().setFromObject(copy, true);
        const size = box.getSize(new Vector3());
        const scale = ROVER_LENGTH / Math.max(size.x, size.z);
        copy.scale.setScalar(scale);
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
        return { object: copy, height: scaled.y, hologram };
    }, [scene, uniforms]);

    useEffect(() => {
        onReady?.(model.height);
        return () => model.hologram.dispose();
    }, [model, onReady]);

    // The scan works in the turntable's space, so the line turns with the rover.
    useFrame(() => {
        if (root.current) uniforms.uRootInverse.value.copy(root.current.matrixWorld).invert();
    });

    return (
        <group ref={root}>
            <primitive object={model.object} />
        </group>
    );
}

/** A dark floor with a blueprint grid that fades out with distance, and a pool of light under the rover. */
function Floor() {
    const material = useMemo(
        () => ({
            uniforms: {
                uColor: { value: new Color('#8b5cf6') },
                uBg: { value: new Color(BACKGROUND) },
            },
            vertexShader: /* glsl */ `
        varying vec3 vWorld;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
            fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uBg;
        varying vec3 vWorld;
        float gridLine(vec2 p, float size, float width) {
          vec2 g = abs(fract(p / size - 0.5) - 0.5) / fwidth(p / size);
          return 1.0 - min(min(g.x, g.y) / width, 1.0);
        }
        void main() {
          float d = length(vWorld.xz);
          float minor = gridLine(vWorld.xz, 0.5, 1.0) * 0.35;
          float major = gridLine(vWorld.xz, 2.5, 1.2);
          float fade = 1.0 - smoothstep(2.0, 13.0, d);
          float pool = exp(-d * d * 0.09);
          vec3 color = uBg + uColor * (max(minor, major) * 0.22 * fade + pool * 0.05);
          // A soft contact shadow, darker than the floor around it.
          color *= 1.0 - 0.75 * exp(-pow(d / 2.1, 2.0) * 1.6);
          gl_FragColor = vec4(color, 1.0);
        }
      `,
        }),
        [],
    );
    return (
        <mesh rotation-x={-Math.PI / 2} position-y={-0.002}>
            <planeGeometry args={[80, 80]} />
            <shaderMaterial args={[material]} />
        </mesh>
    );
}

/** A small seeded generator, so the dust lands in the same places on every render. */
function seeded(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Fine dust drifting up through the light. */
function Dust({ count = 520 }) {
    const material = useRef(null);
    const positions = useMemo(() => {
        const random = seeded(7);
        const array = new Float32Array(count * 3);
        for (let i = 0; i < count; i += 1) {
            array[i * 3] = (random() - 0.5) * 18;
            array[i * 3 + 1] = random() * 6;
            array[i * 3 + 2] = (random() - 0.5) * 14;
        }
        return array;
    }, [count]);
    useFrame((_, delta) => {
        if (material.current) material.current.uniforms.uTime.value += delta;
    });
    return (
        <points>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[positions, 3]} />
            </bufferGeometry>
            <shaderMaterial
                ref={material}
                transparent
                depthWrite={false}
                blending={AdditiveBlending}
                uniforms={{ uTime: { value: 0 }, uColor: { value: new Color('#c4b5fd') } }}
                vertexShader={/* glsl */ `
          uniform float uTime;
          varying float vAlpha;
          void main() {
            vec3 p = position;
            p.y = mod(p.y + uTime * (0.08 + fract(position.x * 7.13) * 0.12), 6.0);
            p.x += sin(uTime * 0.3 + position.z) * 0.25;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (1.2 + fract(position.z * 3.7) * 2.2) * (14.0 / -mv.z);
            vAlpha = smoothstep(0.0, 0.8, p.y) * (1.0 - smoothstep(4.5, 6.0, p.y));
            gl_Position = projectionMatrix * mv;
          }
        `}
                fragmentShader={/* glsl */ `
          uniform vec3 uColor;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.0, d) * vAlpha * 0.55;
            gl_FragColor = vec4(uColor * a, a);
          }
        `}
            />
        </points>
    );
}

/**
 * One frame of everything that moves: the opening scan, the turntable, the
 * camera's response to the cursor and to scroll, and the scan back to
 * hologram as the hero scrolls away. Kept outside the components: it is
 * imperative three.js work on objects the scene owns.
 */
function advance({ delta, uniforms, motion, camera, size, progress, reducedMotion, loaded, turntable, look }) {
    uniforms.uTime.value += delta;
    const p = progress;
    const wide = size.width / size.height > 1.1;

    // Opening scan: hologram to machine, once the model is in.
    if (loaded && motion.intro < 1) motion.intro = Math.min(1, motion.intro + delta / 2.8);
    const opening = easeInOut(motion.intro);
    // Scrolling away scans it back to a blueprint.
    const leaving = MathUtils.smoothstep(p, 0.32, 0.92);
    uniforms.uScan.value = opening * (1 - leaving);

    const ease = 1 - Math.exp(-delta * 2.4);
    motion.x += (motion.tx - motion.x) * ease;
    motion.y += (motion.ty - motion.y) * ease;

    if (turntable && !reducedMotion) turntable.rotation.y += delta * 0.12 * (1 - leaving * 0.6);

    // Camera: a slow orbit that leans with the cursor and moves in as the page scrolls.
    const inward = easeInOut(Math.min(1, p * 1.2));
    const radius = MathUtils.lerp(wide ? 14 : 19, wide ? 8.4 : 12, inward);
    const azimuth = -0.55 + motion.x * 0.22 + p * 1.1;
    const elevation = 0.2 - motion.y * 0.06 + p * 0.18;
    camera.position.set(
        Math.sin(azimuth) * Math.cos(elevation) * radius,
        Math.sin(elevation) * radius + 0.6,
        Math.cos(azimuth) * Math.cos(elevation) * radius,
    );
    // On wide screens the rover stands right of the headline, drifting to centre as the hero scrolls away.
    const settle = Math.min(1, p * 1.4);
    const shift = wide ? MathUtils.lerp(-3, 0, settle) : 0;
    const lift = wide ? 1.05 : MathUtils.lerp(3.4, 0.9, settle);
    look.set(Math.cos(azimuth) * shift, lift, -Math.sin(azimuth) * shift);
    camera.lookAt(look);
}

/** Feeds `advance` each frame, and the cursor between frames. */
function Director({ uniforms, progress, reducedMotion, loaded, turntable }) {
    const motion = useRef({ x: 0, y: 0, tx: 0, ty: 0, intro: reducedMotion ? 1 : 0 });
    const look = useMemo(() => new Vector3(), []);

    useEffect(() => {
        if (reducedMotion) return undefined;
        const onMove = (event) => {
            motion.current.tx = (event.clientX / window.innerWidth) * 2 - 1;
            motion.current.ty = (event.clientY / window.innerHeight) * 2 - 1;
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, [reducedMotion]);

    useFrame((state, rawDelta) => {
        advance({
            delta: Math.min(rawDelta, 0.05),
            uniforms,
            motion: motion.current,
            camera: state.camera,
            size: state.size,
            progress: progress.current,
            reducedMotion,
            loaded: loaded.current,
            turntable: turntable.current,
            look,
        });
    });
    return null;
}

function Progress({ onProgress }) {
    const { progress, active } = useProgress();
    useEffect(() => {
        onProgress?.(progress, active);
    }, [progress, active, onProgress]);
    return null;
}

/**
 * The home hero's WebGL stage. `progress` is a ref holding how far the hero
 * has scrolled (0 to 1); `active` pauses rendering when it is offscreen.
 */
export default function RoverCanvas({ progress, active = true, reducedMotion = false, onProgress, onReady }) {
    const uniforms = useMemo(() => createScanUniforms(reducedMotion ? 1 : 0), [reducedMotion]);
    const loaded = useRef(false);
    const turntable = useRef(null);

    return (
        <Canvas
            dpr={[1, 1.6]}
            frameloop={active ? 'always' : 'never'}
            gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }}
            camera={{ fov: 30, near: 0.1, far: 90, position: [0, 2, 11] }}
        >
            <color attach="background" args={[BACKGROUND]} />
            <fog attach="fog" args={[BACKGROUND, 12, 30]} />
            <Progress onProgress={onProgress} />

            {/* Studio light built in place, so nothing is fetched for it. */}
            <Environment resolution={256} frames={1}>
                <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
                <Lightformer form="rect" intensity={3.5} color="#8b5cf6" position={[-6, 2, -4]} rotation-y={Math.PI / 3} scale={[6, 3, 1]} />
                <Lightformer form="rect" intensity={1.6} color="#c7d2fe" position={[6, 2, 3]} rotation-y={-Math.PI / 3} scale={[6, 3, 1]} />
                <Lightformer form="ring" intensity={1.2} color="#ff6b3d" position={[0, 1, -8]} scale={4} />
            </Environment>
            <ambientLight intensity={0.15} />
            <directionalLight position={[4, 7, 5]} intensity={1.4} color="#f5f3ff" />
            <directionalLight position={[-5, 3, -6]} intensity={2.2} color="#8b5cf6" />

            <group ref={turntable} rotation-y={0.6}>
                <Suspense fallback={null}>
                    <Rover
                        uniforms={uniforms}
                        onReady={(height) => {
                            loaded.current = true;
                            onReady?.(height);
                        }}
                    />
                </Suspense>
            </group>
            <Floor />
            {!reducedMotion && <Dust />}

            <Director uniforms={uniforms} progress={progress} reducedMotion={reducedMotion} loaded={loaded} turntable={turntable} />

            <EffectComposer multisampling={4}>
                <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.82} luminanceSmoothing={0.2} radius={0.7} />
                <ToneMapping />
                <Vignette offset={0.25} darkness={0.75} />
                <Noise opacity={0.035} premultiply />
            </EffectComposer>
        </Canvas>
    );
}

useGLTF.preload(ROVER_URL);

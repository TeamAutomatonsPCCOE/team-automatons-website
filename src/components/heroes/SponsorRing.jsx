'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { useReducedMotion } from 'motion/react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { HeroCanvas, ViewShift, clamp01, easeOutCubic, usePointer } from './HeroCanvas';

/*
 * Backed by our partners: every sponsor's logo on a glass tile, in one slow
 * ring around the Team ARC mark. The logos are drawn as light
 * silhouettes, so the ring sits as well behind the headline as beside it.
 */

const BACKGROUND = '#05060a';
const INK = [232, 228, 248];
const TILE = { width: 0.92, height: 0.57 };
const TEXTURE = { width: 416, height: 256, radius: 26, pad: 46 };
/** The ARC logo at the centre: its width over its height (arc-logo.png, 1200 by 461). */
const MARK_ASPECT = 1200 / 461;
const MARK_WIDTH = 2.5;

const loadImage = (src) =>
    new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = encodeURI(src);
    });

function roundedRect(context, x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
}

/**
 * A logo as a light silhouette: its ink is what would show on a white tile
 * (the dark parts), or the light parts for logos made for dark grounds.
 */
function silhouette(image, width, height, inverted, rows = image.naturalHeight) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const scale = Math.min(width / image.naturalWidth, height / rows);
    const w = image.naturalWidth * scale;
    const h = rows * scale;
    context.drawImage(image, 0, 0, image.naturalWidth, rows, (width - w) / 2, (height - h) / 2, w, h);
    const pixels = context.getImageData(0, 0, width, height);
    const { data } = pixels;
    for (let i = 0; i < data.length; i += 4) {
        const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
        const ink = inverted ? lum : 1 - lum;
        data[i] = INK[0];
        data[i + 1] = INK[1];
        data[i + 2] = INK[2];
        data[i + 3] = data[i + 3] * clamp01(ink / 0.42);
    }
    context.putImageData(pixels, 0, 0);
    return canvas;
}

function tileTexture(logo) {
    const { width, height, radius, pad } = TEXTURE;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    roundedRect(context, 2, 2, width - 4, height - 4, radius);
    const fill = context.createLinearGradient(0, 0, width, height);
    fill.addColorStop(0, '#1a1c2a');
    fill.addColorStop(1, '#0e1018');
    context.fillStyle = fill;
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = 'rgba(196, 181, 253, 0.32)';
    context.stroke();
    if (logo) context.drawImage(logo, pad, pad * 0.8, width - pad * 2, height - pad * 1.6);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

async function buildTextures(logos) {
    const { width, height, pad } = TEXTURE;
    const faces = await Promise.all(
        logos.map(async ({ src, inverted }) => {
            try {
                const image = await loadImage(src);
                return tileTexture(silhouette(image, width - pad * 2, height - pad * 1.6, inverted));
            } catch {
                return tileTexture(null);
            }
        }),
    );
    const back = tileTexture(null);
    let mark = null;
    try {
        const image = await loadImage('/arc-logo.png');
        const canvas = silhouette(image, 768, Math.round(768 / MARK_ASPECT), true);
        mark = new CanvasTexture(canvas);
        mark.colorSpace = SRGBColorSpace;
    } catch {
        mark = null;
    }
    return { faces, back, mark };
}

/** One frame: the ring turning, the tiles easing in, and the tilt following the cursor. */
function advance({ ring, tilt, tiles, time, delta, reduced, pointer, motion, count }) {
    const t = reduced ? 99 : time;
    const ease = 1 - Math.exp(-delta * 2);
    motion.x += ((pointer.inside && !reduced ? pointer.x : 0) - motion.x) * ease;
    motion.y += ((pointer.inside && !reduced ? pointer.y : 0) - motion.y) * ease;
    if (ring) ring.rotation.y = reduced ? 0.3 : t * 0.09 + motion.x * 0.35;
    if (tilt) {
        tilt.rotation.x = 0.26 - motion.y * 0.08;
        tilt.rotation.z = -0.14 + motion.x * 0.04;
    }
    tiles.forEach((tile, i) => {
        if (!tile) return;
        const enter = easeOutCubic(clamp01((t - 0.2 - (i / count) * 1.4) / 0.9));
        tile.scale.setScalar(Math.max(enter, 0.0001));
        tile.position.y = (1 - enter) * -0.8 + Math.sin(t * 0.8 + i * 0.7) * 0.05;
    });
}

function Ring({ logos, reduced }) {
    const [textures, setTextures] = useState(null);
    const ring = useRef(null);
    const tilt = useRef(null);
    const tiles = useRef([]);
    const motion = useRef({ x: 0, y: 0 });
    const pointer = usePointer();
    // Above the headline beside the copy; centred in its own band on portrait screens.
    const wide = useThree((state) => state.size.width / state.size.height > 1.1);

    useEffect(() => {
        let cancelled = false;
        buildTextures(logos).then((built) => {
            if (cancelled) {
                built.faces.forEach((texture) => texture.dispose());
                built.back.dispose();
                built.mark?.dispose();
                return;
            }
            setTextures(built);
        });
        return () => {
            cancelled = true;
        };
    }, [logos]);

    useEffect(
        () => () => {
            textures?.faces.forEach((texture) => texture.dispose());
            textures?.back.dispose();
            textures?.mark?.dispose();
        },
        [textures],
    );

    const count = logos.length;
    const radius = useMemo(() => (count * (TILE.width + 0.1)) / (Math.PI * 2), [count]);

    useFrame((state, delta) => {
        advance({
            ring: ring.current,
            tilt: tilt.current,
            tiles: tiles.current,
            time: state.clock.elapsedTime,
            delta,
            reduced,
            pointer: pointer.current,
            motion: motion.current,
            count,
        });
    });

    if (!textures) return null;
    return (
        <group position-y={wide ? 1.75 : 0.35} scale={wide ? 1 : 0.82}>
            <group ref={tilt}>
                <group ref={ring}>
                    {textures.faces.map((texture, i) => {
                        const angle = (i / count) * Math.PI * 2;
                        return (
                            <group
                                key={i}
                                position={[Math.sin(angle) * radius, 0, Math.cos(angle) * radius]}
                                rotation-y={angle}
                            >
                                <group ref={(node) => (tiles.current[i] = node)} scale={0.0001}>
                                    <mesh>
                                        <planeGeometry args={[TILE.width, TILE.height]} />
                                        <meshBasicMaterial map={texture} transparent toneMapped={false} />
                                    </mesh>
                                    <mesh rotation-y={Math.PI}>
                                        <planeGeometry args={[TILE.width, TILE.height]} />
                                        <meshBasicMaterial map={textures.back} transparent toneMapped={false} />
                                    </mesh>
                                </group>
                            </group>
                        );
                    })}
                </group>

                {textures.mark && (
                    <Billboard>
                        <mesh>
                            <planeGeometry args={[MARK_WIDTH, MARK_WIDTH / MARK_ASPECT]} />
                            <meshBasicMaterial map={textures.mark} transparent toneMapped={false} color="#c4b5fd" />
                        </mesh>
                    </Billboard>
                )}
                {/* A soft halo behind the mark. */}
                <Billboard>
                    <mesh position-z={-0.05}>
                        <circleGeometry args={[2.4, 48]} />
                        <shaderMaterial
                            transparent
                            depthWrite={false}
                            vertexShader={HALO_VERTEX}
                            fragmentShader={HALO_FRAGMENT}
                        />
                    </mesh>
                </Billboard>
            </group>
        </group>
    );
}

const HALO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HALO_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float glow = pow(1.0 - clamp(d, 0.0, 1.0), 2.2);
    gl_FragColor = vec4(vec3(0.545, 0.361, 0.965), glow * 0.32);
  }
`;

/** The Sponsors hero. `logos` is a list of { src, inverted }. */
export default function SponsorRing({ logos }) {
    const reduced = useReducedMotion() ?? false;
    return (
        <HeroCanvas camera={{ fov: 30, near: 0.1, far: 80, position: [0, 1.2, 15] }}>
            <color attach="background" args={[BACKGROUND]} />
            <fog attach="fog" args={[BACKGROUND, 13, 22]} />
            <ViewShift x={0.25} />
            <Ring logos={logos} reduced={reduced} />
        </HeroCanvas>
    );
}

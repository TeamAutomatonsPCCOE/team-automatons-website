'use client';

import { useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';

/**
 * A full-bleed canvas for a page hero. It renders only while on screen and
 * ignores the pointer, so the copy and buttons above it stay usable; scenes
 * read the cursor from the window instead (see usePointer).
 */
export function HeroCanvas({ children, camera, className = '' }) {
    const wrap = useRef(null);
    const [active, setActive] = useState(true);

    useEffect(() => {
        const el = wrap.current;
        if (!el) return undefined;
        const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: '80px' });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <div ref={wrap} aria-hidden className={`pointer-events-none h-full w-full ${className}`}>
            <Canvas
                dpr={[1, 1.75]}
                frameloop={active ? 'always' : 'never'}
                camera={camera}
                gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }}
            >
                {children}
            </Canvas>
        </div>
    );
}

function applyViewShift(camera, size, x) {
    const wide = size.width / size.height > 1.1;
    camera.setViewOffset(size.width, size.height, wide ? -size.width * x : 0, 0, size.width, size.height);
    camera.updateProjectionMatrix();
}

function clearViewShift(camera) {
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
}

/**
 * Moves the subject right of the copy, by `x` of the width, without moving
 * the scene. Only on wide canvases: on portrait screens the hero gives the
 * scene its own band above the copy, and the subject stays centred in it.
 */
export function ViewShift({ x = 0.2 }) {
    const camera = useThree((state) => state.camera);
    const size = useThree((state) => state.size);
    useEffect(() => {
        applyViewShift(camera, size, x);
        return () => clearViewShift(camera);
    }, [camera, size, x]);
    return null;
}

/**
 * The cursor in normalised device coordinates of the canvas (-1 to 1, y up),
 * read from the window. `inside` is false until the cursor first moves.
 */
export function usePointer() {
    const gl = useThree((state) => state.gl);
    const pointer = useRef({ x: 0, y: 0, inside: false });
    useEffect(() => {
        const onMove = (event) => {
            const rect = gl.domElement.getBoundingClientRect();
            pointer.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.current.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
            pointer.current.inside = true;
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, [gl]);
    return pointer;
}

/** A small seeded generator, so layouts are the same on every render. */
export function seeded(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const easeOutCubic = (t) => 1 - (1 - t) ** 3;
export const clamp01 = (t) => Math.min(1, Math.max(0, t));

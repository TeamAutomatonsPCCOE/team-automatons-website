'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * A fullscreen WebGL backdrop drawn by three.js from one of the shared GLSL
 * scenes in `./shaders`. Decorative: hidden from assistive technology and
 * from pointer events. three.js and the runtime load after the page, in their
 * own chunk; until the first frame the box shows a gradient in the same
 * colours, and where WebGL is missing it simply keeps that gradient.
 *
 * @param {{
 *   scene: 'monolith' | 'orb' | 'ridges' | 'contours' | 'globe' | 'field',
 *   colors: { background: string, primary: string, secondary: string, tertiary?: string },
 *   focus?: [number, number],
 *   className?: string,
 * }} props  focus is where the subject sits, as fractions of the box from the top left.
 */
export function ShaderBackdrop({ scene, colors, focus = [0.5, 0.5], className = '' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [fx, fy] = focus;
  const { background, primary, secondary, tertiary } = colors;
  // Disposing a scene forces its context lost, and a lost canvas cannot host
  // another: each mount gets its own canvas, keyed by what the effect reads.
  const canvasKey = [scene, background, primary, secondary, tertiary, fx, fy].join('|');

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;
    let disposed = false;
    let handle = null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    import('./runtime')
      .then(({ mountScene }) => {
        if (disposed) return;
        handle = mountScene(canvas, container, {
          scene,
          colors: { background, primary, secondary, tertiary },
          focus: [fx, fy],
          reducedMotion,
          onReady: () => {
            if (!disposed) setReady(true);
          },
        });
        if (process.env.NODE_ENV !== 'production') {
          window.__scenes ??= new Set();
          window.__scenes.add(handle);
        }
      })
      .catch((error) => {
        // No WebGL, or the chunk failed: the gradient underneath stays.
        console.warn('[ShaderBackdrop] not started', error);
      });

    return () => {
      disposed = true;
      if (handle) {
        window.__scenes?.delete(handle);
        handle.dispose();
      }
    };
  }, [scene, background, primary, secondary, tertiary, fx, fy]);

  return (
    <div
      ref={containerRef}
      aria-hidden
      className={`pointer-events-none overflow-hidden ${className}`}
      style={{
        backgroundColor: background,
        backgroundImage: `radial-gradient(ellipse at ${fx * 100}% ${fy * 100}%, color-mix(in srgb, ${primary} 18%, transparent), transparent 60%)`,
      }}
    >
      <canvas
        key={canvasKey}
        ref={canvasRef}
        className={`block h-full w-full transition-opacity duration-1000 ease-out ${ready ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { SCENES, VERTEX } from './shaders';

/** Hex to sRGB floats, unconverted: the shader writes them straight to the screen. */
function srgb(hex) {
  let value = hex.trim().replace('#', '');
  if (value.length === 3) value = [...value].map((c) => c + c).join('');
  const n = Number.parseInt(value.slice(0, 6), 16);
  if (Number.isNaN(n)) return new Vector3(0.5, 0.5, 0.5);
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

const luminance = (c) => 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z;
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Draws one of the fullscreen scenes into `canvas`, sized to `container`.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement} container
 * @param {{
 *   scene: keyof typeof SCENES,
 *   colors: { background: string, primary: string, secondary: string, tertiary?: string },
 *   focus: [number, number],
 *   reducedMotion: boolean,
 *   onReady: () => void,
 * }} options  focus is where the subject sits, as fractions of the box from the top left.
 */
export function mountScene(canvas, container, options) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });

  const background = srgb(options.colors.background);
  const primary = srgb(options.colors.primary);
  const secondary = srgb(options.colors.secondary);
  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new Vector2(1, 1) },
    uPointer: { value: new Vector2(0, 0) },
    uScroll: { value: 0 },
    uReveal: { value: options.reducedMotion ? 1 : 0 },
    uLight: { value: luminance(background) > 0.5 ? 1 : 0 },
    uCompact: { value: 0 },
    uFocus: { value: new Vector2(0, 0) },
    uSpin: { value: new Vector2(0.6, 0) },
    uBg: { value: background },
    uA: { value: primary },
    uB: { value: secondary },
    uC: { value: options.colors.tertiary ? srgb(options.colors.tertiary) : primary.clone().lerp(secondary, 0.5) },
  };
  renderer.setClearColor(`#${options.colors.background.replace('#', '')}`);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: SCENES[options.scene],
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // Resolution: device pixels up to 1.5x, then scaled down further if frames run long.
  let scale = 1;
  const size = new Vector2();
  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5) * scale);
    renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(size);
    uniforms.uResolution.value.copy(size);
    const aspect = width / height;
    // Narrow screens: the subject moves to the middle and steps back behind the text.
    const wide = smoothstep(0.85, 1.35, aspect);
    uniforms.uCompact.value = 1 - wide;
    const fx = 0.5 + (options.focus[0] - 0.5) * wide;
    const fy = options.focus[1];
    // Focus is measured from the top, as in CSS; the shader's y axis points up.
    uniforms.uFocus.value.set((fx - 0.5) * aspect, 0.5 - fy);
  };
  resize();

  // Pointer, eased; spin integrates its velocity so a flick keeps turning and slows.
  const target = new Vector2();
  const previous = new Vector2();
  const velocity = new Vector2();
  const onPointer = (event) => {
    const rect = container.getBoundingClientRect();
    target.set(
      Math.max(-1.5, Math.min(1.5, ((event.clientX - rect.left) / rect.width) * 2 - 1)),
      Math.max(-1.5, Math.min(1.5, -(((event.clientY - rect.top) / rect.height) * 2 - 1))),
    );
  };
  if (!options.reducedMotion) window.addEventListener('pointermove', onPointer, { passive: true });

  let visible = true;
  let frame = 0;
  let last = 0;
  let frames = 0;
  let slowFrames = 0;
  let ready = false;

  const draw = () => {
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      options.onReady();
    }
  };

  const tick = (now) => {
    frame = 0;
    if (!visible || document.hidden) return;
    const delta = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    uniforms.uTime.value += delta;
    if (uniforms.uReveal.value < 1) uniforms.uReveal.value = Math.min(1, uniforms.uReveal.value + delta / 2.4);
    const pointer = uniforms.uPointer.value;
    previous.copy(pointer);
    pointer.lerp(target, 1 - Math.exp(-delta * 3));
    velocity.x += (pointer.x - previous.x) * 2.2;
    velocity.y += (pointer.y - previous.y) * 2.2;
    velocity.multiplyScalar(Math.exp(-delta * 1.6));
    uniforms.uSpin.value.x += velocity.x + delta * 0.12;
    uniforms.uSpin.value.y = Math.max(
      -0.8,
      Math.min(0.8, uniforms.uSpin.value.y + velocity.y * 0.5 - uniforms.uSpin.value.y * delta * 0.5),
    );
    const rect = container.getBoundingClientRect();
    uniforms.uScroll.value = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
    draw();

    // Adapt once the shaders have warmed up: three slow frames out of four drop the resolution a step.
    frames += 1;
    if (frames > 20 && frames < 200) {
      if (delta > 1 / 40) slowFrames += 1;
      if (frames % 40 === 0) {
        if (slowFrames > 30 && scale > 0.5) {
          scale = Math.max(0.5, scale * 0.75);
          resize();
        }
        slowFrames = 0;
      }
    }
    frame = requestAnimationFrame(tick);
  };

  const start = () => {
    if (options.reducedMotion) {
      uniforms.uTime.value = 6;
      draw();
      return;
    }
    if (!frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  };
  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else stop();
  });
  intersection.observe(container);
  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (options.reducedMotion) draw();
  });
  resizeObserver.observe(container);
  const onVisibility = () => (document.hidden ? stop() : visible && start());
  document.addEventListener('visibilitychange', onVisibility);
  start();

  return {
    /** Development only: draw one frame at a given time, for checks where the page never animates. */
    renderAt(time, reveal = 1) {
      uniforms.uTime.value = time;
      uniforms.uReveal.value = reveal;
      uniforms.uSpin.value.x = 0.6 + time * 0.12;
      draw();
    },
    dispose() {
      stop();
      intersection.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointer);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

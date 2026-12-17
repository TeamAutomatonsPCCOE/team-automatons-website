'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { CanvasTexture, Vector2, Vector4 } from 'three';
import { crispMark, loadTeamLogo } from '@/components/scene/teamMark';
import { taglineFont, wordFont } from './introFonts';
import { FRAME, INTRO_TIMING as T, LAYOUT } from './introLayout';

/*
 * The team's intro film, drawn live instead of played: under a grey stage
 * light, a knot of electric-blue smoke flares at the left and rolls across
 * the frame; the mark and its wordmark burn through it, and a band of smoke
 * lights the tagline from the middle outwards.
 *
 * Everything is one full-screen shader. The smoke follows the path measured
 * from the film (its centre and spread, every 0.15 s); the type is drawn
 * once into a texture, the mark in red and the tagline in green, so each
 * can be revealed on its own.
 */

/** The part of the film's frame the type texture covers, in film pixels. */
const TYPE_BOX = { left: 400, top: 380, width: 1120, height: 420 };
/** Texture pixels per film pixel. */
const TYPE_SCALE = 2;

/* Keyframes, in seconds: [t, centre x, centre y, half width, half height, strength], in fractions of the frame. */
const MASS = [
    [0.28, 0.05, 0.49, 0.02, 0.02, 0],
    [0.36, 0.08, 0.49, 0.06, 0.045, 0.8],
    [0.5, 0.18, 0.48, 0.085, 0.075, 0.9],
    [0.65, 0.23, 0.485, 0.09, 0.09, 0.95],
    [0.8, 0.27, 0.47, 0.1, 0.13, 1],
    [0.95, 0.29, 0.48, 0.11, 0.15, 1],
    [1.1, 0.33, 0.49, 0.14, 0.18, 1],
    [1.4, 0.38, 0.49, 0.165, 0.2, 1],
    [1.7, 0.44, 0.49, 0.18, 0.21, 1],
    [2.0, 0.52, 0.5, 0.215, 0.22, 1],
    [2.3, 0.62, 0.51, 0.28, 0.21, 1],
    [2.45, 0.67, 0.51, 0.3, 0.19, 0.95],
    [2.6, 0.69, 0.51, 0.3, 0.17, 0.8],
    [2.75, 0.71, 0.515, 0.28, 0.16, 0.6],
    [2.9, 0.76, 0.53, 0.25, 0.17, 0.4],
    [3.05, 0.79, 0.55, 0.23, 0.15, 0.2],
    [3.2, 0.8, 0.59, 0.22, 0.11, 0.05],
    [3.35, 0.8, 0.62, 0.22, 0.1, 0],
];
/* The band of smoke under the type as the tagline lights. */
const BAND = [
    [3.0, 0.6, 0.6, 0.2, 0.09, 0],
    [3.2, 0.56, 0.62, 0.25, 0.11, 0.35],
    [3.5, 0.54, 0.625, 0.31, 0.12, 0.55],
    [3.95, 0.53, 0.625, 0.4, 0.12, 0.62],
    [4.1, 0.53, 0.62, 0.43, 0.12, 0.55],
    [4.25, 0.53, 0.61, 0.45, 0.12, 0.3],
    [4.45, 0.53, 0.6, 0.45, 0.12, 0],
];
const SPARKS = [
    [0.7, 0],
    [1.5, 1],
    [2.5, 1],
    [3.0, 0],
];
const WISPS = [
    [2.2, 0],
    [3.0, 1],
];

const smoothstep = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
};

/** Catmull-Rom through `keys` at time `t`, written into `out`. */
function track(keys, t, out) {
    const last = keys.length - 1;
    if (t <= keys[0][0] || t >= keys[last][0]) {
        const key = t <= keys[0][0] ? keys[0] : keys[last];
        for (let j = 0; j < out.length; j += 1) out[j] = key[j + 1];
        return out;
    }
    let i = 0;
    while (keys[i + 1][0] < t) i += 1;
    const k0 = keys[Math.max(0, i - 1)];
    const k1 = keys[i];
    const k2 = keys[i + 1];
    const k3 = keys[Math.min(last, i + 2)];
    const u = (t - k1[0]) / (k2[0] - k1[0]);
    for (let j = 0; j < out.length; j += 1) {
        const [p0, p1, p2, p3] = [k0[j + 1], k1[j + 1], k2[j + 1], k3[j + 1]];
        out[j] =
            0.5 *
            (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
    }
    return out;
}

/** Wait for a face (at most two seconds), then give its CSS family. */
function loadFace(font) {
    const family = font.style.fontFamily;
    const loaded = document.fonts?.load(`600 64px ${family}`).catch(() => {}) ?? Promise.resolve();
    const timeout = new Promise((resolve) => window.setTimeout(resolve, 2000));
    return Promise.race([loaded, timeout]).then(() => family);
}

/** Font size and letter spacing that give `text` this cap height and overall width. */
function fitLine(context, text, family, capHeight, width) {
    context.font = `600 100px ${family}`;
    const cap = context.measureText('H').actualBoundingBoxAscent || 72;
    const size = (capHeight * 100) / cap;
    context.font = `600 ${size}px ${family}`;
    let natural = 0;
    for (const letter of text) natural += context.measureText(letter).width;
    return (width - natural) / (text.length - 1);
}

/** Set `text` a letter at a time from `left`, leaning forward by `lean`. */
function setLine(context, text, left, baseline, spacing, lean = 0) {
    let pen = left;
    for (const letter of text) {
        context.save();
        context.translate(pen, baseline);
        if (lean) context.transform(1, 0, -lean, 1, 0, 0);
        context.fillText(letter, 0, 0);
        context.restore();
        pen += context.measureText(letter).width + spacing;
    }
}

/**
 * The type, laid out as in the film: the mark and wordmark in the red
 * channel, the tagline in the green, on black.
 */
function drawType(image, wordFamily, taglineFamily) {
    const canvas = document.createElement('canvas');
    canvas.width = TYPE_BOX.width * TYPE_SCALE;
    canvas.height = TYPE_BOX.height * TYPE_SCALE;
    const context = canvas.getContext('2d');
    context.fillStyle = '#000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = 'lighter';
    context.setTransform(TYPE_SCALE, 0, 0, TYPE_SCALE, -TYPE_BOX.left * TYPE_SCALE, -TYPE_BOX.top * TYPE_SCALE);

    const { mark, word, tagline } = LAYOUT;
    const markInk = crispMark(image, Math.round(mark.width * TYPE_SCALE));
    const tint = markInk.getContext('2d');
    tint.globalCompositeOperation = 'source-in';
    tint.fillStyle = '#f00';
    tint.fillRect(0, 0, markInk.width, markInk.height);
    context.drawImage(markInk, mark.left, mark.top, mark.width, mark.height);

    context.fillStyle = '#f00';
    const wordSpacing = fitLine(context, word.text, wordFamily, word.capHeight, word.width);
    setLine(context, word.text, word.left, word.capTop + word.capHeight, wordSpacing);

    context.fillStyle = '#0f0';
    const tagSpacing = fitLine(context, tagline.text, taglineFamily, tagline.capHeight, tagline.width);
    setLine(
        context,
        tagline.text,
        tagline.centre - tagline.width / 2,
        tagline.capTop + tagline.capHeight,
        tagSpacing,
        tagline.lean,
    );
    return canvas;
}

const vertexShader = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform vec2 uRes;
  uniform float uTime;
  uniform float uFade;
  uniform float uK;
  uniform vec2 uPathScale;
  uniform float uStage;
  uniform vec4 uMass;
  uniform float uMassStrength;
  uniform vec4 uBand;
  uniform float uBandStrength;
  uniform float uSparks;
  uniform float uWisps;
  uniform float uMark;
  uniform float uTagReach;
  uniform float uTagShade;
  uniform sampler2D uType;
  uniform vec4 uTypeBox;

  // 2D simplex noise: Ian McEwan and Stefan Gustavson, MIT licence.
  vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  const mat2 TURN = mat2(0.8, -0.6, 0.6, 0.8);

  float fbm(vec2 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += amp * snoise(p);
      p = TURN * p * 2.03 + 17.0;
      amp *= 0.5;
    }
    return sum;
  }

  float fbm3(vec2 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 3; i++) {
      sum += amp * snoise(p);
      p = TURN * p * 2.03 + 17.0;
      amp *= 0.5;
    }
    return sum;
  }

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float blob(vec2 p, vec2 centre, vec2 radius) {
    vec2 d = (p - centre) / radius;
    return exp(-0.5 * dot(d, d));
  }

  void main() {
    // From the top left, in drawing-buffer pixels.
    vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
    // The film's own pixels, for the type, and fractions of its frame, for the smoke's path.
    vec2 film = vec2(960.0, 540.0) + (px - 0.5 * uRes) / uK;
    vec2 path = vec2(0.5) + (px - 0.5 * uRes) / (uPathScale * vec2(1920.0, 1080.0));
    // Noise space: square, and scaled with the type.
    vec2 n = film / 1080.0;
    float t = uTime;

    // The stage: grey light from above, a faint floor, dark edges.
    vec2 b = (px - vec2(0.5 * uRes.x, 0.0)) / uRes.y;
    float light = mix(13.0, 6.0, smoothstep(0.05, 0.7, b.y))
      + 46.0 * exp(-0.5 * pow(b.x / 0.23, 2.0)) * exp(-b.y / 0.27)
      + 14.0 * exp(-0.5 * pow(b.x / 0.36, 2.0)) * exp(-0.5 * pow((b.y - 0.87) / 0.06, 2.0));
    vec2 edge = min(px, uRes - px) / min(uRes.x, uRes.y);
    float frame = smoothstep(0.0, 0.06, min(edge.x, edge.y));
    vec3 col = light / 255.0 * vec3(0.93, 0.97, 1.1) * frame * uStage;

    vec3 blue = vec3(0.26, 0.2, 1.0);
    vec3 hot = vec3(0.82, 0.85, 1.0);

    vec2 ea = (path - uMass.xy) / uMass.zw;
    float ra = dot(ea, ea);
    vec2 eb = (path - uBand.xy) / uBand.zw;
    float rb = pow(abs(eb.x), 4.0) + eb.y * eb.y;
    float near = uMassStrength * exp(-0.5 * ra) + uBandStrength * exp(-0.5 * rb) + uWisps + uSparks;

    if (near > 0.003) {
      float drift = t * 0.22;
      // Stretched along the flow, so the smoke streams rather than boils.
      vec2 p = n * vec2(2.0, 3.4);
      vec2 warp = vec2(
        fbm3(p * 1.1 + vec2(-drift, 0.2 * t)),
        fbm3(p * 1.1 + vec2(4.1, -2.3) - vec2(drift, 0.15 * t))
      );
      vec2 q = p + warp * vec2(0.9, 0.35) - vec2(drift * 2.2, -0.1 * t);
      float body = 0.5 + 0.5 * fbm(q * 1.2);

      // The rolling mass: ragged, thinner above, with a firmer lower edge.
      float ragged = 0.5 + 0.5 * fbm3(n * 2.4 + vec2(1.3, -drift));
      float shape = exp(-ra * (0.8 + 1.0 * (1.0 - ragged)));
      float lower = 1.0 - smoothstep(0.35, 1.1, ea.y + (ragged - 0.5) * 0.6);
      float mass = uMassStrength * shape * lower * mix(0.45, 1.0, smoothstep(-1.4, 0.0, ea.y));
      // Its leading side, low and to the right, burns brightest.
      float front = exp(-1.2 * (0.6 * pow(ea.x - 0.35, 2.0) + 2.5 * pow(ea.y - 0.4, 2.0)));
      float band = uBandStrength * exp(-1.6 * rb) * (0.6 + 0.4 * ragged);
      float smoke = mass + band;

      // A soft glowing body, never quite empty...
      col += vec3(0.11, 0.08, 0.8) * smoke * (0.3 + 1.1 * body * body) * 1.25;
      col += vec3(0.12, 0.1, 0.9) * pow(smoke, 1.5) * 0.22;
      // ...threaded with streaming filaments, broken up...
      vec2 s = vec2(p.x * 0.5 + warp.x * 2.6 - drift * 2.0, p.y * 5.0 + warp.y * 0.35 + 0.1 * t);
      float fil = pow(1.0 - abs(snoise(s)), 10.0);
      float fine = pow(1.0 - abs(snoise(s * 1.7 + 5.0)), 12.0);
      float broken = smoothstep(0.4, 0.72, body);
      col += vec3(0.32, 0.27, 1.0) * smoke * (fil + 0.45 * fine) * broken * (0.2 + 1.3 * front + band * 1.2);
      // ...and white-hot where they cross in its front.
      col += hot * (fil * fine * 5.0 + pow(fine, 3.0) * 1.5) * front * mass * broken * 3.0;
      col += vec3(0.1, 0.07, 0.6) * 0.14 * uMassStrength * exp(-0.6 * ra);

      // A grey plume rising off the back of the mass, then wisps either side of the mark.
      float plume = pow(1.0 - abs(snoise(vec2(q.x * 1.2, q.y * 1.6) + warp * 2.0 + vec2(8.3, 0.0))), 9.0);
      float trail = uMassStrength * blob(path, uMass.xy + uMass.zw * vec2(-0.45, -0.9), uMass.zw * vec2(0.35, 0.7));
      float sides = uWisps * (blob(path, vec2(0.27, 0.53), vec2(0.09, 0.1)) + blob(path, vec2(0.73, 0.54), vec2(0.09, 0.09)));
      vec3 grey = vec3(0.5, 0.52, 0.58);
      col += grey * plume * smoothstep(0.35, 0.75, body) * (trail * 0.4 + sides * 0.22);
      col += grey * body * 0.05 * trail;

      // Specks of blue light lifting off it.
      float above = blob(path, uMass.xy - vec2(0.0, uMass.w * 1.2), uMass.zw * vec2(1.0, 1.4));
      float specks = 0.0;
      for (int layer = 0; layer < 2; layer++) {
        float scale = layer == 0 ? 22.0 : 40.0;
        vec2 sp = n * scale + vec2(-t * 0.5, t * (1.6 + float(layer) * 0.8)) + float(layer) * 31.0;
        vec2 cell = floor(sp);
        float h = hash(cell);
        vec2 offset = vec2(hash(cell + 3.7), hash(cell + 9.1)) - 0.5;
        float radius = 0.08 + 0.14 * hash(cell + 5.3);
        float dot_ = smoothstep(radius, radius * 0.25, length(fract(sp) - 0.5 - offset * 0.6));
        specks += dot_ * step(layer == 0 ? 0.9 : 0.94, h) * (0.55 + 0.45 * sin(t * 7.0 + h * 40.0));
      }
      col += vec3(0.3, 0.25, 1.0) * specks * above * uSparks * 1.4;
    }

    vec2 uv = (film - uTypeBox.xy) / uTypeBox.zw;
    if (uv.x > -0.05 && uv.x < 1.05 && uv.y > -0.05 && uv.y < 1.05) {
      float grain = 0.5 + 0.5 * fbm3(n * 16.0 + vec2(0.0, t * 0.4));

      // The mark and wordmark: warped by the smoke at first, burning in from the left.
      float unsettled = 1.0 - uMark;
      vec2 wobble = vec2(fbm3(n * 7.0 + vec2(t * 0.9, 0.0)), fbm3(n * 7.0 + vec2(5.2, -t * 0.9)));
      vec2 markUv = uv + wobble * unsettled * unsettled * vec2(18.0, 12.0) / uTypeBox.zw;
      float markInk = texture2D(uType, markUv).r;
      float ripe = uMark * 1.9 - (film.x - 825.0) / 400.0 * 0.55 - grain * 0.6;
      vec3 markColour = mix(blue * 1.6 + 0.25, vec3(1.0), smoothstep(0.12, 0.45, ripe));
      col = mix(col, markColour, markInk * smoothstep(0.0, 0.18, ripe));

      // The tagline: dark letters against the band, lit from the middle outwards.
      float tagInk = texture2D(uType, uv).g;
      float reach = (uTagReach - abs(film.x - 957.0)) / 90.0 + (grain - 0.5) * 1.4;
      float lit = smoothstep(0.0, 0.5, reach);
      col = mix(col, vec3(0.015, 0.015, 0.03), tagInk * uTagShade * (1.0 - lit));
      col = mix(col, mix(blue * 1.5 + 0.2, vec3(1.0), smoothstep(0.25, 0.8, reach)), tagInk * lit);
    }

    col *= uFade;
    col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const massNow = [0, 0, 0, 0, 0];
const bandNow = [0, 0, 0, 0, 0];
const oneNow = [0];

/** One frame: the canvas's size, and where the film is at `elapsed` seconds. */
function advance(u, size, dpr, elapsed, reduced) {
    const width = size.width * dpr;
    const height = size.height * dpr;
    const k = Math.min(size.height / FRAME.height, (0.94 * size.width) / LAYOUT.tagline.width) * dpr;
    u.uRes.value.set(width, height);
    u.uK.value = k;
    u.uPathScale.value.set(width / FRAME.width, k);

    // Under reduced motion, the film's last frame, faded in.
    const t = reduced ? T.end : elapsed;
    u.uTime.value = t;
    u.uFade.value = reduced ? smoothstep(0, 0.6, elapsed) : 1;
    u.uStage.value = smoothstep(0.12, 0.75, t);

    track(MASS, t, massNow);
    u.uMass.value.set(massNow[0], massNow[1], Math.max(massNow[2], 0.01), Math.max(massNow[3], 0.01));
    u.uMassStrength.value = Math.max(0, massNow[4]);
    track(BAND, t, bandNow);
    u.uBand.value.set(bandNow[0], bandNow[1], Math.max(bandNow[2], 0.01), Math.max(bandNow[3], 0.01));
    u.uBandStrength.value = Math.max(0, bandNow[4]);
    u.uSparks.value = Math.max(0, track(SPARKS, t, oneNow)[0]);
    u.uWisps.value = Math.max(0, track(WISPS, t, oneNow)[0]);

    const markIn = Math.min(1, Math.max(0, (t - 1.98) / 1.3));
    u.uMark.value = 1 - (1 - markIn) ** 2;
    u.uTagReach.value = Math.max(0, (t - 3.08) * 620) - 20;
    u.uTagShade.value = smoothstep(3.0, 3.3, t);
}

function Film({ type, reduced, onReady }) {
    const material = useRef(null);
    const start = useRef(null);

    const texture = useMemo(() => {
        const map = new CanvasTexture(type);
        // Read top-down, as the type was drawn.
        map.flipY = false;
        return map;
    }, [type]);
    useEffect(() => () => texture.dispose(), [texture]);

    const uniforms = useMemo(
        () => ({
            uRes: { value: new Vector2(1, 1) },
            uTime: { value: 0 },
            uFade: { value: 1 },
            uK: { value: 1 },
            uPathScale: { value: new Vector2(1, 1) },
            uStage: { value: 0 },
            uMass: { value: new Vector4() },
            uMassStrength: { value: 0 },
            uBand: { value: new Vector4() },
            uBandStrength: { value: 0 },
            uSparks: { value: 0 },
            uWisps: { value: 0 },
            uMark: { value: 0 },
            uTagReach: { value: 0 },
            uTagShade: { value: 0 },
            uType: { value: texture },
            uTypeBox: { value: new Vector4(TYPE_BOX.left, TYPE_BOX.top, TYPE_BOX.width, TYPE_BOX.height) },
        }),
        [texture],
    );

    useFrame((state) => {
        if (start.current === null) {
            start.current = state.clock.elapsedTime;
            onReady?.();
        }
        if (material.current) {
            advance(material.current.uniforms, state.size, state.viewport.dpr, state.clock.elapsedTime - start.current, reduced);
        }
    });

    return (
        <mesh frustumCulled={false}>
            <planeGeometry args={[2, 2]} />
            <shaderMaterial
                ref={material}
                uniforms={uniforms}
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                depthTest={false}
                depthWrite={false}
            />
        </mesh>
    );
}

/**
 * The intro's canvas. `onReady` is called on its first frame, once the
 * logo and the film's faces have loaded.
 */
export default function IntroScene({ reduced = false, onReady }) {
    const [type, setType] = useState(null);

    useEffect(() => {
        let cancelled = false;
        Promise.all([loadTeamLogo(), loadFace(wordFont), loadFace(taglineFont)])
            .then(([image, wordFamily, taglineFamily]) => {
                if (!cancelled) setType(drawType(image, wordFamily, taglineFamily));
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <Canvas
            className="!absolute inset-0"
            dpr={[1, 1.5]}
            flat
            linear
            gl={{ antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }}
        >
            {type && <Film type={type} reduced={reduced} onReady={onReady} />}
        </Canvas>
    );
}

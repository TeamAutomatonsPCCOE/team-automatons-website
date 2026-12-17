import { AdditiveBlending, Color, DoubleSide, Matrix4, ShaderMaterial, Vector3 } from 'three';

/**
 * The scan that turns the rover from hologram to machine and back.
 *
 * Every rover mesh is drawn twice from the same geometry: once with its own
 * PBR material and once as a hologram. Both work out where each fragment sits
 * along the rover's length (0 at one end, 1 at the other) in the rover's own
 * space, so the turntable does not move the line. Fragments before the scan
 * line are machine, fragments past it are hologram, and a bright seam marks
 * the line itself.
 *
 * `scan` is shared by every material and updated in place each frame.
 */
export function createScanUniforms(scan = 0) {
    return {
        uScan: { value: scan },
        uRootInverse: { value: new Matrix4() },
        uAxis: { value: new Vector3(1, 0, 0) },
        uRange: { value: new Vector3(-1, 1, 0) }, // min, max, unused
        uEdge: { value: new Color('#c4b5fd') },
        uHolo: { value: new Color('#8b5cf6') },
        uTime: { value: 0 },
    };
}

const SCAN_VERTEX_HEAD = /* glsl */ `
uniform mat4 uRootInverse;
uniform vec3 uAxis;
uniform vec3 uRange;
varying float vScanCoord;
`;

const SCAN_VERTEX_BODY = /* glsl */ `
  vec4 scanWorld = modelMatrix * vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    scanWorld = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
  #endif
  vec3 scanRoot = (uRootInverse * scanWorld).xyz;
  vScanCoord = (dot(scanRoot, uAxis) - uRange.x) / max(uRange.y - uRange.x, 1e-4);
`;

/**
 * Patches a mesh's own PBR material so it is only drawn before the scan line,
 * with a glowing seam at the line.
 */
export function applyScanToMaterial(material, uniforms) {
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\n${SCAN_VERTEX_HEAD}`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>\n${SCAN_VERTEX_BODY}`);
        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>\nuniform float uScan;\nuniform vec3 uEdge;\nvarying float vScanCoord;`,
            )
            .replace(
                'void main() {',
                `void main() {\n  if (vScanCoord > uScan + 0.0005) discard;`,
            )
            .replace(
                '#include <emissivemap_fragment>',
                `#include <emissivemap_fragment>
  float scanSeam = 1.0 - smoothstep(0.0, 0.018, abs(vScanCoord - uScan));
  totalEmissiveRadiance += uEdge * scanSeam * 6.0 * step(uScan, 0.999) * step(0.001, uScan);`,
            );
    };
    material.customProgramCacheKey = () => 'rover-scan';
    material.needsUpdate = true;
}

/** The hologram drawn past the scan line: fresnel rim, scanlines and a seam. */
export function createHologramMaterial(uniforms) {
    return new ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        vertexShader: /* glsl */ `
      ${SCAN_VERTEX_HEAD}
      varying vec3 vNormalV;
      varying vec3 vViewV;
      varying float vHeight;
      void main() {
        vec3 transformed = position;
        ${SCAN_VERTEX_BODY}
        vec4 mv = viewMatrix * scanWorld;
        vNormalV = normalize(normalMatrix * normal);
        vViewV = -mv.xyz;
        vHeight = scanWorld.y;
        gl_Position = projectionMatrix * mv;
      }
    `,
        fragmentShader: /* glsl */ `
      uniform float uScan;
      uniform float uTime;
      uniform vec3 uEdge;
      uniform vec3 uHolo;
      varying float vScanCoord;
      varying vec3 vNormalV;
      varying vec3 vViewV;
      varying float vHeight;
      void main() {
        if (vScanCoord < uScan - 0.0005) discard;
        float facing = abs(dot(normalize(vNormalV), normalize(vViewV)));
        float rim = pow(1.0 - facing, 2.2);
        float lines = 0.55 + 0.45 * smoothstep(0.35, 0.5, abs(fract(vHeight * 22.0 - uTime * 0.6) - 0.5));
        float seam = 1.0 - smoothstep(0.0, 0.02, abs(vScanCoord - uScan));
        float flicker = 0.92 + 0.08 * sin(uTime * 17.0 + vHeight * 40.0);
        vec3 color = uHolo * (0.03 + rim * 0.55) * lines * flicker + uEdge * seam * 2.2;
        float alpha = clamp(0.05 + rim * 0.5 + seam, 0.0, 1.0);
        gl_FragColor = vec4(color, alpha);
      }
    `,
    });
}

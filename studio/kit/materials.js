import * as THREE from 'three';
import { NOISE } from './noise.glsl.js';

const col = (c) => (c?.isColor ? c.clone() : new THREE.Color(c));

/**
 * Živý povrch jako na náhledovkách: jemné hrbolky, tmavší spáry, lesklý lak a prosvítající okraj.
 * @param heights geometrie nese výšku hrbolků (aH), takže tmavnou skutečné spáry
 * @param spots barevné skvrny v prostoru modelu, třeba červeň na tvářích: [{ at, r, color, amount }]
 * @param pattern 0 = měkké hrbolky, 1 = žilky, 2 = hladké s barevnými přelivy
 */
export function organic({ color, deep, glow, bump = 0.35, scale = 4, pattern = 0, rim = 0.7, inner = 0, vary, varyAmount = 0.35, roughness = 0.34, clearcoat = 0.8, clearcoatRoughness = 0.22, sheen = 0, segments = false, heights = false, cavity = 0.55, spots = [], ...rest }) {
  const m = new THREE.MeshPhysicalMaterial({ color: col(color), roughness, clearcoat, clearcoatRoughness, sheen, ...rest });
  const base = col(color);
  const u = (m.userData.u = {
    uDeep: { value: deep ? col(deep) : base.clone().multiplyScalar(0.32) },
    uGlow: { value: glow ? col(glow) : base.clone().lerp(new THREE.Color('#ffffff'), 0.3) },
    uVary: { value: vary ? col(vary) : base.clone() },
    uBump: { value: bump }, uScale: { value: scale }, uRim: { value: rim }, uInner: { value: inner }, uVaryAmount: { value: vary ? varyAmount : 0 },
    uOther: { value: col(color) }, uCavity: { value: cavity }, uSpot: { value: spots.map((x) => new THREE.Vector4(...x.at, x.r)) }, uSpotColor: { value: spots.map((x) => new THREE.Vector4(...col(x.color).toArray(), x.amount ?? 0.6)) }, uCuts: { value: new THREE.Vector4(2, 2, 2, 2) }, uPulse: { value: 0 },
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj; ${segments ? 'attribute float aT; varying float vT;' : ''} ${heights ? 'attribute float aH; varying float vH;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvObj = position; ${segments ? 'vT = aT;' : ''} ${heights ? 'vH = aH;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform mat3 normalMatrix; uniform vec3 uDeep, uGlow, uVary, uOther; uniform vec4 uCuts; uniform float uBump, uScale, uRim, uInner, uVaryAmount, uPulse, uCavity; varying vec3 vObj; ${segments ? 'varying float vT;' : ''} ${heights ? 'varying float vH;' : ''} ${spots.length ? `uniform vec4 uSpot[${spots.length}], uSpotColor[${spots.length}];` : ''}
      ${NOISE}
      float hgt(vec3 p, out vec3 g){ vec3 a, b; ${[
        'float n = snoiseG(p, a) * .66; float m = snoiseG(p * 2.7 + 4., b) * .34; g = .5 * (a * .66 + b * 2.7 * .34); return .5 + .5 * (n + m);',
        'float n = snoiseG(p, a), m = snoiseG(p * 2.1 + 3.7, b); g = -.62 * sign(n) * a - .8 * sign(m) * b; return .62 * (1. - abs(n)) + .38 * (1. - abs(m));',
        'float n = snoiseG(p, a); g = .5 * a; return .5 + .5 * n;'][pattern]} }
      float gH; vec3 gG;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${bump > 0 || cavity > 0 ? 'gH = hgt(vObj * uScale, gG);' : 'gH = .6; gG = vec3(0.);'}
        ${segments ? 'float seg = smoothstep(uCuts.x - .004, uCuts.x + .004, vT) * (1. - smoothstep(uCuts.y - .004, uCuts.y + .004, vT)) + smoothstep(uCuts.z - .004, uCuts.z + .004, vT) * (1. - smoothstep(uCuts.w - .004, uCuts.w + .004, vT)); diffuseColor.rgb = mix(diffuseColor.rgb, uOther, clamp(seg, 0., 1.));' : ''}
        ${vary ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uVary, uVaryAmount * smoothstep(-.3, .7, snoise(vObj * uScale * .23 + 21.)));' : ''}
        ${spots.length ? `for (int i = 0; i < ${spots.length}; i++) { float d = length(vObj - uSpot[i].xyz) / uSpot[i].w; diffuseColor.rgb = mix(diffuseColor.rgb, uSpotColor[i].rgb, uSpotColor[i].a * exp(-d * d * 1.6)); }` : ''}
        { float deepness = ${heights ? '1. - smoothstep(.05, .75, vH)' : '1. - smoothstep(.1, .6, gH)'}; diffuseColor.rgb = mix(diffuseColor.rgb, uDeep, uCavity * deepness); ${heights ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uGlow, .28 * smoothstep(.72, 1., vH));' : ''} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${bump > 0 ? '{ vec3 g = normalMatrix * gG / max(length(normalMatrix[0]), .0001); normal = normalize(normal - uBump * (g - dot(g, normal) * normal)); }' : ''}`)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\n clearcoatNormal = normalize(mix(clearcoatNormal, normal, .75));\n#endif')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float nv = abs(dot(normalize(vViewPosition), normal)); vec3 tint = mix(uGlow, diffuseColor.rgb * 1.6, .45);
          totalEmissiveRadiance += tint * (uRim * pow(1. - nv, 2.2) * .75 + uInner * (.35 + .65 * gH) + uPulse * (.3 + .7 * pow(1. - nv, 1.5))); }`);
  };
  m.customProgramCacheKey = () => `organic${pattern}${segments}${heights}${spots.length}${bump > 0}${bump > 0 || cavity > 0}${!!vary}`;
  return m;
}

/**
 * Průsvitná blána: uprostřed skoro neviditelná, na okraji jako sklo s vlnkami a s odlesky.
 */
export function membrane({ color, edge = '#ffffff', base = 0.05, strength = 0.9, power = 2.2, scale = 2.2, ripple = 0.4, side = THREE.FrontSide, gloss = 1, lights = [[-4, 6, 5], [5, 3, -7], [0, 5, 3]] }) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side,
    uniforms: { c: { value: col(color) }, e: { value: col(edge) }, base: { value: base }, strength: { value: strength }, power: { value: power }, scale: { value: scale }, ripple: { value: ripple }, gloss: { value: gloss }, opacity: { value: 1 }, time: { value: 0 },
      L: { value: lights.map((l) => new THREE.Vector3(...l).normalize()) } },
    vertexShader: `varying vec3 vObj, vN, vV; varying vec3 vW; void main(){ vObj = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 c, e, L[${lights.length}]; uniform float base, strength, power, scale, ripple, gloss, opacity, time; varying vec3 vObj, vN, vV, vW; ${NOISE}
      void main(){ vec3 q = vObj * scale, g, g2; float h = .5 + .5 * (snoiseG(q, g) * .8 + snoiseG(q * 2.1 + 3., g2) * .2); g = .4 * g + .21 * g2;
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); vec3 v = normalize(vV); n = normalize(n - ripple * (g - dot(g, n) * n)); float nv = clamp(abs(dot(n, v)), 0., 1.); float f = pow(1. - nv, power); float line = smoothstep(.7, .97, 1. - nv);
        float vein = smoothstep(.55, .95, 1. - abs(snoise(q * 1.3 + 11.))); vec3 col = mix(c * mix(1., .82, f), e, clamp(line * .85 + vein * .4 * f, 0., 1.)); float s = 0.; for (int i = 0; i < ${lights.length}; i++) { float k = max(dot(reflect(-L[i], n), v), 0.); s += pow(k, 120.) * 1.5 + pow(k, 12.) * .1; }
        float a = clamp(base + strength * f * .8 + line * .35 * strength + vein * .2 * f + s * gloss * .8, 0., 1.); gl_FragColor = vec4(col + s * gloss, a * opacity); }`,
  });
}

/** Měkká záře kolem věcí (obláček, který se vždy dívá do kamery) */
export function glow(color, power = 1) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ color: col(color), map: glowMap(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: power }));
  return m;
}
let dot;
function glowMap() {
  if (dot) return dot;
  const n = 128, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x - 63.5, y - 63.5) / 64, a = Math.max(0, 1 - r) ** 2.4 * 255;
    data.set([a, a, a, a], (y * n + x) * 4);
  }
  dot = new THREE.DataTexture(data, n, n);
  dot.magFilter = dot.minFilter = THREE.LinearFilter;
  dot.needsUpdate = true;
  return dot;
}

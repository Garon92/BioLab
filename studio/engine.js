import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { NOISE } from './kit/noise.glsl.js';

/**
 * Kamera, světla a „vyvolání“ filmu. Jeden snímek je průměr mnoha průchodů a každý má trochu jinou polohu objektivu,
 * světla a času. Sama z toho vyjde hloubka ostrosti, měkké stíny, hladké hrany i rozmazání pohybu – to, co dělá
 * rozdíl mezi obrázkem z hry a renderem.
 */
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (fragmentShader, uniforms, extra = {}) =>
  new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra }));

/** R-posloupnost: k-tý vzorek v osmi rozměrech, rovnoměrně rozprostřený */
const ALPHA = Array.from({ length: 8 }, (_, i) => (1 / 1.0850702454914507 ** (i + 1)) % 1);
const sample = (k) => ALPHA.map((a) => (0.5 + a * k) % 1);
const disc = (u, v) => { const r = Math.sqrt(u), a = v * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a)]; };

export class Engine {
  constructor(canvas, width, height) {
    Object.assign(this, { width, height });
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(1);
    r.setSize(width, height, false);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.autoClear = false;
    r.info.autoReset = false;
    r.getContext().getExtension('EXT_float_blend');
    const target = (w, h, type, extra) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, ...extra });
    this.beauty = target(width, height, THREE.HalfFloatType, { depthBuffer: true });
    this.sum = target(width, height, THREE.FloatType);
    this.backs = [0, 1].map(() => target(width, height, THREE.HalfFloatType)); // pozadí se počítá jednou na snímek
    this.small = [2, 4, 8, 16, 32].map((d) => [0, 1].map(() => target(Math.ceil(width / d), Math.ceil(height / d), THREE.HalfFloatType)));
    this.add = pass('uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ vec3 c = min(texture2D(t, vUv).rgb, vec3(7.)); gl_FragColor = vec4(c * w, 1.); }',
      { t: { value: null }, w: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.blur = pass(`uniform sampler2D t; uniform vec2 d; uniform float cut; varying vec2 vUv;
      vec3 g(vec2 o){ vec3 c = texture2D(t, vUv + o).rgb; float l = max(c.r, max(c.g, c.b)); return cut > 0. ? c * smoothstep(cut, cut * 2.2, l) : c; }
      void main(){ vec3 s = g(vec2(0.)) * .227; s += (g(d * 1.385) + g(-d * 1.385)) * .3162; s += (g(d * 3.231) + g(-d * 3.231)) * .0703; gl_FragColor = vec4(s, 1.); }`,
      { t: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } });
    this.develop = pass(`uniform sampler2D t, b0, b1, b2, b3; uniform float bloom, vignette, exposure, fade; uniform vec3 fadeTo; uniform vec2 size; varying vec2 vUv;
      vec3 neutral(vec3 c){ const float S = .8 - .04, D = .15; float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < S) return c;
        float d = 1. - S; float n = 1. - d * d / (p + d - S); c *= n / p; float g = 1. - 1. / (D * (p - n) + 1.); return mix(c, vec3(n), g); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec3 c = texture2D(t, vUv).rgb; vec3 g = (texture2D(b0, vUv).rgb + texture2D(b1, vUv).rgb + texture2D(b2, vUv).rgb + texture2D(b3, vUv).rgb) * .25;
        c += g * bloom; vec2 q = (vUv - .5) * vec2(size.x / size.y, 1.); c *= 1. - vignette * smoothstep(.45, 1.15, length(q));
        c = neutral(c * exposure); float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, 1.06), 0.);
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); c = mix(c, fadeTo, fade);
        gl_FragColor = vec4(c + (h(gl_FragCoord.xy) - .5) / 255., 1.); }`,
      Object.fromEntries(['t', 'b0', 'b1', 'b2', 'b3', 'bloom', 'vignette', 'exposure', 'fade'].map((k) => [k, { value: k.length > 2 ? 0 : null }]).concat([['size', { value: new THREE.Vector2(width, height) }], ['fadeTo', { value: new THREE.Color('#ffffff') }]])));
    this.pmrem = new THREE.PMREMGenerator(r);
    this.envs = new Map();
  }

  /** Odlesky ve foto studiu: velké měkké plochy světla v barvě pozadí */
  environment(tint) {
    if (!this.envs.has(tint)) {
      const room = new THREE.Scene();
      const c = new THREE.Color(tint);
      room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: { value: c } },
        vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform vec3 c; varying vec3 p; void main(){ gl_FragColor = vec4(mix(c * .38, mix(c, vec3(1.), .55) * .95, smoothstep(-.7, .9, p.y)), 1.); }' })));
      const box = (w, h, x, y, z, power) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        room.add(m);
      };
      box(9, 6, -7, 9, 7, 9);
      box(3, 12, 13, 3, 3, 5);
      box(3, 9, -13, 1, -4, 4);
      box(14, 3, 0, 3, -14, 3.4);
      this.envs.set(tint, this.pmrem.fromScene(room, 0.02).texture);
    }
    return this.envs.get(tint);
  }

  /**
   * @param film  shotsAt(t) → [{ set, mix }]; set.update(t) nastaví scénu a kameru
   */
  frame(film, t, samples = 32) {
    const { renderer: r } = this;
    const shutter = 0.5 / film.fps;
    r.setRenderTarget(this.sum);
    r.setClearColor(0, 1);
    r.clear();
    const live = film.shotsAt(t);
    let k = 0;
    live.forEach(({ set, weight }, i) => {
      const n = Math.max(1, Math.round(samples * weight * (set.quality ?? 1)));
      set.scene.environment = this.environment(set.tint);
      set.update(t);
      set.paper.render(r, this.backs[i]);
      set.back.material.uniforms.t.value = this.backs[i].texture;
      for (let s = 0; s < n; s++, k++) {
        const u = sample(s);
        set.update(t + (u[0] - 0.5) * shutter);
        set.light(disc(u[1], u[2]), [u[3], u[4]]);
        this.shoot(set, disc(u[5], u[6]), [u[7], (u[0] * 7.31) % 1]);
        this.add.material.uniforms.t.value = this.beauty.texture;
        this.add.material.uniforms.w.value = weight / n;
        r.setRenderTarget(this.sum);
        this.add.render(r);
      }
    });
    this.finish(live[live.length - 1].set, film.fadeAt?.(t));
  }

  shoot(set, lens, aa) {
    const { renderer: r, width, height } = this;
    const cam = set.camera;
    cam.aspect = width / height;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const a = set.aperture ?? 0.05;
    const focus = set.focus ?? cam.position.distanceTo(set.target ?? new THREE.Vector3());
    const [ox, oy] = [lens[0] * a, lens[1] * a];
    const home = cam.position.clone();
    cam.position.add(new THREE.Vector3(ox, oy, 0).applyQuaternion(cam.quaternion));
    cam.updateMatrixWorld();
    const p = cam.projectionMatrix.elements;
    p[8] += (-p[0] * ox) / focus + ((aa[0] - 0.5) * 2.4) / width;
    p[9] += (-p[5] * oy) / focus + ((aa[1] - 0.5) * 2.4) / height;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    r.setRenderTarget(this.beauty);
    r.setClearColor(0, 1);
    r.clear();
    r.render(set.scene, cam);
    cam.position.copy(home);
  }

  finish(set, fade) {
    const { renderer: r, blur, develop } = this;
    let from = this.sum.texture;
    this.small.forEach(([a, b], i) => {
      for (const [src, dst, x, y] of [[from, a, 1, 0], [a.texture, b, 0, 1]]) {
        blur.material.uniforms.t.value = src;
        blur.material.uniforms.cut.value = i === 0 && x ? 0.95 : 0;
        blur.material.uniforms.d.value.set(x / dst.width, y / dst.height);
        r.setRenderTarget(dst);
        blur.render(r);
      }
      from = b.texture;
    });
    const u = develop.material.uniforms;
    u.t.value = this.sum.texture;
    [1, 2, 3, 4].forEach((i) => { u[`b${i - 1}`].value = this.small[i][1].texture; });
    u.bloom.value = set.bloom ?? 0.35;
    u.vignette.value = set.vignette ?? 0.22;
    u.exposure.value = set.exposure ?? 1;
    u.fade.value = fade?.amount ?? 0;
    if (fade?.color) u.fadeTo.value.set(fade.color).convertLinearToSRGB();
    r.setRenderTarget(null);
    develop.render(r);
  }
}

/** Jeden záběr: scéna, kamera, světla a pastelové pozadí s rozostřenými světýlky jako na náhledovkách */
export class Set3D {
  constructor({ tint = '#8fd9cf', back = ['#d9f5ee', '#8fd9cf', '#5fbfc0'], fov = 32, key = [-4, 6, 5], keyPower = 2.6, sky = 1.5, rim = '#ffffff', rimPower = 1.6, reach = 7, bokeh = 1 } = {}) {
    this.tint = tint;
    this.scene = new THREE.Scene();
    this.scene.environmentIntensity = 0.55;
    this.camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 200);
    this.target = new THREE.Vector3();
    this.keyDir = new THREE.Vector3(...key).normalize();
    const lamp = (color, power, size, soft) => {
      const l = new THREE.DirectionalLight(color, power);
      l.castShadow = true;
      l.shadow.mapSize.set(size, size);
      Object.assign(l.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: 60 });
      l.shadow.radius = soft;
      l.shadow.bias = -0.0008;
      l.shadow.normalBias = 0.02;
      this.scene.add(l, l.target);
      return l;
    };
    this.key = lamp('#fff4e6', keyPower, 1536, 2);
    this.sky = lamp(new THREE.Color(tint).lerp(new THREE.Color('#ffffff'), 0.72), sky, 1024, 3);
    this.rim = new THREE.DirectionalLight(rim, rimPower);
    this.rim.position.set(5, 3, -7);
    this.scene.add(this.rim, new THREE.HemisphereLight('#ffffff', tint, 0.35));
    const paper = pass(`uniform vec3 a, b, c; uniform float time, amount, aspect; uniform vec2 shift; varying vec2 vUv; ${NOISE}
        float r1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
        void main(){ vec2 p = (vUv - .5) * vec2(aspect, 1.); float n = snoise(vec3(p * 1.1 + shift * .3, time * .03)) * .5 + .5; float m = snoise(vec3(p * 2.1 - shift * .2 + 9., time * .04)) * .5 + .5;
          vec3 col = mix(a, b, smoothstep(.05, 1.0, length(p * vec2(.95, 1.15)) + (n - .5) * .5)); col = mix(col, c, smoothstep(.45, 1.05, m) * .45);
          float light = 0.; for (float i = 0.; i < 34.; i++) { float d = r1(i + .7); vec2 q = vec2(r1(i) - .5, r1(i + 40.) - .5) * vec2(aspect, 1.) * 1.25 + shift * (.25 + d * .5) + vec2(sin(time * .11 + i), cos(time * .09 + i * 1.7)) * .02;
            float R = mix(.008, .05, d * d); float s = length(p - q); light += smoothstep(R, R * .72, s) * mix(.5, .12, d) * (.6 + .4 * sin(time * .5 + i * 2.3)); }
          gl_FragColor = vec4(col + light * amount * mix(vec3(1.), a, .4) * .55, 1.); }`,
      { a: { value: new THREE.Color(back[0]) }, b: { value: new THREE.Color(back[1]) }, c: { value: new THREE.Color(back[2]) }, time: { value: 0 }, shift: { value: new THREE.Vector2() }, amount: { value: bokeh }, aspect: { value: 16 / 9 } });
    this.paper = { uniforms: paper.material.uniforms, render(r, target) { r.setRenderTarget(target); paper.render(r); } };
    this.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }' }));
    this.back.frustumCulled = false;
    this.back.renderOrder = -1000;
    this.scene.add(this.back);
  }

  /** Klíčové světlo má plochu a obloha svítí pokaždé odjinud: stíny jsou měkké a spáry přirozeně tmavnou */
  light([x, y], [u, v]) {
    const side = new THREE.Vector3(0, 1, 0).cross(this.keyDir).normalize();
    const up = this.keyDir.clone().cross(side);
    this.key.target.position.copy(this.target);
    this.key.position.copy(this.keyDir).addScaledVector(side, x * 0.16).addScaledVector(up, y * 0.16).multiplyScalar(22).add(this.target);
    const r = Math.sqrt(u), a = v * Math.PI * 2;
    this.sky.target.position.copy(this.target);
    this.sky.position.set(r * Math.cos(a), Math.sqrt(1 - u) + 0.12, r * Math.sin(a) + 0.25).normalize().multiplyScalar(22).add(this.target);
  }

  /** Kamera po kouli kolem cíle: dist, vodorovný a svislý úhel ve stupních */
  aim(dist, yaw = 0, pitch = 0, target = [0, 0, 0], roll = 0) {
    this.target.set(...target);
    const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180;
    this.camera.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(dist).add(this.target);
    this.camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    this.camera.lookAt(this.target);
    this.focus = dist;
    this.paper.uniforms.shift.value.set(-a * 0.5, -b * 0.5);
  }

  update(t) { this.paper.uniforms.time.value = t; this.onUpdate?.(t); }
}

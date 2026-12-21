/**
 * Scény pro obrázky kapitol, které nevznikly jako fotka ani ilustrace: vykreslí je three.js.
 * Adresa: scene.html?kapitola=geny-a-prostredi&motiv=svetly&w=612&h=247 – snímek dělá render.mjs.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const q = new URLSearchParams(location.search);
const W = Number(q.get('w') ?? 612);
const H = Number(q.get('h') ?? 247);
const dark = q.get('motiv') === 'tmavy';
const SCALE = 3; // vykreslit větší a zmenšit: hladké hrany

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(SCALE);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

/** Opakovatelná náhoda: stejný obrázek při každém spuštění. */
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + (b - a) * rnd();

/** Pozadí: přechod a rozostřená světla v dálce, stejná nálada jako u ostatních obrázků. */
function backdrop(from, to, glow) {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 484;
  const g = c.getContext('2d');
  const fill = g.createLinearGradient(0, 0, 1200, 484);
  fill.addColorStop(0, from);
  fill.addColorStop(1, to);
  g.fillStyle = fill;
  g.fillRect(0, 0, 1200, 484);
  g.filter = 'blur(9px)';
  for (let i = 0; i < 26; i++) {
    g.globalAlpha = between(0.05, dark ? 0.2 : 0.42);
    g.fillStyle = glow;
    g.beginPath();
    g.arc(between(0, 1200), between(0, 430), between(6, 34), 0, 7);
    g.fill();
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  scene.background = texture;
}

function lights(warm, strength) {
  const sun = new THREE.DirectionalLight(warm, strength);
  sun.position.set(-5, 8, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 7;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -6 });
  scene.add(sun);
  const rim = new THREE.DirectionalLight(dark ? '#5fe3d2' : '#ffffff', dark ? 2.2 : 1.1);
  rim.position.set(6, 4, -5);
  scene.add(rim);
}

const mesh = (geometry, material, parent = scene) => {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};

// ── Geny a prostředí: stejná semínka v dobré a v chudé půdě ──
function pots() {
  backdrop(dark ? '#04161a' : '#d9f3df', dark ? '#0d2f33' : '#fbf3dd', dark ? '#3fc9a8' : '#ffffff');
  lights('#fff3dc', dark ? 2.6 : 3);
  const camera = new THREE.PerspectiveCamera(24, W / H, 0.1, 60);
  camera.position.set(0, 4.2, 11.2);
  camera.lookAt(0, 1.98, 0);

  const clay = new THREE.MeshPhysicalMaterial({ color: '#c8623a', roughness: 0.62, clearcoat: 0.12 });
  const profile = [[0, 0], [0.86, 0], [1.16, 1.42], [1.32, 1.42], [1.36, 1.5], [1.36, 1.86], [1.3, 1.92], [1.18, 1.92], [1.14, 1.72], [0, 1.72]];
  const pot = (x, soilColor) => {
    const g = new THREE.Group();
    g.position.x = x;
    scene.add(g);
    mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 72), clay, g);
    const soil = new THREE.MeshStandardMaterial({ color: soilColor, roughness: 1 });
    mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.12, 48), soil, g).position.y = 1.76;
    for (let i = 0; i < 210; i++) {
      const a = rnd() * 6.283;
      const r = Math.sqrt(rnd()) * 1.1;
      const grain = mesh(new THREE.IcosahedronGeometry(between(0.04, 0.1), 1), soil, g);
      grain.position.set(Math.cos(a) * r, 1.83 + between(-0.02, 0.04), Math.sin(a) * r);
    }
    return g;
  };

  /** List: široká čepel, která se od stonku zvedne a ke špičce ohne dolů, s prohlubní podél žebra. */
  const leafGeometry = (length, width) => {
    const geometry = new THREE.PlaneGeometry(1, 1, 16, 28);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2;
      const t = p.getY(i) + 0.5;
      const half = width * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.8);
      p.setXYZ(i, u * half, length * (0.5 * t - 0.62 * t * t) + u * u * half * 0.32, t * length);
    }
    geometry.computeVertexNormals();
    return geometry;
  };

  const plant = (parent, x, z, height, tone) => {
    const green = new THREE.MeshPhysicalMaterial({ color: tone, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, side: THREE.DoubleSide });
    const lean = between(-0.16, 0.16);
    const curve = new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map((t) => new THREE.Vector3(x + lean * t * t * height, 1.8 + t * height, z)));
    mesh(new THREE.TubeGeometry(curve, 30, 0.035 + height * 0.012, 10), green, parent);
    const pairs = Math.max(2, Math.round(height * 1.9));
    for (let i = 0; i < pairs; i++) {
      const t = 0.25 + (0.75 * (i + 1)) / pairs;
      const size = (0.34 + height * 0.3) * (1 - 0.45 * (i / pairs));
      const turn = i * 1.35 + between(0, 0.6);
      for (const side of [0, Math.PI]) {
        const leaf = mesh(leafGeometry(size, size * 0.34), green, parent);
        leaf.position.copy(curve.getPoint(t));
        leaf.rotation.y = turn + side;
      }
    }
  };

  const rich = pot(-2.35, '#2f1c12');
  const poor = pot(2.35, '#8d6f4a');
  for (const [x, z, h] of [[-0.55, 0.12, 1.72], [0.1, -0.34, 2.12], [0.6, 0.26, 1.55]]) plant(rich, x, z, h, '#2f9a35');
  for (const [x, z, h] of [[-0.55, 0.12, 0.6], [0.1, -0.34, 0.8], [0.6, 0.26, 0.5]]) plant(poor, x, z, h, '#a3b545');

  const ground = mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: dark ? 0.5 : 0.2 }));
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;
  return camera;
}

// ── Co přečte test DNA: čip s tisíci sond a nad ním šroubovice ──
function chip() {
  backdrop(dark ? '#070b24' : '#dcd9fb', dark ? '#0b2b3a' : '#d3f1f4', dark ? '#6aa8ff' : '#ffffff');
  lights('#ffffff', dark ? 1.6 : 2.2);
  const camera = new THREE.PerspectiveCamera(27, W / H, 0.1, 60);
  camera.position.set(0.6, 4.1, 9.2);
  camera.lookAt(0.2, 0.55, 0);

  const board = new THREE.Group();
  board.rotation.y = -0.34;
  scene.add(board);
  const glass = new THREE.MeshPhysicalMaterial({ color: dark ? '#17305c' : '#f4f7ff', roughness: 0.16, clearcoat: 1, metalness: 0.05 });
  const plate = new THREE.Shape();
  const [w, d, r] = [8.4, 4.6, 0.34];
  plate.moveTo(-w / 2 + r, -d / 2);
  for (const [x, y, sx, sy] of [[w / 2, -d / 2, 1, -1], [w / 2, d / 2, 1, 1], [-w / 2, d / 2, -1, 1], [-w / 2, -d / 2, -1, -1]]) {
    const first = sx === -sy;
    plate.lineTo(first ? x - (sx > 0 ? r : -r) : x, first ? y : y - (sy > 0 ? r : -r));
    plate.quadraticCurveTo(x, y, first ? x : x - (sx > 0 ? r : -r), first ? y - (sy > 0 ? r : -r) : y);
  }
  const slab = mesh(new THREE.ExtrudeGeometry(plate, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5 }), glass, board);
  slab.rotation.x = -Math.PI / 2;
  slab.position.y = -0.16;

  const colors = ['#1fae7a', '#2f7fe8', '#f2b632', '#ee5a7f'];
  const dot = new THREE.SphereGeometry(0.105, 20, 12);
  const [nx, nz] = [27, 14];
  for (const [k, color] of colors.entries()) {
    const spots = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (Math.floor(rnd() * 4) === k) spots.push([i, j]);
    const bright = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: dark ? 1.1 : 0.12, roughness: 0.45 });
    const many = new THREE.InstancedMesh(dot, bright, spots.length);
    const m = new THREE.Matrix4();
    spots.forEach(([i, j], n) => {
      const strong = between(0.55, 1.12);
      m.makeScale(strong, 0.42 * strong, strong);
      m.setPosition((i - (nx - 1) / 2) * 0.285, 0.03, (j - (nz - 1) / 2) * 0.285);
      many.setMatrixAt(n, m);
    });
    many.castShadow = true;
    board.add(many);
  }

  // šroubovice leží nad čipem a míří do dálky
  const helix = new THREE.Group();
  helix.position.set(0.5, 1.62, -0.7);
  helix.rotation.set(0.12, 0.3, 0.2);
  scene.add(helix);
  const strand = (phase) => new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => {
    const x = (i / 89 - 0.5) * 12.5;
    return new THREE.Vector3(x, Math.cos(x * 1.5 + phase) * 0.62, Math.sin(x * 1.5 + phase) * 0.62);
  }));
  const backbone = new THREE.MeshPhysicalMaterial({ color: dark ? '#7f7bff' : '#6c5ce0', roughness: 0.28, clearcoat: 0.8 });
  const [a, b] = [strand(0), strand(2.5)];
  for (const s of [a, b]) mesh(new THREE.TubeGeometry(s, 320, 0.115, 16), backbone, helix);
  for (let i = 1; i < 40; i++) {
    const [p, r2] = [a.getPoint(i / 40), b.getPoint(i / 40)];
    const middle = p.clone().lerp(r2, 0.5);
    const pair = i % 2 ? [colors[0], colors[3]] : [colors[2], colors[1]];
    for (const [from, color] of [[p, pair[0]], [r2, pair[1]]]) {
      const rung = mesh(new THREE.CylinderGeometry(0.062, 0.062, from.distanceTo(middle), 12), new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.5 }), helix);
      rung.position.copy(from).lerp(middle, 0.5);
      rung.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), middle.clone().sub(from).normalize());
    }
  }
  return camera;
}

const camera = { 'geny-a-prostredi': pots, 'testy-dna': chip }[q.get('kapitola') ?? 'geny-a-prostredi']();
renderer.render(scene, camera);

/** Zmenšený obrázek ve formátu WebP jako data-URL. */
window.picture = () => {
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const g = out.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(renderer.domElement, 0, 0, W, H);
  return out.toDataURL('image/webp', 0.86);
};

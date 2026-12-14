/**
 * 3D dvoušroubovice v čistém three.js (bez react-three-fiber).
 * Jednotky scény = nanometry. Skutečné proporce B-DNA: průměr ~2 nm, 0,34 nm na pár bází,
 * 10,5 páru bází na otáčku. Báze jsou ploché destičky (puriny delší než pyrimidiny),
 * kostra je trubka s cukry (pětiboké hranolky) a fosfáty (kuličky).
 *
 * Rozplétání: „vidlička“ se posouvá shora dolů. Nad ní se vlákna rozestoupí a narovnají,
 * spárovaná část pod ní se při tom otáčí (tak jako skutečná DNA před replikační vidličkou).
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { spreadAt, unzipFork } from './unzip';

export interface HelixPalette {
  A: string;
  C: string;
  G: string;
  T: string;
  inkA: string;
  inkC: string;
  inkG: string;
  inkT: string;
  backbone: string;
  ink: string;
  ink2: string;
  ink3: string;
  surface: string;
  line: string;
  hbond: string;
  accent: string;
  font: string;
}

export interface HelixCallbacks {
  onHover(index: number | null): void;
  onSelect(index: number): void;
}

type Strand = 0 | 1;
type Letter = 'A' | 'C' | 'G' | 'T';

const RISE = 0.34;
const TWIST = (2 * Math.PI) / 10.5;
const R = 1.0;
/** úhel mezi vlákny při pohledu podél osy – menší než 180°, proto má DNA velký a malý žlábek */
const PHI = 0.78 * Math.PI;
/** vzdálenost bodů kostry jednoho páru */
const D0 = 2 * R * Math.sin(PHI / 2);
const GAP = 0.16;
const BASE_START = 0.1;
const PURINE_FRACTION = 0.56;
const SPLAY = 1.15;
const ALPHA0 = -PHI / 2;
const OPEN_W = 2.2;
const BASE_THICK = 0.085;
const BASE_WIDTH = 0.34;
const LETTER_SIZE = 0.4;
/** o kolik je obrys vybraného páru větší než destička báze (nm) */
const OUTLINE = 0.09;

const UP = new THREE.Vector3(0, 1, 0);

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smooth(x: number): number {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

function isPurine(b: string): boolean {
  return b === 'A' || b === 'G';
}

function color(style: string, fallback: THREE.Color): THREE.Color {
  const c = new THREE.Color();
  if (!style) return c.copy(fallback);
  try {
    c.setStyle(style);
    return c;
  } catch {
    return c.copy(fallback);
  }
}

const GRAY = new THREE.Color(0.55, 0.55, 0.6);
const WHITE = new THREE.Color(1, 1, 1);

/** Křivka kostry jednoho vlákna (vyhodnocuje se z aktuálního stavu rozplétání). */
class StrandCurve extends THREE.Curve<THREE.Vector3> {
  constructor(
    private readonly owner: HelixScene,
    private readonly strand: Strand,
    private readonly s0: number,
    private readonly s1: number,
  ) {
    super();
  }

  override getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    return this.owner.backbone(this.s0 + (this.s1 - this.s0) * t, this.strand, target);
  }
}

export class HelixScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  private readonly controls: OrbitControls;
  private readonly root = new THREE.Group();
  private readonly n: number;

  private fork = -3;
  private showLetters = true;
  private highlightBackbone = false;
  private selected: number | null = null;
  private hovered: number | null = null;
  private palette: HelixPalette;

  private readonly baseMat: THREE.MeshStandardMaterial;
  private readonly baseMesh: THREE.InstancedMesh;
  /** obrys vybraného páru (zvětšené destičky kreslené zevnitř = „obrys“ kolem bází) */
  private readonly outlineMat: THREE.MeshBasicMaterial;
  private readonly outlineMesh: THREE.InstancedMesh;
  private readonly bondMat: THREE.MeshStandardMaterial;
  private readonly bondMesh: THREE.InstancedMesh;
  private readonly bondCount: number;
  private readonly sugarMat: THREE.MeshStandardMaterial;
  private readonly sugarMesh: THREE.InstancedMesh;
  private readonly phosMat: THREE.MeshStandardMaterial;
  private readonly phosMesh: THREE.InstancedMesh;
  private readonly phosPositions: { s: number; strand: Strand }[] = [];
  private readonly coneMat: THREE.MeshStandardMaterial;
  private readonly coneMesh: THREE.InstancedMesh;
  private readonly conePositions: { s: number; strand: Strand }[] = [];
  private readonly tubeMat: THREE.MeshStandardMaterial;
  private readonly tubes: THREE.Mesh[] = [];
  private readonly letterCanvases = new Map<Letter, HTMLCanvasElement>();
  private readonly letterTextures = new Map<Letter, THREE.CanvasTexture>();
  private readonly letterSprites: THREE.Sprite[] = [];
  private readonly endCanvases: HTMLCanvasElement[] = [];
  private readonly endTextures: THREE.CanvasTexture[] = [];
  private readonly endSprites: { sprite: THREE.Sprite; s: number; strand: Strand; dy: number }[] = [];

  private raf = 0;
  private lastTime = 0;
  private needsRender = true;
  private visible = true;
  private disposed = false;
  private width = 1;
  private height = 1;
  private readonly ro: ResizeObserver;
  private readonly io: IntersectionObserver | null;
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private pointer: { id: number; x: number; y: number; moved: boolean } | null = null;
  private dragging = false;

  // pomocné vektory (žádné alokace ve smyčce)
  private readonly v0 = new THREE.Vector3();
  private readonly v1 = new THREE.Vector3();
  private readonly v2 = new THREE.Vector3();
  private readonly v3 = new THREE.Vector3();
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly sc = new THREE.Vector3();
  private readonly ax = new THREE.Vector3();
  private readonly az = new THREE.Vector3();
  private readonly tmpColor = new THREE.Color();

  constructor(
    private readonly container: HTMLElement,
    private readonly seq: string,
    private readonly partner: string,
    palette: HelixPalette,
    private readonly callbacks: HelixCallbacks,
  ) {
    this.n = seq.length;
    this.palette = palette;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'helix-canvas';
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.outline = 'none';
    this.canvas.style.cursor = 'grab';
    container.appendChild(this.canvas);

    try {
      // three 0.170 potřebuje WebGL 2. Kontext si vyžádáme sami: když není, rovnou skončíme
      // (náhradní 2D žebřík) a three.js nevypíše do konzole chybu o nepovedeném vytvoření kontextu.
      const gl = this.canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
      if (!gl) throw new Error('WebGL 2 není k dispozici');
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, context: gl, antialias: true, alpha: true });
    } catch (e) {
      this.canvas.remove();
      throw e;
    }
    this.renderer.setClearColor(new THREE.Color(0, 0, 0), 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // světla – směrové světlo jede s kamerou, takže přivrácená strana je vždy osvětlená
    this.scene.add(new THREE.HemisphereLight(WHITE, new THREE.Color(0.45, 0.45, 0.5), 1.5));
    const key = new THREE.DirectionalLight(WHITE, 1.7);
    key.position.set(3, 4, 6);
    this.camera.add(key);
    // Chladné boční světlo oddělí zadní vlákno od tmavého pozadí.
    const rim = new THREE.DirectionalLight(0x83dcff, 2.4);
    rim.position.set(-4, 1, -3);
    this.camera.add(rim);
    this.scene.add(this.camera);
    this.scene.add(this.root);

    // ── báze: 2 destičky na pár ──
    this.baseMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 });
    this.baseMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.baseMat, this.n * 2);
    this.baseMesh.frustumCulled = false;
    this.root.add(this.baseMesh);
    this.outlineMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
    this.outlineMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.outlineMat, 2);
    this.outlineMesh.frustumCulled = false;
    this.root.add(this.outlineMesh);

    // ── vodíkové můstky ──
    let bonds = 0;
    for (const b of seq) bonds += b === 'G' || b === 'C' ? 3 : 2;
    this.bondCount = bonds;
    this.bondMat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
    this.bondMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), this.bondMat, bonds);
    this.bondMesh.frustumCulled = false;
    this.root.add(this.bondMesh);

    // ── kostra: cukry (pětiboké hranolky) a fosfáty ──
    this.sugarMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0 });
    this.sugarMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 5), this.sugarMat, this.n * 2);
    this.sugarMesh.frustumCulled = false;
    this.root.add(this.sugarMesh);

    for (const strand of [0, 1] as Strand[]) {
      for (let i = 0; i < this.n - 1; i++) this.phosPositions.push({ s: i + 0.5, strand });
    }
    // 5′ konce nesou volný fosfát: vlákno 0 nahoře, vlákno 1 dole
    this.phosPositions.push({ s: -0.5, strand: 0 }, { s: this.n - 0.5, strand: 1 });
    this.phosMat = new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.1 });
    this.phosMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 16, 12), this.phosMat, this.phosPositions.length);
    this.phosMesh.frustumCulled = false;
    this.root.add(this.phosMesh);

    // ── šipky směru 5′→3′ (sedí místo fosfátu, ten se při zvýraznění kostry schová) ──
    for (const strand of [0, 1] as Strand[]) {
      for (let s = 2; s < this.n - 1.5; s += 4) this.conePositions.push({ s: s + 0.5, strand });
    }
    this.coneMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0 });
    this.coneMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.19, 0.62, 20), this.coneMat, this.conePositions.length);
    this.coneMesh.frustumCulled = false;
    this.root.add(this.coneMesh);

    this.tubeMat = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.1 });

    // ── písmena bází (sprity) ──
    for (const l of ['A', 'C', 'G', 'T'] as Letter[]) {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 96;
      this.letterCanvases.set(l, c);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.letterTextures.set(l, tex);
    }
    for (let i = 0; i < this.n; i++) {
      for (const strand of [0, 1] as Strand[]) {
        const letter = (strand === 0 ? seq[i] : partner[i]) as Letter;
        const mat = new THREE.SpriteMaterial({
          map: this.letterTextures.get(letter) ?? null,
          depthTest: false,
          depthWrite: false,
          transparent: true,
        });
        const sp = new THREE.Sprite(mat);
        sp.scale.set(LETTER_SIZE, LETTER_SIZE, 1);
        sp.renderOrder = 10;
        this.letterSprites.push(sp);
        this.root.add(sp);
      }
    }

    // ── popisky konců 5′ a 3′ ──
    // Na každém konci jsou dva popisky (jedno vlákno končí 5′, druhé 3′). Při některých
    // natočeních by se v průmětu kryly, proto je dáváme do různé výšky.
    const ends: { text: string; s: number; strand: Strand; dy: number }[] = [
      { text: '5′', s: -0.5, strand: 0, dy: 0.62 },
      { text: '3′', s: this.n - 1, strand: 0, dy: -0.32 },
      { text: '3′', s: 0, strand: 1, dy: 0.32 },
      { text: '5′', s: this.n - 0.5, strand: 1, dy: -0.62 },
    ];
    for (const e of ends) {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 88;
      c.dataset.text = e.text;
      this.endCanvases.push(c);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.endTextures.push(tex);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true }));
      sp.scale.set(0.56, 0.385, 1);
      sp.renderOrder = 11;
      this.endSprites.push({ sprite: sp, s: e.s, strand: e.strand, dy: e.dy });
      this.root.add(sp);
    }

    // ── kamera a ovládání ──
    this.camera.position.set(0, 4.5, 26);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableZoom = false;
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.rotateSpeed = 0.7;
    this.controls.autoRotateSpeed = 2.4;
    this.controls.minPolarAngle = 0.22 * Math.PI;
    this.controls.maxPolarAngle = 0.78 * Math.PI;
    // svislé táhnutí prstem má dál posouvat stránku, vodorovné otáčí modelem
    this.canvas.style.touchAction = 'pan-y';
    this.controls.addEventListener('change', this.requestRender);
    this.controls.addEventListener('start', this.onControlStart);
    this.controls.addEventListener('end', this.onControlEnd);

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);

    this.applyPalette();
    this.rebuild();

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.io =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
            const e = entries[entries.length - 1];
            this.visible = e ? e.isIntersecting : true;
            if (this.visible) this.requestRender();
          });
    this.io?.observe(container);
    this.resize();

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (this.disposed) return;
        this.drawTextures();
        this.requestRender();
      });
    }
  }

  // ───────────────────────── geometrie ─────────────────────────

  private y(s: number): number {
    return ((this.n - 1) / 2 - s) * RISE;
  }

  private angle(s: number, strand: Strand): number {
    const f = this.fork;
    let a: number;
    if (s >= f) {
      a = ALPHA0 + (f - s) * TWIST;
    } else {
      const o = smooth((f - s) / OPEN_W);
      a = ALPHA0 + (f - s) * TWIST * (1 - o);
    }
    return a + (strand ? PHI : 0);
  }

  /** bod kostry vlákna v (spojitém) pořadí s; veřejné kvůli křivce trubky */
  backbone(s: number, strand: Strand, out: THREE.Vector3): THREE.Vector3 {
    const a = this.angle(s, strand);
    const sp = spreadAt(this.fork, s);
    const r = R + SPLAY * sp;
    const tx = strand ? 1 : -1;
    let dx = Math.sin(a);
    let dz = Math.cos(a);
    dx += (tx - dx) * sp * 0.6;
    dz *= 1 - sp * 0.6;
    const len = Math.hypot(dx, dz) || 1;
    return out.set((dx / len) * r, this.y(s), (dz / len) * r);
  }

  private composeBasis(center: THREE.Vector3, xAxis: THREE.Vector3, yAxis: THREE.Vector3, scale: THREE.Vector3): THREE.Matrix4 {
    this.az.crossVectors(xAxis, yAxis).normalize();
    this.m.makeBasis(xAxis, yAxis, this.az);
    this.q.setFromRotationMatrix(this.m);
    return this.m.compose(center, this.q, scale);
  }

  /** úplné přestavění: báze, můstky, kostra, trubky, popisky */
  private rebuild(): void {
    this.updateBases();
    this.updateBackbone();
    this.requestRender();
  }

  /** báze, písmena a vodíkové můstky (levné – volá se i při najetí myší) */
  private updateBases(): void {
    const n = this.n;
    const dir = this.v2;
    let bondIdx = 0;
    for (let i = 0; i < n; i++) {
      const b0 = this.backbone(i, 0, this.v0);
      const b1 = this.backbone(i, 1, this.v1);
      dir.subVectors(b1, b0);
      dir.y = 0;
      dir.normalize();
      const top = this.seq[i];
      const bottom = this.partner[i];
      const f0 = isPurine(top) ? PURINE_FRACTION : 1 - PURINE_FRACTION;
      const f1 = isPurine(bottom) ? PURINE_FRACTION : 1 - PURINE_FRACTION;
      const len0 = f0 * D0 - GAP / 2 - BASE_START;
      const len1 = f1 * D0 - GAP / 2 - BASE_START;
      const isHover = this.hovered === i;
      const isSel = this.selected === i;
      const emph = isHover || isSel;
      const thick = emph ? BASE_THICK * 1.7 : BASE_THICK;
      const width = emph ? BASE_WIDTH * 1.15 : BASE_WIDTH;
      // jen najetí myší (bez výběru) báze zesvětlí; vybraný pár má barvy beze změny a obrys
      const hoverOnly = isHover && !isSel;

      // báze vlákna 0
      this.v3.copy(b0).addScaledVector(dir, BASE_START + len0 / 2);
      this.sc.set(len0, thick, width);
      this.baseMesh.setMatrixAt(i * 2, this.composeBasis(this.v3, dir, UP, this.sc));
      if (isSel) {
        this.sc.set(len0 + OUTLINE, thick + OUTLINE, width + OUTLINE);
        this.outlineMesh.setMatrixAt(0, this.composeBasis(this.v3, dir, UP, this.sc));
      }
      this.letterSprites[i * 2].position.copy(b0).addScaledVector(dir, BASE_START + len0 * 0.55);

      // báze vlákna 1 (míří opačným směrem)
      this.ax.copy(dir).negate();
      this.v3.copy(b1).addScaledVector(this.ax, BASE_START + len1 / 2);
      this.sc.set(len1, thick, width);
      this.baseMesh.setMatrixAt(i * 2 + 1, this.composeBasis(this.v3, this.ax, UP, this.sc));
      if (isSel) {
        this.sc.set(len1 + OUTLINE, thick + OUTLINE, width + OUTLINE);
        this.outlineMesh.setMatrixAt(1, this.composeBasis(this.v3, this.ax, UP, this.sc));
      }
      this.letterSprites[i * 2 + 1].position.copy(b1).addScaledVector(this.ax, BASE_START + len1 * 0.55);

      // barvy bází (pár pod myší je světlejší)
      this.tmpColor.copy(this.baseColor(top));
      if (hoverOnly) this.tmpColor.lerp(WHITE, 0.35);
      this.baseMesh.setColorAt(i * 2, this.tmpColor);
      this.tmpColor.copy(this.baseColor(bottom));
      if (hoverOnly) this.tmpColor.lerp(WHITE, 0.35);
      this.baseMesh.setColorAt(i * 2 + 1, this.tmpColor);

      // vodíkové můstky v mezeře mezi konci bází
      const end0x = b0.x + dir.x * (BASE_START + len0);
      const end0z = b0.z + dir.z * (BASE_START + len0);
      const end1x = b1.x - dir.x * (BASE_START + len1);
      const end1z = b1.z - dir.z * (BASE_START + len1);
      const gapLen = Math.hypot(end1x - end0x, end1z - end0z);
      const count = top === 'G' || top === 'C' ? 3 : 2;
      const showBonds = gapLen < GAP * 1.9;
      const mx = (end0x + end1x) / 2;
      const mz = (end0z + end1z) / 2;
      const my = b0.y;
      this.az.crossVectors(dir, UP).normalize();
      for (let k = 0; k < count; k++) {
        if (showBonds) {
          const off = count === 3 ? (k - 1) * 0.1 : (k - 0.5) * 0.12;
          this.v3.set(mx + this.az.x * off, my, mz + this.az.z * off);
          this.sc.set(0.018, gapLen + 0.04, 0.018);
          // válec má osu Y – natočíme ji do směru příčky
          this.m.makeBasis(UP, dir, this.ax.crossVectors(UP, dir).normalize());
          this.q.setFromRotationMatrix(this.m);
          this.m.compose(this.v3, this.q, this.sc);
        } else {
          this.m.makeScale(0, 0, 0);
        }
        this.bondMesh.setMatrixAt(bondIdx++, this.m);
      }
    }
    for (; bondIdx < this.bondCount; bondIdx++) this.bondMesh.setMatrixAt(bondIdx, this.m.makeScale(0, 0, 0));
    if (this.selected === null || this.selected < 0 || this.selected >= n) {
      this.outlineMesh.setMatrixAt(0, this.m.makeScale(0, 0, 0));
      this.outlineMesh.setMatrixAt(1, this.m);
    }

    for (const mesh of [this.baseMesh, this.bondMesh, this.outlineMesh]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null;
      mesh.boundingBox = null;
    }
    if (this.baseMesh.instanceColor) this.baseMesh.instanceColor.needsUpdate = true;
  }

  /** cukry, fosfáty, šipky směru, trubky kostry a popisky konců */
  private updateBackbone(): void {
    const n = this.n;
    for (let i = 0; i < n; i++) {
      for (const strand of [0, 1] as Strand[]) {
        const p = this.backbone(i, strand, this.v0);
        this.m.makeRotationY(i * 0.7 + strand);
        this.m.setPosition(p);
        this.sugarMesh.setMatrixAt(i * 2 + strand, this.m);
      }
    }
    // fosfáty – mezi cukry, kousek ven od osy; při zvýraznění kostry místo některých šipka
    const hl = this.highlightBackbone;
    this.phosPositions.forEach((pp, idx) => {
      const underCone = hl && this.conePositions.some((cp) => cp.strand === pp.strand && Math.abs(cp.s - pp.s) < 1e-6);
      if (underCone) {
        this.phosMesh.setMatrixAt(idx, this.m.makeScale(0, 0, 0));
        return;
      }
      const p = this.backbone(pp.s, pp.strand, this.v0);
      this.m.makeTranslation(p.x * 1.07, p.y, p.z * 1.07);
      this.phosMesh.setMatrixAt(idx, this.m);
    });
    this.updateCones();

    // trubky kostry
    for (const t of this.tubes) {
      this.root.remove(t);
      t.geometry.dispose();
    }
    this.tubes.length = 0;
    const ranges: [Strand, number, number][] = [
      [0, -0.5, n - 1 + 0.25],
      [1, -0.25, n - 0.5],
    ];
    for (const [strand, s0, s1] of ranges) {
      const curve = new StrandCurve(this, strand, s0, s1);
      const geo = new THREE.TubeGeometry(curve, n * 7, 0.075, 7, false);
      const mesh = new THREE.Mesh(geo, this.tubeMat);
      this.tubes.push(mesh);
      this.root.add(mesh);
    }

    // popisky konců
    for (const e of this.endSprites) {
      const p = this.backbone(e.s, e.strand, this.v0);
      e.sprite.position.set(p.x * 1.3, p.y + e.dy, p.z * 1.3);
    }

    for (const mesh of [this.sugarMesh, this.phosMesh, this.coneMesh]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null;
      mesh.boundingBox = null;
    }
  }

  /**
   * Šipky 5′→3′ (vlákno 0 míří dolů, vlákno 1 nahoru). Kužel neleží přesně v tečně vlákna, ale
   * v jejím průmětu do roviny obrazovky: na bocích šroubovice vlákno míří skoro ke kameře a kužel
   * podél tečny by byl vidět jen jako kolečko. Takhle je to vždy čitelná šipka podél vlákna.
   * Volá se při každém vykreslení, protože závisí na poloze kamery.
   */
  private updateCones(): void {
    const hl = this.highlightBackbone;
    this.conePositions.forEach((cp, idx) => {
      if (!hl) {
        this.coneMesh.setMatrixAt(idx, this.m.makeScale(0, 0, 0));
        return;
      }
      const ds = cp.strand === 0 ? 0.06 : -0.06;
      const a = this.backbone(cp.s - ds, cp.strand, this.v0);
      const b = this.backbone(cp.s + ds, cp.strand, this.v1);
      const t = this.v2.subVectors(b, a).normalize();
      const p = this.backbone(cp.s, cp.strand, this.v3);
      p.set(p.x * 1.07, p.y, p.z * 1.07);
      const view = this.ax.copy(this.camera.position).sub(p).normalize();
      t.addScaledVector(view, -t.dot(view));
      // vlákno míří přímo ke kameře: šipka aspoň podél osy šroubovice
      if (t.lengthSq() < 0.04) t.set(0, cp.strand === 0 ? -1 : 1, 0).addScaledVector(view, -(cp.strand === 0 ? -view.y : view.y));
      t.normalize();
      this.q.setFromUnitVectors(UP, t);
      this.sc.set(1, 1, 1);
      this.m.compose(p, this.q, this.sc);
      this.coneMesh.setMatrixAt(idx, this.m);
    });
    this.coneMesh.instanceMatrix.needsUpdate = true;
  }

  private baseColor(letter: string): THREE.Color {
    const p = this.palette;
    const style = letter === 'A' ? p.A : letter === 'C' ? p.C : letter === 'G' ? p.G : p.T;
    return color(style, GRAY);
  }

  // ───────────────────────── barvy a textury ─────────────────────────

  private applyPalette(): void {
    const p = this.palette;
    const hl = this.highlightBackbone;
    this.baseMat.color.copy(WHITE);
    this.baseMat.transparent = hl;
    this.baseMat.opacity = hl ? 0.22 : 1;
    this.baseMat.depthWrite = !hl;
    this.baseMat.needsUpdate = true;
    this.outlineMat.color.copy(color(p.accent || p.ink, GRAY));
    this.outlineMat.transparent = hl;
    this.outlineMat.opacity = hl ? 0.5 : 1;
    this.outlineMat.needsUpdate = true;
    this.bondMat.color.copy(color(p.ink3, GRAY));
    this.bondMat.transparent = hl;
    this.bondMat.opacity = hl ? 0.25 : 1;
    this.bondMat.needsUpdate = true;
    this.tubeMat.color.copy(color(hl ? p.ink3 : p.backbone, GRAY));
    this.sugarMat.color.copy(color(p.backbone, GRAY));
    if (!hl) this.sugarMat.color.lerp(WHITE, 0.18);
    this.phosMat.color.copy(color(hl ? p.ink2 : p.backbone, GRAY));
    // šipky směru 5′→3′ v barvě akcentu, ať je nejde splést s tmavými fosfáty
    this.coneMat.color.copy(color(p.accent || p.ink, GRAY));
    this.drawTextures();
  }

  private drawTextures(): void {
    const p = this.palette;
    const font = p.font || 'system-ui, sans-serif';
    const fills: Record<Letter, [string, string]> = {
      A: [p.A, p.inkA],
      C: [p.C, p.inkC],
      G: [p.G, p.inkG],
      T: [p.T, p.inkT],
    };
    for (const [l, c] of this.letterCanvases) {
      const g = c.getContext('2d');
      if (!g) continue;
      g.clearRect(0, 0, c.width, c.height);
      g.beginPath();
      g.arc(48, 48, 42, 0, Math.PI * 2);
      g.fillStyle = fills[l][0] || 'gray';
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = p.surface || 'white';
      g.stroke();
      g.fillStyle = fills[l][1] || 'black';
      g.font = `700 52px ${font}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(l, 48, 51);
      const tex = this.letterTextures.get(l);
      if (tex) tex.needsUpdate = true;
    }
    this.endCanvases.forEach((c, i) => {
      const g = c.getContext('2d');
      if (!g) return;
      g.clearRect(0, 0, c.width, c.height);
      const w = c.width;
      const h = c.height;
      const r = 26;
      g.beginPath();
      g.moveTo(r + 4, 4);
      g.arcTo(w - 4, 4, w - 4, h - 4, r);
      g.arcTo(w - 4, h - 4, 4, h - 4, r);
      g.arcTo(4, h - 4, 4, 4, r);
      g.arcTo(4, 4, w - 4, 4, r);
      g.closePath();
      g.fillStyle = p.surface || 'white';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = p.line || 'gray';
      g.stroke();
      g.fillStyle = p.ink || 'black';
      g.font = `700 50px ${font}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(c.dataset.text ?? '', w / 2, h / 2 + 2);
      this.endTextures[i].needsUpdate = true;
    });
  }

  // ───────────────────────── veřejné API ─────────────────────────

  setPalette(p: HelixPalette): void {
    this.palette = p;
    this.applyPalette();
    this.updateBases();
    this.requestRender();
  }

  /** 0 = celá spárovaná, 1 = celá rozpletená (i poslední pár dole je úplně rozestoupený) */
  setUnzip(u: number): void {
    const f = unzipFork(u, this.n);
    if (Math.abs(f - this.fork) < 1e-4) return;
    this.fork = f;
    this.rebuild();
  }

  setShowLetters(on: boolean): void {
    this.showLetters = on;
    for (const sp of this.letterSprites) sp.visible = on;
    this.requestRender();
  }

  setHighlightBackbone(on: boolean): void {
    if (this.highlightBackbone === on) return;
    this.highlightBackbone = on;
    this.applyPalette();
    this.rebuild();
  }

  setAutoRotate(on: boolean): void {
    this.controls.autoRotate = on;
    this.requestRender();
  }

  setSelected(i: number | null): void {
    if (this.selected === i) return;
    this.selected = i;
    this.updateBases();
    this.requestRender();
  }

  setHovered(i: number | null): void {
    if (this.hovered === i) return;
    this.hovered = i;
    this.updateBases();
    this.requestRender();
  }

  /** otočí pohledem kolem osy šroubovice (klávesnice) */
  rotateBy(radians: number): void {
    const t = this.controls.target;
    this.q.setFromAxisAngle(UP, radians);
    this.camera.position.sub(t).applyQuaternion(this.q).add(t);
    this.controls.update();
    this.requestRender();
  }

  resetView(): void {
    this.camera.position.set(0, 4.5, 26);
    this.fit();
    this.requestRender();
  }

  // ───────────────────────── vykreslování ─────────────────────────

  private readonly requestRender = (): void => {
    this.needsRender = true;
    this.kick();
  };

  private kick(): void {
    if (this.raf || !this.visible || this.disposed) return;
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number): void => {
    this.raf = 0;
    if (this.disposed) return;
    const dt = Math.min(0.1, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    const moved = this.controls.update(dt);
    if (moved || this.needsRender) {
      this.needsRender = false;
      this.render();
    }
    if (this.controls.autoRotate || moved || this.dragging) this.kick();
  };

  private render(): void {
    if (this.highlightBackbone) this.updateCones();
    // písmena vzadu zeslabíme, ať se čte přední strana. Hloubku měříme jen ve vodorovné rovině
    // (od osy šroubovice), jinak by kamera mírně shora zeslabila všechna písmena dole.
    if (this.showLetters) {
      const camDir = this.v0.copy(this.camera.position).sub(this.controls.target);
      camDir.y = 0;
      if (camDir.lengthSq() < 1e-6) camDir.set(0, 0, 1);
      camDir.normalize();
      for (const sp of this.letterSprites) {
        const depth = sp.position.dot(camDir);
        (sp.material as THREE.SpriteMaterial).opacity = (this.highlightBackbone ? 0.35 : 1) * (0.14 + 0.86 * smooth((depth + 0.9) / 1.8));
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  private fit(): void {
    const aspect = this.width / this.height;
    const halfH = ((this.n - 1) / 2) * RISE + 1.15;
    const halfW = R + SPLAY + 0.75;
    const t = Math.tan((this.camera.fov * Math.PI) / 360);
    const d = Math.max(halfH / t, halfW / (t * aspect)) * 1.04;
    const target = this.controls.target;
    const dirv = this.v0.copy(this.camera.position).sub(target);
    if (dirv.lengthSq() < 1e-6) dirv.set(0, 0.17, 1);
    dirv.normalize();
    this.camera.position.copy(target).addScaledVector(dirv, d);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.controls.update();
  }

  private resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.fit();
    this.requestRender();
  }

  // ───────────────────────── myš a dotyk ─────────────────────────

  private readonly onControlStart = (): void => {
    this.dragging = true;
  };

  private readonly onControlEnd = (): void => {
    this.dragging = false;
  };

  private pick(clientX: number, clientY: number): number | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.baseMesh, false);
    const hit = hits.find((h) => h.instanceId !== undefined);
    return hit && hit.instanceId !== undefined ? Math.floor(hit.instanceId / 2) : null;
  }

  private readonly onPointerDown = (e: PointerEvent): void => {
    this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    const p = this.pointer;
    if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) p.moved = true;
    if (e.pointerType !== 'mouse' || (p && p.moved)) return;
    const i = this.pick(e.clientX, e.clientY);
    this.canvas.style.cursor = i === null ? 'grab' : 'pointer';
    if (i !== this.hovered) this.callbacks.onHover(i);
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    const p = this.pointer;
    this.pointer = null;
    if (!p || p.id !== e.pointerId || p.moved) return;
    const i = this.pick(e.clientX, e.clientY);
    if (i !== null) this.callbacks.onSelect(i);
  };

  private readonly onPointerCancel = (): void => {
    this.pointer = null;
  };

  private readonly onPointerLeave = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && this.hovered !== null) this.callbacks.onHover(null);
  };

  // ───────────────────────── úklid ─────────────────────────

  dispose(): void {
    this.disposed = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ro.disconnect();
    this.io?.disconnect();
    this.controls.removeEventListener('change', this.requestRender);
    this.controls.removeEventListener('start', this.onControlStart);
    this.controls.removeEventListener('end', this.onControlEnd);
    this.controls.dispose();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    for (const t of this.tubes) t.geometry.dispose();
    for (const mesh of [this.baseMesh, this.outlineMesh, this.bondMesh, this.sugarMesh, this.phosMesh, this.coneMesh]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    for (const mat of [this.baseMat, this.outlineMat, this.bondMat, this.sugarMat, this.phosMat, this.coneMat, this.tubeMat]) mat.dispose();
    for (const sp of this.letterSprites) (sp.material as THREE.SpriteMaterial).dispose();
    for (const e of this.endSprites) (e.sprite.material as THREE.SpriteMaterial).dispose();
    for (const t of this.letterTextures.values()) t.dispose();
    for (const t of this.endTextures) t.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}

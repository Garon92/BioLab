/**
 * Společné vykreslení animované scény dělení: buňky, jádra, rovníky, vřeténka, chromatidy,
 * spojky sester, chiasmata a popisky. Polohy dodává rozvržení (labLayout / sideLayout) jako cíle uzlů.
 */
import type { ReactNode } from 'react';
import type { Chromatid } from '@/lib/genetics/meiosis';
import { AnimG, type NodeStore, type NodeTarget, type NodeValues } from './anim';
import { CellsLayer, ChiasmaMark, ChromatidBody, ChromatidTags, KnobShape, NucleusShape, SpindleLayer, type TagSpec } from './parts';

export interface ChromatidNode extends NodeTarget {
  pair: number;
  track: 0 | 1 | 2 | 3;
  /** po crossing-overu */
  resolved: boolean;
}

export interface CellNode extends NodeTarget {
  dashed: boolean;
}

export interface MarkerNode extends NodeTarget {
  pair: number;
  index: number;
  dx: number;
  dy: number;
}

export interface FiberNode extends NodeTarget {
  pole: string;
  chromatid: string;
}

export interface LabelNode extends NodeTarget {
  text: string;
  anchor: 'start' | 'middle' | 'end';
  size: number;
  weight: number;
  tone: 'ink' | 'ink-2' | 'ink-3' | 'accent';
}

export interface EquatorNode extends NodeTarget {
  len: number;
}

export interface SceneSpec {
  chromatids: ChromatidNode[];
  knobs: NodeTarget[];
  cells: CellNode[];
  nuclei: NodeTarget[];
  poles: NodeTarget[];
  spindles: readonly { a: string; b: string }[];
  fibers: FiberNode[];
  equators: EquatorNode[];
  markers: MarkerNode[];
  labels: LabelNode[];
}

export function sceneTargets(sc: SceneSpec): NodeTarget[] {
  return [...sc.chromatids, ...sc.knobs, ...sc.cells, ...sc.nuclei, ...sc.poles, ...sc.fibers, ...sc.equators, ...sc.markers, ...sc.labels];
}

export interface ChromatidLook {
  segments: Chromatid;
  length: number;
  width: number;
  centromere: number;
  tags?: readonly TagSpec[];
  sweep?: readonly number[];
}

export function SceneLayers({
  store,
  scene,
  look,
  knob,
  tagR,
  tagFont,
  instant,
  activeMarker,
  markerSize,
  children,
}: {
  store: NodeStore;
  scene: SceneSpec;
  /** vzhled chromatidy (úseky, délka, alely) */
  look: (c: ChromatidNode) => ChromatidLook;
  knob: { span: number; width: number } | ((id: string) => { span: number; width: number });
  tagR: number;
  tagFont: number;
  instant: boolean;
  activeMarker?: string | null;
  /** velikost křížku chiasmatu (výchozí 6) */
  markerSize?: number;
  children?: ReactNode;
}) {
  const get = (id: string): NodeValues | undefined => store.get(id);
  // vzhled chromatid jednou za vykreslení (těla i štítky alel z něj čtou)
  const looks = new Map(scene.chromatids.map((c) => [c.id, look(c)] as const));
  return (
    <>
      <CellsLayer store={store} cells={scene.cells} />
      {scene.nuclei.map((n) => {
        const v = get(n.id);
        return v ? <NucleusShape key={n.id} v={v} /> : null;
      })}
      {scene.equators.map((e) => {
        const v = get(e.id);
        return v ? (
          <AnimG key={e.id} v={v}>
            <line
              x1={0}
              y1={-e.len / 2}
              x2={0}
              y2={e.len / 2}
              strokeWidth={1.6}
              strokeDasharray="2 6"
              strokeLinecap="round"
              style={{ stroke: 'var(--accent)', strokeOpacity: 0.8 }}
            />
          </AnimG>
        ) : null;
      })}
      <SpindleLayer store={store} spindles={scene.spindles} fibers={scene.fibers} />
      <g>
        {scene.chromatids.map((c) => {
          const v = get(c.id);
          const l = looks.get(c.id);
          if (!v || !l) return null;
          return (
            <AnimG key={c.id} v={v}>
              <ChromatidBody segments={l.segments} length={l.length} width={l.width} centromere={l.centromere} sweep={l.sweep} instant={instant} />
            </AnimG>
          );
        })}
      </g>
      <g>
        {scene.knobs.map((k) => {
          const v = get(k.id);
          const kk = typeof knob === 'function' ? knob(k.id) : knob;
          return v ? (
            <AnimG key={k.id} v={v}>
              <KnobShape span={kk.span} width={kk.width} />
            </AnimG>
          ) : null;
        })}
      </g>
      <g>
        {scene.markers.map((m) => {
          const v = get(m.id);
          return v ? (
            <AnimG key={m.id} v={v}>
              <ChiasmaMark dx={m.dx} dy={m.dy} active={activeMarker === m.id} size={markerSize} />
            </AnimG>
          ) : null;
        })}
      </g>
      {/* štítky alel nad chiasmaty – písmena zůstanou čitelná, i když je × hned vedle genu */}
      <g>
        {scene.chromatids.map((c) => {
          const v = get(c.id);
          const l = looks.get(c.id);
          if (!v || !l?.tags?.length) return null;
          return (
            <AnimG key={`${c.id}-tags`} v={v}>
              <ChromatidTags length={l.length} centromere={l.centromere} tags={l.tags} tagRot={v.rot} tagOpacity={v.tags} tagR={tagR} tagFont={tagFont} />
            </AnimG>
          );
        })}
      </g>
      <g>
        {scene.labels.map((l) => {
          const v = get(l.id);
          return v ? (
            <AnimG key={l.id} v={v}>
              <text textAnchor={l.anchor} fontSize={l.size} fontWeight={l.weight} style={{ fill: `var(--${l.tone})` }}>
                {l.text}
              </text>
            </AnimG>
          ) : null;
        })}
      </g>
      {children}
    </>
  );
}

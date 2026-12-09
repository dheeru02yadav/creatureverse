// Layered procedural 2D scenes (SVG + CSS) for every SceneId, composed for tall phone-portrait frames.
// Painted art (when listed in the manifest) replaces the procedural layers and gets a slow Ken-Burns drift;
// the cheap CSS ambient particle layer sits on top either way. No canvas, no JS animation loops.
import { memo, useId, type ReactNode, type ComponentType } from 'react';
import { useAsset } from './assets';
import { REGION_BY_ID, ENVIRONMENTS } from '../game/data/world';
import type { RegionId } from '../game/types';
import { Ambient, type AmbientKind } from './scenes/ambient';
import { Finish } from './scenes/kit';
import { ForestScene, CrystalScene, CloudScene, VolcanoScene, OceanScene, MoonScene, type SceneProps } from './scenes/regions';
import { WorldScene, NurseryScene, BedroomScene, LabScene } from './scenes/interiors';
import { MapArt } from './scenes/map';
import './scenes/scenes.css';

export type SceneId = RegionId | 'world' | 'lab' | 'nursery' | 'bedroom' | 'map';
export const SCENE_ART: Record<SceneId, { art: string; palette: readonly [string, string, string] }> = {
  ...(Object.fromEntries(Object.values(REGION_BY_ID).map((r) => [r.id, { art: r.art, palette: r.palette }])) as Record<RegionId, { art: string; palette: [string, string, string] }>),
  world: { art: '/assets/backgrounds/world.webp', palette: ENVIRONMENTS[0].palette },
  bedroom: { art: '/assets/environments/bedroom.webp', palette: ['#3a3170', '#7d6fd0', '#f7d38a'] },
  nursery: { art: '/assets/environments/nursery.webp', palette: ['#ffe9d6', '#f7c3a4', '#9b6b4e'] },
  lab: { art: '/assets/environments/lab.webp', palette: ['#3b2a6b', '#8a5bd6', '#ffb3e0'] },
  map: { art: '/assets/environments/map.webp', palette: ['#bfe6ff', '#9ed59a', '#3b7341'] },
};

function MapScene() { return <MapArt slice className="absolute inset-0 h-full w-full" />; }

type Spec = [AmbientKind, number, string?][];
const SCENES: Record<SceneId, { C: ComponentType<SceneProps>; ambient: Spec; vignette?: number; warm?: string }> = {
  forest: { C: ForestScene, ambient: [['fireflies', 10], ['leaves', 6], ['motes', 10]], warm: 'rgba(255,220,150,.25)' },
  crystal: { C: CrystalScene, ambient: [['twinkle', 16], ['shards', 7], ['motes', 8, 'rgba(240,230,255,.95)']], vignette: 0.2 },
  cloud: { C: CloudScene, ambient: [['clouds', 5], ['twinkle', 8, '#fff6c8'], ['petals', 5]], vignette: 0.16 },
  volcano: { C: VolcanoScene, ambient: [['embers', 22]], vignette: 0.34, warm: 'rgba(255,150,80,.2)' },
  ocean: { C: OceanScene, ambient: [['bubbles', 16], ['motes', 8, 'rgba(220,255,250,.9)']], vignette: 0.3 },
  moon: { C: MoonScene, ambient: [['twinkle', 18], ['fireflies', 10, '#bff4ff'], ['petals', 5]], vignette: 0.38 },
  world: { C: WorldScene, ambient: [['clouds', 4], ['petals', 7], ['motes', 8]], vignette: 0.18, warm: 'rgba(255,220,160,.2)' },
  nursery: { C: NurseryScene, ambient: [['motes', 14], ['hearts', 4]], vignette: 0.22, warm: 'rgba(255,210,160,.2)' },
  bedroom: { C: BedroomScene, ambient: [['twinkle', 10, '#ffe7a8'], ['fireflies', 6]], vignette: 0.36 },
  lab: { C: LabScene, ambient: [['bubbles', 10], ['twinkle', 12, '#ffd6f6'], ['shards', 4]], vignette: 0.34 },
  map: { C: MapScene, ambient: [['twinkle', 10], ['motes', 6]], vignette: 0.2 },
};

const Procedural = memo(function Procedural({ scene }: { scene: SceneId }) {
  const p = 's' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const S = SCENES[scene];
  return <S.C p={p} />;
});

export function SceneBg({ scene, className, children, dim = 0, ambient = true }: { scene: SceneId; className?: string; children?: ReactNode; dim?: number; ambient?: boolean }) {
  const meta = SCENE_ART[scene] ?? SCENE_ART.world;
  const def = SCENES[scene] ?? SCENES.world;
  const painted = useAsset(meta.art);
  return (
    <div className={`cv-scene ${/\b(absolute|fixed|sticky)\b/.test(className ?? '') ? '' : 'relative'} overflow-hidden ${ambient ? '' : 'cv-paused'} ${className ?? ''}`}
      style={{ background: `linear-gradient(180deg, ${meta.palette[0]} 0%, ${meta.palette[1]} 65%, ${meta.palette[2]} 100%)` }}>
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {painted
          ? <img src={painted} alt="" className={`absolute inset-0 h-full w-full object-cover ${ambient ? 'cv-kenburns' : ''}`} draggable={false} />
          : <Procedural scene={scene in SCENES ? scene : 'world'} />}
        {ambient && <Ambient spec={def.ambient} seed={scene.length * 31 + scene.charCodeAt(0)} />}
        <Finish vignette={def.vignette ?? 0.28} warm={def.warm} grain={painted ? 0.06 : 0.12} />
        {dim > 0 && <div className="absolute inset-0" style={{ background: `rgba(20,24,36,${dim})` }} />}
      </div>
      <div className="relative h-full">{children}</div>
    </div>
  );
}

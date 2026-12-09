// Creature rendering entry point used by every screen. Painted art (when present in the manifest) is shown with a
// gentle idle bob + MoodFx overlay; otherwise (and always for custom/fused creatures) the procedural storybook SVG.
import type { Look, Mood, Element, Creature, Species } from '../game/types';
import { useAsset } from './assets';
import { speciesOf } from '../game/kernel';
import { CreatureSvg } from './creature/CreatureSvg';
import { MoodFx } from './MoodFx';
import { ensureCreatureStyles } from './creature/styles';

export interface CreatureArtProps {
  look: Look;
  art?: string | null;        // painted webp path (used only if present in the manifest)
  stage?: 1 | 2 | 3;
  mood?: Mood;
  size?: number;              // px (square box)
  animate?: boolean;          // idle breathing/blink
  aura?: Element | false;     // soft elemental glow behind
  silhouette?: boolean;       // undiscovered: dark shape only
  accessory?: string;         // equipped accessory item id
  forceSvg?: boolean;
  facing?: 1 | -1;
  className?: string;
  title?: string;
  onClick?: () => void;
}

export function CreatureArt({ look, art, stage = 1, mood, size = 160, animate, aura, silhouette, accessory, forceSvg, facing = 1, className, title, onClick }: CreatureArtProps) {
  const manifestArt = useAsset(forceSvg ? null : art);
  const painted = forceSvg ? null : art && art.startsWith('data:') ? art : manifestArt;
  if (painted) {
    ensureCreatureStyles();
    return (
      <span className={className} onClick={onClick} role="img" aria-label={title ?? ''} style={{ position: 'relative', display: 'inline-block', width: size, height: size, flexShrink: 0 }}>
        {aura && !silhouette && <span aria-hidden className={animate ? 'cvc-pulse' : undefined} style={{ position: 'absolute', inset: '-6%', borderRadius: '50%', background: `radial-gradient(circle, ${AURA[aura]}aa 0%, ${AURA[aura]}33 45%, transparent 70%)` }} />}
        <img src={painted} alt="" width={size} height={size} draggable={false} className={animate && !silhouette ? 'cvc-bob' : undefined}
          style={{ position: 'relative', width: size, height: size, objectFit: 'contain', transform: facing === -1 ? 'scaleX(-1)' : undefined, filter: silhouette ? 'brightness(0) opacity(.38) blur(1px)' : undefined }} />
        {!silhouette && <MoodFx mood={mood} size={size} animate={animate} />}
      </span>
    );
  }
  return <CreatureSvg look={look} stage={stage} mood={mood} size={size} animate={animate} aura={aura} silhouette={silhouette} accessory={accessory} facing={facing} className={className} title={title} onClick={onClick} />;
}
const AURA: Record<Element, string> = { flame: '#ff8a4c', tide: '#3bbfd1', leaf: '#6cc15a', crystal: '#a98bff', cloud: '#7cb6ff', moon: '#6b5bd6' };

/** Convenience: render an owned creature (resolves species/custom look, stage, accessory). */
export function CreatureView({ creature, ...p }: { creature: Creature } & Omit<CreatureArtProps, 'look' | 'art' | 'stage' | 'accessory'>) {
  const sp = speciesOf(creature);
  return <CreatureArt look={sp.look} art={creature.custom ? creature.custom.aiArt ?? null : sp.art} stage={sp.stage ?? 1} mood={p.mood ?? creature.mood} accessory={creature.equipped[0]} aura={p.aura ?? sp.element} title={creature.nickname} {...p} />;
}

/** Convenience: render a catalogue species. */
export function SpeciesArt({ species, ...p }: { species: Species } & Omit<CreatureArtProps, 'look' | 'art' | 'stage'>) {
  return <CreatureArt look={species.look} art={species.art} stage={species.stage ?? 1} title={species.name} {...p} />;
}

// Visual test sheet for the procedural renderer (not routed: shown via /creator?gallery=1). QA only.
import { SPECIES } from '../../game/data/species';
import type { Mood } from '../../game/types';
import { CreatureArt } from '../CreatureArt';

const MOODS: Mood[] = ['neutral', 'happy', 'sleepy', 'sad', 'affectionate', 'curious', 'excited', 'proud', 'hungry'];

export default function Gallery({ mode }: { mode: string }) {
  const p = new URLSearchParams(window.location.search);
  const from = Number(p.get('from') ?? 0), count = Number(p.get('count') ?? 40);
  const moods = mode === 'moods' ? MOODS : (p.get('moods')?.split(',') as Mood[] | undefined) ?? ['neutral', 'happy', 'sleepy'];
  const size = Number(p.get('size') ?? (mode === 'moods' ? 120 : 118));
  const list = SPECIES.slice(from, from + count);
  const extras = p.get('extras') === '1';
  return (
    <div id="gallery" style={{ background: '#fbf6ea', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
      {list.map((s) => (
        <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <div style={{ width: 62, fontSize: 10, fontWeight: 800, lineHeight: 1.1 }}>{s.name}<br /><span style={{ fontWeight: 600, opacity: .6 }}>{s.look.body}/{s.look.ears}</span></div>
          {moods.map((m) => <CreatureArt key={m} look={s.look} stage={s.stage ?? 1} mood={m} size={size} forceSvg />)}
        </div>
      ))}
      {extras && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        {['bow', 'crown', 'scarf', 'glasses', 'flower', 'wizardhat'].map((a, i) => <CreatureArt key={a} look={SPECIES[[0, 3, 9, 12, 15, 27][i]].look} stage={SPECIES[[0, 3, 9, 12, 15, 27][i]].stage ?? 1} accessory={a} size={size} forceSvg />)}
        <CreatureArt look={SPECIES[0].look} silhouette size={size} forceSvg />
        <CreatureArt look={SPECIES[3].look} aura="tide" size={size} forceSvg />
        <CreatureArt look={SPECIES[0].look} facing={-1} mood="curious" size={size} forceSvg />
      </div>}
    </div>
  );
}

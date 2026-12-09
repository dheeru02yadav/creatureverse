import { useAsset } from './assets';
import { ITEM_BY_ID } from '../game/data/world';
import { ELEMENT_INFO } from '../game/data/species';

const KIND_BG: Record<string, string> = { food: '#fff1b8', toy: '#cfe6ff', accessory: '#ffd6e5', evolution: '#e8dcff', fusion: '#dff5cf', key: '#ffd9c7' };

/** Item picture: painted art when available, else a glyph on a pastel disc. */
export function ItemIcon({ id, size = 48, className }: { id: string; size?: number; className?: string }) {
  const it = ITEM_BY_ID[id];
  const painted = useAsset(it?.art);
  if (painted) return <img src={painted} alt={it?.name ?? id} width={size} height={size} className={className} style={{ width: size, height: size, objectFit: 'contain' }} draggable={false} />;
  const bg = it?.element ? ELEMENT_INFO[it.element].soft : KIND_BG[it?.kind ?? 'food'];
  const fg = it?.element ? ELEMENT_INFO[it.element].color : '#2f5d34';
  return (
    <span className={`inline-grid place-items-center rounded-full ${className ?? ''}`} style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.5, boxShadow: 'inset 0 -3px 0 rgba(0,0,0,.08)' }} aria-label={it?.name ?? id}>
      {it?.emoji ?? '?'}
    </span>
  );
}

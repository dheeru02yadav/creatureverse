import { lazy, Suspense } from 'react';
import { ScreenHeader } from '../../ui/kit';
const Gallery = lazy(() => import('../../art/creature/Gallery'));
export default function CreatorScreen() {
  const g = new URLSearchParams(window.location.search).get('gallery');
  if (g) return <Suspense fallback={null}><Gallery mode={g} /></Suspense>;
  return <ScreenHeader title="Creator" subtitle="Coming together…" />;
}

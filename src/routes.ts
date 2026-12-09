// Route paths: packages link to each other ONLY through these.
export const R = {
  world: '/',
  adopt: '/adopt',
  profile: '/profile',
  shop: '/shop',
  creatures: '/creatures',
  creature: (id: string) => `/creatures/${id}`,
  talk: (id: string) => `/talk/${id}`,
  collection: '/collection',
  creator: '/creator',
  fusion: '/fusion',
  evolve: (id: string) => `/evolve/${id}`,
  explore: '/explore',
  expedition: (region: string) => `/explore/${region}`,
  hatchery: '/hatchery',
  games: '/play',
  game: (g: string) => `/play/${g}`,
} as const;

export const NAV = [
  { to: '/', label: 'World', icon: 'House' },
  { to: '/creatures', label: 'Creatures', icon: 'PawPrint' },
  { to: '/creator', label: 'Creator', icon: 'WandSparkles' },
  { to: '/explore', label: 'Explore', icon: 'Compass' },
  { to: '/fusion', label: 'Fusion', icon: 'Combine' },
  { to: '/collection', label: 'Collection', icon: 'BookOpen' },
  { to: '/profile', label: 'Profile', icon: 'User' },
] as const;

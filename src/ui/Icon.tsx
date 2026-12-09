import { icons, type LucideProps } from 'lucide-react';
/** Lucide icon by PascalCase name (e.g. "Flame"). Unknown names render a sparkle. */
export function Icon({ name, ...p }: { name: string } & LucideProps) {
  const C = (icons as Record<string, React.ComponentType<LucideProps>>)[name] ?? icons.Sparkles;
  return <C strokeWidth={2.4} {...p} />;
}

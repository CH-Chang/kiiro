import { Film, HeartPulse, ShoppingBag, Smartphone, Tag, Train, Utensils, type LucideIcon } from './icons.js';

const icons: Record<string, LucideIcon> = {
  utensils: Utensils,
  'shopping-bag': ShoppingBag,
  train: Train,
  film: Film,
  smartphone: Smartphone,
  'heart-pulse': HeartPulse,
  tag: Tag,
};

export const categoryIconNames = Object.keys(icons);

export function CategoryIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = icons[name] ?? Tag;
  return <Icon size={size} aria-hidden />;
}

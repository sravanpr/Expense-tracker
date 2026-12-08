import {
  Briefcase,
  Car,
  Coffee,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Plane,
  ShoppingBag,
  Smartphone,
  TrendingUp,
  Utensils,
  Wallet,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Utensils,
  ShoppingBag,
  Car,
  Zap,
  Home,
  Gift,
  HeartPulse,
  Film,
  Coffee,
  Smartphone,
  Plane,
  GraduationCap,
  Wrench,
  Briefcase,
  TrendingUp,
  Wallet,
};

export const ICON_NAMES = Object.keys(CATEGORY_ICONS);

export const CATEGORY_COLORS = [
  "#10b981", // emerald
  "#f97316", // orange
  "#3b82f6", // blue
  "#eab308", // yellow
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#ef4444", // red
  "#06b6d4", // cyan
  "#14b8a6", // teal
  "#6366f1", // indigo
  "#84cc16", // lime
  "#f43f5e", // rose
];

export function CategoryIcon({
  name,
  color,
  size = 18,
}: {
  name: string;
  color: string;
  size?: number;
}) {
  const IconComp = CATEGORY_ICONS[name] ?? Wallet;
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl"
      style={{
        backgroundColor: `${color}20`,
        color: color,
        width: size * 2,
        height: size * 2,
      }}
    >
      <IconComp size={size} strokeWidth={2.1} />
    </span>
  );
}

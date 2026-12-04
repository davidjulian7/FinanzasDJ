"use client";

import {
  Landmark,
  Wallet,
  Banknote,
  CreditCard,
  TrendingUp,
  Utensils,
  Car,
  Home,
  HeartPulse,
  Clapperboard,
  ShoppingBag,
  Tv,
  Plane,
  GraduationCap,
  PiggyBank,
  Laptop,
  Gift,
  HandCoins,
  Tag,
  Phone,
  Dumbbell,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Landmark,
  Wallet,
  Banknote,
  CreditCard,
  TrendingUp,
  Utensils,
  Car,
  Home,
  HeartPulse,
  Clapperboard,
  ShoppingBag,
  Tv,
  Plane,
  GraduationCap,
  PiggyBank,
  Laptop,
  Gift,
  HandCoins,
  Tag,
  Phone,
  Dumbbell,
  Wrench,
};

export const ICON_NAMES = Object.keys(ICONS);

export function visibleIconColor(color?: string | null): string {
  if (!color) return "var(--primary)";
  const hex = color.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1];
  if (!hex) return color;
  const expanded = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const rgb = [0, 2, 4].map((i) => Number.parseInt(expanded.slice(i, i + 2), 16));
  if (Math.max(...rgb) - Math.min(...rgb) < 48) return "var(--primary)";
  return color;
}

export function IconByName({ name, className, style }: { name: string; className?: string; style?: React.CSSProperties }) {
  const C = ICONS[name] ?? Tag;
  return <C className={className} style={style} />;
}

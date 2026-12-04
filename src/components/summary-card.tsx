import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { visibleIconColor } from "@/components/icon-registry";

export function SummaryCard({
  label,
  value,
  icon: Icon,
  color = "var(--brand)",
  hint,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  color?: string;
  hint?: string;
}) {
  return (
    <div className="glass glow-hover relative overflow-hidden rounded-3xl border border-border/80 bg-card/90 p-5 shadow-sm sm:p-6">
      <div className="absolute -right-8 -top-10 size-28 rounded-full opacity-[0.08] blur-2xl" style={{ backgroundColor: color }} />
      <div className="relative flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <div className="icon-tile flex size-11 items-center justify-center rounded-2xl" style={{ "--icon-color": visibleIconColor(color) } as React.CSSProperties}>
          <Icon className="size-5" />
        </div>
      </div>
      <p className={cn("relative mt-5 font-mono text-[1.65rem] font-semibold tracking-[-0.06em] sm:text-[1.9rem]")}>{value}</p>
      {hint && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  );
}

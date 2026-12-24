import { isoDate } from "./format";

export type RangePreset = "hoy" | "7d" | "2s" | "mes" | "3m" | "anio" | "todo" | "custom";

export interface DateRange {
  from: string;
  to: string;
}

export const RANGE_PRESETS: Array<{ id: RangePreset; label: string }> = [
  { id: "hoy", label: "Hoy" },
  { id: "7d", label: "Últimos 7 días" },
  { id: "2s", label: "Quincena" },
  { id: "mes", label: "Este mes" },
  { id: "3m", label: "Últimos 3 meses" },
  { id: "anio", label: "Este año" },
  { id: "todo", label: "Todo" },
];

const DAY = 86400000;

/** Rango de fechas guardado en la cuenta para ver lo mismo en todos los dispositivos. */
export interface RangoGuardado {
  preset: RangePreset;
  from: string;
  to: string;
  updatedAt: number;
}

export const RANGO_KEY = "rango";
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

export function esRangoGuardado(v: unknown): v is RangoGuardado {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  if (typeof o.preset !== "string" || !(o.preset === "custom" || RANGE_PRESETS.some((p) => p.id === o.preset))) {
    return false;
  }
  if (typeof o.from !== "string" || typeof o.to !== "string") return false;
  return typeof o.updatedAt === "number" && Number.isFinite(o.updatedAt);
}

/** Descarta valores corruptos y normaliza los presets (sus fechas se recalculan). */
export function normalizarRango(v: unknown): RangoGuardado | null {
  if (!esRangoGuardado(v)) return null;
  if (v.preset === "custom") {
    return FECHA_RE.test(v.from) && FECHA_RE.test(v.to) ? v : null;
  }
  return { ...v, from: "", to: "" };
}

export function computeRange(preset: RangePreset, from?: string, to?: string, today = new Date()): DateRange {
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  switch (preset) {
    case "hoy":
      return { from: isoDate(t), to: isoDate(t) };
    case "7d":
      return { from: isoDate(new Date(t.getTime() - 6 * DAY)), to: isoDate(t) };
    case "2s": {
      const inicio = t.getDate() <= 15 ? 1 : 16;
      return { from: isoDate(new Date(t.getFullYear(), t.getMonth(), inicio)), to: isoDate(t) };
    }
    case "mes":
      return { from: isoDate(new Date(t.getFullYear(), t.getMonth(), 1)), to: isoDate(t) };
    case "3m":
      return { from: isoDate(new Date(t.getTime() - 89 * DAY)), to: isoDate(t) };
    case "anio":
      return { from: isoDate(new Date(t.getFullYear(), 0, 1)), to: isoDate(t) };
    case "todo":
      return { from: "1970-01-01", to: isoDate(t) };
    case "custom":
      return {
        from: from && from <= (to ?? isoDate(t)) ? from : "1970-01-01",
        to: to ?? isoDate(t),
      };
    default:
      return { from: isoDate(new Date(t.getFullYear(), t.getMonth(), 1)), to: isoDate(t) };
  }
}

export function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const a = new Date(fy, fm - 1, fd).getTime();
  const b = new Date(ty, tm - 1, td).getTime();
  return Math.round((b - a) / DAY) + 1;
}

export function quincenaDelDia(day: number): 1 | 2 {
  return day <= 15 ? 1 : 2;
}

export function periodoQuincenaValido(anio: number, mes: number, quincena: number): boolean {
  return Number.isInteger(anio) && anio >= 2000 && anio <= 2100
    && Number.isInteger(mes) && mes >= 1 && mes <= 12
    && (quincena === 1 || quincena === 2);
}

export function quincenaRango(anio: number, mes: number, quincena: number): DateRange {
  const ultimoDia = new Date(anio, mes, 0).getDate();
  const desde = quincena === 1 ? 1 : 16;
  const hasta = quincena === 1 ? 15 : ultimoDia;
  const pad = (n: number) => String(n).padStart(2, "0");
  return { from: `${anio}-${pad(mes)}-${pad(desde)}`, to: `${anio}-${pad(mes)}-${pad(hasta)}` };
}

"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { computeRange, esRangoGuardado, type RangePreset, type RangoGuardado } from "@/lib/ranges";

const ENDPOINT = "/api/settings/rango";
let ultimaSincronizacion = 0;

async function enviarRango(rango: RangoGuardado): Promise<RangoGuardado | null> {
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(rango),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return esRangoGuardado(data) ? data : null;
  } catch {
    // Sin conexión: el cambio queda local y se vuelve a enviar en la próxima sincronización.
    return null;
  }
}

/** Sube el rango al servidor. Si otro dispositivo guardó uno más reciente, se adopta. */
async function subirRango(rango: RangoGuardado): Promise<void> {
  const guardado = await enviarRango(rango);
  if (guardado && guardado.updatedAt > rango.updatedAt) {
    useRangeStore.getState().aplicarRango(guardado);
  }
}

interface RangeState {
  preset: RangePreset;
  from: string;
  to: string;
  updatedAt: number;
  setPreset: (preset: RangePreset) => void;
  setCustom: (from: string, to: string) => void;
  aplicarRango: (rango: RangoGuardado) => void;
}

export const useRangeStore = create<RangeState>()(
  persist(
    (set) => ({
      preset: "mes",
      from: "",
      to: "",
      updatedAt: 0,
      setPreset: (preset) => {
        const rango: RangoGuardado = { preset, from: "", to: "", updatedAt: Date.now() };
        set(rango);
        void subirRango(rango);
      },
      setCustom: (from, to) => {
        const rango: RangoGuardado = { preset: "custom", from, to, updatedAt: Date.now() };
        set(rango);
        void subirRango(rango);
      },
      aplicarRango: (rango) => set(rango),
    }),
    { name: "finanzas-rango" }
  )
);

function rangoLocal(): RangoGuardado {
  const { preset, from, to, updatedAt } = useRangeStore.getState();
  return { preset, from, to, updatedAt };
}

/**
 * Iguala el rango entre dispositivos: el más reciente gana.
 * Se ejecuta al abrir la app y al volver a la pestaña.
 */
export async function sincronizarRango(): Promise<void> {
  const ahora = Date.now();
  if (ahora - ultimaSincronizacion < 1500) return;
  ultimaSincronizacion = ahora;
  if (typeof navigator !== "undefined" && !navigator.onLine) return;

  let remoto: RangoGuardado | null = null;
  try {
    const res = await fetch(ENDPOINT, { cache: "no-store" });
    if (res.ok) {
      const data: unknown = await res.json();
      if (esRangoGuardado(data)) remoto = data;
    }
  } catch {
    return;
  }
  const local = rangoLocal();
  if (!remoto) {
    // Todavía no hay rango en la cuenta: publica el último que se eligió (si lo hay).
    // Si el GET falló, el servidor rechaza valores más antiguos y se adopta el suyo.
    if (local.updatedAt > 0) void subirRango(local);
    return;
  }

  if (remoto.updatedAt > local.updatedAt) useRangeStore.getState().aplicarRango(remoto);
  else if (local.updatedAt > remoto.updatedAt) void subirRango(local);
}

export function useRangeDates() {
  const { preset, from, to } = useRangeStore();
  return computeRange(preset as RangePreset, from || undefined, to || undefined);
}

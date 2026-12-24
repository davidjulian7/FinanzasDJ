"use client";

import { useEffect } from "react";
import { sincronizarRango } from "@/stores/range";

/**
 * Mantiene el mismo rango de fechas en todos los dispositivos de la cuenta.
 * Se monta una sola vez en el shell de la aplicación.
 */
export function RangeSync() {
  useEffect(() => {
    void sincronizarRango();
    const alVolver = () => {
      if (document.visibilityState === "visible") void sincronizarRango();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("focus", alVolver);
    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("focus", alVolver);
    };
  }, []);

  return null;
}

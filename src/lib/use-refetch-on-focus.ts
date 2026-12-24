"use client";

import { useEffect, useRef } from "react";

/**
 * Vuelve a ejecutar `refetch` cuando el usuario regresa a la pestaña.
 * Así lo guardado desde otro dispositivo aparece sin tener que recargar a mano.
 */
export function useRefetchOnFocus(refetch: () => void): void {
  const ultimo = useRef(0);

  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState !== "visible") return;
      const ahora = Date.now();
      // visibilitychange y focus suelen llegar juntos: un solo refresco.
      if (ahora - ultimo.current < 1500) return;
      ultimo.current = ahora;
      refetch();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("focus", alVolver);
    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("focus", alVolver);
    };
  }, [refetch]);
}

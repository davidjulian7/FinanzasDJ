"use client";

import { CalendarClock, CalendarDays, Pencil, Trash2 } from "lucide-react";
import type { AccountRow } from "@/lib/types";
import { formatCurrency } from "@/lib/format";
import { IconByName, visibleIconColor } from "@/components/icon-registry";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TIPO_LABEL: Record<string, string> = {
  debito: "Débito",
  credito: "Crédito",
  efectivo: "Efectivo",
  inversion: "Inversión",
};

export function AccountCard({
  cuenta,
  onEdit,
  onDelete,
}: {
  cuenta: AccountRow;
  onEdit?: (c: AccountRow) => void;
  onDelete?: (c: AccountRow) => void;
}) {
  const esCredito = cuenta.tipo === "credito";
  const saldoNeg = esCredito && cuenta.saldoActual < 0;
  const deuda = saldoNeg ? 0 : cuenta.saldoActual;
  const aFavor = saldoNeg ? -cuenta.saldoActual : 0;
  const disponible =
    esCredito && cuenta.limiteCredito != null ? (saldoNeg ? aFavor : cuenta.limiteCredito - cuenta.saldoActual) : aFavor || null;
  const pctUso = esCredito && cuenta.limiteCredito ? Math.min(100, (deuda / cuenta.limiteCredito) * 100) : 0;

  return (
    <div className="glass glow-hover group relative overflow-hidden rounded-2xl border border-border p-5">
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, ${cuenta.color}, ${cuenta.color}55)` }} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className="icon-tile flex size-11 shrink-0 items-center justify-center rounded-xl"
            style={{ "--icon-color": visibleIconColor(cuenta.color) } as React.CSSProperties}
          >
            <IconByName name={cuenta.icono} className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="break-words font-semibold leading-tight">{cuenta.nombre}</p>
            <p className="text-xs text-muted-foreground">{TIPO_LABEL[cuenta.tipo] ?? cuenta.tipo}</p>
          </div>
        </div>
        {(onEdit || onDelete) && (
          <div className="ml-auto flex shrink-0 gap-2">
            {onEdit && (
              <Button variant="outline" size="icon" className="size-11" aria-label={`Editar cuenta ${cuenta.nombre}`} title="Editar cuenta" onClick={() => onEdit(cuenta)}>
                <Pencil className="size-4" />
              </Button>
            )}
            {onDelete && (
              <Button variant="outline" size="icon" className="size-11 text-destructive" aria-label={`Eliminar cuenta ${cuenta.nombre}`} title="Eliminar cuenta" onClick={() => onDelete(cuenta)}>
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 space-y-1">
        <p className="text-xs text-muted-foreground">{esCredito ? "Deuda actual" : "Saldo"}</p>
        <p
          className={cn(
            "font-mono text-2xl font-bold tracking-tight",
            esCredito && deuda > 0 && "text-destructive"
          )}
        >
          {formatCurrency(deuda)}
        </p>
        {saldoNeg && (
          <p className="text-xs text-muted-foreground">
            Disponible: {formatCurrency(aFavor)} · carga el límite para ver tu deuda real (límite − disponible)
          </p>
        )}
      </div>

      {esCredito && cuenta.limiteCredito != null && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Límite {formatCurrency(cuenta.limiteCredito)}</span>
            <span className={cn("font-mono font-semibold", (disponible ?? 0) < 0 && "text-destructive")}>
              Disponible: {formatCurrency(disponible ?? 0)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${pctUso}%`, background: pctUso > 80 ? "#EF4444" : cuenta.color }}
            />
          </div>
          <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground">
            {cuenta.fechaCorte && (
              <span className="flex items-center gap-1">
                <CalendarDays className="size-3.5" /> Corte: día {cuenta.fechaCorte}
              </span>
            )}
            {cuenta.fechaPago && (
              <span className="flex items-center gap-1">
                <CalendarClock className="size-3.5" /> Pago: día {cuenta.fechaPago}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

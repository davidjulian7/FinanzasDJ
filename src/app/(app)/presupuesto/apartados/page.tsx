"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ApartadoCard } from "@/components/apartado-card";
import { ApartadoForm } from "@/components/apartado-form";
import { ApartadoPagoModal } from "@/components/apartado-pago-modal";
import type { ApartadoRow } from "@/lib/types";

export default function ApartadosPage() {
  const [apartados, setApartados] = useState<ApartadoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ApartadoRow | null>(null);
  const [paying, setPaying] = useState<ApartadoRow | null>(null);
  const [deleting, setDeleting] = useState<ApartadoRow | null>(null);
  const [contributionTarget, setContributionTarget] = useState<ApartadoRow | null>(null);
  const [contributionAmount, setContributionAmount] = useState("");

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      setApartados(await api.get<ApartadoRow[]>("/api/apartados"));
    } catch {
      toast.error("No se pudieron cargar los apartados");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const activos = apartados.filter((a) => a.activo);
  const inactivos = apartados.filter((a) => !a.activo);

  const totales = useMemo(() => {
    const cuotaQuincena = activos.reduce((s, a) => s + a.cuotaEfectiva, 0);
    const juntado = activos.reduce((s, a) => s + a.juntado, 0);
    const listos = activos.filter((a) => a.estado === "listo").length;
    const atrasados = activos.filter((a) => a.estado === "atrasado").length;
    return { cuotaQuincena, juntado, listos, atrasados };
  }, [activos]);

  async function apartar(a: ApartadoRow) {
    setContributionAmount(String(a.cuotaEfectiva));
    setContributionTarget(a);
  }

  async function confirmarAporte() {
    const a = contributionTarget;
    const amount = Number(contributionAmount);
    if (!a || !Number.isFinite(amount) || amount <= 0) return toast.error("Ingresa un monto mayor a cero");
    setBusyId(a.id);
    try {
      await api.post("/api/apartados/contribuciones", {
        apartadoId: a.id,
        anio: a.apartadoQuincena.anio,
        mes: a.apartadoQuincena.mes,
        quincena: a.apartadoQuincena.quincena,
        monto: amount,
      });
      toast.success(`Agregaste ${formatCurrency(amount)} a ${a.nombre}`);
      setContributionTarget(null);
      await cargar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo apartar");
    } finally {
      setBusyId(null);
    }
  }

  async function toggle(a: ApartadoRow) {
    setBusyId(a.id);
    try {
      await api.patch(`/api/apartados/${a.id}`, { activo: !a.activo });
      cargar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo cambiar el estado");
    } finally {
      setBusyId(null);
    }
  }

  async function eliminar(a: ApartadoRow) {
    setBusyId(a.id);
    try {
      await api.delete(`/api/apartados/${a.id}`);
      toast.success("Apartado eliminado");
      cargar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo eliminar");
    } finally {
      setBusyId(null);
      setDeleting(null);
    }
  }

  const Card = ({ a }: { a: ApartadoRow }) => (
    <ApartadoCard
      apartado={a}
      busy={busyId === a.id}
      onApartar={apartar}
      onPagar={setPaying}
      onEdit={(x) => {
        setEditing(x);
        setFormOpen(true);
      }}
      onToggle={toggle}
      onDelete={setDeleting}
    />
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl border border-border animate-pulse bg-muted/50" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-48 rounded-2xl border border-border animate-pulse bg-muted/50" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold">Apartados</h1>
          <p className="text-sm text-muted-foreground">
            Reservas quincenales hacia pagos futuros. Apartan del presupuesto sin mover dinero.
          </p>
        </div>
        <Button className="btn-gradient gap-1.5" onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus className="size-4" /> Nuevo apartado
        </Button>
      </div>

      <div className="glass glow-hover rounded-2xl border border-border p-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Apartando por quincena</p>
            <p className="font-mono text-xl font-bold">{formatCurrency(totales.cuotaQuincena)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Juntado total</p>
            <p className="font-mono text-xl font-bold">{formatCurrency(totales.juntado)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Listos para pagar</p>
            <p className="font-mono text-xl font-bold text-positive">{totales.listos}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Atrasados</p>
            <p className="font-mono text-xl font-bold text-destructive">{totales.atrasados}</p>
          </div>
        </div>
      </div>

      {apartados.length === 0 ? (
        <div className="glass rounded-2xl border border-border py-14 text-center text-sm text-muted-foreground">
          No hay apartados todavía. Crea uno para empezar a reservar hacia tu próximo pago.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activos.map((a) => (
            <Card key={a.id} a={a} />
          ))}
          {inactivos.map((a) => (
            <Card key={a.id} a={a} />
          ))}
        </div>
      )}

      <ApartadoForm
        open={formOpen}
        onOpenChange={(v) => {
          setFormOpen(v);
          if (!v) setEditing(null);
        }}
        initialData={editing}
        onSaved={cargar}
      />

      <ApartadoPagoModal
        open={paying != null}
        onOpenChange={(v) => {
          if (!v) setPaying(null);
        }}
        apartado={paying}
        onSaved={cargar}
      />

      <Dialog open={contributionTarget !== null} onOpenChange={(open) => { if (!open && busyId === null) setContributionTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agregar dinero al apartado</DialogTitle>
            <DialogDescription>{contributionTarget?.nombre}: ya llevas {formatCurrency(contributionTarget?.juntado ?? 0)} juntados.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => contributionTarget && setContributionAmount(String(Math.round(contributionTarget.cuotaEfectiva * 50) / 100))}>Mitad ({formatCurrency((contributionTarget?.cuotaEfectiva ?? 0) / 2)})</Button>
              <Button type="button" variant="outline" className="flex-1" onClick={() => contributionTarget && setContributionAmount(String(contributionTarget.cuotaEfectiva))}>Completo ({formatCurrency(contributionTarget?.cuotaEfectiva ?? 0)})</Button>
            </div>
            <div className="space-y-2">
              <label htmlFor="contribution-amount" className="text-sm font-medium">Monto a agregar</label>
              <Input id="contribution-amount" type="number" min="0.01" step="0.01" value={contributionAmount} onChange={(e) => setContributionAmount(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setContributionTarget(null)} disabled={busyId !== null}>Cancelar</Button>
            <Button onClick={confirmarAporte} disabled={busyId !== null || !contributionTarget}>{busyId === contributionTarget?.id ? "Guardando…" : "Agregar aporte"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleting !== null} onOpenChange={(open) => { if (!open && busyId === null) setDeleting(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar este apartado?</DialogTitle>
            <DialogDescription>
              {deleting ? `Se eliminará “${deleting.nombre}” y sus aportaciones guardadas. Los pagos que ya registraste seguirán en tus transacciones.` : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)} disabled={busyId !== null}>Conservar apartado</Button>
            <Button variant="destructive" onClick={() => deleting && eliminar(deleting)} disabled={busyId !== null}>
              {busyId === deleting?.id ? "Eliminando…" : "Sí, eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

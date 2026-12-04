import { NextRequest, NextResponse } from "next/server";
import { apiError, handleError, unauthorized } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { actualizarTransaccion, eliminarTransaccion, recordarGastoAjuste, type TxInput } from "@/lib/services";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (!user) return unauthorized();
    const { id } = await params;
    const body = (await req.json()) as Partial<TxInput> & { recordarGasto?: boolean };
    const input = {
      descripcion: body.descripcion ?? "",
      monto: Number(body.monto),
      tipo: (body.tipo ?? "gasto") as TxInput["tipo"],
      accountId: Number(body.accountId),
      accountDestinoId: body.accountDestinoId ? Number(body.accountDestinoId) : null,
      categoryId: body.categoryId ? Number(body.categoryId) : null,
      apartadoId: body.apartadoId ? Number(body.apartadoId) : null,
      fecha: body.fecha ?? "",
      notas: body.notas ?? null,
    };
    if (body.recordarGasto === true) {
      const nueva = await recordarGastoAjuste(user.id, Number(id), input);
      return NextResponse.json({ ok: true, id: nueva.id });
    }
    await actualizarTransaccion(user.id, Number(id), input);
    return NextResponse.json({ ok: true, id: Number(id) });
  } catch (e) {
    if (e instanceof Error) return apiError(e.message);
    return handleError(e);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (!user) return unauthorized();
    const { id } = await params;
    await eliminarTransaccion(user.id, Number(id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Error) return apiError(e.message);
    return handleError(e);
  }
}

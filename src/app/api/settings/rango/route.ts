import { NextRequest, NextResponse } from "next/server";
import { apiError, handleError, unauthorized } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getSetting, setSetting } from "@/lib/settings";
import { normalizarRango, RANGO_KEY } from "@/lib/ranges";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return unauthorized();
    const rango = await getSetting<unknown>(user.id, RANGO_KEY, null);
    return NextResponse.json(normalizarRango(rango));
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (!user) return unauthorized();
    const rango = normalizarRango(await req.json());
    if (!rango) return apiError("El rango de fechas no es válido");

    // Nunca retrocede: si otro dispositivo guardó algo más reciente, se conserva.
    const actual = normalizarRango(await getSetting<unknown>(user.id, RANGO_KEY, null));
    if (actual && actual.updatedAt >= rango.updatedAt) return NextResponse.json(actual);

    await setSetting(user.id, RANGO_KEY, rango);
    return NextResponse.json(rango);
  } catch (e) {
    return handleError(e);
  }
}

import { NextResponse } from "next/server";

export const runtime = "nodejs";

function variablePresenta(nombre: string) {
  const valor = process.env[nombre];
  return typeof valor === "string" && valor.trim().length > 0;
}

export async function GET(request: Request) {
  const secreto = process.env.HEALTHCHECK_SECRET;
  const enProduccion =
    process.env.VERCEL_ENV === "production";

  if (enProduccion && !secreto?.trim()) {
    return NextResponse.json(
      {
        ok: false,
        codigo: "HEALTHCHECK_NO_CONFIGURADO",
      },
      { status: 503 }
    );
  }

  if (secreto?.trim()) {
    const authorization =
      request.headers.get("authorization");

    if (authorization !== `Bearer ${secreto}`) {
      return NextResponse.json(
        { ok: false, codigo: "NO_AUTORIZADO" },
        { status: 401 }
      );
    }
  }

  const firebaseAdmin =
    variablePresenta("FIREBASE_PROJECT_ID") &&
    variablePresenta("FIREBASE_CLIENT_EMAIL") &&
    variablePresenta("FIREBASE_PRIVATE_KEY");

  const openai = variablePresenta("OPENAI_API_KEY");
  const stripe =
    variablePresenta("STRIPE_SECRET_KEY") &&
    variablePresenta("STRIPE_PRICE_BASIC") &&
    variablePresenta("STRIPE_PRICE_PROFESSIONAL");

  const appUrl = variablePresenta("NEXT_PUBLIC_APP_URL");

  const checks = {
    firebaseAdmin,
    openai,
    stripe,
    appUrl,
  };

  const ok = Object.values(checks).every(Boolean);

  return NextResponse.json(
    {
      ok,
      entorno: process.env.VERCEL_ENV ?? "local",
      checks,
    },
    { status: ok ? 200 : 503 }
  );
}
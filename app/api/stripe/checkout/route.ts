import Stripe from "stripe";
import { NextResponse } from "next/server";

import {
  obtenerAdminAuth,
  obtenerAdminDb,
} from "../../../../lib/firebase-admin";

export const runtime = "nodejs";

function respuestaError(codigo: string, status: number) {
  return NextResponse.json({ ok: false, codigo }, { status });
}

function obtenerOrigen(request: Request) {
  const origin = request.headers.get("origin");

  if (origin) {
    return origin;
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (appUrl) {
    return appUrl.replace(/\/$/, "");
  }

  return "http://localhost:3000";
}

function priceIdParaPlan(plan: string) {
  if (plan === "basic") {
    return process.env.STRIPE_PRICE_BASIC;
  }

  if (plan === "professional") {
    return process.env.STRIPE_PRICE_PROFESSIONAL;
  }

  return undefined;
}

export async function POST(request: Request) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY;

    if (!secretKey) {
      return respuestaError("STRIPE_NO_CONFIGURADO", 500);
    }

    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return respuestaError("NO_AUTORIZADO", 401);
    }

    let decodedToken;

    try {
      const token = authorization.slice(7);
      decodedToken = await obtenerAdminAuth().verifyIdToken(token);
    } catch {
      return respuestaError("NO_AUTORIZADO", 401);
    }

    const db = obtenerAdminDb();
    const usuarioRef = db.collection("usuarios").doc(decodedToken.uid);
    const usuarioDoc = await usuarioRef.get();

    if (!usuarioDoc.exists) {
      return respuestaError("SIN_PERFIL", 403);
    }

    const datos = usuarioDoc.data();
    const planPerfil = datos?.plan ?? "free";

    const estado =
      datos?.estadoSuscripcion ??
      (planPerfil === "free" ? "active" : "pending_payment");

    let body: { plan?: string } = {};

    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const planSolicitado =
      body.plan === "basic" || body.plan === "professional"
        ? body.plan
        : undefined;

    let planPago: string | undefined;

    if (
      (planPerfil === "basic" ||
        planPerfil === "professional") &&
      estado !== "active"
    ) {
      planPago = planPerfil;
    } else if (
      planPerfil === "free" &&
      estado === "active" &&
      planSolicitado
    ) {
      planPago = planSolicitado;
    }

    if (!planPago) {
      if (
        (planPerfil === "basic" ||
          planPerfil === "professional") &&
        estado === "active"
      ) {
        return respuestaError("SUSCRIPCION_YA_ACTIVA", 409);
      }

      return respuestaError("PLAN_NO_DE_PAGO", 403);
    }

    const priceId = priceIdParaPlan(planPago);

    if (!priceId) {
      return respuestaError("STRIPE_PRECIO_NO_CONFIGURADO", 500);
    }

    const origin = obtenerOrigen(request);
    const stripe = new Stripe(secretKey);

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer_email: decodedToken.email || undefined,
      line_items: [{ price: priceId, quantity: 1 }],
      metadata: {
        firebaseUid: decodedToken.uid,
        plan: planPago,
      },
      subscription_data: {
        metadata: {
          firebaseUid: decodedToken.uid,
          plan: planPago,
        },
      },
      client_reference_id: decodedToken.uid,
      success_url: `${origin}/app?checkout=success`,
      cancel_url: `${origin}/app?checkout=cancel`,
    });

    if (!session.url) {
      return respuestaError("ERROR_CHECKOUT", 500);
    }

    return NextResponse.json({
      ok: true,
      url: session.url,
    });
  } catch (error) {
    console.error(
      "Error Stripe checkout:",
      error instanceof Error ? error.message : "desconocido"
    );

    return respuestaError("ERROR_SERVIDOR", 500);
  }
}
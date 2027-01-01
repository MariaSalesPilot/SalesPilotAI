import Stripe from "stripe";
import { NextResponse } from "next/server";

import { obtenerAdminDb } from "../../../../lib/firebase-admin";
import { activarSuscripcionStripe } from "../../../../lib/stripe-activar-suscripcion";
import { esPlanDePago } from "../../../../lib/plan-creditos";

export const runtime = "nodejs";

async function eventoYaProcesado(
  eventId: string
) {
  const db = obtenerAdminDb();
  const ref = db.collection("stripeEventos").doc(eventId);
  const doc = await ref.get();
  return doc.exists;
}

async function marcarEventoProcesado(
  eventId: string,
  tipo: string
) {
  const db = obtenerAdminDb();
  await db.collection("stripeEventos").doc(eventId).set({
    tipo,
    procesadoEn: new Date().toISOString(),
  });
}

async function manejarCheckoutCompletado(
  session: Stripe.Checkout.Session
) {
  const firebaseUid =
    session.metadata?.firebaseUid ||
    session.client_reference_id;

  const plan = session.metadata?.plan;

  if (
    typeof firebaseUid !== "string" ||
    !firebaseUid ||
    !esPlanDePago(plan)
  ) {
    console.error(
      "Checkout sin metadata válida:",
      session.id
    );
    return;
  }

  const stripeCustomerId =
    typeof session.customer === "string"
      ? session.customer
      : session.customer?.id;

  const stripeSubscriptionId =
    typeof session.subscription === "string"
      ? session.subscription
      : session.subscription?.id;

  const db = obtenerAdminDb();

  await activarSuscripcionStripe(db, {
    firebaseUid,
    plan,
    stripeCustomerId,
    stripeSubscriptionId,
  });
}

async function manejarSuscripcionCancelada(
  subscription: Stripe.Subscription
) {
  const firebaseUid =
    subscription.metadata?.firebaseUid;

  if (typeof firebaseUid !== "string" || !firebaseUid) {
    return;
  }

  const db = obtenerAdminDb();
  const usuarioRef = db
    .collection("usuarios")
    .doc(firebaseUid);

  await usuarioRef.update({
    estadoSuscripcion: "canceled",
    suscripcionCanceladaEn: new Date().toISOString(),
  });
}

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret =
    process.env.STRIPE_WEBHOOK_SECRET;

  if (!secretKey || !webhookSecret) {
    return NextResponse.json(
      { ok: false, codigo: "STRIPE_WEBHOOK_NO_CONFIGURADO" },
      { status: 500 }
    );
  }

  const signature =
    request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { ok: false, codigo: "FIRMA_AUSENTE" },
      { status: 400 }
    );
  }

  const body = await request.text();
  const stripe = new Stripe(secretKey);

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      webhookSecret
    );
  } catch (error) {
    console.error(
      "Firma webhook inválida:",
      error instanceof Error ? error.message : error
    );

    return NextResponse.json(
      { ok: false, codigo: "FIRMA_INVALIDA" },
      { status: 400 }
    );
  }

  try {
    if (await eventoYaProcesado(event.id)) {
      return NextResponse.json({ ok: true, duplicado: true });
    }

    switch (event.type) {
      case "checkout.session.completed":
        await manejarCheckoutCompletado(
          event.data.object as Stripe.Checkout.Session
        );
        break;

      case "customer.subscription.deleted":
        await manejarSuscripcionCancelada(
          event.data.object as Stripe.Subscription
        );
        break;

      default:
        break;
    }

    await marcarEventoProcesado(event.id, event.type);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(
      "Error procesando webhook:",
      error instanceof Error ? error.message : error
    );

    return NextResponse.json(
      { ok: false, codigo: "ERROR_WEBHOOK" },
      { status: 500 }
    );
  }
}
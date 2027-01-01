import type { Firestore } from "firebase-admin/firestore";

import {
  creditosPorPlan,
  esPlanDePago,
} from "./plan-creditos";

type DatosActivacion = {
  firebaseUid: string;
  plan: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
};

export async function activarSuscripcionStripe(
  db: Firestore,
  datos: DatosActivacion
) {
  const { firebaseUid, plan } = datos;

  if (!esPlanDePago(plan)) {
    throw new Error("Plan de pago no válido");
  }

  const creditos = creditosPorPlan(plan);
  const usuarioRef = db.collection("usuarios").doc(firebaseUid);

  await db.runTransaction(async (transaction) => {
    const usuarioDoc = await transaction.get(usuarioRef);

    if (!usuarioDoc.exists) {
      throw new Error("Usuario no encontrado");
    }

    transaction.update(usuarioRef, {
      plan,
      estadoSuscripcion: "active",
      publicacionesRestantes:
        creditos.publicacionesRestantes,
      videosRestantes: creditos.videosRestantes,
      ...(datos.stripeCustomerId
        ? { stripeCustomerId: datos.stripeCustomerId }
        : {}),
      ...(datos.stripeSubscriptionId
        ? {
            stripeSubscriptionId:
              datos.stripeSubscriptionId,
          }
        : {}),
      suscripcionActivadaEn: new Date().toISOString(),
    });
  });
}
import type { User } from "firebase/auth";

type PlanCheckout = "basic" | "professional";

export async function crearSesionStripeCheckout(
  user: User,
  planCheckout?: PlanCheckout
) {
  const token = await user.getIdToken();

  const response = await fetch("/api/stripe/checkout", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(
      planCheckout ? { plan: planCheckout } : {}
    ),
  });

  const data = await response.json();

  if (data.ok && typeof data.url === "string") {
    window.location.href = data.url;
    return { ok: true as const };
  }

  return {
    ok: false as const,
    codigo:
      typeof data.codigo === "string"
        ? data.codigo
        : undefined,
  };
}

export function mensajeErrorStripeCheckout(
  codigo: string | undefined,
  t: {
    stripeCheckoutError: string;
    stripeCheckoutNoAutorizado: string;
    stripeCheckoutSinPerfil: string;
    stripeCheckoutYaActiva: string;
    stripeCheckoutPlanInvalido: string;
    stripeCheckoutServidor: string;
  }
) {
  const mapa: Record<string, string> = {
    NO_AUTORIZADO: t.stripeCheckoutNoAutorizado,
    SIN_PERFIL: t.stripeCheckoutSinPerfil,
    SUSCRIPCION_YA_ACTIVA: t.stripeCheckoutYaActiva,
    PLAN_NO_DE_PAGO: t.stripeCheckoutPlanInvalido,
    STRIPE_NO_CONFIGURADO: t.stripeCheckoutServidor,
    STRIPE_PRECIO_NO_CONFIGURADO: t.stripeCheckoutServidor,
    ERROR_CHECKOUT: t.stripeCheckoutError,
    ERROR_SERVIDOR: t.stripeCheckoutServidor,
  };

  return mapa[codigo ?? ""] || t.stripeCheckoutError;
}
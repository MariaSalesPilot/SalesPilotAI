export type PlanDePago = "basic" | "professional";

export function creditosPorPlan(plan: PlanDePago) {
  if (plan === "basic") {
    return {
      publicacionesRestantes: 10,
      videosRestantes: 0,
    };
  }

  return {
    publicacionesRestantes: 15,
    videosRestantes: 5,
  };
}

export function esPlanDePago(
  plan: unknown
): plan is PlanDePago {
  return plan === "basic" || plan === "professional";
}
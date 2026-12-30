"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { translations } from "../translations";
import { getLanguage } from "../../lib/language";
import { auth, db } from "../../lib/firebase";
import {
  crearSesionStripeCheckout,
  mensajeErrorStripeCheckout,
} from "../../lib/stripe-checkout";

export default function PlanesPage() {
  const [language, setLanguage] = useState("es");
  const [user, setUser] = useState<User | null>(null);
  const [plan, setPlan] = useState("");
  const [estadoSuscripcion, setEstadoSuscripcion] =
    useState("");
  const [perfilCargado, setPerfilCargado] =
    useState(false);
  const [checkoutLoading, setCheckoutLoading] =
    useState(false);
  const [checkoutMessage, setCheckoutMessage] =
    useState("");

  useEffect(() => {
    setLanguage(getLanguage());

    const unsubscribe = onAuthStateChanged(
      auth,
      async (authUser) => {
        setUser(authUser);

        if (!authUser) {
          setPlan("");
          setEstadoSuscripcion("");
          setPerfilCargado(true);
          return;
        }

        const docSnap = await getDoc(
          doc(db, "usuarios", authUser.uid)
        );

        if (docSnap.exists()) {
          const data = docSnap.data();
          setPlan(data.plan || "free");
          setEstadoSuscripcion(
            data.estadoSuscripcion ||
              (data.plan === "free"
                ? "active"
                : "pending_payment")
          );
        }

        setPerfilCargado(true);
      }
    );

    return () => unsubscribe();
  }, []);

  const t =
    translations[language as keyof typeof translations];

  const puedePagarBasic =
    user &&
    perfilCargado &&
    ((plan === "free" &&
      estadoSuscripcion === "active") ||
      (plan === "basic" &&
        estadoSuscripcion !== "active"));

  const puedePagarProfessional =
    user &&
    perfilCargado &&
    ((plan === "free" &&
      estadoSuscripcion === "active") ||
      (plan === "professional" &&
        estadoSuscripcion !== "active"));

  async function iniciarPago(
    planCheckout: "basic" | "professional"
  ) {
    if (!user || checkoutLoading) {
      return;
    }

    setCheckoutLoading(true);
    setCheckoutMessage("");

    try {
      const resultado =
        await crearSesionStripeCheckout(
          user,
          planCheckout
        );

      if (!resultado.ok) {
        setCheckoutMessage(
          mensajeErrorStripeCheckout(
            resultado.codigo,
            t
          )
        );
      }
    } catch (error) {
      console.error(
        "Error checkout en planes:",
        error
      );
      setCheckoutMessage(t.stripeCheckoutError);
    } finally {
      setCheckoutLoading(false);
    }
  }

  function botonPagar(
    planCheckout: "basic" | "professional",
    estilo: string
  ) {
    return (
      <button
        type="button"
        onClick={() => iniciarPago(planCheckout)}
        disabled={checkoutLoading}
        className={`w-full disabled:opacity-60 text-white py-3 rounded-xl font-semibold transition ${estilo}`}
      >
        {checkoutLoading
          ? t.stripeRedirigiendo
          : t.stripePagarActivar}
      </button>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-5xl font-bold text-center mb-4">
          {t.planesTitulo}
        </h1>

        <p className="text-center text-slate-400 mb-6">
          {t.planesDescripcion}
        </p>

        {(checkoutMessage ||
          (user &&
            perfilCargado &&
            (plan === "basic" ||
              plan === "professional") &&
            estadoSuscripcion !==
              "active")) && (
          <p className="text-center text-amber-200/90 text-sm mb-8 max-w-2xl mx-auto bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
            {checkoutMessage ||
              t.planesRecordatorioPago}
          </p>
        )}

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-slate-900 rounded-2xl p-6 border border-violet-500 flex flex-col h-full">
            <h2 className="text-2xl font-bold mb-4">
              🎁 {t.planGratis}
            </h2>

            <p className="text-4xl font-bold text-violet-400 mb-6">
              {t.precioGratis}
            </p>

            <ul className="space-y-3 text-slate-300">
              <li>{t.gratisLinea1}</li>
              <li>{t.gratisLinea2}</li>
              <li>{t.gratisLinea3}</li>
              <li>{t.gratisLinea4}</li>
            </ul>

            <div className="mt-5 rounded-xl border border-violet-500/40 bg-violet-500/10 p-4">
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-violet-200">
                  🎁 {t.gratisNota1}
                </p>
                <div className="border-t border-violet-500/30"></div>
                <p className="text-xs leading-relaxed text-slate-300">
                  ℹ️ {t.gratisNota2}
                </p>
              </div>
            </div>

            <div className="mt-auto pt-6 space-y-3">
              {plan === "free" &&
              estadoSuscripcion === "active" &&
              user ? (
                <p className="text-center text-sm text-violet-300">
                  {t.planesPlanActual}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    window.location.href =
                      "/register?plan=free";
                  }}
                  className="w-full bg-violet-600 hover:bg-violet-700 text-white py-3 rounded-xl font-semibold transition"
                >
                  {t.planGratisTitulo}
                </button>
              )}
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl p-6 border border-cyan-500 flex flex-col h-full">
            <h2 className="text-2xl font-bold mb-4">
              💼 {t.planBasico}
            </h2>

            <p className="text-4xl font-bold text-cyan-400 mb-6">
              {t.precioBasico}
            </p>

            <ul className="space-y-3 text-slate-300">
              <li>{t.basicoLinea1}</li>
              <li>{t.basicoLinea2}</li>
              <li>{t.basicoLinea3}</li>
              <li>{t.basicoLinea4}</li>
            </ul>

            <div className="mt-auto pt-6 space-y-3">
              {plan === "basic" &&
              estadoSuscripcion === "active" ? (
                <p className="text-center text-sm text-cyan-300">
                  {t.planesPlanActual}
                </p>
              ) : puedePagarBasic ? (
                botonPagar(
                  "basic",
                  "bg-green-600 hover:bg-green-700"
                )
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    window.location.href =
                      "/register?plan=basic";
                  }}
                  className="w-full bg-cyan-600 hover:bg-cyan-700 text-white py-3 rounded-xl font-semibold transition"
                >
                  {t.planBasicoTitulo}
                </button>
              )}
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl p-6 border border-green-500 flex flex-col h-full">
            <h2 className="text-2xl font-bold mb-4">
              🚀 {t.planProfesional}
            </h2>

            <p className="text-4xl font-bold text-green-400 mb-6">
              {t.precioProfesional}
            </p>

            <ul className="space-y-3 text-slate-300">
              <li>{t.profesionalLinea1}</li>
              <li>{t.profesionalLinea2}</li>
              <li>{t.profesionalLinea3}</li>
              <li>{t.profesionalLinea4}</li>
            </ul>

            <div className="mt-auto pt-6 space-y-3">
              {plan === "professional" &&
              estadoSuscripcion === "active" ? (
                <p className="text-center text-sm text-green-300">
                  {t.planesPlanActual}
                </p>
              ) : puedePagarProfessional ? (
                botonPagar(
                  "professional",
                  "bg-green-600 hover:bg-green-700"
                )
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    window.location.href =
                      "/register?plan=professional";
                  }}
                  className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-semibold transition"
                >
                  {t.planProfesionalTitulo}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-center gap-4 mt-10">
        <button
          type="button"
          onClick={() => {
            window.location.href = "/app";
          }}
          className="bg-cyan-600 hover:bg-cyan-700 px-6 py-3 rounded-xl font-semibold"
        >
          {t.volverCuenta}
        </button>

        <button
          type="button"
          onClick={() => {
            window.location.href = "/";
          }}
          className="bg-slate-700 hover:bg-slate-600 px-6 py-3 rounded-xl font-semibold"
        >
          {t.volverInicio}
        </button>
      </div>
    </main>
  );
}
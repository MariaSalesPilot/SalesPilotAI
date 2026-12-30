"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { translations } from "../translations";
import { getLanguage } from "../../lib/language";
import { auth, db } from "../../lib/firebase";

import {
  doc,
  getDoc,
} from "firebase/firestore";

import {
  signOut,
  onAuthStateChanged,
  reload,
} from "firebase/auth";

import Gratis from "../components/Gratis";
import Basico from "../components/Basico";
import Profesional from "../components/Profesional";
import {
  crearSesionStripeCheckout,
  mensajeErrorStripeCheckout,
} from "../../lib/stripe-checkout";

export default function AppPage() {
  const [language, setLanguage] = useState("es");
  const [plan, setPlan] = useState("");
  const [publicacionesRestantes, setPublicacionesRestantes] = useState(0);
  const [ videosRestantes, setVideosRestantes] = useState(0);
  const [user, setUser] = useState<any>(null);
  const [nombre, setNombre] = useState("");
  const [openUserMenu, setOpenUserMenu] = useState(false);
  const [estadoSuscripcion, setEstadoSuscripcion] =
  useState("pending_payment");
  const [checkoutLoading, setCheckoutLoading] =
    useState(false);
  const [checkoutMessage, setCheckoutMessage] =
    useState("");
  const [perfilCargado, setPerfilCargado] =
    useState(false);

  const planUsuario = plan || "free";
  const planDePago =
    planUsuario === "basic" ||
    planUsuario === "professional";

  useEffect(() => {
    setLanguage(getLanguage());

    const params = new URLSearchParams(
      window.location.search
    );
    const checkout = params.get("checkout");

    if (checkout === "success" || checkout === "cancel") {
      const t0 =
        translations[
          getLanguage() as keyof typeof translations
        ];

      setCheckoutMessage(
        checkout === "success"
          ? t0.stripeCheckoutExito
          : t0.stripeCheckoutCancelado
      );

      window.history.replaceState(
        {},
        "",
        "/app"
      );
    }

    obtenerUsuario();
  }, []);

  async function obtenerUsuario() {

  onAuthStateChanged(
    auth,
    async (user) => {

              if (!user) {
          window.location.href = "/login";
          return;
        }

        // Actualizar el estado del usuario
        await reload(user);

        // Comprobar si verificó su correo
        if (!user.emailVerified) {
          await signOut(auth);

          window.location.href = "/login";
          return;
        }

        // Usuario verificado
        setUser(user);

      const docRef = doc(
        db,
        "usuarios",
        user.uid
      );

      const docSnap =
        await getDoc(docRef);

      if (docSnap.exists()) {

        const data =
          docSnap.data();
        
          setNombre(data.nombre || "");

        setPlan(
          data.plan || "free"
        );
        setEstadoSuscripcion(
        data.estadoSuscripcion ||
          (data.plan === "free" ? "active" : "pending_payment")
      );

        setPublicacionesRestantes(
          data.publicacionesRestantes || 0
        );
        setVideosRestantes(
          data.videosRestantes || 0
        );
      }

      setPerfilCargado(true);
    }
  );
}

  async function cerrarSesion() {

  await signOut(auth);

  localStorage.clear();

  window.location.href = "/";
}

  const t =
    translations[language as keyof typeof translations];

  async function iniciarPagoStripe(
    planCheckout?: "basic" | "professional"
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
        "Error al iniciar checkout:",
        error
      );
      setCheckoutMessage(
        t.stripeCheckoutError
      );
    } finally {
      setCheckoutLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="w-full max-w-6xl mx-auto p-8">

        {/* Idioma y menú */}
        <div className="flex justify-end gap-4 mb-6">

          <div className="flex items-center gap-2">
            <span className="text-sm">
              {t.idiomaMenu}
            </span>

            <select
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                localStorage.setItem(
                  "salespilotLanguage",
                  e.target.value
                );
              }}
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2"
            >
              <option value="es">ES</option>
              <option value="de">DE</option>
              <option value="en">EN</option>
            </select>
          </div>

          <div className="relative">
            <button
              onClick={() =>
                setOpenUserMenu(!openUserMenu)
              }
              className="bg-slate-800 px-4 py-2 rounded-lg"
            >
              {t.user}
            </button>

            {openUserMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-slate-900 rounded-xl border border-slate-700 shadow-xl">

                <a
                  href="/mi-perfil"
                  className="block px-4 py-3 hover:bg-slate-800"
                >
                  👤 {t.user}
                </a>

                <a
                  href="/planes"
                  className="block px-4 py-3 hover:bg-slate-800"
                >
                  💳 {t.miPlan}
                </a>

                <button
                  onClick={cerrarSesion}
                  className="block w-full text-left px-4 py-3 hover:bg-slate-800"
                >
                  🚪 {t.cerrarSesion}
                </button>

              </div>
            )}
          </div>

        </div>

        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-4">
          <Image
            src="/logo1.png"
            alt="SalesPilot AI"
            width={150}
            height={150}
          />

          <h1 className="text-5xl font-bold">
            SalesPilot AI
          </h1>
        </div>

        <p className="text-center mt-4 text-xl text-slate-300">
          {t.subtitle}
        </p>

        <p className="text-center mt-3 text-slate-400 max-w-2xl mx-auto">
          {t.description}
        </p>

        {/* Perfil */}
        <h2 className="text-2xl font-bold mb-6">
          
        </h2>
        <h2 className="text-2xl font-bold mb-6">
          👋 {t.bienvenida} {nombre}
        </h2>

        <div className="space-y-4">

          <div>
            <p className="text-slate-400 text-sm">
              {t.miPlan}
            </p>

            <p className="text-xl font-bold text-cyan-400">
              {plan === "free" && t.planGratisDashboard}
              {plan === "basic" && t.planBasicoDashboard}
              {plan === "professional" &&  t.planProfesionalDashboard}
            </p>
          </div>

          <div>
            <p className="text-slate-400 text-sm">
              {t.publicacionesRestantes}
            </p>
            <div>

              <p className="text-slate-400 text-sm">
                {t.videosRestantesDashboard}
              </p>

              <p className="text-xl font-bold">
                {videosRestantes}
              </p>

            </div>

            <p className="text-xl font-bold">
              {publicacionesRestantes}
            </p>
          </div>

        </div>

         {/* Dashboards por Plan */}

            {!perfilCargado ? (
              <p className="mt-10 text-center text-slate-400">
                {t.stripePerfilCargando}
              </p>
            ) : estadoSuscripcion === "active" ? (
              <>
                {planUsuario === "free" && (
                  <Gratis />
                )}

                {planUsuario === "basic" && (
                  <Basico />
                )}

                {planUsuario === "professional" && (
                  <Profesional />
                )}

                {planUsuario === "free" && (
                  <div className="mt-10 bg-slate-900 border border-green-500/40 rounded-2xl p-8">
                    <h3 className="text-xl font-bold text-green-400 mb-2">
                      {t.stripeUpgradeTitulo}
                    </h3>
                    <p className="text-slate-300 mb-6 text-sm">
                      {t.stripeUpgradeDescripcion}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <button
                        type="button"
                        onClick={() =>
                          iniciarPagoStripe("basic")
                        }
                        disabled={checkoutLoading}
                        className="bg-green-600 hover:bg-green-700 disabled:opacity-60 px-6 py-3 rounded-xl font-semibold"
                      >
                        {checkoutLoading
                          ? t.stripeRedirigiendo
                          : t.stripeUpgradeBasico}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          iniciarPagoStripe(
                            "professional"
                          )
                        }
                        disabled={checkoutLoading}
                        className="bg-green-600 hover:bg-green-700 disabled:opacity-60 px-6 py-3 rounded-xl font-semibold"
                      >
                        {checkoutLoading
                          ? t.stripeRedirigiendo
                          : t.stripeUpgradeProfesional}
                      </button>
                    </div>
                    {checkoutMessage && (
                      <p className="text-slate-200 mt-4 text-sm text-center">
                        {checkoutMessage}
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="mt-10 bg-slate-900 border border-amber-500/40 rounded-2xl p-8 text-center">

                <div className="text-4xl mb-4">
                  🔒
                </div>

                <h2 className="text-2xl font-bold text-amber-400 mb-3">
                  {t.stripePendienteTitulo}
                </h2>

                <p className="text-slate-300 mb-6">
                  {t.stripePendienteDescripcion}
                </p>

                {checkoutMessage && (
                  <p className="text-slate-200 mb-6 text-sm leading-relaxed">
                    {checkoutMessage}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  {planDePago ? (
                    <button
                      type="button"
                      onClick={() =>
                        iniciarPagoStripe()
                      }
                      disabled={
                        checkoutLoading || !user
                      }
                      className="bg-green-600 hover:bg-green-700 disabled:opacity-60 px-6 py-3 rounded-xl font-semibold"
                    >
                      {checkoutLoading
                        ? t.stripeRedirigiendo
                        : t.stripePagarActivar}
                    </button>
                  ) : (
                    <p className="text-sm text-slate-400 mb-2 sm:mb-0">
                      {t.stripeSinPlanDePago}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      window.location.href =
                        "/planes";
                    }}
                    className="bg-cyan-600 hover:bg-cyan-700 px-6 py-3 rounded-xl font-semibold"
                  >
                    {t.miPlan}
                  </button>
                </div>

              </div>
            )}

      

      </div>
    </main>
  );
}
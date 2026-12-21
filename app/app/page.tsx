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

  const planUsuario = plan || "free";

  useEffect(() => {
    setLanguage(getLanguage());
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

            {estadoSuscripcion === "active" ? (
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
              </>
            ) : (
              <div className="mt-10 bg-slate-900 border border-amber-500/40 rounded-2xl p-8 text-center">

                <div className="text-4xl mb-4">
                  🔒
                </div>

                <h2 className="text-2xl font-bold text-amber-400 mb-3">
                  {language === "es"
                    ? "Suscripción pendiente de activación"
                    : language === "de"
                    ? "Abonnement wartet auf Aktivierung"
                    : "Subscription pending activation"}
                </h2>

                <p className="text-slate-300 mb-6">
                  {language === "es"
                    ? "Tu cuenta está registrada correctamente. Las herramientas estarán disponibles cuando se confirme el pago."
                    : language === "de"
                    ? "Dein Konto wurde erfolgreich registriert. Die Tools werden nach Zahlungsbestätigung freigeschaltet."
                    : "Your account has been registered successfully. Tools will become available once payment is confirmed."}
                </p>

                <button
                  onClick={() => {
                    window.location.href = "/planes";
                  }}
                  className="bg-cyan-600 hover:bg-cyan-700 px-6 py-3 rounded-xl font-semibold"
                >
                  {t.miPlan}
                </button>

              </div>
            )}

      

      </div>
    </main>
  );
}
"use client";

import { useEffect, useState } from "react";
import { translations } from "../translations";
import { getLanguage } from "../../lib/language";

import { auth, db } from "../../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

export default function PropuestaCalendario() {
  const [negocio, setNegocio] = useState("");
  const [language, setLanguage] = useState("es");
  const [accesoPermitido, setAccesoPermitido] =
    useState(false);

  useEffect(() => {
    setLanguage(getLanguage());

    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (!user) {
          window.location.href = "/login";
          return;
        }

        try {
          // Comprobar perfil
          const usuarioRef = doc(
            db,
            "usuarios",
            user.uid
          );

          const usuarioDoc = await getDoc(usuarioRef);

          if (!usuarioDoc.exists()) {
            window.location.href = "/app";
            return;
          }

          const data = usuarioDoc.data();

          // Comprobar plan Profesional activo
          const estado =
            data.estadoSuscripcion ??
            "pending_payment";

          if (
            data.plan !== "professional" ||
            estado !== "active"
          ) {
            window.location.href = "/app";
            return;
          }

          // Recuperar datos del calendario
          const calendarioData =
            localStorage.getItem("calendarioData");

          if (calendarioData) {
            const parsed = JSON.parse(calendarioData);
            setNegocio(parsed.negocio || "");
          }

          setAccesoPermitido(true);

        } catch (error) {
          console.error(
            "Error al comprobar acceso al calendario:",
            error
          );

          window.location.href = "/app";
        }
      }
    );

    return () => unsubscribe();
  }, []);

  const t =
    translations[
      language as keyof typeof translations
    ];

  // Ocultar resultado hasta comprobar permisos
  if (!accesoPermitido) {
    return (
      <main className="min-h-screen bg-slate-950" />
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-8">
      <div className="max-w-5xl mx-auto">

        <h1 className="text-4xl font-bold mb-8">
          📅 {t.calendarioTitulo}
        </h1>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">

          <h2 className="text-2xl font-bold mb-6">
            {negocio}
          </h2>

          <p className="text-slate-300 mb-8">
            {t.planSemanalSugerido}
          </p>

          <div className="grid gap-4">

            <div className="bg-slate-800 rounded-xl p-4">
              <strong>📌 {t.lunes}</strong>
              <p>{t.ideaLunes}</p>
            </div>

            <div className="bg-slate-800 rounded-xl p-4">
              <strong>💡 {t.miercoles}</strong>
              <p>{t.ideaMiercoles}</p>
            </div>

            <div className="bg-slate-800 rounded-xl p-4">
              <strong>🚀 {t.viernes}</strong>
              <p>{t.ideaViernes}</p>
            </div>

          </div>
        </div>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() =>
              (window.location.href = "/app")
            }
            className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-xl font-semibold"
          >
            {t.volverCuenta}
          </button>
        </div>

      </div>
    </main>
  );
}
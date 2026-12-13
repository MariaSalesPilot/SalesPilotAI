"use client";

import { useEffect, useState } from "react";
import { translations } from "../translations";
import { getLanguage } from "../../lib/language";

export default function PlanesPage() {
  const [language, setLanguage] = useState("es");

  useEffect(() => {
    setLanguage(getLanguage());
  }, []);

  const t =
    translations[language as keyof typeof translations];

  return (
    <main className="min-h-screen bg-slate-950 text-white p-8">

      <div className="max-w-7xl mx-auto">

        <h1 className="text-5xl font-bold text-center mb-4">
          {t.planesTitulo}
        </h1>

        <p className="text-center text-slate-400 mb-12">
          {t.planesDescripcion}
        </p>

        <div className="grid md:grid-cols-3 gap-6">
            
            
            {/* GRATIS */}

            <div className="bg-slate-900 rounded-2xl p-6 border border-violet-500 flex flex-col h-full">

              {/* Título */}

              <h2 className="text-2xl font-bold mb-4">
                🎁 {t.planGratis}
              </h2>

              {/* Precio */}

              <p className="text-4xl font-bold text-violet-400 mb-6">
                {t.precioGratis}
              </p>

              {/* Beneficios */}

              <ul className="space-y-3 text-slate-300">
                <li>{t.gratisLinea1}</li>
                <li>{t.gratisLinea2}</li>
                <li>{t.gratisLinea3}</li>
                <li>{t.gratisLinea4}</li>
              </ul>

              {/* Información del plan gratuito */}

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

              {/* Botón alineado abajo */}

              <div className="mt-auto pt-6">

                <button
                type="button"
                onClick={() => {
                  window.location.href = "/register?plan=free";
                }}
                className="w-full bg-violet-600 hover:bg-violet-700 text-white py-3 rounded-xl font-semibold transition"
              >
                {t.planGratisTitulo}
              </button>

              </div>

            </div>
            

          {/* BÁSICO */}

        <div className="bg-slate-900 rounded-2xl p-6 border border-cyan-500 flex flex-col h-full">

          {/* Título */}

          <h2 className="text-2xl font-bold mb-4">
            💼 {t.planBasico}
          </h2>

          {/* Precio */}

          <p className="text-4xl font-bold text-cyan-400 mb-6">
            {t.precioBasico}
          </p>

          {/* Beneficios */}

          <ul className="space-y-3 text-slate-300">
            <li>{t.basicoLinea1}</li>
            <li>{t.basicoLinea2}</li>
            <li>{t.basicoLinea3}</li>
            <li>{t.basicoLinea4}</li>
          </ul>

          {/* Botón alineado abajo */}

          <div className="mt-auto pt-6">
            <button
            type="button"
            onClick={() => {
              window.location.href = "/register?plan=basic";
            }}
            className="w-full bg-cyan-600 hover:bg-cyan-700 text-white py-3 rounded-xl font-semibold transition"
          >
            {t.planBasicoTitulo}
          </button>
          </div>

        </div>


        {/* PROFESIONAL */}

        <div className="bg-slate-900 rounded-2xl p-6 border border-green-500 flex flex-col h-full">

          {/* Título */}

          <h2 className="text-2xl font-bold mb-4">
            🚀 {t.planProfesional}
          </h2>

          {/* Precio */}

          <p className="text-4xl font-bold text-green-400 mb-6">
            {t.precioProfesional}
          </p>

          {/* Beneficios */}

          <ul className="space-y-3 text-slate-300">
            <li>{t.profesionalLinea1}</li>
            <li>{t.profesionalLinea2}</li>
            <li>{t.profesionalLinea3}</li>
            <li>{t.profesionalLinea4}</li>
          </ul>

          {/* Botón alineado abajo */}

          <div className="mt-auto pt-6">
            <button
            type="button"
            onClick={() => {
              window.location.href = "/register?plan=professional";
            }}
            className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-semibold transition"
          >
            {t.planProfesionalTitulo}
          </button>
          </div>

        </div>
    </div>

      </div>
      
          <div className="flex justify-center gap-4 mt-10">

          <button
            onClick={() =>
              window.location.href = "/app"
            }
            className="bg-cyan-600 hover:bg-cyan-700 px-6 py-3 rounded-xl font-semibold"
          >
            {t.volverCuenta}
          </button>

          <button
            onClick={() =>
              window.location.href = "/"
            }
            className="bg-slate-700 hover:bg-slate-600 px-6 py-3 rounded-xl font-semibold"
          >
            {t.volverInicio}
          </button>

        </div>
    </main>
  );
}
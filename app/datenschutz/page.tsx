"use client";

import { useEffect, useState } from "react";
import { translations } from "../translations";
import { getLanguage, saveLanguage } from "../../lib/language";

const secciones = [
  ["datenschutzResponsableTitulo", "datenschutzResponsableTexto"],
  ["datenschutzDatosTitulo", "datenschutzDatosTexto"],
  ["datenschutzFinalidadTitulo", "datenschutzFinalidadTexto"],
  ["datenschutzBaseTitulo", "datenschutzBaseTexto"],
  ["datenschutzDestinatariosTitulo", "datenschutzDestinatariosTexto"],
  ["datenschutzTransferTitulo", "datenschutzTransferTexto"],
  ["datenschutzConservacionTitulo", "datenschutzConservacionTexto"],
  ["datenschutzDerechosTitulo", "datenschutzDerechosTexto"],
  ["datenschutzAutoridadTitulo", "datenschutzAutoridadTexto"],
  ["datenschutzSeguridadTitulo", "datenschutzSeguridadTexto"],
  ["datenschutzContactoTitulo", "datenschutzContactoTexto"],
] as const;

export default function Datenschutz() {
  const [language, setLanguage] = useState("es");

  useEffect(() => {
    setLanguage(getLanguage());
  }, []);

  const t = translations[language as keyof typeof translations];

  function cambiarIdioma(nuevoIdioma: string) {
    saveLanguage(nuevoIdioma);
    setLanguage(nuevoIdioma);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-end mb-6">
          <select
            value={language}
            onChange={(event) => cambiarIdioma(event.target.value)}
            aria-label={t.idiomaMenu}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2"
          >
            <option value="es">ES</option>
            <option value="de">DE</option>
            <option value="en">EN</option>
          </select>
        </div>

        <h1 className="text-4xl font-bold mb-4">{t.datenschutzTitulo}</h1>

        <p className="text-slate-300 mb-8 whitespace-pre-line">
          {t.datenschutzIntro}
        </p>

        <div className="space-y-8 text-slate-300">
          {secciones.map(([titulo, texto]) => (
            <section key={titulo}>
              <h2 className="text-xl font-semibold text-white mb-2">
                {t[titulo]}
              </h2>
              <p className="whitespace-pre-line leading-relaxed">{t[texto]}</p>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap gap-4 mt-10">
          <a
            href="/impressum"
            className="bg-slate-800 hover:bg-slate-700 px-5 py-3 rounded-xl font-semibold"
          >
            {t.footerImpressum}
          </a>
          <a
            href="/agb"
            className="bg-slate-800 hover:bg-slate-700 px-5 py-3 rounded-xl font-semibold"
          >
            {t.footerAgb}
          </a>
          <a
            href="/"
            className="bg-slate-800 hover:bg-slate-700 px-5 py-3 rounded-xl font-semibold"
          >
            {t.volverInicio}
          </a>
        </div>
      </div>
    </main>
  );
}

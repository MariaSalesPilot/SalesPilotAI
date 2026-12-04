"use client";

import { useEffect, useState } from "react";
import { translations } from "../translations";
import { getLanguage } from "../../lib/language";

export default function Basico() {

  const [language, setLanguage] =
    useState("es");

  useEffect(() => {
    setLanguage(getLanguage());
  }, []);

  const t =
    translations[
      language as keyof typeof translations
    ];

  return (
    <div className="grid md:grid-cols-2 gap-4 mt-8">

      <div className="bg-slate-900 border border-cyan-500 rounded-2xl p-6 text-center">

        <h3 className="text-lg font-bold">
          📢 {t.dashboardBasicoGenerador}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardBasicoGeneradorDesc}
        </p>

      </div>

      <div className="bg-slate-900 border border-cyan-500 rounded-2xl p-6 text-center">

        <h3 className="text-lg font-bold">
          🚀 {t.dashboardBasicoCampanas}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardBasicoCampanasDesc}
        </p>

      </div>

      <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center">

        <h3 className="text-lg font-bold">
          🔒 {t.dashboardBasicoVideos}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardBasicoVideosDesc}
        </p>

      </div>

      <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center">

        <h3 className="text-lg font-bold">
          🔒 {t.dashboardBasicoCalendario}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardBasicoCalendarioDesc}
        </p>

      </div>

    </div>
  );
}
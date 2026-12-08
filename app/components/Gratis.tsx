"use client";

import { useEffect, useState } from "react";
import { translations } from "../translations";
import { getLanguage } from "../../lib/language";

export default function Gratis() {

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

      {/* GENERADOR */}

      <div
        onClick={() =>
          (window.location.href =
            "/generador")
        }
        className="bg-slate-900 border border-cyan-500 rounded-2xl p-6 text-center cursor-pointer hover:bg-slate-800"
      >
        <h3 className="text-lg font-bold">
          📢 {t.dashboardGratisGenerador}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardGratisGeneradorDesc}
        </p>
      </div>

      {/* VIDEOS */}

      <div
        onClick={() =>
          (window.location.href =
            "/videos")
        }
        className="bg-slate-900 border border-cyan-500 rounded-2xl p-6 text-center cursor-pointer hover:bg-slate-800"
      >
        <h3 className="text-lg font-bold">
          🎬 {t.dashboardGratisVideo}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardGratisVideoDesc}
        </p>
      </div>

      {/* CAMPAÑAS BLOQUEADAS */}

      <div
        onClick={() =>
          (window.location.href =
            "/planes")
        }
        className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center cursor-pointer hover:bg-slate-800"
      >
        <h3 className="text-lg font-bold">
          🔒 {t.dashboardGratisCampanas}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardGratisCampanasDesc}
        </p>
      </div>

      {/* CALENDARIO BLOQUEADO */}

      <div
        onClick={() =>
          (window.location.href =
            "/planes")
        }
        className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center cursor-pointer hover:bg-slate-800"
      >
        <h3 className="text-lg font-bold">
          🔒 {t.dashboardGratisCalendario}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardGratisCalendarioDesc}
        </p>
      </div>

    </div>
  );
}
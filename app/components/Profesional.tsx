"use client";

import { useEffect, useState } from "react";
import { translations } from "../translations";
import { getLanguage } from "../../lib/language";

export default function Profesional() {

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
          📢 {t.dashboardProfesionalGenerador}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardProfesionalGeneradorDesc}
        </p>
      </div>

      {/* CAMPAÑAS */}

      <div
        onClick={() =>
          (window.location.href =
            "/campanas")
        }
        className="bg-slate-900 border border-cyan-500 rounded-2xl p-6 text-center cursor-pointer hover:bg-slate-800"
      >
        <h3 className="text-lg font-bold">
          🚀 {t.dashboardProfesionalCampanas}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardProfesionalCampanasDesc}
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
          🎬 {t.dashboardProfesionalVideos}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardProfesionalVideosDesc}
        </p>
      </div>

      {/* CALENDARIO */}

      <div
        onClick={() =>
          (window.location.href =
            "/calendario")
        }
        className="bg-slate-900 border border-cyan-500 rounded-2xl p-6 text-center cursor-pointer hover:bg-slate-800"
      >
        <h3 className="text-lg font-bold">
          📅 {t.dashboardProfesionalCalendario}
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          {t.dashboardProfesionalCalendarioDesc}
        </p>
      </div>

    </div>
  );
}
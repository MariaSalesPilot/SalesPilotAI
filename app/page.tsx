"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { translations } from "./translations";
import { getLanguage } from "../lib/language";
import { auth } from "../lib/firebase";
import { signOut } from "firebase/auth";
import {
  MEDIA,
  demoVideoForLanguage,
  promoHeroForLanguage,
} from "../lib/public-media";

function BloqueInfoTresCuadros({
  t,
}: {
  t: (typeof translations)["es"];
}) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center gap-2.5 mb-2">
          <span className="text-3xl leading-none" aria-hidden>
            ⚡
          </span>
          <h3 className="font-bold text-sm text-cyan-300">
            {t.howItWorks}
          </h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          {t.how1}
          <br />
          {t.how2}
          <br />
          {t.how3}
        </p>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center gap-2.5 mb-2">
          <span className="text-3xl leading-none" aria-hidden>
            🚀
          </span>
          <h3 className="font-bold text-sm text-cyan-300">
            {t.benefits}
          </h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          {t.benefit1}
          <br />
          {t.benefit2}
          <br />
          {t.benefit3}
        </p>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 sm:col-span-2 lg:col-span-1">
        <div className="flex items-center gap-2.5 mb-2">
          <Image
            src={MEDIA.logo}
            alt=""
            width={44}
            height={44}
            className="shrink-0"
            aria-hidden
          />
          <h3 className="font-bold text-sm text-cyan-300">
            {t.whySalesPilot}
          </h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          {t.why1}
          <br />
          {t.why2}
          <br />
          {t.why3}
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  const [language, setLanguage] = useState("es");
  const [openUserMenu, setOpenUserMenu] = useState(false);

  useEffect(() => {
    setLanguage(getLanguage());
  }, []);

  const t = translations[language as keyof typeof translations];
  const promoHeroSrc = promoHeroForLanguage(language);
  const promoHeroIsSvg = promoHeroSrc.endsWith(".svg");
  const demoVideoSrc = demoVideoForLanguage(language);

  return (
    <main className="min-h-screen bg-slate-950 text-white">
        <div className="max-w-5xl mx-auto p-6 md:p-8">
          <header className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 mb-10">
              <a
                href="/planes"
                className="text-sm font-semibold px-4 py-2 rounded-lg border border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/10 transition"
              >
                {t.homeNavPlanes}
              </a>

              <span className="text-white text-sm hidden sm:inline">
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
                aria-label={t.idiomaMenu}
                className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              >
                <option value="es">ES</option>
                <option value="de">DE</option>
                <option value="en">EN</option>
              </select>

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenUserMenu(!openUserMenu)
                  }
                  className="bg-slate-800 px-4 py-2 rounded-lg text-sm"
                >
                  {t.user}
                </button>

                {openUserMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-slate-900 rounded-xl shadow-xl border border-slate-700 z-20">
                    <a
                      href="/register"
                      className="block px-4 py-3 hover:bg-slate-800"
                    >
                      {t.crearCuenta}
                    </a>
                    <a
                      href="/login"
                      className="block px-4 py-3 hover:bg-slate-800"
                    >
                      {t.iniciarSesion}
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        await signOut(auth);
                        localStorage.clear();
                        window.location.href = "/app";
                      }}
                      className="block w-full text-left px-4 py-3 hover:bg-slate-800"
                    >
                      🚪 {t.cerrarSesion}
                    </button>
                  </div>
                )}
              </div>
          </header>

          <section className="mb-12 text-center max-w-3xl mx-auto w-full">
            <div className="flex flex-wrap items-center justify-center gap-5 mb-4 pl-3 sm:pl-6">
              <Image
                src={MEDIA.logo}
                alt=""
                width={112}
                height={112}
                className="drop-shadow-lg shrink-0 translate-x-1 sm:translate-x-2"
                priority
              />
              <h1 className="text-4xl md:text-5xl font-bold">
                {t.title}
              </h1>
            </div>
            <p className="text-xl md:text-2xl text-cyan-300 font-medium">
              {t.subtitle}
            </p>
            <p className="mt-4 text-slate-400 leading-relaxed">
              {t.description}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
              <a
                href="/register?plan=free"
                className="bg-violet-600 hover:bg-violet-700 px-8 py-3 rounded-xl font-semibold transition"
              >
                {t.homeCtaProbarGratis}
              </a>
              <a
                href="/login"
                className="bg-slate-800 hover:bg-slate-700 px-8 py-3 rounded-xl font-semibold transition"
              >
                {t.iniciarSesion}
              </a>
            </div>
          </section>

          <section className="grid lg:grid-cols-2 gap-8 mb-16 items-start">
            <div>
              <h2 className="text-2xl font-bold mb-2">
                {t.homeVideoTitulo}
              </h2>
              <p className="text-slate-400 text-sm mb-4 leading-relaxed">
                {t.homeVideoDescripcion}
              </p>

              <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-black shadow-lg shadow-cyan-500/10">
                <video
                  className="w-full aspect-video object-cover"
                  controls
                  playsInline
                  preload="metadata"
                  poster={MEDIA.demoPoster}
                >
                  <source
                    key={demoVideoSrc}
                    src={demoVideoSrc}
                    type="video/mp4"
                  />
                </video>

                <div className="absolute top-3 left-3 flex items-center gap-2 bg-slate-950/80 backdrop-blur-sm rounded-lg px-2 py-1 border border-slate-600/50">
                  <Image
                    src={MEDIA.logo}
                    alt=""
                    width={24}
                    height={24}
                    aria-hidden
                  />
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-2">
                {t.homePromoTitulo}
              </h2>
              <p className="text-slate-400 text-sm mb-4 leading-relaxed">
                {t.homePromoDescripcion}
              </p>

              <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-900">
                <Image
                  src={promoHeroSrc}
                  alt={t.homePromoTitulo}
                  width={800}
                  height={800}
                  className="w-full h-auto object-cover"
                  unoptimized={promoHeroIsSvg}
                />
                <div className="absolute bottom-3 right-3">
                  <Image
                    src={MEDIA.logo}
                    alt=""
                    width={40}
                    height={40}
                    className="drop-shadow-lg"
                    aria-hidden
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="mb-16">
            <h2 className="text-2xl font-bold text-center mb-8">
              {t.homeFuncionesTitulo}
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <a
                href="/register?plan=free"
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-cyan-500 transition block text-center"
              >
                <div className="flex items-center justify-center gap-3 mb-2">
                  <Image
                    src={MEDIA.iconPublicaciones}
                    alt=""
                    width={64}
                    height={64}
                    className="shrink-0 drop-shadow-md"
                    aria-hidden
                  />
                  <h3 className="text-lg font-bold">{t.contenido}</h3>
                </div>
                <p className="text-sm text-slate-400">
                  {t.contenidoDesc}
                </p>
              </a>

              <a
                href="/planes"
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-cyan-500 transition block text-center"
              >
                <div className="flex items-center justify-center gap-3 mb-2">
                  <Image
                    src={MEDIA.iconCampanas}
                    alt=""
                    width={64}
                    height={64}
                    className="shrink-0 drop-shadow-md"
                    aria-hidden
                  />
                  <h3 className="text-lg font-bold">{t.campanas}</h3>
                </div>
                <p className="text-sm text-slate-400">
                  {t.campanasDesc}
                </p>
              </a>

              <a
                href="/planes"
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-cyan-500 transition block text-center"
              >
                <div className="flex items-center justify-center gap-3 mb-2">
                  <Image
                    src={MEDIA.iconVideo}
                    alt=""
                    width={64}
                    height={64}
                    className="shrink-0 drop-shadow-md"
                    aria-hidden
                  />
                  <h3 className="text-lg font-bold">{t.videos}</h3>
                </div>
                <p className="text-sm text-slate-400">
                  {t.videosDesc}
                </p>
              </a>

              <a
                href="/planes"
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-cyan-500 transition block text-center"
              >
                <div className="flex items-center justify-center gap-3 mb-2">
                  <Image
                    src={MEDIA.iconCalendario}
                    alt=""
                    width={64}
                    height={64}
                    className="shrink-0 drop-shadow-md"
                    aria-hidden
                  />
                  <h3 className="text-lg font-bold">{t.calendario}</h3>
                </div>
                <p className="text-sm text-slate-400">
                  {t.calendarioDesc}
                </p>
              </a>
            </div>
          </section>

          <section className="mb-16">
            <BloqueInfoTresCuadros t={t} />
          </section>

          <footer className="border-t border-slate-800 pt-6 text-center text-sm text-slate-400">
            <div className="flex justify-center gap-6 flex-wrap">
              <a
                href="/impressum"
                className="hover:text-white transition"
              >
                {t.footerImpressum}
              </a>
              <a
                href="/datenschutz"
                className="hover:text-white transition"
              >
                {t.footerDatenschutz}
              </a>
              <a
                href="/agb"
                className="hover:text-white transition"
              >
                {t.footerAgb}
              </a>
            </div>
            <p className="mt-4">© 2026 SalesPilot AI</p>
          </footer>
        </div>
    </main>
  );
}
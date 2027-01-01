export const MEDIA = {
  demoVideoEs: "/demo-salespilot-es.mp4",
  demoVideoDe: "/demo-salespilot-de.mp4",
  demoVideoEn: "/demo-salespilot-en.mp4",
  demoPoster: "/demo-poster.gif",
  promoHeroEs: "/promo-hero.png",
  promoHeroDe: "/promo-hero-aleman.png",
  promoHeroEn: "/promo-hero-ingles.png",
  logo: "/logo1.png",
  iconPublicaciones: "/Iconos-publicaciones.png",
  iconCampanas: "/iconos-campanas.png",
  iconVideo: "/Iconos-vídeo.png",
  iconCalendario: "/Iconos-calendario.png",
} as const;

/** Imagen «Tu marketing, más simple» según idioma de la home. */
export function demoVideoForLanguage(language: string): string {
  switch (language) {
    case "de":
      return MEDIA.demoVideoDe;
    case "en":
      return MEDIA.demoVideoEn;
    default:
      return MEDIA.demoVideoEs;
  }
}

export function promoHeroForLanguage(language: string): string {
  switch (language) {
    case "de":
      return MEDIA.promoHeroDe;
    case "en":
      return MEDIA.promoHeroEn;
    default:
      return MEDIA.promoHeroEs;
  }
}
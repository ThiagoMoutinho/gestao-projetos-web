import type { MetadataRoute } from "next";

/**
 * Manifest PWA (instalável no Chrome/Edge no Windows).
 * Sem service worker / offline: só instalação standalone + ícones institucionais.
 * Em produção a instalação exige HTTPS; em localhost o navegador aceita para teste.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Gestão de Projetos — IGEPPS",
    short_name: "Gestão de Projetos",
    description: "Escritório de projetos do IGEPPS — CTIN",
    lang: "pt-BR",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#edf2fa",
    theme_color: "#13294f",
    categories: ["business", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

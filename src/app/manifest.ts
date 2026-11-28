import type { MetadataRoute } from "next";

/** Makes the site installable as an app (Android: Chrome menu → "Instalar app"). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Finplanix",
    short_name: "Finplanix",
    description: "Controle suas finanças pessoais, orçamentos e cartões.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#4f46e5",
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

import type { MetadataRoute } from "next";

/** PWA: panel firme i ekran vozača se instaliraju na telefon kao aplikacija. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/panel",
    name: "Kombiko – panel prevoznika",
    short_name: "Kombiko",
    description: "Upiti, poslovi, kombiji i troškovi vaše firme – na telefonu.",
    lang: "sr",
    start_url: "/panel",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#0B2D6B",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Upiti", url: "/panel/upiti" },
      { name: "Kalendar", url: "/panel/kalendar" },
      { name: "Moji poslovi (vozač)", url: "/vozac" },
    ],
  };
}

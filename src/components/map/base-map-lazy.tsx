"use client";

import dynamic from "next/dynamic";

/** Mapa baze firme za serverske stranice (Leaflet radi samo u pregledaču). */
export const BaseMapLazy = dynamic(() => import("./base-map"), {
  ssr: false,
  loading: () => <div className="bg-muted h-64 animate-pulse rounded-lg" />,
});

import type { MetadataRoute } from "next";

import { appUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/panel",
        "/admin",
        "/api",
        "/upit",
        "/ocena",
        "/prijava",
        "/potvrda-emaila",
        "/nova-lozinka",
      ],
    },
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}

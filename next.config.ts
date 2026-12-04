import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components je isključen: panel i admin su dinamični (sesija u svakom zahtevu),
  // a klasičan model je jednostavniji za održavanje. Javni deo može kasnije da pređe na njega.
  // Service worker se uvek proverava iznova (nova verzija stiže odmah posle deploy-a).
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

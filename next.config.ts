import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components je isključen: panel i admin su dinamični (sesija u svakom zahtevu),
  // a klasičan model je jednostavniji za održavanje. Javni deo može kasnije da pređe na njega.
  output: "standalone",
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

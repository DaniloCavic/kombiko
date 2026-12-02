import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Bez env() helper-a: `prisma generate` (postinstall) mora da radi i pre nego što postoji .env.
    // Komande koje stvarno koriste bazu (migrate, seed) i dalje zahtevaju DATABASE_URL.
    url: process.env.DATABASE_URL ?? "",
  },
});

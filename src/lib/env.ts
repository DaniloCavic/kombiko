/**
 * Čitanje varijabli okruženja. Vrednosti se čitaju tek kad zatrebaju (ne pri importu),
 * da `next build` na Railway-u ne pada ako neka varijabla nije postavljena u build fazi.
 */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function appUrl(): string {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export const isProduction = process.env.NODE_ENV === "production";

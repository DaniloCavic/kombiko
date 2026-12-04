/** Prevod grešaka Better Auth-a u poruke za korisnika (srpski, bez tehničkih detalja). */
const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Pogrešan email ili lozinka.",
  INVALID_EMAIL: "Email adresa nije ispravna.",
  INVALID_PASSWORD: "Pogrešna lozinka.",
  EMAIL_NOT_VERIFIED:
    "Email adresa još nije potvrđena. Poslali smo vam novi link za potvrdu – proverite inbox i spam.",
  USER_ALREADY_EXISTS: "Nalog sa ovom email adresom već postoji.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Nalog sa ovom email adresom već postoji.",
  PASSWORD_TOO_SHORT: "Lozinka je prekratka.",
  PASSWORD_TOO_LONG: "Lozinka je predugačka.",
  INVALID_TOKEN: "Link nije ispravan ili je istekao. Zatražite novi.",
  TOKEN_EXPIRED: "Link je istekao. Zatražite novi.",
  INVALID_PHONE: "Broj telefona nije ispravan.",
  DRIVER_ALREADY_SIGNED_IN:
    "Na ovaj nalog je već neko prijavljen sa drugog uređaja. Dva uređaja ne mogu biti prijavljena u isto vreme. Ako ste to vi na novom telefonu, zamolite vlasnika firme da vas odjavi sa svih uređaja ili promenite lozinku preko „Zaboravili ste lozinku“.",
  DRIVER_INACTIVE: "Nalog vozača je isključen. Javite se vlasniku firme.",
};

const fallback = "Došlo je do greške. Pokušajte ponovo.";

export function authErrorMessage(error: { code?: string; status?: number } | null | undefined) {
  if (!error) return fallback;
  if (error.status === 429) return "Previše pokušaja. Sačekajte malo pa pokušajte ponovo.";
  return (error.code && messages[error.code]) || fallback;
}

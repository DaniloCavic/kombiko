# Kombiko – plan rada po sprintovima

Oko 12 nedelja rada (10–15 sati nedeljno) do pilota u Beogradu i Novom Sadu. Sprint je gotov kad sve stavke rade na staging-u i ispunjeni su uslovi „Gotovo kad". Posle svakog sprinta: kvačice ovde, rezime i spajanje `dev` → `main`.

## Sprint 0 – Priprema (nedelja 1)

- [x] Next.js + TypeScript (strict), pnpm, Tailwind, shadcn/ui, ESLint, Prettier, Vitest
- [x] `package.json` skripte: dev, build, start, lint, typecheck, test, db:migrate, db:seed, db:studio
- [x] Prisma iz `prisma/schema.prisma`, prva migracija, `prisma/seed.ts` (odeljak 10 u SPEC)
- [x] Better Auth: registracija, prijava, odjava, potvrda emaila, reset lozinke; polja `role`, `phone`; usklađivanje modela sa Better Auth CLI
- [x] `src/lib/permissions.ts` sa testovima
- [x] Resend + osnovni email šablon (logo, footer)
- [x] Osnovni layout: javni header/footer, panel sa bočnim menijem (na telefonu donji meni), admin layout
- [x] `/api/health`, `.env.example`, `README.md` sa uputstvom za Windows
- [x] Uputstvo za Railway (u README): projekat, okruženja, Postgres, bucket, varijable, pre-deploy migracija

> Kod je gotov (2.12.2026.); ostaje provera na staging-u posle podešavanja Railway-a (README, odeljak 2).

**Gotovo kad:** na staging URL-u može da se registruje nalog, potvrdi email, uloguje i vidi prazan `/panel`; admin iz seed-a vidi prazan `/admin`.

## Sprint 1 – Firme (nedelje 2–3)

- [ ] Registracija firme sa kreiranjem Company + CompanyMember + Subscription (TRIAL) + TrialClaim (F1)
- [ ] Onboarding čarobnjak u 4 koraka (F2)
- [ ] Upload slika (presigned, smanjivanje na klijentu) – `storage.ts`, `/api/upload`
- [ ] Profil firme u panelu + javna stranica `/f/[slug]` (F3, K3), bez javnog telefona
- [ ] Vozila sa dokumentima (F4)
- [ ] Cenovnik sa „primerom obračuna" (F5) i `pricing.ts` sa testovima
- [ ] Admin A1: odobravanje firmi (email firmi)

**Gotovo kad:** nova firma prođe onboarding za ~5 minuta, admin je odobri, a profil se vidi na `/f/[slug]` sa vozilima i cenovnikom.

## Sprint 2 – Javni deo (nedelje 4–5)

- [ ] Početna (K1) i lista firmi po gradu i usluzi sa filterima i sortiranjem (K2), SEO metapodaci, sitemap
- [ ] `geo.ts`: autocomplete adresa, geokodiranje, km preko OpenRouteService, keš
- [ ] Formular upita u 6 koraka sa mapom i slikama (K4), Turnstile, limit 3 upita dnevno po telefonu
- [ ] Okvirna cena u formularu (K5)
- [ ] Stranica „Upit je poslat" + email klijentu

**Gotovo kad:** sa telefona se upit pošalje za manje od 3 minuta, okvirna cena se vidi pre slanja, a upit je u bazi sa adresama, km i slikama.

## Sprint 3 – Upiti i ponude (nedelje 6–7)

- [ ] `matching.ts` sa testovima; slanje upita izabranoj firmi ili do N firmi
- [ ] Panel: lista upita sa brojačem, detalj, VIEWED, slanje ponude, odbijanje (F6)
- [ ] `/upit/[token]`: status, firme sa telefonima (PHONE_REVEAL), ponude, prihvatanje, otkazivanje (K6)
- [ ] Svi emailovi toka upita + `NotificationLog`

**Gotovo kad:** ceo tok upit → 2 ponude → prihvatanje radi sa dva test naloga firmi, svi emailovi stižu, a firma ne može da vidi tuđi upit ni preko izmenjenog URL-a.

## Sprint 4 – Poslovi (nedelje 8–9)

- [ ] Posao iz prihvaćene ponude i ručno dodavanje posla (F7)
- [ ] Kalendar po danu i nedelji, statusi, dodela vozila, završavanje sa naplatom
- [ ] Klijenti (F8)
- [ ] Ocene: email sa linkom, `/ocena/[token]`, preračun proseka, odgovor firme, prijava (K7, F12)

**Gotovo kad:** firma može da vodi i poslove dobijene telefonom; posle završenog posla klijent ostavlja ocenu koja se vidi na profilu.

## Sprint 5 – Evidencija, paketi, admin (nedelja 10)

- [ ] Troškovi (F9) i podsetnici dokumenata vozila (F10)
- [ ] Kontrolna tabla (F11); Pro: statistika po vozilu i CSV
- [ ] `plans.ts`: funkcije po paketu, `requireFeature`, `getSubscriptionState` sa testovima za sve prelaze
- [ ] `/panel/paket`: status, cena po vozilima, izbor paketa i perioda, predračun PDF sa IPS QR kodom (F13)
- [ ] Traka statusa pretplate u panelu; skrivanje EXPIRED firmi iz pretrage i matching-a
- [ ] Dnevni cron `/api/cron/daily` (svi poslovi iz SPEC 7)
- [ ] Admin A2–A7, uključujući potvrdu uplate i izdavanje računa

**Gotovo kad:** probni period ističe po planu (testirano pomeranjem datuma), firma izdaje predračun, admin potvrđuje uplatu, a paket se produžava.

## Sprint 6 – Priprema pilota (nedelje 11–12)

- [ ] PWA: manifest, ikonice, service worker, „Instaliraj aplikaciju" na telefonu
- [ ] Playwright testovi: registracija firme → onboarding → upit → ponuda → posao → ocena; istek pretplate
- [ ] Info stranice: kako radi, za prevoznike, cene (paketi), uslovi, privatnost, kontakt
- [ ] Domen, Turnstile u produkciji, noćni `pg_dump` u bucket
- [ ] Prolaz kroz pristupačnost i brzinu (Lighthouse na telefonu ≥ 90 za javne stranice)
- [ ] 5–10 pravih prevoznika testira, ispravke

**Gotovo kad:** produkcija radi na domenu, prvi pravi prevoznici su registrovani, a glavni tok prolazi automatske testove.

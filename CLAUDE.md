# Kombiko – uputstvo za Claude Code

Kombiko je web platforma koja spaja klijente i prevoznike sa kombijima u Srbiji (selidbe, prevoz nameštaja, robe, bele tehnike). Klijent pošalje upit i dobije ponude. Firma vodi upite, poslove, vozila, troškove i pretplatu u svom panelu. Pilot: Beograd i Novi Sad.

Cela specifikacija je u `docs/SPEC.md`, a plan rada u `docs/SPRINTOVI.md`. **Pre svakog zadatka pročitaj relevantni deo specifikacije.** Ako je nešto nejasno ili se specifikacija i zahtev razlikuju, pitaj pre nego što počneš.

## Kako radimo

- Radimo **sprint po sprint** iz `docs/SPRINTOVI.md`. Ne prelazi na sledeći sprint dok vlasnik ne potvrdi.
- Pre većeg zadatka napiši kratak plan (fajlovi, koraci) i sačekaj potvrdu.
- Mali, smisleni commit-ovi na engleskom (`feat: company onboarding wizard`). Rad ide na granu `dev`. U `main` se spaja kad sprint radi na staging-u.
- Posle svake funkcije: `pnpm lint`, `pnpm typecheck`, `pnpm test` moraju da prođu.
- Na kraju sprinta ažuriraj kvačice u `docs/SPRINTOVI.md` i napiši kratak rezime: šta radi, šta je ostalo i šta vlasnik treba ručno da uradi (npr. varijable na Railway-u).
- Vlasnik radi na **Windows-u** (PowerShell). Komande neka rade tamo: bez bash-specifičnih trikova u `package.json` skriptama, koristi `cross-env` gde treba.

## Tehnologije

| Deo | Izbor |
| --- | --- |
| Okvir | Next.js (najnovija stabilna, App Router) + TypeScript (strict) |
| Paketi | pnpm |
| Izgled | Tailwind CSS + shadcn/ui, lucide-react ikonice |
| Baza | PostgreSQL (Railway) + Prisma, šema u `prisma/schema.prisma` |
| Prijava | Better Auth: email + lozinka, verifikacija emaila, reset lozinke; dodatna polja `role`, `phone` |
| Forme | React Hook Form + Zod (iste Zod šeme na klijentu i serveru) |
| Slike | Railway Storage Bucket (S3 API, `@aws-sdk/client-s3` + presigned URL) |
| Email | Resend + React Email |
| Mape | Leaflet + OpenStreetMap; geokodiranje Nominatim/Photon; rute OpenRouteService |
| Zaštita | Cloudflare Turnstile + rate limit |
| PDF | `@react-pdf/renderer` (predračun, PDF ponude) |
| Testovi | Vitest (logika), Playwright (glavni tokovi) |
| Hosting | Railway: servis `web`, `Postgres`, bucket `uploads`, cron |

Pre instalacije proveri aktuelnu dokumentaciju biblioteke (verzije se menjaju). Ne dodaj nove zavisnosti bez razloga; za svaku novu kaži zašto.

### Napomene o verzijama (Sprint 0)

- **Next.js 16**: `middleware` se zove `proxy` (`src/proxy.ts`); `params`/`searchParams` su Promise. Dokumentacija tačne verzije je u `node_modules/next/dist/docs/`. **Cache Components je isključen** (klasičan dinamički model); javni deo može kasnije da pređe na njega.
- **Prisma 7**: URL baze je u `prisma.config.ts`, a ne u šemi. Klijent se generiše u `src/generated/prisma` (`import { PrismaClient } from "@/generated/prisma/client"`), uz `@prisma/adapter-pg`. U kodu aplikacije koristi samo `db` iz `src/lib/db.ts`.
- **Better Auth 1.7**: konfiguracija u `src/lib/auth.ts`, klijent u `src/lib/auth-client.ts`. Admin se pravi kroz seed (`hashPassword` iz `better-auth/crypto`).
- **shadcn/ui**: komponente su u `src/components/ui`; nove se dodaju sa `pnpm dlx shadcn@latest add <ime>`.
- **Brend**: boje u `src/app/globals.css` (`--brand`, `--brand-accent`, `--brand-surface`), logo u `src/components/layout/logo.tsx`, font Inter.
- Emailovi: uvek preko `sendEmail` iz `src/lib/email/send.ts` (upisuje `NotificationLog`; `once: true` sprečava dupla slanja).

## Struktura

```
src/
  app/
    (public)/          # /, /prevoz/[grad]/[usluga], /f/[slug], /zatrazi-ponudu, /prazne-ture, /upit/[token], /ocena/[token], info stranice
    (auth)/            # /prijava, /registracija, /zaboravljena-lozinka
    panel/             # panel firme (vlasnik, dispečer)
    vozac/             # ekran vozača: samo njegovi poslovi (requireDriver)
    admin/             # admin panel
    api/               # upload, cron, health, auth
  components/          # ui/ (shadcn), forms/, layout/
  lib/
    db.ts              # Prisma klijent (singleton)
    auth.ts            # Better Auth konfiguracija
    permissions.ts     # requireUser, requireCompanyMember, requireAdmin, requireFeature
    pricing.ts         # kalkulator okvirne cene (čista funkcija + testovi)
    plans.ts           # paketi, funkcije po paketu, status pretplate
    matching.ts        # izbor firmi za upit
    return-trips.ts    # prazne povratne ture: poklapanje sa upitom
    storage.ts         # S3/bucket
    email/             # šabloni i slanje
    geo.ts             # geokodiranje, km
  server/actions/      # Server Actions po oblasti (company.ts, request.ts, offer.ts, job.ts ...)
prisma/
  schema.prisma
  seed.ts              # gradovi, usluge, paketi, podešavanja, admin nalog
```

## Pravila koda

- **Kod, imena promenljivih i tabela su na engleskom. Sav tekst koji korisnik vidi je na srpskom, latinicom**, gramatički ispravno, sa č, ć, š, ž, đ. Bez ćirilice.
- URL-ovi su na srpskom, bez dijakritika (`/zatrazi-ponudu`, `/panel/troskovi`).
- Novac: dinari kao `Int` (bez para), i za cene paketa (`Plan.pricePerVehicleRsd`). Format prikaza: `12.500 din`.
- Datumi: prikaz `dd.MM.yyyy.`, vremenska zona `Europe/Belgrade`.
- **Svaka Server Action i API ruta proverava prava na serveru**, preko `src/lib/permissions.ts`. Firma nikad ne vidi tuđe upite, ponude ili podatke.
- Telefon i tačna adresa klijenta vide se samo firmama kojima je upit poslat. Telefon firme klijent vidi tek na `/upit/[token]`, ne na javnom profilu.
- Pro funkcije se proveravaju preko `requireFeature(company, 'feature_key')` iz `plans.ts`, nikad razbacanim `if (plan === 'PRO')`.
- Tokeni u linkovima: `crypto.randomBytes(24).toString('base64url')`.
- Slike upita su u privatnom delu bucket-a i otvaraju se samo preko presigned linkova.
- Svi ulazi kroz Zod. Greške korisniku na srpskom, bez tehničkih detalja.
- Šema baze se menja **samo kroz `prisma migrate dev`**, nikad ručno na bazi.
- Tajne samo u `.env` (lokalno) i Railway varijablama. `.env` je u `.gitignore`.
- Mobilni prvo: panel firme se koristi sa telefona u kombiju.
- Čiste funkcije (cena, matching, status pretplate) imaju unit testove.

## Komande

```
pnpm dev                 # lokalno na http://localhost:3000
pnpm lint / pnpm typecheck / pnpm test
pnpm e2e                 # Playwright testovi glavnih tokova (e2e/)
pnpm db:migrate          # prisma migrate dev
pnpm db:seed             # prisma db seed
pnpm db:studio           # prisma studio
pnpm build && pnpm start
```

## Railway

- Okruženja `production` (grana `main`) i `staging` (grana `dev`).
- Pre-deploy komanda (u `railway.json`): `pnpm db:deploy && pnpm db:seed` (migracije, pa idempotentan seed). Health check: `/api/health`.
- Cron servis jednom dnevno u 7:00 (Europe/Belgrade) zove `/api/cron/daily` sa `CRON_SECRET` u zaglavlju: podsetnici za vozila, istekli upiti, status pretplata i podsetnici o isteku.
- Varijable su u `.env.example`.

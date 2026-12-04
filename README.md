# Kombiko

Web platforma koja spaja klijente i prevoznike sa kombijima u Srbiji. Pilot: Beograd i Novi Sad.

- Specifikacija: [`docs/SPEC.md`](docs/SPEC.md)
- Plan rada: [`docs/SPRINTOVI.md`](docs/SPRINTOVI.md)
- Pravila za Claude Code: [`CLAUDE.md`](CLAUDE.md)

**Tehnologije:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 + shadcn/ui · PostgreSQL + Prisma 7 · Better Auth · Resend + React Email · Vitest · Railway.

---

## 1. Pokretanje na svom računaru (Windows, PowerShell)

### Jednom: alati

Potrebni su **Git**, **Node.js 22 LTS** (ili noviji) i **Docker Desktop** (za lokalnu bazu). Zatim u PowerShell-u:

```powershell
corepack enable
```

### Jednom: projekat

```powershell
git clone https://github.com/DaniloCavic/kombiko.git
cd kombiko
git checkout dev
pnpm install
Copy-Item .env.example .env
```

Otvori `.env` i popuni bar:

| Varijabla | Vrednost lokalno |
| --- | --- |
| `DATABASE_URL` | ostavi kako jeste (Docker baza) |
| `BETTER_AUTH_SECRET` | nasumičan string – generiši komandom ispod |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | tvoj admin nalog (lozinka bar 8 znakova) |
| `RESEND_API_KEY` | može prazno – tada se emailovi ispisuju u terminal |

Nasumičan string za `BETTER_AUTH_SECRET` i `CRON_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

### Baza i prvi start

```powershell
docker compose up -d      # pokreće Postgres u Docker-u
pnpm db:migrate           # pravi tabele
pnpm db:seed              # gradovi, usluge, paketi, admin (+ demo firme ako je SEED_DEMO=1)
pnpm dev                  # http://localhost:3000
```

> **Emailovi lokalno:** bez `RESEND_API_KEY` link za potvrdu emaila i reset lozinke vidiš u terminalu gde radi `pnpm dev`. Kopiraj ga u browser.

**Demo nalozi** (kad je `SEED_DEMO=1`): `vlasnik1@demo.kombiko.rs` … `vlasnik6@demo.kombiko.rs`, lozinka iz `DEMO_PASSWORD` (podrazumevano `demo12345`).

### Komande

| Komanda | Šta radi |
| --- | --- |
| `pnpm dev` | razvojni server na http://localhost:3000 |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | provere – moraju da prođu pre svakog commit-a |
| `pnpm format` | formatira kod (Prettier) |
| `pnpm db:migrate` | nova migracija posle izmene `prisma/schema.prisma` |
| `pnpm db:seed` | osnovni podaci (sme da se pokrene više puta) |
| `pnpm db:studio` | pregled baze u browseru |
| `pnpm db:reset` | **briše** lokalnu bazu i pravi je ponovo |
| `pnpm build` / `pnpm start` | produkcijski build i pokretanje |
| `pnpm e2e` | automatski testovi u pregledaču (Playwright) – vidi ispod |
| `pnpm push:keys` | pravi VAPID ključeve za push obaveštenja |

**Playwright (E2E) testovi.** Jednom: `pnpm exec playwright install chromium`. Zatim `pnpm e2e`. Testovi koriste lokalnu bazu sa demo podacima (`SEED_DEMO=1`, pa `pnpm db:seed`) i u `.env` treba `CRON_SECRET` (bilo šta osim `promeni-me`) i `ADMIN_EMAIL`. Ako `pnpm dev` već radi, testovi ga koriste; ako ne, sami ga pokreću. Testovi prave probne upite, ture i firme u lokalnoj bazi (adrese `@example.com`). Ako ponovljeno pokretanje javi „Previše pokušaja“ pri prijavi, restartuj `pnpm dev` (zaštita od previše prijava).

---

## 2. Railway (staging i produkcija)

Konfiguracija deploy-a je u [`railway.json`](railway.json): start komanda, **pre-deploy** (`pnpm db:deploy && pnpm db:seed` – migracije pa seed) i health check `/api/health`.

> **Proveri ručno:** na staging-u Railway nije sam preuzeo pre-deploy komandu iz `railway.json`. U servisu **web → Settings → Deploy → Pre-deploy Command** mora da piše `pnpm db:deploy && pnpm db:seed`. Bez nje baza ostaje bez tabela i prijava javlja grešku.

### Korak 1 – projekat i okruženja

1. Na [railway.com](https://railway.com) napravi projekat **kombiko** → *Deploy from GitHub repo* → izaberi `kombiko`. Nastaje servis (preimenuj ga u **web**).
2. U projektu: *Settings → Environments* → napravi okruženje **staging** (kopija `production`).
3. U servisu **web**, za svako okruženje: *Settings → Source → Branch*: `production` → `main`, `staging` → `dev`.

### Korak 2 – baza i bucket (u oba okruženja)

1. *Create → Database → PostgreSQL* (servis se zove **Postgres**).
2. *Create → Bucket*, nazovi ga **uploads** (slike – koristi se od Sprinta 1).

### Korak 3 – varijable servisa `web` (u oba okruženja)

U servisu **web → Variables** dodaj:

| Varijabla | Vrednost |
| --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (referenca, Railway je sam popunjava) |
| `APP_URL` | javni URL okruženja, npr. `https://kombiko-staging.up.railway.app` (bez `/` na kraju) |
| `BETTER_AUTH_URL` | isto kao `APP_URL` |
| `BETTER_AUTH_SECRET` | nov nasumičan string (različit za staging i produkciju) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | admin nalog (seed ga pravi pri prvom deploy-u) |
| `RESEND_API_KEY` | ključ sa resend.com |
| `EMAIL_FROM` | vidi napomenu o domenu ispod |
| `CRON_SECRET` | nov nasumičan string (koristi se od Sprinta 5) |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION` | podaci bucket-a **uploads** – vidi „Bucket za slike“ ispod |
| `ORS_API_KEY` | ključ sa openrouteservice.org (Dashboard → Request a token); bez njega km su procena |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare → Turnstile → Add widget (hostname = adresa okruženja); bez njih rade test ključevi |
| `VAPID_PUBLIC_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | push obaveštenja (Sprint 7) – vidi „Push obaveštenja“ ispod |

Na staging-u, ako želiš demo firme: `SEED_DEMO=1` i `ALLOW_DEMO_IN_PRODUCTION=1`. **Na produkciji nikad.**

### Bucket za slike (od Sprinta 1)

1. U okruženju: *Create → Bucket*, ime **uploads**.
2. Otvori bucket → kartica **Credentials** (ili *Variables*): tamo su Endpoint, Bucket name, Access Key ID, Secret Access Key i Region.
3. U servisu **web → Variables** dodaj (najbolje kao *reference* na varijable bucket-a, da se same ažuriraju):

| Varijabla u web servisu | Vrednost iz bucket-a |
| --- | --- |
| `S3_ENDPOINT` | Endpoint (npr. `https://…`) |
| `S3_BUCKET` | Bucket name |
| `S3_ACCESS_KEY_ID` | Access Key ID |
| `S3_SECRET_ACCESS_KEY` | Secret Access Key |
| `S3_REGION` | Region (ako ga nema: `auto`) |

4. Deploy, pa probaj da dodaš logo u panelu. Ako upload javi grešku, dodaj `S3_FORCE_PATH_STYLE=1` i ponovo deploy.

Bucket je privatan; javne slike (logo, vozila, galerija) aplikacija služi preko `/api/files/…`.

### Korak 4 – javni URL

*web → Settings → Networking → Generate Domain*. Upiši taj URL u `APP_URL` i `BETTER_AUTH_URL` i ponovo pokreni deploy (*Deploy → Redeploy*).

### Korak 5 – provera

- `https://<url>/api/health` vraća `{"status":"ok","db":"ok",…}`
- Registracija → email → potvrda → `/panel`
- Prijava sa `ADMIN_EMAIL` → `/admin`

### Email domen (Resend) – važno

Dok domen `kombiko.rs` nije kupljen i verifikovan u Resend-u, Resend šalje **samo na email adresu tvog Resend naloga**. Za testiranje na staging-u postavi:

```
EMAIL_FROM=Kombiko <onboarding@resend.dev>
```

i registruj se tom adresom. Kad kupiš domen: Resend → *Domains → Add domain* `kombiko.rs`, upiši DNS zapise koje Resend pokaže (kod registrara ili u Cloudflare-u), sačekaj verifikaciju i vrati `EMAIL_FROM="Kombiko <noreply@kombiko.rs>"`.

### Dnevni cron (od Sprinta 5)

Poseban Railway servis sa rasporedom `0 6 * * *` (UTC = 7:00 po beogradskom zimskom vremenu) koji zove `POST https://<url>/api/cron/daily` sa zaglavljem `Authorization: Bearer <CRON_SECRET>`. Cron obrađuje: podsetnike za vozila, istekle upite, istekle prazne ture, status pretplata i podsetnike o isteku.

### Push obaveštenja (Sprint 7)

1. Na svom računaru, u folderu projekta: `pnpm push:keys`. Ispiše **Public Key** i **Private Key**.
2. U servisu **web → Variables** (posebni ključevi za staging i produkciju):
   - `VAPID_PUBLIC_KEY` = Public Key
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` = isti Public Key
   - `VAPID_PRIVATE_KEY` = Private Key (tajna – ne šalji nikome)
   - `VAPID_SUBJECT` = `mailto:` + tvoj email za kontakt, npr. `mailto:podrska@kombiko.rs`
3. Redeploy (javni ključ se ugrađuje pri build-u). Bez ovih varijabli sve radi, samo nema dugmeta „Uključi obaveštenja“.

Ako ključeve promeniš, svi uređaji moraju ponovo da uključe obaveštenja.

### Noćni backup baze (Sprint 7)

Folder [`backup/`](backup) je mali poseban servis: svake noći `pg_dump` baze, gzip i otpremanje u bucket **uploads** pod `private/backups/`. Fajlovi stariji od 30 dana se brišu.

1. U okruženju **production**: *Create → GitHub Repo* → isti repo `kombiko` → preimenuj servis u **backup**.
2. *backup → Settings*:
   - **Source → Root Directory**: `/backup`
   - **Config-as-code → Railway Config File**: `/backup/railway.json` (Dockerfile build, cron `30 1 * * *` = 2:30 po zimskom vremenu u Beogradu)
   - **Source → Branch**: `main`
3. *backup → Variables* (reference, kao kod web servisa):
   `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION` (iz bucket-a **uploads**).
4. Deploy, pa u servisu klikni **Run now** (ili sačekaj noć). U *Logs* treba da piše `[backup] otpremljeno: …` i `[backup] gotovo`.
5. Provera: bucket **uploads** → folder `private/backups/` ima fajl `kombiko-GGGG-MM-DD_HHMM.sql.gz`.

**Vraćanje (restore)** – samo u hitnom slučaju, najbolje prvo na staging bazu:
preuzmi `.sql.gz` iz bucket-a, raspakuj (7-Zip na Windows-u) i pokreni
`psql "<DATABASE_URL ciljne baze>" -f kombiko-….sql` (adresa baze je u Railway → Postgres → Connect → *Public URL*).
Ciljna baza treba da bude prazna (nova Postgres baza), pa posle vraćanja promeni `DATABASE_URL` u web servisu.

Railway Postgres ima i svoje *Backups* (kartica u servisu Postgres) – uključi i njih; ovaj servis je druga, nezavisna kopija.

---

## Struktura

```
src/
  app/(public)/   javne stranice        src/lib/auth.ts         Better Auth
  app/(auth)/     prijava, registracija src/lib/permissions.ts  provere prava
  app/panel/      panel firme           src/lib/plans.ts        paketi i funkcije
  app/admin/      admin panel           src/lib/email/          slanje i šabloni
  app/api/        auth, health          src/server/actions/     Server Actions
prisma/  schema.prisma, migrations/, seed.ts
```

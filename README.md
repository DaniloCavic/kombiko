# Kombiko – početni paket za Claude Code

Ovo je sve što Claude Code treba da krene sa kodom: pravila rada, specifikacija, plan sprintova i šema baze.

## Šta je unutra

| Fajl | Čemu služi |
| --- | --- |
| `CLAUDE.md` | Claude Code ga automatski čita: pravila, tehnologije, struktura, konvencije |
| `docs/SPEC.md` | Kompletna specifikacija v1 (klijent, firma, admin, paketi, logika, rute) |
| `docs/SPRINTOVI.md` | Plan rada po sprintovima, sa kvačicama i uslovima „Gotovo kad" |
| `prisma/schema.prisma` | Polazna šema baze (sve tabele, uključujući pakete i predračune) |
| `.env.example` | Spisak varijabli okruženja |
| `PRVA-PORUKA.md` | Tekst koji šalješ Claude Code-u kao prvu poruku |

## Koraci (Windows)

1. **Instaliraj alate** (ako ih nemaš): Git, Node.js LTS, VS Code, a po želji Docker Desktop za lokalnu bazu. Zatim u PowerShell-u:
   ```powershell
   corepack enable
   npm install -g @anthropic-ai/claude-code
   ```
2. **Napravi prazan privatni repozitorijum** `kombiko` na GitHub-u (bez README-a), pa ga kloniraj:
   ```powershell
   git clone https://github.com/TVOJ-NALOG/kombiko.git
   cd kombiko
   ```
3. **Raspakuj ovaj paket u taj folder**, tako da `CLAUDE.md` bude u korenu `kombiko`. Sačuvaj fajlove na GitHub-u:
   ```powershell
   git checkout -b dev
   git add .
   git commit -m "docs: spec, sprint plan, prisma schema"
   git push -u origin dev
   ```
4. **Pokreni Claude Code** u tom folderu (`claude`) i pošalji mu tekst iz `PRVA-PORUKA.md`.
5. Dok on radi Sprint 0, otvori naloge koji će trebati (sve ima besplatan početak):
   - [Railway](https://railway.com): projekat `kombiko`, okruženja `production` i `staging`
   - [Resend](https://resend.com): API ključ za email
   - [OpenRouteService](https://openrouteservice.org): API ključ za rute
   - [Cloudflare](https://cloudflare.com): Turnstile ključevi, kasnije i DNS za domen
6. Kad sprint završi, proveri „Gotovo kad" u `docs/SPRINTOVI.md` na staging-u, pa reci Claude Code-u da nastavi sa sledećim.

## Saveti za rad sa Claude Code-om

- Jedan sprint po razgovoru; za novi sprint pokreni novi razgovor (`/clear`) da kontekst bude čist.
- Uvek prvo traži plan, pa tek onda kod.
- Kad nešto ne radi, pošalji mu tačnu grešku iz terminala ili sa Railway log-a.
- Kad promeniš odluku (cena, funkcija), prvo je upiši u `docs/SPEC.md`, pa onda traži izmenu koda.

# Kombiko – specifikacija v1

Verzija: 2. decembar 2026. Izvor: dokument „Platforma za kombi prevoz – plan i specifikacija v1". Model podataka je u `prisma/schema.prisma`.

## 1. Cilj v1

Web aplikacija (radi i kao PWA na telefonu) koja spaja klijente i prevoznike sa kombijima. Pilot u Beogradu i Novom Sadu, 50–100 firmi, za oko 12 nedelja rada.

- **Klijent** za manje od 3 minuta, bez registracije, pošalje upit i dobije okvirnu cenu odmah, a ponude firmi emailom.
- **Firma** dobija upite i mini sajt, a posao vodi u kalendaru. Tu su i vozila, troškovi, podsetnici i statistika.
- Plaćanje prevoza ide direktno između klijenta i firme, ne preko platforme.
- Firme plaćaju pretplatu po kombiju posle besplatnog probnog perioda od 30 dana.
- Jezik: srpski, latinica. Valuta prikaza: RSD (paketi u EUR).

## 2. Uloge

| Uloga | Nalog | Prava |
| --- | --- | --- |
| Gost / klijent | Ne | Pretraga, profili, upit, pregled i prihvatanje ponuda preko `/upit/[token]`, ocena preko `/ocena/[token]` |
| Vlasnik firme (OWNER) | Email + lozinka | Sve o svojoj firmi |
| Dispečer (DISPATCHER) | Poziv vlasnika | U v1 samo u bazi; ekran u fazi 2 |
| Admin (User.role = ADMIN) | Email + lozinka | Sve, plus odobravanje, moderacija, pretplate |

Pravila: firma vidi samo upite poslate njoj i samo svoje ponude; telefon i tačna adresa klijenta vide se tek kad firma otvori upit koji joj je poslat; sve provere su na serveru.

## 3. Klijent

**K1. Početna `/`**: pretraga (grad + usluga), dugme „Zatraži ponudu", „Kako radi" u 3 koraka, istaknute firme, poslednje ocene.

**K2. Lista firmi `/prevoz/[grad]` i `/prevoz/[grad]/[usluga]`**
- Prikazuju se samo firme sa `status = ACTIVE` i aktivnom pretplatom (TRIAL, ACTIVE ili GRACE).
- Kartica: logo, naziv, ocena i broj ocena, „od X din" (= `minPrice`), najveća nosivost, oznake „Registrovana firma" (`isVerified`) i „Preporučeno" (Pro).
- Filteri: sa radnicima, min. nosivost, min. ocena, radi vikendom. Sortiranje: preporučeno (Pro, pa ocena), ocena, cena.
- SEO: naslov i opis po gradu i usluzi (npr. „Kombi prevoz Beograd"), `sitemap.xml`, `robots.txt`.

**K3. Profil firme `/f/[slug]`**: opis, usluge, oblast rada, radno vreme, vozila sa slikama, cenovnik, galerija, ocene sa odgovorima, dugme „Zatraži ponudu od ove firme". **Telefon firme se NE prikazuje javno.** Prikaz profila beleži `ContactEvent(PROFILE_VIEW)`.

**K4. Upit `/zatrazi-ponudu` (`?firma=slug` za jednu firmu)**, u koracima, mobilni prvo:
1. Usluga, grad, datum, vreme ili „fleksibilno".
2. Adrese: preuzimanje i dostava (sprat, lift, udaljenost parkinga u m), do 2 usputne. Autocomplete adresa + mapa.
3. Šta se prevozi: opis + brzi izbor stvari sa količinom (krevet, ormar, frižider, veš mašina, šporet, kauč, sto, stolice, kutije, ostalo), do 10 slika.
4. Dodatno: radnici (0–4), demontaža/montaža, pakovanje. Ovde se prikazuje okvirna cena (K5).
5. Kontakt: ime, telefon, email, napomena, obavezna saglasnost sa uslovima i privatnošću.
6. Kome ide: izabranoj firmi ili „Pošalji do 3 firme u mom gradu" (broj iz `Setting.maxRecipientsPerRequest`, podrazumevano 3).
- Zaštita: Turnstile; najviše 3 upita dnevno po broju telefona; rate limit po IP-u.
- Posle slanja: stranica „Upit je poslat" + email klijentu sa linkom `/upit/[token]`.

**K5. Okvirna cena**: raspon ±15% od izračunate cene (formula u odeljku 7). Sa `?firma=` računa se po cenovniku te firme, inače prosek aktivnih firmi u gradu. Tekst: „Okvirno – tačnu cenu daje firma."

**K6. Praćenje upita `/upit/[token]`**
- Status, detalji upita, lista firmi kojima je poslat **sa njihovim telefonima** (beleži `PHONE_REVEAL`), ponude (iznos, šta uključuje, važi do, napomena), dugme „Prihvati".
- Prihvatanje: ponuda → ACCEPTED, ostale → REJECTED, primaoci bez prihvaćene ponude → LOST, upit → ACCEPTED, nastaje `Job`, emailovi svima.
- Klijent može da otkaže upit (CANCELLED) dok nije prihvaćen.

**K7. Ocena `/ocena/[token]`**: link stiže emailom kad firma označi posao kao završen. 1–5 zvezdica, komentar, ime za prikaz. Samo jednom po poslu. Posle ocene preračunati `Company.ratingAvg` i `ratingCount`.

## 4. Firma (panel `/panel`)

**F1. Registracija `/registracija`**: email, lozinka, ime, naziv firme, telefon, grad; PIB i MB opciono. Potvrda emaila. Pri registraciji nastaju `Company` (PENDING), `CompanyMember` (OWNER) i `Subscription` (TRIAL, plan PRO, `trialEndsAt` = +30 dana), osim ako PIB ili telefon već postoje u `TrialClaim`: tada nema probnog perioda i firma odmah bira paket. Takva firma dobija `Subscription` sa statusom `EXPIRED` i `trialEndsAt` = trenutak registracije, pa do uplate vidi panel i `/panel/paket` (vidi 12).

**F2. Onboarding čarobnjak** (može da se nastavi kasnije, `onboardingStep`): 1) logo, opis, radno vreme; 2) usluge i gradovi rada, vikend; 3) bar jedno vozilo; 4) cenovnik. Profil ide adminu na odobrenje kad ima vozilo i cenovnik.

**F3. Profil `/panel/profil`**: sva javna polja, galerija (Osnovni do 10 slika, Pro do 30), dugme „Podeli profil" (Viber, WhatsApp, Facebook, kopiraj link).

**F4. Vozila `/panel/vozila`**: naziv, tablice (nisu javne), nosivost kg, zapremina m³, dimenzije cm, rampa/lift, hladnjača, cerada, slike, aktivno da/ne, dokumenti sa datumom isteka (registracija, tehnički, osiguranje, ostalo).

**F5. Cenovnik `/panel/cenovnik`**: polazna cena u gradu, din/km van grada, radnik po satu, minimalna cena, doplata po spratu bez lifta, demontaža/montaža, vikend/noć %. Pregled „primer obračuna" uživo.

**F6. Upiti `/panel/upiti`**: lista sa brojačem novih; detalj (adrese, mapa, slike, stvari, okvirna cena po cenovniku firme); otvaranje = VIEWED. Akcije: „Pošalji ponudu" (iznos, šta je uključeno, važi do (najkasnije datum prevoza), napomena) ili „Odbij" uz razlog. Kad firma ima istekao paket, ne dobija nove upite.

**F7. Poslovi `/panel/poslovi`, `/panel/kalendar`, `/panel/poslovi/novi`**: posao nastaje iz prihvaćene ponude ili ručno (klijent iz liste ili novi, datum, vreme, adrese, opis, dogovorena cena, vozilo). Kalendar po danu i nedelji. Statusi: SCHEDULED → IN_PROGRESS → DONE, ili CANCELLED. Na DONE: naplaćeno, način plaćanja, `completedAt`; ako posao ima email klijenta → email sa linkom za ocenu.

**F8. Klijenti `/panel/klijenti`**: automatski iz poslova (spajanje po telefonu), broj poslova, ukupno naplaćeno, napomena.

**F9. Troškovi `/panel/troskovi`**: datum, vozilo, kategorija, iznos, napomena, slika računa. Lista sa filterom po mesecu i vozilu, zbir.

**F10. Podsetnici**: email 30, 7 i 1 dan pre isteka dokumenta vozila; isti spisak na kontrolnoj tabli.

**F11. Kontrolna tabla `/panel`**: za tekući mesec prihod (DONE poslovi), troškovi, razlika, broj poslova, % prihvaćenih ponuda, prosečna ocena, broj prikaza profila i telefona; najbliži poslovi; podsetnici; traka statusa pretplate. **Pro:** statistika po vozilu i izvoz poslova i troškova u CSV.

**F12. Ocene `/panel/ocene`**: lista, jedan javni odgovor po oceni, prijava neprikladne ocene adminu.

**F13. Paket `/panel/paket`**: trenutni status (probni, aktivan, istek), broj aktivnih vozila, cena, izbor paketa i perioda (1, 3, 6, 12 meseci), izdavanje predračuna, istorija predračuna i računa (PDF).

## 5. Admin (`/admin`)

- **A1. Firme na čekanju**: odobri ili odbij uz razlog (email firmi), proveri PIB ručno, `isVerified`.
- **A2. Sve firme**: pretraga, izmena, blokiranje, `isFeatured`.
- **A3. Upiti i poslovi**: pregled svih sa filterima (status, grad, datum).
- **A4. Ocene**: prijavljene, sakrij ili vrati.
- **A5. Šifarnici i podešavanja**: gradovi, usluge, `maxRecipientsPerRequest`, podaci za uplatu (račun, primalac), kurs EUR ako NBS nije dostupan.
- **A6. Statistika**: firme (ukupno, aktivne u 30 dana, po statusu pretplate), upiti po danu, % upita sa ponudom, prosečno vreme do prve ponude, prihvaćeni poslovi.
- **A7. Pretplate `/admin/pretplate`**: lista po statusu, predračuni na čekanju, „Potvrdi uplatu" (predračun → PAID, izdaje se račun, produžava `currentPeriodEnd`), ručno produženje ili poklon dana.

## 6. Paketi i probni period

| Funkcija (ključ u `plans.ts`) | Osnovni 5 €/kombi | Pro 15 €/kombi |
| --- | --- | --- |
| Profil, upiti, ponude, poslovi, kalendar, klijenti, vozila, troškovi, podsetnici, osnovna tabla | Da | Da |
| `priority_matching`: prednost pri slanju upita | Ne | Da |
| `featured_badge`: „Preporučeno" i više mesto u listi | Ne | Da |
| `advanced_stats`: statistika po vozilu + CSV izvoz | Ne | Da |
| `pdf_offers`: PDF ponuda sa logom | Ne | Da |
| `gallery_30`: galerija do 30 slika (inače 10) | Ne | Da |

Pravila:
- Mesečna cena = broj aktivnih vozila (najmanje 1) × cena paketa. Predračun: cena × meseci, preračun u RSD po srednjem kursu NBS na dan izdavanja (ako kurs nije dostupan, koristi `Setting.eurRateFallback`).
- TRIAL: 30 dana od registracije, sve Pro funkcije, jednom po PIB-u ili telefonu (`TrialClaim`).
- Podsetnici emailom 7, 3 i 1 dan pre `trialEndsAt` ili `currentPeriodEnd`, plus traka u panelu.
- Istek bez uplate → GRACE 7 dana (sve radi, crvena traka) → EXPIRED: profil skriven iz pretrage, nema novih upita; prijava, pregled podataka, završavanje zakazanih poslova i plaćanje rade. Podaci se čuvaju 12 meseci.
- Uplata na osnovu predračuna: admin potvrđuje (A7) → status ACTIVE, `currentPeriodEnd` = max(danas, stari kraj) + meseci, izdaje se račun.
- Novo vozilo usred perioda naplaćuje se od sledećeg perioda.
- Predračun (PDF): podaci platforme, podaci firme, stavka „Kombiko {paket} – {n} vozila × {m} meseci", iznos u EUR i RSD, kurs, račun za uplatu, poziv na broj, **IPS QR kod** (NBS IPS standard, tekst `K:PR|V:01|C:1|R:...|N:...|I:RSD...|SF:221|S:...|RO:...`; proveri tačan format u NBS specifikaciji pre implementacije).
- Status pretplate se računa jednom funkcijom `getSubscriptionState(sub, now)` (unit testovi za sve prelaze), a dnevni cron upisuje promene.

## 7. Poslovna logika

**Okvirna cena** (`src/lib/pricing.ts`, čista funkcija):

```
cena = max(minPrice,
           baseCity
         + kmVanGrada × perKm
         + radnici × sati × workerPerHour
         + spratoviBezLifta × perFloorNoLift
         + (demontaža ? assemblyFee : 0))
       × (1 + weekendPct/100 ako je subota, nedelja ili pre 7h / posle 21h)
raspon = [cena × 0,85 ; cena × 1,15], zaokruženo na 100 din
```
- `sati` = 1 + 0,5 × (ukupno km / 10) + 0,25 × spratoviBezLifta (zaokruži na 0,5 h, najmanje 1).
- `spratoviBezLifta` = zbir spratova svih adresa bez lifta.
- Km: geokodiranje adresa (Nominatim/Photon, poštuj limit 1 zahtev/s, keširaj), ruta preko OpenRouteService (driving-car). „U gradu" = sve adrese unutar `City.radiusKm` od centra; inače `kmVanGrada` = deo rute izvan kruga (v1 aproksimacija: ukupno km − 2 × radiusKm, najmanje 0).
- Ako ruta nije dostupna: vazdušna linija × 1,3 i oznaka „procena".

**Izbor firmi za upit** (`src/lib/matching.ts`): firme ACTIVE, sa pretplatom TRIAL/ACTIVE/GRACE, koje rade u gradu upita, nude uslugu i imaju aktivno vozilo nosivosti ≥ procena (v1: bez filtera nosivosti ako klijent nije naveo). Redosled: Pro i TRIAL prvo, pa ocena, pa prosečno vreme odgovora; rotacija: firma koja je u poslednja 24 h dobila ≥ 5 upita ide na kraj. Uzmi prvih N (`maxRecipientsPerRequest`).

**Statusi**

| Entitet | Prelaz | Okidač | Obaveštenja |
| --- | --- | --- | --- |
| Upit | → NEW | klijent pošalje | email klijentu (link), email firmama |
| Upit | NEW → OFFERS | prva ponuda | email klijentu za svaku ponudu |
| Upit | → ACCEPTED | klijent prihvati | izabranoj firmi „posao je vaš", ostalima „nije izabrano" |
| Upit | → EXPIRED | cron: datum prošao bez prihvatanja | – |
| Upit | → CANCELLED | klijent otkaže | email firmama |
| Ponuda | → EXPIRED | cron: `validUntil` prošao | – |
| Posao | → SCHEDULED | prihvatanje ili ručno | podsetnik firmi dan ranije (cron) |
| Posao | → DONE | firma | email klijentu sa linkom za ocenu |
| Posao | → CANCELLED | firma | email klijentu ako postoji |

**Emailovi (React Email, srpski)**: potvrda emaila, reset lozinke, upit poslat (klijent), novi upit (firma), nova ponuda (klijent), ponuda prihvaćena/odbijena (firma), upit otkazan (firma), posao sutra (firma), ocenite posao (klijent), firma odobrena/odbijena, dokument vozila ističe, pretplata ističe (7/3/1), pretplata istekla, predračun izdat, uplata potvrđena. Svako slanje upisati u `NotificationLog` i ne slati isti šablon za isti entitet dvaput.

**Dnevni cron `/api/cron/daily`** (zaštićen `CRON_SECRET`): podsetnici za dokumente vozila; istekli upiti i ponude; prelazi pretplata TRIAL/ACTIVE → GRACE → EXPIRED; podsetnici o isteku; „posao sutra"; čišćenje: upiti bez posla stariji od 12 meseci se anonimizuju.

## 8. Rute

| Ruta | Ko |
| --- | --- |
| `/`, `/prevoz/[grad]`, `/prevoz/[grad]/[usluga]`, `/f/[slug]`, `/zatrazi-ponudu` | Svi |
| `/upit/[token]`, `/ocena/[token]` | Klijent (link) |
| `/kako-radi`, `/za-prevoznike`, `/cene` (paketi), `/uslovi`, `/privatnost`, `/kontakt` | Svi |
| `/prijava`, `/registracija`, `/zaboravljena-lozinka`, `/nova-lozinka` | Firme |
| `/panel`, `/panel/onboarding`, `/panel/upiti`, `/panel/upiti/[id]`, `/panel/poslovi`, `/panel/poslovi/novi`, `/panel/poslovi/[id]`, `/panel/kalendar`, `/panel/vozila`, `/panel/cenovnik`, `/panel/profil`, `/panel/troskovi`, `/panel/klijenti`, `/panel/ocene`, `/panel/paket` | Firma |
| `/admin`, `/admin/firme`, `/admin/upiti`, `/admin/ocene`, `/admin/pretplate`, `/admin/sifarnici` | Admin |
| `/api/auth/*`, `/api/upload`, `/api/cron/daily`, `/api/health` | Sistem |

## 9. Bezbednost i privatnost

- Lozinke heširane (Better Auth), sesije u httpOnly kolačićima, HTTPS.
- `permissions.ts`: `requireUser`, `requireCompanyMember(companyId)`, `requireAdmin`, `requireFeature(company, key)`. Svaka Server Action ih koristi.
- Upload: presigned PUT, dozvoljeni tipovi jpg/png/webp, max 8 MB, slike se smanjuju na klijentu pre slanja (max 1920 px). Slike upita i računi privatni (`private/…`), profil i vozila javni (`public/…`).
- Rate limit (u memoriji za v1, kasnije Redis): prijava, registracija, upit, reset lozinke.
- Saglasnost na upitu (`consentAt`), politika privatnosti, brisanje podataka na zahtev (admin akcija), anonimizacija posle 12 meseci.
- Uslovi korišćenja: platforma povezuje i nije prevoznik; pravila ocena; probni period i pretplata; šta se dešava posle isteka. Tekstove pregleda advokat pre lansiranja.

## 10. Seed podaci

- Gradovi: Beograd (44.8125, 20.4612, radius 15 km), Novi Sad (45.2671, 19.8335, radius 10 km).
- Usluge: Selidba stana, Prevoz nameštaja, Bela tehnika, Prevoz robe, Odnošenje na deponiju, Ostalo.
- Paketi: BASIC 500 evro-centi, PRO 1500 evro-centi, sa listom funkcija.
- Podešavanja: `maxRecipientsPerRequest = 3`, `trialDays = 30`, `graceDays = 7`, `eurRateFallback = 117.2`, `paymentAccount` (prazno, popunjava admin).
- Admin nalog iz `ADMIN_EMAIL` / `ADMIN_PASSWORD` varijabli.
- Samo za razvoj (`SEED_DEMO=1`): 6 demo firmi sa vozilima, cenovnicima i par upita.

## 11. Van v1 (faza 2+)

Aplikacija za vozača i praćenje vozila, eFaktura (SEF), Viber/SMS/push, berza praznih tura, berza poslova, dispečeri i flote, online plaćanje karticom, B2B nalozi, Android/iOS aplikacije. Kod pisati tako da se ovo kasnije lako doda, ali ništa od toga ne praviti sada.

## 12. Odluke (dopune posle v1 dokumenta)

- **2.12.2026. – Firma bez probnog perioda:** ako PIB ili telefon postoje u `TrialClaim`, nastaje `Subscription` sa `status = EXPIRED`, `trialEndsAt` = trenutak registracije. Firma vidi panel i `/panel/paket` dok ne plati.
- **2.12.2026. – Telefoni:** pri registraciji se uneti telefon upisuje i na `User.phone` (lični broj vlasnika) i na `Company.phone` (glavni poslovni broj); posle toga su nezavisni. Firma može imati i dodatne poslovne brojeve (`Company.extraPhones`).
- **2.12.2026. – Više firmi po korisniku:** jedan korisnik može biti vlasnik više firmi (npr. jedna u Kruševcu, druga u Novom Sadu), preko `CompanyMember`. Panel radi nad jednom „aktivnom" firmom, a korisnik sa više firmi bira firmu u meniju. Svaka provera prava ide po konkretnoj firmi (`requireCompanyMember(companyId)`).
- **2.12.2026. – Email pošiljalac:** privremeno `Kombiko <noreply@kombiko.rs>`; domen se verifikuje u Resend-u kad bude kupljen.
- **2.12.2026. – Brend:** logo „kombi + ruta + lokacijska oznaka"; glavna boja `#0B2D6B`, akcentna `#14B8A6`, pozadina `#E5E7EB`; font Inter. Boje su u `src/app/globals.css`, logo u `src/components/layout/logo.tsx` (privremeni SVG dok ne stigne originalni fajl od dizajnera).

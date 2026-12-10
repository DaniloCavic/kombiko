# Kombiko – plan rada po sprintovima

Oko 14 nedelja rada (10–15 sati nedeljno) do pilota u Beogradu i Novom Sadu (12 + 2 nedelje za prazne ture, odluka 2.12.2026.). Sprint je gotov kad sve stavke rade na staging-u i ispunjeni su uslovi „Gotovo kad". Posle svakog sprinta: kvačice ovde, rezime i spajanje `dev` → `main`.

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

> Završeno 3.12.2026.: proveren na staging-u (registracija, potvrda emaila, panel, admin, reset lozinke, demo firme).

**Gotovo kad:** na staging URL-u može da se registruje nalog, potvrdi email, uloguje i vidi prazan `/panel`; admin iz seed-a vidi prazan `/admin`.

## Sprint 1 – Firme (nedelje 2–3)

- [x] Registracija firme sa kreiranjem Company + CompanyMember + Subscription (TRIAL) + TrialClaim (F1)
- [x] Onboarding čarobnjak u 4 koraka (F2)
- [x] Upload slika (presigned, smanjivanje na klijentu) – `storage.ts`, `/api/upload`
- [x] Profil firme u panelu + javna stranica `/f/[slug]` (F3, K3), bez javnog telefona
- [x] „Šta prevozimo": sposobnosti firme (teško, zatvoren kombi, hladnjača, zapaljivo), predlog iz vozila (F3, SPEC 14)
- [x] Vozila sa dokumentima (F4)
- [x] Cenovnik sa „primerom obračuna" (F5) i `pricing.ts` sa testovima
- [x] Admin A1: odobravanje firmi (email firmi)

> Završeno 3.12.2026.: provereno na staging-u sa Railway bucket-om (firma dodata, onboarding sa slikama, admin odobrio, javni profil).

**Gotovo kad:** nova firma prođe onboarding za ~5 minuta, admin je odobri, a profil se vidi na `/f/[slug]` sa vozilima i cenovnikom.

## Sprint 2 – Javni deo (nedelje 4–5)

- [x] Početna (K1) i lista firmi po gradu i usluzi sa filterima i sortiranjem (K2), SEO metapodaci, sitemap
- [x] `geo.ts`: autocomplete adresa, geokodiranje, km preko OpenRouteService, keš
- [x] Formular upita u 6 koraka sa mapom i slikama (K4), Turnstile, limit 3 upita dnevno po telefonu
- [x] Detalji adresa: trotoar ili stan, stepenište kad nema lifta, prilaz kombijem; uputstvo šta slikati, kategorija i napomena uz sliku (K4, migracija iz SPEC 13)
- [x] Osobine tereta po stvari (`src/lib/cargo.ts` sa testovima), „Ostalo" uz obaveznu napomenu, automatske oznake, spisak zabranjenih stvari (SPEC 14)
- [x] Okvirna cena u formularu (K5)
- [x] Stranica „Upit je poslat" + email klijentu

> Kod je gotov (3.12.2026.), proveren lokalno automatskim prolazom (forma na telefonu, slike, limit telefona, lista firmi, SEO). Ostaje provera na staging-u sa pravim ORS i Turnstile ključevima.

**Gotovo kad:** sa telefona se upit pošalje za manje od 3 minuta, okvirna cena se vidi pre slanja (sa stepeništem i trotoar/stan), a upit je u bazi sa adresama, km, slikama i oznakama lomljivo/dragoceno.

## Sprint 3 – Upiti i ponude (nedelje 6–7)

- [x] `matching.ts` sa testovima (uključujući filter po osobinama tereta, SPEC 14); slanje upita izabranoj firmi ili do N firmi
- [x] Panel: lista upita sa brojačem, detalj, VIEWED, slanje ponude, odbijanje (F6)
- [x] `/upit/[token]`: status, firme sa telefonima (PHONE_REVEAL), ponude, prihvatanje, otkazivanje (K6)
- [x] Poređenje ponuda: ocena, broj poslova, sortiranje po ceni ili oceni (K6) – poslednje ocene i pouzdanost uz ponude dolaze sa ocenama u Sprintu 4
- [x] Svi emailovi toka upita + `NotificationLog`

**Gotovo kad:** ceo tok upit → 2 ponude → prihvatanje radi sa dva test naloga firmi, svi emailovi stižu, a firma ne može da vidi tuđi upit ni preko izmenjenog URL-a.

## Sprint 4 – Poslovi (nedelje 8–9)

Radi se u dva dela: **A** poslovi, kalendar, plan dana, PDF-ovi i klijenti; **B** ocene, oštećenja, pouzdanost i sporovi.

- [x] Posao iz prihvaćene ponude i ručno dodavanje posla (F7)
- [x] Kalendar po danu i nedelji, statusi, dodela vozila, završavanje sa naplatom
- [x] Plan dana za vozača (redosled, „Sledeće“, „Vodi me“, Krenuo/Završeno) i PDF plana dana
- [x] PDF potvrda o preuzimanju i predaji (tovarni list) sa potpisima
- [x] Klijenti (F8)
- [x] Ocene: email sa linkom, `/ocena/[token]`, preračun proseka, odgovor firme (K7, F12)
- [x] Prijava oštećenja uz ocenu (opis javno, slike privatno) i „firma nije došla" na `/upit/[token]` (K6, K7)
- [x] Otkazivanje posla sa razlogom; „klijent nije bio na adresi / otkazao u poslednji čas", email klijentu, blokada broja posle 2 slučaja (F7), prigovor klijenta i skidanje blokade (admin)
- [x] Pouzdanost firme na profilu, kartici i uz ponude (K9)
- [x] Sporovi: „Zatraži uklanjanje" sa dokazima, oznaka „Osporeno", admin odluka i emailovi (F12, A4)

**Gotovo kad:** firma može da vodi i poslove dobijene telefonom; posle završenog posla klijent ostavlja ocenu (i prijavu oštećenja) koja se vidi na profilu; firma odgovara ili osporava, a admin rešava spor.

## Sprint 5 – Evidencija, paketi, admin (nedelja 10)

Radi se u dva dela: **A** paketi i pretplata (stanje, traka, `/panel/paket`, predračun, `/admin/pretplate`, dnevni cron); **B** troškovi, podsetnici vozila, kontrolna tabla, ostatak admina i nalozi za vozače.

- [x] Troškovi (F9) i podsetnici dokumenata vozila (F10)
- [x] Kontrolna tabla (F11); Pro: statistika po vozilu i CSV
- [x] `plans.ts`: funkcije po paketu, `requireFeature`, `getSubscriptionState` sa testovima za sve prelaze
- [x] `/panel/paket`: status, cena po vozilima, izbor paketa i perioda, predračun PDF sa IPS QR kodom (F13)
- [x] Traka statusa pretplate u panelu; skrivanje EXPIRED firmi iz pretrage i matching-a
- [x] Dnevni cron `/api/cron/daily` (svi poslovi iz SPEC 7)
- [x] Admin A2, A3, A5–A7, uključujući potvrdu uplate i izdavanje računa (A4 je urađen u Sprintu 4) – A7 u 5A; A2 (pretraga, izmena, blokiranje, istaknuta), A3 (upiti i poslovi sa filterima), A5 (gradovi, usluge, podešavanja) i A6 (statistika) u 5B2
- [x] Nalozi za vozače: vlasnik poziva vozača, vozač vidi samo svoje poslove (plan dana i nedelje, adrese, kontakt klijenta, PDF), bez finansija firme (odluka 4.12.2026.)
- [x] Troškovi sa kategorijom „Plate“ (uz izbor člana firme), da vlasnik vidi plus ili minus firme; slika računa je privatna

- [x] 5B1: jedinstvene tablice, doplata za dodatne kombije, jedan uređaj po vozaču, jedan posao u toku po kombiju, klijent vidi vozača i tablice, pitanje o kombiju u oceni
- [x] 5B1+: status kombija na stranici Vozila i „Aktiviraj (doplata)“; „I ja vozim“ i prekidač Vlasnik ⇄ Vozač (vozački ekran na jednom uređaju); vozačevo „Za razduženje danas“ (gotovina / na račun)
- [x] Kontrolna tabla: „Gotovina kod vozača“ po vozaču (danas i ove nedelje) za razduženje

**Gotovo kad:** probni period ističe po planu (testirano pomeranjem datuma), firma izdaje predračun, admin potvrđuje uplatu, a paket se produžava.

## Sprint P – Pretraga kao Booking (pre 5B2)

Odluka 4.12.2026. (SPEC 12): početna je pretraga sa spiskom firmi; sedište je tačna adresa baze; krug rada od te adrese.

- [x] Adresa baze firme (autocomplete + tačka na mapi) u profilu i onboarding-u; krug 50/100/150/200/300 km ili cela Srbija (podrazumevano 150); na mapi zastavica sa nazivom firme na tačnoj lokaciji (tekst adrese se ne prikazuje); postojeće firme dobijaju podsetnik da dopune adresu
- [x] Matching, okvirna cena i lista računaju krug i udaljenost od adrese baze (ako je nema, centar grada)
- [x] Uklanjanje radnog vremena i „radi vikendom“ iz profila, liste i filtera
- [x] Početna = pretraga: mesto (grad ili adresa), šta se prevozi, datum (opciono, prenosi se u upit); odmah ispod spisak firmi čiji krug pokriva to mesto
- [x] Filteri: tip kombija (zatvoren, cerada, otvoren, hladnjača), rampa, nosivost, zapremina, dužina prostora, poseban teret (teško, zatvoren prostor, hlađeno, zapaljivo), radnici, ocena, udaljenost (filter „registrovana firma“ uklonjen 10.12.2026.); na telefonu u fioci „Filteri“
- [x] Sortiranje: najbliže prvo (kad je zadato mesto) ili preporučeno, i ocena (po ceni ne, 5.12.2026.)
- [x] Kartica: slika kombija, logo, naziv, mesto i udaljenost, ocena i broj ocena, završeni poslovi, „od X din“, najveći kombi, oznake
- [x] Prekidač Lista / Mapa (Leaflet; zastavica sa nazivom firme na lokaciji baze, kao na Booking-u)
- [x] „Dodaj u upit“: klijent štiklira više firmi i šalje im jedan upit (pored „jednoj firmi“ i „javno“)
- [x] SEO stranice `/prevoz/[grad]/[usluga]` koriste istu pretragu
- [x] Testovi (filteri, krug, udaljenost) i E2E: pretraga → filter → upit izabranim firmama

**Gotovo kad:** klijent na početnoj ukuca mesto, filtrira (npr. cerada + rampa + 1.500 kg), vidi firme sa udaljenošću na listi i mapi, štiklira tri i pošalje im upit, a firma iz Novog Sada sa krugom 150 km dobija upit iz Sombora.

## Sprint 6 – Prazne povratne ture (nedelje 11–12)

- [x] Model `ReturnTrip` i migracija (SPEC 13)
- [x] `/panel/ture`: objava, izmena, otkazivanje, ponovno otvaranje; fiksna cena ili popust u % (F14)
- [x] `return-trips.ts`: poklapanje upita i ture (odstupanje u km, prozor datuma) sa testovima
- [x] `/prazne-ture`: lista i pretraga po relaciji i datumu, SEO po relaciji (K8)
- [x] Ture na profilu firme; predlog ture u formi upita kad se ruta poklapa (K5)
- [x] Upit vezan za turu: ide samo toj firmi, ponuda unapred popunjena, BOOKED posle prihvatanja; cron za EXPIRED

**Gotovo kad:** firma objavi turu Novi Sad → Beograd za oko minut, klijent je nađe u pretrazi ili mu je forma ponudi, pošalje upit, dobije ponudu po ceni ture, prihvati je i tura postaje BOOKED.

## Sprint 7 – Priprema pilota (nedelje 13–14)

- [x] PWA: manifest, ikonice, service worker (offline stranica), „Instaliraj aplikaciju" na telefonu (Moj nalog, Profil vozača)
- [x] Push notifikacije na telefonu za firme (novi upit, prihvaćena ponuda) i vozače (dodeljen posao), uz email; rade kad su VAPID ključevi na Railway-u
- [x] Playwright testovi (`pnpm e2e`): registracija firme → prijava; upit → ponuda → posao → ocena sa prijavom oštećenja; prazna tura → upit → prihvatanje; istek pretplate preko crona; javne stranice i kontakt. (Spor oko ocene je pokriven ručnim E2E iz Sprinta 4B.)
- [x] Info stranice: kako radi, za prevoznike, cene (paketi), uslovi, privatnost, kontakt (forma šalje email adminu)
- [ ] Domen, Turnstile u produkciji, noćni `pg_dump` u bucket – **backup servis je gotov** (`backup/`, uputstvo u README); domen i Turnstile ključeve podešava vlasnik
- [x] Prolaz kroz pristupačnost i brzinu (Lighthouse na telefonu, lokalno 5.12.2026.: brzina 86–96, pristupačnost 100, dobre prakse 100, SEO 100; početna i forma upita ~86–89 brzina zbog samog React-a)
- [x] PDF ponude sa logom firme (Pro funkcija `pdf_offers`) – firma i klijent ga otvaraju iz ponude
- [ ] 5–10 pravih prevoznika testira, ispravke

**Gotovo kad:** produkcija radi na domenu, prvi pravi prevoznici su registrovani, a glavni tok prolazi automatske testove.

## Sprint 8 – Nalog klijenta i praćenje prevoza (6.12.2026.)

- [x] Koraci posla koje beleži vozač ili firma: Krenuo → Stigao na preuzimanje → Utovareno, na putu → Završeno (`Job.arrivedAt`, `Job.loadedAt`; međukoraci nisu obavezni)
- [x] Klijent na `/upit/[token]` vidi korake sa vremenom; email klijentu **samo kad vozač krene**
- [x] Ocena je moguća **30 dana** od završetka (stranica ocene, akcija na serveru, `/upit`, nalog, email)
- [x] Registracija bira „Tražim prevoz“ (nalog klijenta) ili „Imam kombi / firmu“
- [x] `/moj-nalog`: upiti i prevozi u toku sa statusima, istorija (firma, datum, ruta, cena), ocene sa odgovorima firmi, dugme „Oceni“ dok traje rok, prijave i prigovori, podaci, lozinka, brisanje naloga
- [x] Istorija se vezuje **samo po potvrđenom emailu**: vide se i upiti poslati pre registracije, ništa se ne gubi
- [x] Poziv „Napravite nalog“ na `/upit` i u emailu potvrde upita (email je popunjen); prijavljen klijent dobija popunjene podatke u formi upita
- [x] Nalog bez firme posle prijave ide na `/moj-nalog`; u zaglavlju piše „Moj nalog“
- [x] Testovi: unit (`job-progress`, `client-history`) i Playwright tok `e2e/client-account.spec.ts`

**Gotovo kad:** klijent bez naloga pošalje upit i oceni prevoz, napravi nalog sa istim emailom i u istoriji vidi taj prevoz i ocenu.

## Faza 2 (dogovoreno 6.12.2026., radimo kasnije)

- [ ] Više kombija na jednom poslu (velika selidba): jedna ponuda sa više kombija, posao sa više vozila i vozača
- [ ] Praćenje kombija na mapi uživo za klijenta

## Opcije za kasnije (odlučujemo posle pilota)

Ovo nije obavezno. Posle pilota gledamo šta firme i klijenti stvarno traže i tek onda odlučujemo da li pravimo.

- [ ] Dopune naloga klijenta za one koji često zakazuju (magacini, velike firme): sačuvane adrese, ponovljen upit jednim klikom, podaci za račun (PIB). Osnovni nalog sa istorijom je urađen u Sprintu 8; upit i dalje može bez naloga.
- [ ] „Javni upiti“ velikih firmi koje vide sve odgovarajuće firme; telefon i tačna adresa i dalje tek posle prihvatanja ponude.
- [ ] Ponavljajući poslovi (npr. svakog ponedeljka u 8:00) u rasporedu firme.
- [ ] Kartica kao način naplate, ako je firme traže.

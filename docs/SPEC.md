# Kombiko – specifikacija v1

Verzija: 2. decembar 2026. Izvor: dokument „Platforma za kombi prevoz – plan i specifikacija v1". Model podataka je u `prisma/schema.prisma`.

## 1. Cilj v1

Web aplikacija (radi i kao PWA na telefonu) koja spaja klijente i prevoznike sa kombijima. Pilot u Beogradu i Novom Sadu, 50–100 firmi, za oko 12 nedelja rada.

- **Klijent** za manje od 3 minuta, bez registracije, pošalje upit i dobije okvirnu cenu odmah, a ponude firmi emailom.
- **Firma** dobija upite i mini sajt, a posao vodi u kalendaru. Tu su i vozila, troškovi, podsetnici i statistika.
- Plaćanje prevoza ide direktno između klijenta i firme, ne preko platforme.
- Firme plaćaju pretplatu po kombiju posle besplatnog probnog perioda od 30 dana.
- Jezik: srpski, latinica. Valuta prikaza: RSD (i paketi, odluka 4.12.2026.).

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
- Kartica: logo, naziv, ocena i broj ocena, broj završenih poslova preko Kombika, „od X din" (= `minPrice`), najveća nosivost, oznaka „Preporučeno" (Pro).
- Filteri: sa radnicima, min. nosivost, min. ocena, radi vikendom. Sortiranje: preporučeno (Pro, pa ocena) i ocena; kad je zadato mesto, podrazumevano najbliže prvo. Bez sortiranja po ceni (odluka 5.12.2026.: cena zavisi od rute i stvari, „od X din“ je samo orijentir).
- SEO: naslov i opis po gradu i usluzi (npr. „Kombi prevoz Beograd"), `sitemap.xml`, `robots.txt`.

**K3. Profil firme `/f/[slug]`**: opis, usluge, oblast rada, radno vreme, vozila sa slikama, cenovnik, galerija, ocene sa odgovorima, **pouzdanost** (K9), objavljene prazne ture (F14), dugme „Zatraži ponudu od ove firme". **Telefon firme se NE prikazuje javno.** Prikaz profila beleži `ContactEvent(PROFILE_VIEW)`.

**K4. Upit `/zatrazi-ponudu` (`?firma=slug` za jednu firmu)**, u koracima, mobilni prvo:
1. Usluga, grad, datum, vreme ili „fleksibilno".
2. Adrese: preuzimanje i dostava, do 2 usputne. Autocomplete adresa + mapa. Za svaku adresu:
   - **gde se preuzima/ostavlja**: „ispred zgrade / na trotoaru" (`CURB`) ili „u stanu / kući" (`DOOR`);
   - sprat i lift; **ako nema lifta ili se ne ide liftom**: kakvo je stepenište (obično, usko, spiralno/strmo, spoljno);
   - **prilaz kombijem**: da, ograničen (uska ulica, pešačka zona, rampa, visina) ili ne; udaljenost parkinga u m.
3. Šta se prevozi: opis + brzi izbor stvari sa količinom (krevet, ormar, frižider, veš mašina, šporet, kauč, sto, stolice, kutije, ostalo). Uz svaku stavku dugme **„Posebno?"** otvara **osobine tereta** (odeljak 14, više izbora) i napomenu; neke stvari ih dobijaju same (frižider → „mora uspravno", klavir → „teško"). Uz **„Ostalo / posebno"** napomena je obavezna (npr. „baloni sa helijumom – osetljivi na toplotu i pritisak, ne gnječiti"). Pre slanja forma prikazuje šta se ne prevozi preko Kombika (14).
   - **Slike (do 10)**: forma navodi šta da se slika: prilaz i ulaz, stepenište, krupne stvari, lomljive i dragocene stvari. Uz svaku sliku izbor kategorije i napomena (npr. „ormar se ne rasklapa").
   - Napomena klijentu: „Kombiko ne osigurava stvari. Za dragocene stvari dogovorite uslove sa firmom pre prevoza."
   - Ako upit ima osobinu koju nijedna firma u gradu ne prihvata, forma to kaže pre slanja i predlaže da se upit ipak pošalje uz napomenu.
4. Dodatno: radnici (0–4), demontaža/montaža, pakovanje. Ovde se prikazuje okvirna cena (K5).
5. Kontakt: ime, telefon, email, napomena, obavezna saglasnost sa uslovima i privatnošću.
6. Kome ide: izabranoj firmi ili „Pošalji do 3 firme u mom gradu" (broj iz `Setting.maxRecipientsPerRequest`, podrazumevano 3).
- Zaštita: Turnstile; najviše 3 upita dnevno po broju telefona; rate limit po IP-u.
- Posle slanja: stranica „Upit je poslat" + email klijentu sa linkom `/upit/[token]`.

**K5. Okvirna cena**: raspon ±15% od izračunate cene (formula u odeljku 7). Sa `?firma=` računa se po cenovniku te firme, inače prosek aktivnih firmi u gradu. Tekst: „Okvirno – tačnu cenu daje firma." Ako ruta i datum upita odgovaraju nekoj objavljenoj praznoj turi (F14), forma to prikazuje: „Povoljnije: prazna tura Novi Sad → Beograd, 15.12., od 6.000 din" sa izborom da upit ide toj firmi.

**K6. Praćenje upita `/upit/[token]`**
- Status, detalji upita, lista firmi kojima je poslat **sa njihovim telefonima** (beleži `PHONE_REVEAL`), ponude (iznos, šta uključuje, važi do, napomena), dugme „Prihvati".
- **Poređenje ponuda**: uz svaku ponudu ocena i broj ocena, broj završenih poslova preko Kombika, dve poslednje ocene (skraćeno, sa odgovorom firme), pouzdanost (K9: prijavljena oštećenja i otkazivanja firme u poslednjih 12 meseci), oznaka „Prazna tura". Sortiranje: po ceni (podrazumevano) ili po oceni; link na ceo profil.
- Prihvatanje: ponuda → ACCEPTED, ostale → REJECTED, primaoci bez prihvaćene ponude → LOST, upit → ACCEPTED, nastaje `Job`, email izabranoj firmi i klijentu.
- Klijent može da otkaže upit (CANCELLED) dok nije prihvaćen.
- Posle prihvatanja klijent na istoj stranici može da prijavi **„Firma nije došla / otkazala u poslednji čas"** (posle dogovorenog vremena), sa opisom. Prijava ide firmi (javni odgovor) i u pouzdanost firme (K9).

**K7. Ocena `/ocena/[token]`**: link stiže emailom kad firma označi posao kao završen. 1–5 zvezdica, komentar, ime za prikaz. Samo jednom po poslu. Posle ocene preračunati `Company.ratingAvg` i `ratingCount`.
- Ocenu može da ostavi **samo klijent sa stvarnim poslom preko Kombika** (link sa tokenom), pa nema lažnih ocena konkurencije.
- Pitanje **„Da li je nešto oštećeno ili izgubljeno?"**: ako da, opis (javan) i do 5 slika (vide ih samo firma i admin, radi privatnosti doma). Ocena sa oštećenjem dobija oznaku „Prijavljeno oštećenje".
- Jedan javni odgovor firme (F12); klijent ne odgovara na odgovor.

**K8. Prazne ture `/prazne-ture`**: javna lista objavljenih povratnih tura (F14) sa pretragom: od (mesto), do (mesto), datum (±2 dana). Kartica: ruta, datum i vreme polaska, firma sa ocenom, vozilo (nosivost, zapremina), ceo kombi ili deo prostora, cena („6.000 din za turu" ili „−30% od cenovnika"). Dugme „Zatraži prevoz" otvara formu upita (K4) sa popunjenom rutom i datumom; upit ide samo toj firmi i vezan je za turu. Dalje sve ide kao običan upit (ponuda → prihvatanje → posao). SEO naslovi po relaciji (npr. „Povoljan kombi Novi Sad – Beograd").

**K9. Pouzdanost firme** (na profilu, kartici i uz ponude): završeni poslovi preko Kombika; prijavljena oštećenja u poslednjih 12 meseci (sa odgovorima firme); otkazivanja od strane firme; **otkazivanja od strane klijenta** (npr. „2 posla otkazao klijent", javno, bez imena klijenta). Osporeni slučajevi (F12) nose oznaku „Osporeno, čeka odluku", a odbijene prijave se ne broje.

## 4. Firma (panel `/panel`)

**F1. Registracija `/registracija`**: email, lozinka, ime, naziv firme, telefon, grad. PIB i MB se ne traže (odluka 10.12.2026.). Potvrda emaila. Pri registraciji nastaju `Company` (PENDING), `CompanyMember` (OWNER) i `Subscription` (TRIAL, plan PRO, `trialEndsAt` = +30 dana), osim ako telefon već postoji u `TrialClaim`: tada nema probnog perioda i firma odmah bira paket. Takva firma dobija `Subscription` sa statusom `EXPIRED` i `trialEndsAt` = trenutak registracije, pa do uplate vidi panel i `/panel/paket` (vidi 12).

**F2. Onboarding čarobnjak** (može da se nastavi kasnije, `onboardingStep`): 1) logo, opis, radno vreme; 2) usluge, oblast rada (krug od sedišta), vikend, šta prevozimo; 3) bar jedno vozilo; 4) cenovnik (može da se preskoči). Profil ide adminu na odobrenje kad ima vozilo (odluka 3.12.2026.).

**F3. Profil `/panel/profil`**: sva javna polja, **„Šta prevozimo"** (osobine tereta koje firma prihvata, odeljak 14; deo se popunjava sam iz vozila: hladnjača, cerada/zatvoren, rampa/lift), galerija (Osnovni do 10 slika, Pro do 30), dugme „Podeli profil" (Viber, WhatsApp, Facebook, kopiraj link).

**F4. Vozila `/panel/vozila`**: naziv, tablice (nisu javne), nosivost kg, zapremina m³, dimenzije cm, rampa/lift, hladnjača, cerada, slike, aktivno da/ne, dokumenti sa datumom isteka (registracija, tehnički, osiguranje, ostalo).

**F5. Cenovnik `/panel/cenovnik`**: polazna cena u gradu, din/km van grada, radnik po satu, minimalna cena, doplata po spratu bez lifta, demontaža/montaža, vikend/noć %. Pregled „primer obračuna" uživo.

**F6. Upiti `/panel/upiti`**: lista sa brojačem novih; detalj (adrese sa načinom preuzimanja/dostave, stepeništem i prilazom kombijem, mapa, slike sa kategorijama i napomenama, stvari sa oznakama lomljivo/dragoceno, okvirna cena po cenovniku firme; ako je upit sa prazne ture, cena ture); otvaranje = VIEWED. Akcije: „Pošalji ponudu" (iznos, šta je uključeno, važi do (najkasnije datum prevoza), napomena) ili „Odbij" uz razlog. Kad firma ima istekao paket, ne dobija nove upite.

**F7. Poslovi `/panel/poslovi`, `/panel/kalendar`, `/panel/poslovi/novi`**: posao nastaje iz prihvaćene ponude ili ručno (klijent iz liste ili novi, datum, vreme, adrese, opis, dogovorena cena, vozilo). Kalendar po danu i nedelji. Statusi: SCHEDULED → IN_PROGRESS → DONE, ili CANCELLED. Na DONE: naplaćeno, način plaćanja, `completedAt`; ako posao ima email klijenta → email sa linkom za ocenu.
- Otkazivanje posla uvek ima razlog: **„Klijent nije bio na adresi"**, **„Klijent otkazao u poslednji čas"** (manje od 24 h pre), „Firma otkazala" ili „Dogovoreno drugačije". Razlozi klijenta ulaze u pouzdanost (K9) javno, bez imena. Klijent dobija email: „Firma je označila da … Ako to nije tačno, odgovorite" → admin (A4).
- Isti broj telefona sa 2 potvrđena „nije bio na adresi" u 12 meseci ne može da šalje nove upite (`Setting.clientNoShowLimit`, admin može da skine blokadu).

**F8. Klijenti `/panel/klijenti`**: automatski iz poslova (spajanje po telefonu), broj poslova, ukupno naplaćeno, napomena.

**F9. Troškovi `/panel/troskovi`**: datum, vozilo, kategorija, iznos, napomena, slika računa. Lista sa filterom po mesecu i vozilu, zbir.

**F10. Podsetnici**: email 30, 7 i 1 dan pre isteka dokumenta vozila; isti spisak na kontrolnoj tabli.

**F11. Kontrolna tabla `/panel`**: za tekući mesec prihod (DONE poslovi), troškovi, razlika, broj poslova, % prihvaćenih ponuda, prosečna ocena, broj prikaza profila i telefona; najbliži poslovi; podsetnici; traka statusa pretplate. **Pro:** statistika po vozilu i izvoz poslova i troškova u CSV.

**F12. Ocene i prijave `/panel/ocene`**: ocene, prijave oštećenja i prijave „firma nije došla".
- Jedan **javni odgovor** po oceni ili prijavi (može uz slike koje vide samo klijent i admin, npr. slika stvari pre utovara).
- **„Zatraži uklanjanje"** adminu: razlog (lažna ili tuđa ocena, uvredljiv sadržaj, lični podaci, netačna prijava oštećenja, drugo), obrazloženje i dokazi (slike). Dok admin ne odluči, ocena ostaje vidljiva sa oznakom „Osporeno". Ishod (uklonjeno / ostaje) ide emailom firmi i klijentu.

**F14. Prazne ture `/panel/ture`**: firma objavljuje povratnu (praznu) turu.
- Polja: od (mesto, geokodirano) i do (mesto), datum i vreme polaska (od–do), vozilo, slobodno: ceo kombi ili deo prostora (m³), dozvoljeno odstupanje od rute (km, podrazumevano 20), cena: **fiksna cena ture** (din) **ili popust u %** na cenovnik firme, napomena.
- Statusi: OPEN → BOOKED (klijent prihvatio ponudu za upit sa ture) ili EXPIRED (cron: datum prošao) ili CANCELLED. V1: jedna rezervacija po turi; firma može ponovo da otvori turu ako ima mesta.
- Upiti sa ture stižu samo toj firmi, označeni „Prazna tura"; ponuda je unapred popunjena (fiksna cena ili cena po cenovniku umanjena za popust).
- Ture su dostupne u oba paketa; Pro ture su prve u listi.

**F13. Paket `/panel/paket`**: trenutni status (probni, aktivan, istek), broj aktivnih vozila, cena, izbor paketa i perioda (1, 3, 6, 12 meseci), izdavanje predračuna, istorija predračuna i računa (PDF).

## 5. Admin (`/admin`)

- **A1. Firme na čekanju**: odobri ili odbij uz razlog (email firmi).
- **A2. Sve firme**: pretraga, izmena, blokiranje, `isFeatured`.
- **A3. Upiti i poslovi**: pregled svih sa filterima (status, grad, datum).
- **A4. Ocene i sporovi**: zahtevi firmi za uklanjanje (F12) i prigovori klijenata na „nije bio na adresi" (F7), sa obe strane i dokazima; odluka „ukloni / ostavi" uz obrazloženje, emailovi obema stranama; ručno sakrij ili vrati ocenu; skidanje blokade broja telefona.
- **A5. Šifarnici i podešavanja**: gradovi, usluge, `maxRecipientsPerRequest`, podaci za uplatu (primalac, adresa, račun, PIB, MB).
- **A6. Statistika**: firme (ukupno, aktivne u 30 dana, po statusu pretplate), upiti po danu, % upita sa ponudom, prosečno vreme do prve ponude, prihvaćeni poslovi.
- **A7. Pretplate `/admin/pretplate`**: lista po statusu, predračuni na čekanju, „Potvrdi uplatu" (predračun → PAID, izdaje se račun, produžava `currentPeriodEnd`), ručno produženje ili poklon dana.

## 6. Paketi i probni period

| Funkcija (ključ u `plans.ts`) | Osnovni 600 din/kombi mesečno | Pro 1.600 din/kombi mesečno |
| --- | --- | --- |
| Profil, upiti, ponude, poslovi, kalendar, klijenti, vozila, troškovi, podsetnici, osnovna tabla | Da | Da |
| `priority_matching`: prednost pri slanju upita | Ne | Da |
| `featured_badge`: „Preporučeno" i više mesto u listi | Ne | Da |
| `advanced_stats`: statistika po vozilu + CSV izvoz | Ne | Da |
| `pdf_offers`: PDF ponuda sa logom | Ne | Da |
| `gallery_30`: galerija do 30 slika (inače 10) | Ne | Da |

Pravila:
- Mesečna cena = broj aktivnih vozila (najmanje 1) × cena paketa. Predračun: cena × meseci, u dinarima (bez kursa).
- TRIAL: 30 dana od registracije, sve Pro funkcije, jednom po broju telefona (`TrialClaim`).
- Podsetnici emailom 7, 3 i 1 dan pre `trialEndsAt` ili `currentPeriodEnd`, plus traka u panelu.
- Istek bez uplate → GRACE 7 dana (sve radi, crvena traka) → EXPIRED: profil skriven iz pretrage, nema novih upita; prijava, pregled podataka, završavanje zakazanih poslova i plaćanje rade. Podaci se čuvaju 12 meseci.
- Uplata na osnovu predračuna: admin potvrđuje (A7) → status ACTIVE, `currentPeriodEnd` = max(danas, stari kraj) + meseci, izdaje se račun.
- Novo vozilo usred perioda naplaćuje se od sledećeg perioda.
- Predračun (PDF): podaci platforme, podaci firme, stavka „Kombiko {paket} – {n} vozila × {m} meseci", iznos u dinarima, račun za uplatu, poziv na broj, **IPS QR kod** (NBS IPS standard, tekst `K:PR|V:01|C:1|R:...|N:...|I:RSD...|SF:221|S:...|RO:...`; proveri tačan format u NBS specifikaciji pre implementacije).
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
- `spratoviBezLifta` = zbir spratova svih adresa bez lifta **na kojima je preuzimanje/dostava „u stanu" (`DOOR`)**; adrese „ispred zgrade" se ne broje. Usko stepenište broji se ×1,25, spiralno/strmo ×1,5 (predlog, podešava se u `Setting`).
- Prazna tura: fiksna cena ture zamenjuje izračunatu cenu; popust u % množi izračunatu cenu sa (1 − popust/100).
- Lomljivo, dragoceno i ograničen prilaz kombijem ne menjaju okvirnu cenu; firma ih uračunava u ponudu.
- Km: geokodiranje adresa (Nominatim/Photon, poštuj limit 1 zahtev/s, keširaj), ruta preko OpenRouteService (driving-car). „U gradu" = sve adrese unutar `City.radiusKm` od centra; inače `kmVanGrada` = deo rute izvan kruga (v1 aproksimacija: ukupno km − 2 × radiusKm, najmanje 0).
- Ako ruta nije dostupna: vazdušna linija × 1,3 i oznaka „procena".

**Poklapanje sa praznom turom** (`src/lib/return-trips.ts`, čista funkcija + testovi): tura odgovara upitu ako je preuzimanje unutar `odstupanje` km od polazišta ture, dostava unutar `odstupanje` km od odredišta, a datum upita u prozoru polaska ture (ili je upit „fleksibilan" ±2 dana).

**Izbor firmi za upit** (`src/lib/matching.ts`): firme ACTIVE, sa pretplatom TRIAL/ACTIVE/GRACE, koje rade u gradu upita, nude uslugu, **prihvataju sve osobine tereta iz upita koje traže posebnu sposobnost** (odeljak 14, kolona „Firma mora") i imaju aktivno vozilo nosivosti ≥ procena (v1: bez filtera nosivosti ako klijent nije naveo). Redosled: Pro i TRIAL prvo, pa ocena, pa prosečno vreme odgovora; rotacija: firma koja je u poslednja 24 h dobila ≥ 5 upita ide na kraj. Uzmi prvih N (`maxRecipientsPerRequest`).

**Statusi**

| Entitet | Prelaz | Okidač | Obaveštenja |
| --- | --- | --- | --- |
| Upit | → NEW | klijent pošalje | email klijentu (link), email firmama |
| Upit | NEW → OFFERS | prva ponuda | email klijentu za svaku ponudu |
| Upit | → ACCEPTED | klijent prihvati | izabranoj firmi „posao je vaš", klijentu potvrda sa telefonom firme (ostale firme ne dobijaju email, samo status u panelu) |
| Upit | → EXPIRED | cron: datum prošao bez prihvatanja | – |
| Upit | → CANCELLED | klijent otkaže | email firmama |
| Ponuda | → EXPIRED | cron: `validUntil` prošao | – |
| Posao | → SCHEDULED | prihvatanje ili ručno | podsetnik firmi dan ranije (cron) |
| Posao | → DONE | firma | email klijentu sa linkom za ocenu |
| Posao | → CANCELLED | firma, sa razlogom | email klijentu ako postoji; razlog klijenta → pouzdanost (K9) |
| Prazna tura | → OPEN / BOOKED / EXPIRED | firma / prihvatanje / cron | email firmi za svaki upit sa ture |
| Ocena / prijava | → osporena → uklonjena ili ostaje | firma / admin | email firmi i klijentu |

**Emailovi (React Email, srpski)**: potvrda emaila, reset lozinke, upit poslat (klijent), novi upit (firma), nova ponuda (klijent), ponuda prihvaćena/odbijena (firma), upit otkazan (firma), posao sutra (firma), ocenite posao (klijent), firma odobrena/odbijena, dokument vozila ističe, pretplata ističe (7/3/1), pretplata istekla, predračun izdat, uplata potvrđena. Svako slanje upisati u `NotificationLog` i ne slati isti šablon za isti entitet dvaput.

**Dnevni cron `/api/cron/daily`** (zaštićen `CRON_SECRET`): podsetnici za dokumente vozila; istekli upiti i ponude; prelazi pretplata TRIAL/ACTIVE → GRACE → EXPIRED; podsetnici o isteku; „posao sutra"; čišćenje: upiti bez posla stariji od 12 meseci se anonimizuju.

## 8. Rute

| Ruta | Ko |
| --- | --- |
| `/`, `/prevoz/[grad]`, `/prevoz/[grad]/[usluga]`, `/f/[slug]`, `/zatrazi-ponudu`, `/prazne-ture` | Svi |
| `/upit/[token]`, `/ocena/[token]` | Klijent (link) |
| `/kako-radi`, `/za-prevoznike`, `/cene` (paketi), `/uslovi`, `/privatnost`, `/kontakt` | Svi |
| `/prijava`, `/registracija`, `/zaboravljena-lozinka`, `/nova-lozinka` | Firme |
| `/panel`, `/panel/onboarding`, `/panel/upiti`, `/panel/upiti/[id]`, `/panel/poslovi`, `/panel/poslovi/novi`, `/panel/poslovi/[id]`, `/panel/kalendar`, `/panel/vozila`, `/panel/cenovnik`, `/panel/profil`, `/panel/troskovi`, `/panel/klijenti`, `/panel/ocene`, `/panel/ture`, `/panel/paket` | Firma |
| `/admin`, `/admin/firme`, `/admin/upiti`, `/admin/ocene` (i sporovi), `/admin/pretplate`, `/admin/sifarnici` | Admin |
| `/api/auth/*`, `/api/upload`, `/api/cron/daily`, `/api/health` | Sistem |

## 9. Bezbednost i privatnost

- Lozinke heširane (Better Auth), sesije u httpOnly kolačićima, HTTPS.
- `permissions.ts`: `requireUser`, `requireCompanyMember(companyId)`, `requireAdmin`, `requireFeature(company, key)`. Svaka Server Action ih koristi.
- Upload: preko servera (`/api/upload`, odluka 3.12.2026.), dozvoljeni tipovi jpg/png/webp (provera po sadržaju fajla), max 8 MB, slike se smanjuju na klijentu pre slanja (max 1920 px). Slike upita i računi privatni (`private/…`), profil i vozila javni (`public/…`).
- Rate limit (u memoriji za v1, kasnije Redis): prijava, registracija, upit, reset lozinke.
- Saglasnost na upitu (`consentAt`), politika privatnosti, brisanje podataka na zahtev (admin akcija), anonimizacija posle 12 meseci.
- Uslovi korišćenja: platforma povezuje i nije prevoznik; pravila ocena; probni period i pretplata; šta se dešava posle isteka. Tekstove pregleda advokat pre lansiranja.

## 10. Seed podaci

- Gradovi: Beograd (44.8125, 20.4612, radius 15 km), Novi Sad (45.2671, 19.8335, radius 10 km).
- Usluge: Selidba stana, Prevoz nameštaja, Bela tehnika, Prevoz robe, Odnošenje na deponiju, Ostalo.
- Paketi: BASIC 600 din, PRO 1.600 din po kombiju mesečno (`Plan.pricePerVehicleRsd`), sa listom funkcija.
- Podešavanja: `maxRecipientsPerRequest = 3`, `trialDays = 30`, `graceDays = 7`, `paymentAccount` (probni podaci; prave upisuje admin pred početak rada).
- Admin nalog iz `ADMIN_EMAIL` / `ADMIN_PASSWORD` varijabli.
- Samo za razvoj (`SEED_DEMO=1`): 6 demo firmi sa vozilima, cenovnicima i par upita.

## 11. Van v1 (faza 2+)

Aplikacija za vozača i praćenje vozila, eFaktura (SEF), Viber/SMS/push, berza poslova, više rezervacija na jednoj praznoj turi (deljenje prostora), dispečeri i flote, online plaćanje karticom, B2B nalozi, Android/iOS aplikacije. Kod pisati tako da se ovo kasnije lako doda, ali ništa od toga ne praviti sada.

## 12. Odluke (dopune posle v1 dokumenta)

- **6.12.2026. – Načelo: aplikacija je posrednik, ne procenjuje posao.** Kombiko povezuje klijenta i firmu i olakšava dogovor i izvršenje posla. Aplikacija **ne računa** koliko kombija, tura ili vremena treba, niti koliko su stvari velike; to procenjuje i u ponudi navodi firma. Za firmu aplikacija donosi više poslova i vodi posao: papiri (PDF), mape i rute, kalendar, vozači, troškovi, statistika, slike i dokumenti na jednom mestu. Za klijenta: lako nalaženje prevoza, poređenje ponuda, sve informacije o firmi i poslu, a sa nalogom i istorija svih poslova i praćenje trenutnog. Nove funkcije se proveravaju prema ovom načelu.
- **10.12.2026. – Bez PIB-a i oznake „Registrovana firma“:** firma ne mora biti registrovana, pa aplikacija ne pita za PIB i matični broj (registracija, „Dodaj firmu“, profil) i nigde ih ne prikazuje (kartica, profil, ponude, PDF-ovi, admin). Nema oznake ni filtera „Registrovana firma“. Probni period se daje jednom po broju telefona. Kolone `pib`, `mb` i `isVerified` ostaju u bazi (stari podaci), ali se ne koriste. PIB i MB Kombika na predračunu (podaci za uplatu) ostaju.
- **6.12.2026. – Nalog klijenta i praćenje prevoza (Sprint 8):**
  - Upit i dalje može bez naloga. Nalog klijenta je korisnik bez firme (`UserRole.USER`, bez `CompanyMember`); registracija na `/registracija?tip=klijent`.
  - Istorija na `/moj-nalog` = svi `Request` gde je `customerEmail` jednak emailu naloga, **samo kad je email potvrđen**. Zato se vide i upiti, poslovi i ocene od pre registracije.
  - Koraci posla: Zakazano → Vozač je krenuo → Vozač je na adresi preuzimanja → Utovareno, na putu ka dostavi → Završeno. Beleži ih vozač ili firma; međukoraci nisu obavezni. Aplikacija ništa ne procenjuje, samo prikazuje šta je označeno i kada.
  - Email klijentu ide **samo kad vozač krene** (ostali koraci se vide na stranici upita i u nalogu).
  - Ocena je moguća **30 dana od završetka** posla (`completedAt`, a ako ga nema, datum posla). Posle toga link za ocenu prikazuje „Rok za ocenu je istekao“.
  - Brisanje naloga klijenta briše samo nalog; upiti i poslovi ostaju kod firmi. Nalog povezan sa firmom se briše preko podrške.
  - Za kasnije (faza 2): više kombija na jednom poslu i praćenje kombija na mapi uživo.
- **2.12.2026. – Firma bez probnog perioda:** ako telefon postoji u `TrialClaim`, nastaje `Subscription` sa `status = EXPIRED`, `trialEndsAt` = trenutak registracije. Firma vidi panel i `/panel/paket` dok ne plati.
- **2.12.2026. – Telefoni:** pri registraciji se uneti telefon upisuje i na `User.phone` (lični broj vlasnika) i na `Company.phone` (glavni poslovni broj); posle toga su nezavisni. Firma može imati i dodatne poslovne brojeve (`Company.extraPhones`).
- **2.12.2026. – Više firmi po korisniku:** jedan korisnik može biti vlasnik više firmi (npr. jedna u Kruševcu, druga u Novom Sadu), preko `CompanyMember`. Panel radi nad jednom „aktivnom" firmom, a korisnik sa više firmi bira firmu u meniju naloga (gore desno), gde je i „Dodaj još jednu firmu" (5.12.2026.: bez posebnog reda sa nazivom firme u panelu). Svaka provera prava ide po konkretnoj firmi (`requireCompanyMember(companyId)`).
- **2.12.2026. – Email pošiljalac:** privremeno `Kombiko <noreply@kombiko.rs>`; domen se verifikuje u Resend-u kad bude kupljen.
- **2.12.2026. – Brend:** logo „kombi + ruta + lokacijska oznaka"; glavna boja `#0B2D6B`, akcentna `#14B8A6`, pozadina `#E5E7EB`; font Inter. Boje su u `src/app/globals.css`, logo u `src/components/layout/logo.tsx` (privremeni SVG dok ne stigne originalni fajl od dizajnera).
- **2.12.2026. – Prazne povratne ture u v1** (F14, K8): poseban sprint pre pilota (plan +2 nedelje). Firma bira fiksnu cenu ture ili popust u %.
- **2.12.2026. – Detalji upita** (K4): način preuzimanja/dostave (trotoar ili stan), stepenište kad nema lifta, prilaz kombijem, oznake lomljivo i dragoceno, uputstvo šta slikati i napomene uz slike.
- **2.12.2026. – Oštećenja i ispale**: klijent prijavljuje oštećenje uz ocenu i „firma nije došla"; firma označava „klijent nije bio na adresi / otkazao u poslednji čas". Sve se vidi javno u pouzdanosti firme (K9), **bez imena klijenta**. Slike oštećenja vide samo firma i admin.
- **2.12.2026. – Odgovori i sporovi**: na ocenu ide samo jedan javni odgovor firme (klijent ne odgovara dalje). Firma može tražiti od admina uklanjanje uz dokaze; dok spor traje, ocena nosi oznaku „Osporeno".

- **4.12.2026. – Glavna zamisao i „Pretraga kao Booking“ (sprint P, pre 5B2):**
  - Kombiko je za klijenta katalog svih kombi firmi (kao Booking): bira mesto, filtrira, upoređuje i šalje upit jednoj firmi, izabranim firmama ili javno (svim firmama čiji krug pokriva upit), pa dobija više ponuda. Za firmu je alat za vođenje posla. Firma se vidi samo sa aktivnom pretplatom i bar jednim aktivnim, plaćenim kombijem sa tablicama.
  - **Sedište = tačna adresa baze** (gde stoje kombiji), sa tačkom na mapi. Tekst adrese se javno ne prikazuje (vidi se mesto, npr. „Zemun, Beograd“), ali na mapi pretrage i profilu firme stoji zastavica sa nazivom firme na tačnoj lokaciji baze (odluka 4.12.2026., kao na Booking-u). Grad firme se određuje iz adrese (najbliži grad iz šifarnika) i služi za SEO stranice.
  - **Krug rada** se računa od adrese baze. Izbor: 50, 100, 150, 200, 300 km ili cela Srbija; podrazumevano **150 km** (firma iz Novog Sada pokriva celu Vojvodinu). Firma iz kruga dobija upit; da li će voziti dalje, dogovara se sa klijentom.
  - Nema filtera „slobodni tog dana“: jedan kombi može da odradi više poslova dnevno, sa više vozača, i van radnog vremena.
  - Radno vreme i „radi vikendom“ se uklanjaju iz profila, liste i filtera (firme rade i duže i van radnog vremena; svaka sama odlučuje da li prihvata upit).
- **5.12.2026. – Troškovi i kontrolna tabla (5B2):**
  - Kategorije troškova: gorivo, plate, servis i delovi, gume, registracija, osiguranje, putarina, parking, ostalo. Kod „Plate“ se bira član firme (`Expense.memberId`), kod ostalih opciono kombi.
  - Slika računa je privatna (`private/companies/{id}/receipts/…`), otvara se samo članovima firme preko `/api/racun/…`; admin je ne vidi.
  - Kontrolna tabla: ovaj mesec (naplaćeno, troškovi, plus/minus, završeni poslovi, % prihvaćenih ponuda, pregledi profila i prikazi telefona), „Gotovina kod vozača“ (danas i ove nedelje), najbliži poslovi. Pro (`advanced_stats`): po kombiju i CSV izvoz poslova i troškova (Excel, `;`).
- **5.12.2026. – Prazne ture (Sprint 6):** polazak je prozor od–do (najviše 7 dana); pretraga i poklapanje dozvoljavaju ±2 dana (`FLEXIBLE_DAYS`). Odstupanje od rute 10/20/30/50 km (podrazumevano 20). Upit sa ture ide samo toj firmi; okvirna cena klijentu je tačna cena ture, a ponuda je popunjena tom cenom (bez zaokruživanja). Ture Pro firmi su prve u listi. Istekle ture zatvara dnevni cron.
- **5.12.2026. – Priprema pilota (Sprint 7):**
  - Info stranice: `/kako-radi`, `/za-prevoznike`, `/cene` (paketi iz baze), `/uslovi`, `/privatnost`, `/kontakt` (forma: ime, email, telefon opciono, tema, poruka; Turnstile i najviše 5 poruka na sat po IP; ide na `ADMIN_EMAIL`).
  - PDF ponude sa logom firme (Pro `pdf_offers`): `/api/pdf/ponuda/[id]` – član firme ili klijent sa tokenom upita (`?t=`).
  - PWA: `start_url` je `/panel`; service worker ne čuva podatke panela (samo offline stranicu i ikonice).
  - Push (`PushSubscription`): vlasnik i dispečer dobijaju „Novi upit“ i „Ponuda prihvaćena“, vozač „Novi posao za vas“. Bez VAPID ključeva push je isključen, email radi kao i pre.
  - Noćni backup: poseban Railway cron servis (`backup/`), `pg_dump` → `private/backups/` u bucket-u, čuva se 30 dana.

## 13. Dopune modela podataka (za migracije u sprintovima 2–6)

Ne menja se sada ručno: svaka dopuna ide kroz `prisma migrate dev` u sprintu u kom se funkcija pravi.

| Model | Dopuna | Sprint |
| --- | --- | --- |
| `RequestAddress` | `handover` (`CURB` / `DOOR`), `stairsType` (`STANDARD` / `NARROW` / `SPIRAL` / `OUTSIDE`, null ako ima lifta), `vanAccess` (`YES` / `LIMITED` / `NO`), `accessNote` | 2 |
| `Request` | `items` JSON po stavci: `key`, `qty`, `attributes` (ključevi iz odeljka 14), `note` (obavezna uz `other`); `valuablesNote`; `returnTripId` (veza sa praznom turom) | 2, 6 |
| `Company` | `cargoCapabilities` (lista ključeva iz odeljka 14 koje firma prihvata) | 1 |
| `Company` | `serviceRadiusKm` (null = cela Srbija), `otherServices`; ukida se `CompanyArea` | 2 |
| `Vehicle` | `bodyType` (`VAN` / `TARP` / `OPEN`) umesto `hasTarp` | 2 |
| `RequestPhoto` | `category` (`ACCESS` / `STAIRS` / `LARGE_ITEM` / `FRAGILE` / `OTHER`), `note` | 2 |
| `Review` | `damageReported`, `damageDescription`, `damagePhotoKeys`, `replyPhotoKeys`; status spora | 4 |
| `Incident` (novi) | `jobId` ili `requestId`, `companyId`, `kind` (`CLIENT_NO_SHOW` / `CLIENT_LATE_CANCEL` / `COMPANY_NO_SHOW` / `COMPANY_LATE_CANCEL`), opis, odgovor druge strane, `status` (`OPEN` / `CONFIRMED` / `DISMISSED`), `customerPhone` (interno, za blokadu) | 4 |
| `Dispute` (novi) | `reviewId` ili `incidentId`, ko traži, razlog, obrazloženje, dokazi (ključevi slika), `status` (`OPEN` / `REMOVED` / `KEPT`), odluka admina i datum | 4 |
| `Job` | `cancelReason` (`CLIENT_NO_SHOW` / `CLIENT_LATE_CANCEL` / `COMPANY` / `MUTUAL`) | 4 |
| `ReturnTrip` (novi) | `companyId`, `vehicleId`, od/do (naziv, lat, lng), `departFrom`, `departTo`, `freeSpace` (`FULL` / `PARTIAL`), `freeVolumeM3`, `maxDetourKm`, `priceType` (`FIXED` / `DISCOUNT`), `fixedPrice`, `discountPct`, `note`, `status` (`OPEN` / `BOOKED` / `EXPIRED` / `CANCELLED`) | 6 |
| `Setting` | `clientNoShowLimit = 2`, `stairsFactorNarrow = 1.25`, `stairsFactorSpiral = 1.5` | 2, 4 |
- **2.12.2026. – Osobine tereta** (odeljak 14): proširena lista umesto samo lomljivo/dragoceno; „Ostalo / posebno" uz obaveznu napomenu; firme označavaju šta prihvataju, a upit ide samo firmama koje mogu da ga prevezu; spisak zabranjenih stvari. Pravnu stranu (ADR, odgovornost) proverava advokat pre lansiranja.

## 14. Osobine tereta

Ključevi su u kodu (`src/lib/cargo.ts`, Sprint 2), tekstovi za korisnika na srpskom. Klijent može da izabere više osobina po stvari.

| Ključ | Oznaka | Primeri | Firma mora | Sama se uključi za |
| --- | --- | --- | --- | --- |
| `fragile` | Lomljivo | staklo, ogledala, keramika, TV | – | TV, ogledalo |
| `valuable` | Dragoceno | umetnine, antikviteti, kolekcije | – | – |
| `heavy` | Teško (preko 100 kg) | klavir, sef, kada od livenog gvožđa | `heavy` (oprema i radnici) | klavir, sef |
| `bulky` | Glomazno / ne rasklapa se | kauč, ormar u komadu | – | – |
| `upright` | Mora uspravno | frižider, zamrzivač, veš mašina | – | frižider, veš mašina, zamrzivač |
| `liquid` | Tečnost / može da iscuri | boje, ulja, akvarijum | – | akvarijum |
| `moisture` | Osetljivo na vlagu i kišu | elektronika, dušeci, papiri | `covered` (zatvoren kombi ili cerada) | – |
| `temperature` | Osetljivo na toplotu ili hladnoću | sveće, baloni sa helijumom, lekovi, vosak | `covered` | – |
| `perishable` | Kvarljivo / mora hlađeno | hrana, cveće | `refrigerated` (hladnjača) | – |
| `plants` | Biljke | saksije, drveće u kaci | – | – |
| `flammable` | Zapaljivo / gasne boce | boje i razređivači, gorivo, plinske boce | `flammable` (ADR ili dogovor) | plinska boca |
| `other` | Ostalo / posebno | sve što nije gore | – | – |

- Uz `other` napomena je obavezna; uz `valuable` i `flammable` forma traži kratak opis.
- Firma u profilu bira sposobnosti: `heavy`, `covered`, `refrigerated`, `flammable`. `covered` i `refrigerated` se predlažu iz vozila (cerada/zatvoren, hladnjača); `heavy` i `flammable` firma potvrđuje sama.
- **Ne prevozi se preko Kombika** (forma to prikazuje pre slanja, isto u uslovima korišćenja): eksplozivi i pirotehnika, oružje i municija, otrovne, korozivne i radioaktivne materije, droge i druge nelegalne stvari, žive životinje. Tačan spisak i usklađenost sa propisima o prevozu opasnog tereta (ADR) proverava advokat pre lansiranja.
- **3.12.2026. – Gradovi:** firma može biti iz bilo kog grada Srbije (seed: 31 grad, admin dodaje nove). Upiti se u v1 primaju samo u pilot gradovima (`City.isPilot`: Beograd, Novi Sad); firma bira i ostale gradove u kojima radi.
- **3.12.2026. – Upload preko servera:** umesto presigned PUT direktno u bucket, slike idu kroz `/api/upload` (server proverava prava, veličinu i stvarni tip fajla). Tako nema podešavanja CORS-a na bucket-u; slike su već smanjene na telefonu pa je saobraćaj mali. Javne slike se služe preko `/api/files/…`.
- **3.12.2026. – Odbijena firma** ostaje PENDING sa `rejectReason`; posle ispravke šalje profil ponovo („Pošalji ponovo na proveru“).
- **3.12.2026. – Forma upita:** šalje se samo za pilot gradove; slanje firmama je u Sprintu 3, a do tada se upit sačuva sa statusom NEW i klijent dobija email i stranicu `/upit/[token]` sa statusom „Primljen“. Slike upita idu u `private/requests/drafts/<nacrt>/…` (anonimni upload, limit po IP-u); nedovršeni nacrti se brišu dnevnim čistačem (Sprint 5).
- **3.12.2026. – Bez ključeva:** bez `ORS_API_KEY` kilometraža je procena (vazdušna linija × 1,3, oznaka „procena“); bez Turnstile ključeva koriste se Cloudflare test ključevi. Na produkciji oba ključa moraju biti postavljena.
- **3.12.2026. – Oblast rada (sedište + krug):** umesto izbora gradova firma bira sedište i koliko daleko ide (`Company.serviceRadiusKm`: 30, 50, 100, 200 km ili prazno = cela Srbija). Upit stiže firmi ako je preuzimanje ili dostava u tom krugu (vazdušnom linijom od centra grada sedišta); firma sama odlučuje da li šalje ponudu. Lista `/prevoz/[grad]` prikazuje firme čiji krug pokriva taj grad. `CompanyArea` se ukida.
- **3.12.2026. – Upiti iz cele Srbije:** forma prima bilo koji grad i adrese u Srbiji. Pilot (Beograd, Novi Sad) ostaje fokus marketinga i SEO-a (`City.isPilot`).
- **3.12.2026. – Usluge:** „Bela tehnika“ se uklanja sa liste (`isActive = false`). Nova firma ima sve usluge unapred uključene (može da isključi), plus slobodan unos „Ostale usluge“ (`Company.otherServices`). Klijent i dalje bira uslugu u upitu.
- **3.12.2026. – Cenovnik je opcion:** firma može da preskoči cenovnik („Cenu dajem po upitu“); profil tada piše „Cena po dogovoru“. Okvirna cena za klijenta ostaje (prosek firmi koje pokrivaju grad, ili podrazumevani cenovnik). Za odobrenje profila dovoljno je vozilo.
- **3.12.2026. – Tip vozila:** `Vehicle.bodyType` = furgon (zatvoren lim), kamionet sa ceradom ili otvoreni kamionet; posebno hidraulična rampa i hladnjača. Dimenzije tovarnog prostora se unose u metrima (čuvaju se u cm). „Zatvoren kombi ili cerada“ (`covered`) se predlaže za furgon i ceradu.
- **3.12.2026. – Vreme:** svuda 24-časovni prikaz (izbor iz liste 00:00–23:30), nezavisno od jezika telefona ili računara.
- **3.12.2026. – Izbor firmi (Sprint 3):** firma sa sedištem do 30 km od prve adrese ide ispred udaljenih firmi (pa tek onda Pro/probni period, ocena, brzina odgovora, rotacija). Tako upit iz Novog Sada prvo dobijaju novosadske firme, a beogradska firma sa krugom „cela Srbija“ samo ako ima mesta. Brzina odgovora se meri od Sprinta 5; do tada su sve firme jednake po tom kriterijumu.
- **3.12.2026. – Telefoni na `/upit/[token]`:** klijent vidi telefone svih firmi kojima je upit poslat (osim onih koje su odbile), i pre ponude; prikaz se beleži jednom po upitu i firmi (`ContactEvent` PHONE_REVEAL sa `requestId`). Firma vidi ime, telefon i tačne adrese klijenta samo za upite koji su joj poslati.
- **3.12.2026. – Ponuda:** jedna ponuda po firmi po upitu, ne menja se posle slanja; važi od danas do datuma prevoza; predlog iznosa je po cenovniku firme (ili proseku, ako ga nema). Razlog odbijanja vidi samo Kombiko. Prihvatanjem nastaje posao (SCHEDULED) i klijent kod firme (po telefonu); ostale ponude postaju REJECTED, a firme bez prihvaćene ponude LOST.
- **3.12.2026. – Plan dana i PDF-ovi (Sprint 4A):** kalendar ima prikaz dana (plan vozača: poslovi po vremenu, oznaka „Sledeće“, dugme „Vodi me“ otvara Google Maps navigaciju, Krenuo → Završeno sa naplatom) i nedelje, sa filterom po vozilu. Firma za svaki posao preuzima **potvrdu o preuzimanju i predaji** (PDF: adrese, stvari sa osobinama, usluge, cena, stanje pri predaji, potpisi klijenta, primaoca i vozača), a za svaki dan **plan dana** (PDF sa kvadratićima za čekiranje). Za PDF se koristi `@react-pdf/renderer` sa fontom Inter iz `src/assets/fonts` (standardni PDF fontovi nemaju č, ć, đ). Optimizacija redosleda ture (najbolja ruta) je posle pilota.
- **3.12.2026. – Otkazivanje posla:** „Klijent otkazao u poslednji čas“ može samo manje od 24 h pre termina. Broj klijenta sa 2 (`clientNoShowLimit`) otkazivanja iz razloga klijenta ne može da šalje upite; skidanje blokade i prigovor klijenta su deo sporova (A4, Sprint 4B). Link za ocenu se pravi pri završavanju posla, a email sa njim stiže od dela B.
- **3.12.2026. – Ocene (Sprint 4B):** link za ocenu (`/ocena/[token]`) klijent dobija samo za posao dogovoren preko Kombika (posao iz upita), ne za ručno dodate poslove – tako firma ne može da pravi lažne ocene. Jedna ocena po poslu. Opis oštećenja je javan uz ocenu; slike oštećenja vide samo firma i admin (`/api/evidence/…`). Firma ima jedan javni odgovor po oceni ili prijavi.
- **3.12.2026. – Pouzdanost (K9):** poslednjih 12 meseci, samo poslovi preko Kombika: broj završenih poslova, prijavljena oštećenja, „firma nije došla ili otkazala posao“ i otkazivanja klijenata. „Firma otkazala posao“ (razlog „Firma“ pri otkazivanju) se računa samo za posao iz upita. Uklonjene prijave i sakrivene ocene se ne broje; osporene se broje uz oznaku „Osporeno, čeka odluku“. Prikazuje se na profilu, na kartici u listi („bez prijava“ / „N prijava“) i uz ponude (sa dve poslednje ocene).
- **3.12.2026. – „Firma nije došla“:** klijent prijavljuje na `/upit/[token]` tek kad prođe dogovoreni termin (bez vremena: podne tog dana), jednom po poslu.
- **3.12.2026. – Sporovi (A4):** firma traži uklanjanje ocene ili prijave sa razlogom, obrazloženjem i do 5 slika; klijent šalje prigovor na „klijent nije bio / otkazao u poslednji čas“ preko linka iz emaila (`/prigovor/[token]`). Dokaze iz sporova vidi samo admin. Admin u `/admin/ocene` odlučuje „ukloni“ (ocena se sakriva, prijava se briše i ne računa) ili „ostavi“, uz obrazloženje koje emailom dobijaju firma i klijent. Admin može i ručno da sakrije ili vrati ocenu i da skine blokadu broja (posle toga se računaju samo novi slučajevi).
- **4.12.2026. – Upit ide svim lokalnim firmama:** upit dobijaju **sve** firme sa sedištem do 30 km od prve adrese koje nude uslugu i mogu da prevezu teret (bez ograničenja broja), da svaka lokalna firma ima priliku da pošalje ponudu. `maxRecipientsPerRequest` (3) sada važi samo za dopunu udaljenim firmama: ako lokalnih ima manje od 3, dodaju se udaljene firme čiji krug rada pokriva upit (po prednosti, oceni i rotaciji), dok ukupno ne bude 3. Ovo menja redosled iz SPEC 7.
- **4.12.2026. – Cene paketa u dinarima:** Osnovni 600 din, Pro 1.600 din po aktivnom kombiju mesečno. Predračun i račun su u dinarima, bez kursa NBS. Poziv na broj je po modelu 97 iz broja predračuna (`PR-2026-0001` → kontrolni broj + `20260001`), a IPS QR kod nosi isti iznos i poziv na broj. Podaci za uplatu (primalac, račun, PIB, MB) upisuju se tek kad Kombiko ima firmu; do tada se koriste probni podaci.
- **4.12.2026. – Nalozi za vozače (pre pilota):** vlasnik pravi nalog za vozača. Vozač vidi samo svoje poslove (danas, nedelja, naredni), adrese i navigaciju, kontakt klijenta, šta se prevozi i PDF tovarni list, i ima Krenuo/Završeno. Ne vidi ponude, cene paketa, troškove, prihode ni papire firme. Vlasnik vidi sve: upite i ponude, poslove, vozila i podsetnike, troškove i plate (kao kategoriju troškova), pa i koliko je firma u plusu.
- **4.12.2026. – Zaštita „jedan plaćen kombi za sve poslove“ (5B1):**
  - Tablice su obavezne i jedinstvene u celoj aplikaciji (ključ bez razmaka i crtica, velikim slovima). Bez bar jednog aktivnog kombija sa tablicama firma ne dobija upite i ne šalje ponude.
  - U plaćenom periodu aktivno može biti najviše onoliko kombija koliko je plaćeno (`billedVehicleCount`). Kombi preko toga se čuva kao neaktivan; vlasnik izdaje predračun za doplatu: kombiji × cena × dana do kraja perioda / 30. Posle uplate raste broj plaćenih mesta, a sledeći redovan predračun obuhvata sve aktivne kombije. Ako je aktivno više kombija nego što je plaćeno, firma ne može da šalje ponude. U probnom periodu nema ograničenja.
  - Vozač ima pun nalog (ime, email, telefon); vlasnik zadaje početnu lozinku, vozač je menja u profilu ili preko emaila. Nalog vozača može biti prijavljen samo na jednom uređaju: druga prijava se odbija uz poruku, a prvi uređaj dobija obaveštenje. Prijava ističe posle 12 h bez korišćenja; vlasnik ima „Odjavi sa svih uređaja“, a promena lozinke preko emaila takođe odjavljuje sve uređaje.
  - Posao ima kombi i vozača. „Krenuo“ traži dodeljen aktivan kombi; na jednom kombiju i kod jednog vozača može biti samo jedan posao u toku. Preklapanje termina u planu je upozorenje, ne zabrana.
  - Klijent na `/upit/[token]` vidi kombi sa tablicama i ime i telefon vozača; u oceni odgovara „Da li je došao kombi …?“. Admin kod firme vidi koliko puta je odgovor bio „ne“.
  - Vozač vidi iznos koji treba da naplati za svoj posao, ali ne vidi ponude, pakete, troškove ni prihode firme.
- **4.12.2026. – Vlasnik koji vozi, status kombija i razduženje (5B1+):**
  - Vlasnik na stranici Vozači uključuje „I ja vozim“: pojavljuje se u spisku vozača pri dodeli posla i u zaglavlju panela dobija prekidač „Vozač“ (vozački ekran sa istog naloga, bez nove prijave); sa vozačkog ekrana se vraća dugmetom „Vlasnik“.
  - Pravilo „jedan uređaj“ za nalog vlasnika ne važi (panel može sa računara i telefona), ali **vozački ekran može biti otvoren samo na jednom uređaju**. Drugi uređaj dobija poruku, a prvi obaveštenje o pokušaju. Vlasnik može da prebaci vozački ekran na novi uređaj; tada se na starom zatvara. Ekran se oslobađa povratkom u panel ili posle 12 h bez korišćenja.
  - Stranica Vozila prikazuje status svakog kombija: „Aktivan – plaćen do …“, „Aktivan – probni period“, „Aktivan, ali nije plaćen“, „Neaktivan – čeka doplatu“ (dugme „Aktiviraj (doplata X din)“ izdaje predračun za jedan kombi do kraja perioda) i „Isključen“ (dugme „Uključi“ kad ima slobodnog plaćenog mesta). Svi kombiji se plaćaju istog dana.
  - Naplata: gotovina, uplata na račun (klijent plaća direktno firmi ili vozaču; Kombiko u tome ne učestvuje) i drugo. Kartica se ne dodaje dok je firme ne traže. Vozač na svom ekranu vidi „Za razduženje danas“: koliko je gotovine kod njega, a koliko je uplaćeno na račun.

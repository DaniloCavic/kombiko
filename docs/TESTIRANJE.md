# Kombiko – spisak za ručno testiranje (Sprintovi P, 5B, 6 i 7)

Sve se testira na **staging-u**: https://web-staging-b9e1f9be.up.railway.app

Uz svaku stavku piše šta treba da vidiš. Ako nešto ne izgleda tako, zapiši broj stavke i šta se desilo (najbolje sa slikom ekrana).

---

## 0. Pre početka

**Nalozi** (lozinka za sve demo naloge: `demo12345`):

| Nalog | Uloga | Firma | Paket |
| --- | --- | --- | --- |
| `vlasnik1@demo.kombiko.rs` | vlasnik | Brza selidba BG (Beograd) | Pro |
| `vlasnik2@demo.kombiko.rs` | vlasnik | Kombi Zemun (Beograd) | Osnovni |
| `vlasnik4@demo.kombiko.rs` | vlasnik | NS Kombi prevoz (Novi Sad) | Pro |
| `vlasnik5@demo.kombiko.rs` | vlasnik | Liman selidbe (Novi Sad) | Osnovni |
| `vozac1@demo.kombiko.rs` | vozač | Brza selidba BG | – |
| `vozac2@demo.kombiko.rs` | vozač | Kombi Zemun | – |
| tvoj `ADMIN_EMAIL` | admin | – | – |

**Saveti:**

- Klijenta glumi u **privatnom (incognito) prozoru**, a firmu u običnom. Tako možeš istovremeno biti klijent i firma.
- Na staging-u svi emailovi stižu na tvoju adresu (`EMAIL_REDIRECT_TO`). Pravi primalac piše u naslovu. Svi poslati emailovi se vide i u **Admin → Emailovi**.
- Deo stvari probaj i **sa telefona** (panel se koristi u kombiju). Kod tih stavki piše 📱.

**Prvo uradi ručne korake na Railway-u iz odeljka 12** (bar VAPID ključeve), jer od njih zavise push obaveštenja (odeljak 10).

---

## 1. Početna i pretraga firmi (Sprint P)

1. Otvori početnu. Gore je pretraga: **mesto**, **šta se prevozi**, **datum** (opciono). Ispod je spisak firmi.
2. U „Mesto“ ukucaj `Novi Sad` i izaberi predlog. Spisak pokazuje firme čiji krug rada pokriva Novi Sad, sa **udaljenošću** (npr. „12 km“).
3. Ukucaj tačnu adresu (npr. `Bulevar oslobođenja 50, Novi Sad`). Udaljenosti se menjaju prema toj adresi.
4. 📱 Na telefonu otvori **Filteri** (fioka odozdo). Probaj:
   - tip kombija (zatvoren, cerada, otvoren, hladnjača);
   - rampa;
   - nosivost;
   - poseban teret.

   Spisak se sužava. „Poništi“ vraća sve.
5. **Redosled**: sa upisanim mestom firme idu od najbliže ka najdaljoj; „Najbolja ocena“ menja redosled. Sortiranja po ceni nema.
6. **Kartica firme** ima:
   - sliku kombija ili logo;
   - naziv, mesto i udaljenost;
   - ocenu i broj ocena;
   - završene poslove;
   - „od X din“ (ako firma ima cenovnik);
   - najveći kombi;
   - oznake (npr. Pro / Preporučeno).
7. Prekidač **Lista / Mapa**:
   - Na mapi su zastavice sa **nazivom firme** na tačnoj lokaciji baze.
   - Klik na zastavicu otvara kratke podatke o firmi.
   - Tekst adrese baze se nigde ne vidi.
8. **„Dodaj u upit“**:
   - štikliraj 2–3 firme; dole se pojavljuje traka „Pošalji upit izabranim (3)“;
   - klikni je, pošalji upit (odeljak 2);
   - proveri da je upit stigao **samo tim firmama**: uloguj se kao te firme → Upiti.
9. Otvori profil firme (`/f/…`). Proveri:
   - galeriju;
   - kombije;
   - ocene i pouzdanost;
   - **otvorene prazne ture** te firme;
   - **da telefona firme nema** (klijent ga vidi tek na stranici svog upita).
10. SEO stranica, npr. `/prevoz/beograd/selidba-stana`: ista pretraga, već podešena na Beograd i tu uslugu.

## 2. Upit klijenta i ponude

11. 📱 **Zatraži ponudu** (bez naloga):
    - prođi sve korake (usluga, grad, datum i vreme, adrese sa predlozima, stvari, detalji, kontakt);
    - na kraju vidiš **okvirnu cenu**;
    - posle slanja stiže email sa linkom do stranice upita.
12. Stranica upita (`/upit/…`):
    - status „Čeka ponude“;
    - spisak firmi kojima je poslat, **sa telefonima**.
13. Kao firma (vlasnik5): **Upiti** → otvori upit → pošalji ponudu. Klijent dobija email „Stigla je ponuda“.
14. Kao klijent na `/upit/…`:
    - vidiš ponudu, ocenu firme i pouzdanost;
    - sortiraj „Najniža cena / Najbolja ocena“;
    - klikni **Prihvati ponudu** i potvrdi.

    Firma dobija email „Ponuda prihvaćena“, a posao je u njenom kalendaru.
15. **PDF ponude (Pro)**:
    - pošalji upit firmi vlasnik1 ili vlasnik4 (Pro) i ona da ponudu;
    - na `/upit/…` kod te ponude je link **„Preuzmi ponudu (PDF)“**;
    - PDF ima logo firme (ako ga ima u profilu), cenu, adrese, stvari i rok važenja;
    - u panelu firme, kod „Vaša ponuda“, je link **„PDF ponude (sa Vašim logom)“**.

    Proveri i firmu **Osnovni** (vlasnik5):
    - klijent nema link za PDF;
    - u panelu piše „PDF ponude sa logom je deo Pro paketa“.

    📌 Ako logo u PDF-u ne izađe, dodaj logo u Profil firme i probaj ponovo.
16. Otkazivanje upita od strane klijenta (dugme na `/upit/…`): firme vide „Klijent je otkazao upit“.

## 3. Panel firme – svakodnevni rad

17. **Profil firme**:
    - adresa baze (predlog + tačka na mapi);
    - krug rada (50–300 km ili cela Srbija).

    Ako firma nema adresu, kontrolna tabla prikazuje žuto upozorenje „Upišite adresu baze firme“.
18. **Kombiji**:
    - dodaj kombi (tablice su obavezne i jedinstvene);
    - probaj iste tablice u drugoj firmi → greška;
    - status kombija: „Aktivan – plaćen do …“ / „probni period“ / „čeka doplatu“.
19. **Vozači**:
    - dodaj vozača;
    - uključi **„I ja vozim“** za vlasnika; u zaglavlju se pojavljuje prekidač Vlasnik ⇄ Vozač.
20. **Poslovi i kalendar**:
    - ručno dodaj posao (klijent zvao telefonom) sa kombijem i vozačem;
    - prikaz dana i nedelje;
    - PDF tovarni list i dnevni plan.
21. **Krenuo → Završeno** (unesi naplaćeno, gotovina ili račun). Klijent dobija email sa linkom za ocenu.
22. **Ocene**:
    - klijent oceni posao (probaj i „nešto je oštećeno“);
    - firma odgovori javno ili zatraži uklanjanje;
    - admin rešava spor (odeljak 9).

## 4. Ekran vozača

23. 📱 Uloguj se kao `vozac1@demo.kombiko.rs` na telefonu. Vozač:
    - vidi **samo svoje** poslove (danas, nedelja), adrese, „Vodi me“, kontakt klijenta, iznos za naplatu i PDF;
    - **ne vidi** ponude, troškove, paket ni prihode.
24. Prijavi istog vozača na **drugom uređaju**: druga prijava se odbija uz poruku (jedan uređaj po vozaču).
25. Vozač: Krenuo → Završeno. Dole se ažurira „Za razduženje danas“ (gotovina / na račun).
26. **Profil vozača** ima karticu „Aplikacija na telefonu“ (odeljak 10).

## 5. Troškovi i kontrolna tabla (5B2)

27. **Troškovi**:
    - dodaj trošak „Gorivo“ uz kombi i **sliku računa** (slikaj telefonom);
    - lista ima link „Račun“ koji otvara sliku.
28. Dodaj trošak **„Plate“** i izaberi člana firme (vozača).
29. **Izmeni** i **obriši** trošak.
30. Promeni mesec strelicama i filtriraj po kombiju. Kartice **Naplaćeno / Troškovi / Plus-Minus** i zbir po kategorijama se slažu sa listom.
31. **Privatnost računa:**
    - kopiraj link slike računa (desni klik → Kopiraj adresu);
    - uloguj se kao **druga firma** (npr. vlasnik2) i otvori taj link;
    - mora da piše da stranica ne postoji (404).
32. Vozač **nema** stranicu Troškovi.
33. **Kontrolna tabla** (`/panel`):
    - „Ovaj mesec“: naplaćeno, troškovi, plus/minus, završeni poslovi, % prihvaćenih ponuda, pregledi profila, prikazi telefona;
    - **„Gotovina kod vozača“**: koliko je koji vozač naplatio u gotovini danas i ove nedelje;
    - **„Najbliži poslovi“**.
34. Pro (vlasnik1, vlasnik4):
    - odeljak **„Po kombiju“** (prihod, troškovi i poslovi po vozilu);
    - linkovi **CSV poslovi / CSV troškovi**: fajl se otvara u Excel-u sa ispravnim č/ć/š i kolonama.

    Osnovni (vlasnik2): umesto toga piše da je to Pro funkcija.
35. **Dokumenti vozila**: kod kombija unesi istek registracije za 5 dana. Posle sledećeg crona (odeljak 11) stiže podsetnik.

## 6. Prazne povratne ture (Sprint 6)

36. Kao vlasnik4 (NS Kombi prevoz) otvori **Prazne ture** → **Nova tura**:
    - Odakle `Novi Sad` → Dokle `Beograd`;
    - polazak od–do (najviše 7 dana);
    - ceo kombi ili deo prostora;
    - kombi;
    - odstupanje od rute (npr. 20 km);
    - **fiksna cena** (npr. 6.500) → Objavi.

    Tura je u listi sa statusom „Otvorena“.
37. Napravi još jednu turu sa **popustom %** (npr. −30% od cenovnika).
38. Izmeni turu (samo dok je otvorena), pa je **Otkaži**, pa **Otvori ponovo**.
39. Javno, u incognito prozoru:
    - **Prazne ture** u meniju → pretraga Od `Novi Sad`, Do `Beograd`, datum;
    - tura je u rezultatima, sa cenom, datumom, kombijem i firmom;
    - ture Pro firmi su prve.
40. SEO stranica relacije: `/prazne-ture/novi-sad/beograd`. Naslov je „Prazne ture Novi Sad – Beograd“, a ture su prikazane.
41. Na profilu firme (`/f/ns-kombi-prevoz` ili sličan) vidi se njena otvorena tura.
42. **Predlog u formi**:
    - kao klijent pošalji **običan** upit Novi Sad → Beograd za datum ture;
    - na poslednjem koraku piše **„Postoji prazna tura“**;
    - izaberi **„Samo ovoj turi“** → pošalji;
    - stranica upita piše „Cena prazne ture: 6.500 din“.
43. Probaj i „Ne, pošalji običan upit“: upit ide uobičajenim firmama.
44. Upit sa ture vidi **samo NS Kombi prevoz**:
    - oznaka „Prazna tura“;
    - ponuda je **već popunjena tačnom cenom ture** (6.500, ne zaokruženo);
    - naslov emaila: „Upit sa prazne ture …“.
45. Klijent prihvata ponudu. Tura u panelu dobija status **„Rezervisana“**.
46. Dugme „Pošalji upit za ovu turu“ na kartici ture otvara formu upita vezanu za tu turu.
47. Tura kojoj je prošao datum → posle crona postaje „Istekla“.

## 7. Paket i pretplata

- **Obaveštenje u zaglavlju**: kad paket uskoro ističe ili je istekao, pored imena gore desno je ikonica (narandžasta ili crvena sa tačkom). Klik otvara objašnjenje: koliko dana je ostalo i da firma postaje neaktivna na sajtu ako se ne uplati, uz dugme „Produži paket“.
- **Više firmi**: meni naloga (ime gore desno) → „Dodaj još jednu firmu“; sa dve firme isti meni nudi prelazak između njih.

48. **Paket**:
    - status (probni / aktivan / grace / istekao);
    - cena po kombiju;
    - izbor paketa i perioda → **predračun PDF** sa QR kodom za plaćanje.
49. Admin → **Pretplate**: „Potvrdi uplatu“. Paket se produžava, firma dobija račun.
50. Firma sa isteklim paketom se **ne vidi** u pretrazi i ne dobija upite (proveri na početnoj da je nema u spisku).

## 8. Info stranice i kontakt (Sprint 7)

51. Otvori iz podnožja sajta. Proveri tekst (pravopis, da li se slaže sa tim kako želiš da radiš):
    - **Kako radi**;
    - **Za prevoznike**;
    - **Cene** (paketi i cene iz baze – 600 / 1.600 din po kombiju);
    - **Uslovi korišćenja**;
    - **Politika privatnosti**.
52. 📱 **Kontakt**:
    - pošalji praznu formu → greške ispod polja;
    - popuni ime, email, poruku → „Hvala! Poruka je poslata“;
    - poruka stiže na `ADMIN_EMAIL` (vidi i Admin → Emailovi).
53. Pošalji 6 poruka zaredom: šesta se odbija („Poslali ste previše poruka“).

## 9. Admin

54. **Admin početna**:
    - pločice (firme, upiti, poslovi);
    - firme po statusu pretplate;
    - grafikon **„Upiti po danu“**.
55. **Firme**:
    - kartica „Sve“, pretraga po nazivu / emailu / telefonu / PIB-u;
    - otvori firmu i **izmeni** naziv, telefon, email, PIB;
    - **Blokiraj** firmu → nestaje iz pretrage; Odblokiraj → vraća se;
    - **Istaknuta** firma dobija oznaku i ide napred u listi.
56. **Upiti**:
    - kartice Upiti / Poslovi;
    - filteri po statusu, gradu i datumu.
57. **Šifarnici**:
    - podešavanja (broj firmi po upitu, podaci za uplatu);
    - dodaj ili izmeni grad;
    - dodaj ili izmeni uslugu.

    Posle provere vrati broj firmi po upitu na staru vrednost.
58. **Ocene**: sporovi (firma traži uklanjanje ocene, prigovor klijenta), odluka „ukloni / ostavi“.
59. **Emailovi**: spisak svih poslatih emailova.

## 10. Telefon: aplikacija (PWA) i obaveštenja (Sprint 7)

**Android (Chrome):**

60. 📱 Otvori staging na telefonu i uloguj se kao vlasnik.
61. **Moj nalog** (meni gore desno) → kartica **„Aplikacija na telefonu“** → **Instaliraj aplikaciju**.
    - Na početnom ekranu je ikonica Kombiko (plavi kombi).
    - Otvara se bez trake pregledača, direktno u panelu.
    - Ako dugmeta nema: meni Chrome-a (⋮) → „Instaliraj aplikaciju“.
62. **Uključi obaveštenja** → dozvoli. Dugme postaje „Isključi obaveštenja na ovom uređaju“.
63. Na kontrolnoj tabli, dok obaveštenja nisu uključena, stoji kartica „Ne propustite nijedan upit“. „Ne sada“ je sklanja.
64. Zaključaj telefon. Sa računara (incognito) pošalji upit **toj firmi**. Na telefonu stiže obaveštenje **„Novi upit“**. Dodir otvara taj upit.
65. Pošalji ponudu i prihvati je kao klijent: stiže **„Ponuda prihvaćena!“**.
66. Dodeli posao vozaču (vozac1, koji je uključio obaveštenja u svom profilu): vozaču stiže **„Novi posao za vas“**.
67. **Isključi obaveštenja**: posle toga ništa ne stiže.
68. **Offline**: uključi režim rada u avionu i otvori neku stranicu u aplikaciji. Prikazuje se „Nema interneta“ sa dugmetom „Pokušaj ponovo“.

**iPhone (Safari, iOS 16.4+):**

69. 📱 Kartica „Aplikacija na telefonu“ pokazuje uputstvo: Deli → **Dodaj na početni ekran**. Uradi to.
70. Otvori Kombiko **sa ikonice** → Moj nalog → Uključi obaveštenja. Na iPhone-u obaveštenja rade **samo** iz instalirane aplikacije.

## 11. Dnevni cron

71. Railway → servis cron:
    - u **Logs** posle 7:00 piše rezultat (podsetnici, istekli upiti, **istekle ture**, pretplate);
    - ili ga ručno pokreni (**Run now**).
72. Posle crona:
    - upiti čiji je datum prošao bez prihvatanja → „Istekao“;
    - ture kojima je prošao datum → „Istekla“;
    - podsetnici za dokumente vozila i istek paketa stižu emailom.

## 12. Ručni koraci na Railway-u (uradi pre testiranja)

73. **Push obaveštenja (VAPID)**:
    - na svom računaru, u folderu projekta: `pnpm install`, pa `pnpm push:keys`;
    - Railway → **web → Variables** (staging; za produkciju posebno, sa novim ključevima):
      - `VAPID_PUBLIC_KEY` = Public Key;
      - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` = isti Public Key;
      - `VAPID_PRIVATE_KEY` = Private Key (tajna – ne šalji nikome, ni meni);
      - `VAPID_SUBJECT` = `mailto:` + tvoj email;
    - zatim **Redeploy**.

    Dok ovo ne uradiš, u Moj nalog piše „Obaveštenja na telefonu uskoro stižu“.

74. **Noćni backup** (na produkciji, a može i na staging-u za probu): README → „Noćni backup baze“.
    - Novi servis iz istog repoa, Root Directory `/backup`, Config file `/backup/railway.json`, varijable `DATABASE_URL` i S3.
    - Pokreni **Run now**; u Logs mora da piše `[backup] gotovo`.
    - U bucket-u se pojavljuje `private/backups/kombiko-….sql.gz`.

    Uključi i ugrađene **Backups** u servisu Postgres.

75. **Domen** (kad ga kupiš):
    - Railway → web (production) → Settings → Networking → Custom Domain → upiši DNS zapise kod registrara;
    - promeni `APP_URL` i `BETTER_AUTH_URL` na `https://kombiko.rs`;
    - Resend: verifikuj domen i vrati `EMAIL_FROM="Kombiko <noreply@kombiko.rs>"`.

76. **Turnstile na produkciji**:
    - Cloudflare → Turnstile → Add widget (hostname = produkcijski domen);
    - na produkciji postavi `NEXT_PUBLIC_TURNSTILE_SITE_KEY` i `TURNSTILE_SECRET_KEY`, pa Redeploy;
    - proveri da forma upita i kontakt rade.

77. **Produkcija**: `EMAIL_REDIRECT_TO` i `ALLOW_DEMO_IN_PRODUCTION` **ne postavljati**.

78. **Postojeće firme** treba da upišu adresu baze (Profil firme). Do tada ih prikazujemo u centru grada.

## 13. Automatski testovi na tvom računaru (opciono)

```
pnpm install
pnpm exec playwright install chromium
pnpm db:migrate
pnpm db:seed
pnpm e2e
```

Treba da piše `14 passed`. U `.env` mora biti `SEED_DEMO=1`, `CRON_SECRET` (bilo šta osim `promeni-me`) i `ADMIN_EMAIL`.

## 14. Nalog klijenta i praćenje prevoza (Sprint 8)

79. **Upit bez naloga**: pošalji upit sa svojim emailom. Na stranici upita i u emailu potvrde stoji „Napravite nalog“ (link popunjava email).
80. **Koraci prevoza**: firma prihvati, dodeli kombi i na poslu (panel ili ekran vozača) klikne redom Krenuo → Stigao na preuzimanje → Utovareno, na putu → Završeno.
    - posle „Krenuo“ klijentu stiže email „Vozač je krenuo“ (samo tada);
    - na stranici upita klijent vidi korake sa vremenom (osveži stranicu).
81. **Ocena** preko linka iz emaila, bez naloga.
82. **Nalog sa istim emailom**: „Napravite nalog“ → potvrdi email → prijava vodi na **Moj nalog**. U Istoriji je ranije poslat upit, firma, cena i Vaša ocena (sa odgovorom firme, ako ga ima).
83. **Oceni iz naloga**: završi još jedan posao, ne ocenjuj ga iz emaila; u nalogu stoji dugme „Oceni“ i rok (30 dana).
84. **Rok od 30 dana**: posle 30 dana od završetka link za ocenu kaže „Rok za ocenu je istekao“ (lokalno se proverava izmenom `completedAt` u bazi).
85. **Forma upita** za prijavljenog klijenta ima popunjeno ime, telefon i email.
86. **Registracija**: na `/registracija` su dva izbora, „Tražim prevoz“ i „Imam kombi / firmu“. Klijent može kasnije da doda firmu (Moj nalog → Dodaj firmu).
87. **Brisanje naloga** (Moj nalog, dole): upiši OBRIŠI. Nalog nestaje; link `/upit/...` iz emaila i dalje radi.

---

Kad sve prođe na staging-u, javi „da“ i spajam `dev` u `main` (produkcija).

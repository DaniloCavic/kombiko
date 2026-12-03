import { ClipboardList, MessageSquareText, Star, Truck } from "lucide-react";
import Link from "next/link";

import { CompanyCard } from "@/components/public/company-card";
import { Button } from "@/components/ui/button";
import { sortCards } from "@/lib/listing";
import { getActiveCities, getServices } from "@/server/queries/catalog";
import { latestReviews, listingCards } from "@/server/queries/listing";

// Početna čita firme i ocene iz baze (nije dostupna tokom build-a).
export const dynamic = "force-dynamic";

const steps = [
  {
    icon: ClipboardList,
    title: "Opišite prevoz",
    text: "Adrese, datum i šta se prevozi. Bez registracije, za manje od 3 minuta.",
  },
  {
    icon: MessageSquareText,
    title: "Dobijte ponude",
    text: "Odmah vidite okvirnu cenu, a ponude firmi stižu vam na email.",
  },
  {
    icon: Truck,
    title: "Izaberite firmu",
    text: "Uporedite cene i ocene, prihvatite ponudu i dogovorite detalje.",
  },
];

export default async function HomePage() {
  const [cities, services, cards, reviews] = await Promise.all([
    getActiveCities(),
    getServices(),
    listingCards({ take: 60 }),
    latestReviews(4),
  ]);
  const featured = sortCards(cards, "preporuceno").slice(0, 4);
  const pilot = cities.filter((c) => c.isPilot);

  return (
    <>
      <section className="bg-brand text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:py-16 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
              Kombi prevoz i selidbe, bez zvanja deset firmi
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/80">
              Jedan upit, ponude proverenih prevoznika u Beogradu i Novom Sadu. Okvirnu cenu vidite
              odmah.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="bg-brand-accent hover:bg-brand-accent/90 text-[#06302b]"
              >
                <Link href="/zatrazi-ponudu">Zatraži ponudu</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/registracija">Imam kombi – želim upite</Link>
              </Button>
            </div>
          </div>
          <form
            action="/prevoz"
            method="get"
            className="text-foreground grid gap-3 rounded-2xl bg-white p-5 shadow-lg"
          >
            <h2 className="font-semibold">Pronađi prevoznika</h2>
            <label className="grid gap-1 text-sm">
              Grad
              <select
                name="grad"
                required
                defaultValue={pilot[0]?.slug}
                className="bg-background h-10 rounded-md border px-3 text-base"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Usluga
              <select
                name="usluga"
                defaultValue=""
                className="bg-background h-10 rounded-md border px-3 text-base"
              >
                <option value="">Sve usluge</option>
                {services.map((s) => (
                  <option key={s.id} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit" size="lg">
              Prikaži firme
            </Button>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-xl font-semibold">Kako radi</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="bg-card rounded-xl border p-5">
              <step.icon className="text-brand-accent size-6" aria-hidden />
              <h3 className="mt-3 font-medium">
                {index + 1}. {step.title}
              </h3>
              <p className="text-muted-foreground mt-1 text-sm">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {featured.length ? (
        <section className="bg-brand-surface/50 border-t">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-12">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-xl font-semibold">Istaknuti prevoznici</h2>
              <div className="flex gap-3 text-sm">
                {pilot.map((c) => (
                  <Link key={c.id} href={`/prevoz/${c.slug}`} className="text-brand underline">
                    Svi u gradu {c.name}
                  </Link>
                ))}
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {featured.map((c) => (
                <CompanyCard key={c.id} card={c} canRequest />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {reviews.length ? (
        <section className="mx-auto grid max-w-6xl gap-4 px-4 py-12">
          <h2 className="text-xl font-semibold">Poslednje ocene</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {reviews.map((r) => (
              <li key={r.id} className="bg-card rounded-xl border p-4">
                <p
                  className="flex items-center gap-1 text-amber-500"
                  aria-label={`${r.rating} od 5`}
                >
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="size-4 fill-current" aria-hidden />
                  ))}
                </p>
                {r.comment ? <p className="mt-2 text-sm">„{r.comment}“</p> : null}
                <p className="text-muted-foreground mt-2 text-xs">
                  {r.authorName} o firmi{" "}
                  <Link href={`/f/${r.company.slug}`} className="underline">
                    {r.company.name}
                  </Link>
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

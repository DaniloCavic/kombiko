import { ClipboardList, MessageSquareText, Star, Truck } from "lucide-react";
import Link from "next/link";

import { CompanySearch } from "@/components/search/company-search";
import { SearchBar } from "@/components/search/search-bar";
import { todayInBelgrade } from "@/lib/format";
import { getServices } from "@/server/queries/catalog";
import { latestReviews } from "@/server/queries/listing";
import { searchStateFrom } from "@/server/queries/search";

// Početna čita firme i ocene iz baze (nije dostupna tokom build-a).
export const dynamic = "force-dynamic";

const steps = [
  {
    icon: ClipboardList,
    title: "Nađite i opišite prevoz",
    text: "Izaberite firme iz pretrage ili pošaljite upit svima. Bez registracije, za 3 minuta.",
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

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const [services, reviews, state] = await Promise.all([
    getServices(),
    latestReviews(4),
    searchStateFrom(await searchParams),
  ]);

  return (
    <>
      <section className="bg-brand text-white">
        <div className="mx-auto grid max-w-6xl gap-5 px-4 py-8 sm:py-12">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Pronađite kombi prevoz u svom kraju
            </h1>
            <p className="mt-2 max-w-2xl text-white/80">
              Sve firme sa kombijem na jednom mestu: uporedite ocene, cene i kombije, pa pošaljite
              upit jednoj, nekolicini ili svima.
            </p>
          </div>
          <SearchBar
            services={services.map((s) => ({ slug: s.slug, name: s.name }))}
            today={todayInBelgrade()}
            initial={{ place: state.place, service: state.service?.slug ?? "", date: state.date }}
          />
          <p className="text-sm text-white/70">
            Imate kombi?{" "}
            <Link href="/registracija" className="font-medium text-white underline">
              Prijavite firmu i dobijajte upite
            </Link>
          </p>
        </div>
      </section>

      <CompanySearch path="/" state={state} />

      <section className="bg-brand-surface/50 border-t">
        <div className="mx-auto max-w-6xl px-4 py-12">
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
        </div>
      </section>
      {reviews.length ? (
        <section className="mx-auto grid max-w-6xl gap-4 px-4 py-12">
          <h2 className="text-xl font-semibold">Poslednje ocene</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {reviews.map((r) => (
              <li key={r.id} className="bg-card rounded-xl border p-4">
                <p
                  className="flex items-center gap-1 text-amber-500"
                  role="img"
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

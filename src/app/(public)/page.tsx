import {
  ClipboardList,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import heroVan from "../../../public/images/hero-kombi.webp";

import { CompanySearch } from "@/components/search/company-search";
import { SearchBar } from "@/components/search/search-bar";
import { todayInBelgrade } from "@/lib/format";
import { getServices } from "@/server/queries/catalog";
import { latestReviews } from "@/server/queries/listing";
import { searchStateFrom } from "@/server/queries/search";

// Početna čita firme i ocene iz baze (nije dostupna tokom build-a).
export const dynamic = "force-dynamic";

const trust = [
  { icon: ShieldCheck, text: "Provereni prevoznici" },
  { icon: Star, text: "Ocene i recenzije" },
  { icon: Zap, text: "Brze ponude" },
  { icon: Truck, text: "Prevoz u celom regionu" },
];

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
      <section className="bg-brand relative z-10 text-white">
        {/* Kombi na putu: na telefonu traka iznad naslova, na većim ekranima desno iza teksta. */}
        <div className="relative h-44 overflow-hidden sm:h-56 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[60%]">
          <Image
            src={heroVan}
            alt=""
            fill
            priority
            placeholder="blur"
            sizes="(min-width: 768px) 60vw, 100vw"
            className="object-cover object-[50%_60%] md:object-[44%_60%]"
          />
          <div className="from-brand via-brand/10 md:via-brand/25 absolute inset-0 bg-gradient-to-t to-transparent md:bg-gradient-to-r md:via-25%" />
          <RouteDecoration />
        </div>
        <div className="relative mx-auto grid max-w-6xl gap-5 px-4 pt-2 pb-8 md:py-12">
          <div className="max-w-xl lg:max-w-2xl">
            <h1 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              Pronađite kombi prevoz ili pošaljite upit za transport
            </h1>
            <p className="mt-3 text-white/85 sm:text-lg">
              Uporedite ponude više prevoznika, pregledajte ocene i cene, i izaberite najbolju
              opciju za vaš prevoz.
            </p>
          </div>
          <SearchBar
            services={services.map((s) => ({ slug: s.slug, name: s.name }))}
            today={todayInBelgrade()}
            initial={{
              place: state.place,
              dest: state.dest,
              service: state.service?.slug ?? "",
              date: state.date,
            }}
          />
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-white/90 sm:flex sm:flex-wrap sm:justify-center sm:gap-x-10">
            {trust.map((t) => (
              <li key={t.text} className="flex items-center gap-2">
                <t.icon className="text-brand-accent size-5 shrink-0" aria-hidden /> {t.text}
              </li>
            ))}
          </ul>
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

/** Isprekidana ruta sa dve oznake preko slike kombija (ukras). */
function RouteDecoration() {
  return (
    <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden>
      <svg
        className="absolute inset-0 size-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M0 56 C 6 48, 10 44, 14 44 S 58 60, 95 50"
          stroke="var(--brand-accent)"
          strokeWidth="3"
          strokeDasharray="8 8"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <MapPin className="text-brand-accent fill-brand-accent/30 absolute top-[44%] left-[14%] size-10 -translate-x-1/2 -translate-y-full drop-shadow-lg" />
      <MapPin className="text-brand-accent fill-brand-accent/30 absolute top-[50%] left-[95%] size-9 -translate-x-1/2 -translate-y-full drop-shadow-lg" />
    </div>
  );
}

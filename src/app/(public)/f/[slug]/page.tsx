import { BadgeCheck, MapPin, Star, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { notFound } from "next/navigation";

import { BaseMapLazy } from "@/components/map/base-map-lazy";
import { ReliabilityList, ReviewItem } from "@/components/reviews/reliability";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { capabilityLabel } from "@/lib/cargo";
import { companyBase, radiusLabel } from "@/lib/coverage";
import { db } from "@/lib/db";
import { publicFileUrl } from "@/lib/files";
import { formatRsd, plural } from "@/lib/format";
import { getCompanyAccess, getCurrentUser } from "@/lib/permissions";
import { hasFeature, isSubscriptionLive } from "@/lib/plans";
import { VEHICLE_BODY_TYPES } from "@/lib/validation/vehicle";
import { getPublicCompany } from "@/server/queries/public-company";
import { openTrips } from "@/server/queries/public-trips";
import { TripCard } from "@/components/trips/trip-card";
import { reliabilityFor } from "@/server/services/reputation";

type Props = PageProps<"/f/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const company = await getPublicCompany((await params).slug);
  if (!company) return { title: "Firma nije pronađena" };
  const title = `${company.name} – kombi prevoz ${company.city.name}`;
  const description =
    company.description?.slice(0, 155) ??
    `${company.name}: kombi prevoz i selidbe, ${company.city.name}. Pošaljite upit i dobijte ponudu.`;
  const isPublic = company.status === "ACTIVE" && isSubscriptionLive(company.subscription);
  return {
    title,
    description,
    robots: isPublic ? undefined : { index: false },
    openGraph: {
      title,
      description,
      images: company.coverUrl ? [publicFileUrl(company.coverUrl)!] : undefined,
    },
  };
}

export default async function CompanyProfilePage({ params }: Props) {
  const company = await getPublicCompany((await params).slug);
  if (!company) notFound();

  const isPublic = company.status === "ACTIVE" && isSubscriptionLive(company.subscription);
  const user = await getCurrentUser();
  const access = user ? await getCompanyAccess(user, company.id) : null;
  if (!isPublic && !access) notFound();

  if (isPublic && !access) {
    after(() => db.contactEvent.create({ data: { companyId: company.id, kind: "PROFILE_VIEW" } }));
  }

  const [reliabilityMap, trips] = await Promise.all([
    reliabilityFor([company.id]),
    isPublic ? openTrips({ companyId: company.id, take: 10 }) : Promise.resolve([]),
  ]);
  const reliability = reliabilityMap.get(company.id)!;
  const featured = hasFeature(company.subscription, "featured_badge");
  const services = company.services
    .map((s) => s.serviceType)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => s.name);
  const base = companyBase(company);
  const maxPayload = Math.max(0, ...company.vehicles.map((v) => v.payloadKg));
  const pl = company.priceList;

  return (
    <div className="bg-brand-surface/40 pb-16">
      {!isPublic ? (
        <p className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
          Pregled: profil još nije javan (
          {company.status === "PENDING" ? "čeka odobrenje" : "nije aktivan"}). Vidite ga samo vi.
        </p>
      ) : null}

      <div className="bg-brand relative h-40 sm:h-56">
        {company.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={publicFileUrl(company.coverUrl)!} alt="" className="size-full object-cover" />
        ) : null}
      </div>

      <div className="mx-auto max-w-5xl px-4">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
          <div className="border-background bg-card relative z-10 -mt-12 size-24 shrink-0 overflow-hidden rounded-2xl border-4 shadow-sm sm:size-28">
            {company.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={publicFileUrl(company.logoUrl)!}
                alt={`Logo – ${company.name}`}
                className="size-full object-cover"
              />
            ) : (
              <Truck className="text-brand m-auto mt-7 size-10" aria-hidden />
            )}
          </div>
          <div className="min-w-0 flex-1 sm:pt-3">
            <h1 className="text-2xl font-bold sm:text-3xl">{company.name}</h1>
            <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden /> {company.city.name}
              </span>
              <span className="inline-flex items-center gap-1">
                <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />
                {company.ratingCount
                  ? `${company.ratingAvg.toFixed(1).replace(".", ",")} (${company.ratingCount} ${plural(company.ratingCount, ["ocena", "ocene", "ocena"])})`
                  : "Još nema ocena"}
              </span>
              <span>
                {company._count.jobs} {plural(company._count.jobs, ["posao", "posla", "poslova"])}{" "}
                preko Kombika
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {company.isVerified ? (
                <Badge variant="secondary" className="gap-1">
                  <BadgeCheck className="text-brand" aria-hidden /> Registrovana firma
                </Badge>
              ) : null}
              {featured ? <Badge>Preporučeno</Badge> : null}
            </div>
          </div>
          <div className="sm:pt-3">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={`/zatrazi-ponudu?firma=${company.slug}`}>
                Zatraži ponudu od ove firme
              </Link>
            </Button>
          </div>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="grid min-w-0 gap-6">
            {company.description ? (
              <section className="bg-card rounded-xl border p-5">
                <h2 className="mb-2 font-semibold">O nama</h2>
                <p className="text-muted-foreground whitespace-pre-line">{company.description}</p>
              </section>
            ) : null}

            {trips.length ? (
              <section className="grid gap-3">
                <h2 className="font-semibold">Prazne ture (jeftiniji prevoz)</h2>
                {trips.map((t) => (
                  <TripCard key={t.id} trip={t} showCompany={false} />
                ))}
              </section>
            ) : null}

            <section className="bg-card rounded-xl border p-5">
              <h2 className="mb-3 font-semibold">Vozila</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {company.vehicles.map((v) => (
                  <li key={v.id} className="overflow-hidden rounded-lg border">
                    {v.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={publicFileUrl(v.photos[0])!}
                        alt={v.name}
                        className="aspect-video w-full object-cover"
                      />
                    ) : null}
                    <div className="p-3">
                      <p className="font-medium">{v.name}</p>
                      <p className="text-muted-foreground text-sm">
                        Nosivost {v.payloadKg.toLocaleString("sr-RS")} kg
                        {v.volumeM3 ? ` · ${v.volumeM3.toLocaleString("sr-RS")} m³` : ""}
                        {v.lengthCm && v.widthCm && v.heightCm
                          ? ` · ${v.lengthCm}×${v.widthCm}×${v.heightCm} cm`
                          : ""}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        <Badge variant="outline">
                          {VEHICLE_BODY_TYPES.find((t) => t.key === v.bodyType)?.label}
                        </Badge>
                        {v.hasLift ? <Badge variant="outline">Hidraulična rampa</Badge> : null}
                        {v.isRefrigerated ? <Badge variant="outline">Hladnjača</Badge> : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {company.gallery.length ? (
              <section className="bg-card rounded-xl border p-5">
                <h2 className="mb-3 font-semibold">Galerija</h2>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {company.gallery.map((key) => (
                    <li key={key}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={publicFileUrl(key)!}
                        alt=""
                        className="aspect-square w-full rounded-lg object-cover"
                        loading="lazy"
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="bg-card rounded-xl border p-5">
              <h2 className="mb-3 font-semibold">Pouzdanost</h2>
              <ReliabilityList reliability={reliability} />
              <p className="text-muted-foreground mt-2 text-xs">
                Poslednjih 12 meseci, samo poslovi dogovoreni preko Kombika.
              </p>
            </section>

            <section className="bg-card rounded-xl border p-5">
              <h2 className="mb-3 font-semibold">Ocene</h2>
              {company.reviews.length ? (
                <ul className="grid gap-4">
                  {company.reviews.map((r) => (
                    <li key={r.id} className="border-b pb-4 last:border-0 last:pb-0">
                      <ReviewItem review={r} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Još nema ocena. Ocene ostavljaju samo klijenti koji su imali posao preko Kombika.
                </p>
              )}
            </section>
          </div>

          <aside className="grid h-fit gap-6">
            {pl ? (
              <section className="bg-card rounded-xl border p-5">
                <h2 className="font-semibold">Cenovnik</h2>
                <p className="text-brand mt-1 text-2xl font-bold">od {formatRsd(pl.minPrice)}</p>
                <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">Polazna cena u gradu</dt>
                  <dd>{formatRsd(pl.baseCity)}</dd>
                  <dt className="text-muted-foreground">Radnik po satu</dt>
                  <dd>{formatRsd(pl.workerPerHour)}</dd>
                  <dt className="text-muted-foreground">Van grada, po km</dt>
                  <dd>{formatRsd(pl.perKm)}</dd>
                  {pl.perFloorNoLift ? (
                    <>
                      <dt className="text-muted-foreground">Sprat bez lifta</dt>
                      <dd>{formatRsd(pl.perFloorNoLift)}</dd>
                    </>
                  ) : null}
                  {pl.assemblyFee ? (
                    <>
                      <dt className="text-muted-foreground">Demontaža i montaža</dt>
                      <dd>{formatRsd(pl.assemblyFee)}</dd>
                    </>
                  ) : null}
                  {pl.weekendPct ? (
                    <>
                      <dt className="text-muted-foreground">Vikend i noć</dt>
                      <dd>+{pl.weekendPct}%</dd>
                    </>
                  ) : null}
                </dl>
                <p className="text-muted-foreground mt-3 text-xs">
                  Tačnu cenu firma daje u ponudi, po vašem upitu.
                </p>
              </section>
            ) : (
              <section className="bg-card rounded-xl border p-5">
                <h2 className="font-semibold">Cena</h2>
                <p className="text-brand mt-1 text-xl font-bold">Po dogovoru</p>
                <p className="text-muted-foreground mt-1 text-sm">
                  Firma daje cenu u ponudi, po vašem upitu.
                </p>
              </section>
            )}

            <section className="bg-card grid gap-3 rounded-xl border p-5 text-sm">
              <div>
                <h2 className="font-semibold">Usluge</h2>
                <p className="text-muted-foreground">
                  {services.join(", ") || "–"}
                  {company.otherServices ? `. ${company.otherServices}` : ""}
                </p>
              </div>
              <div className="grid gap-2">
                <h2 className="font-semibold">Oblast rada</h2>
                <p className="text-muted-foreground">
                  {radiusLabel(company.serviceRadiusKm, company.city.name)}
                </p>
                {company.baseLat !== null ? (
                  <BaseMapLazy
                    point={base}
                    name={company.name}
                    radiusKm={company.serviceRadiusKm}
                  />
                ) : null}
              </div>
              {company.cargoCapabilities.length ? (
                <div>
                  <h2 className="font-semibold">Prevozimo i</h2>
                  <p className="text-muted-foreground">
                    {company.cargoCapabilities.map(capabilityLabel).join(", ")}
                  </p>
                </div>
              ) : null}
              {maxPayload ? (
                <div>
                  <h2 className="font-semibold">Najveća nosivost</h2>
                  <p className="text-muted-foreground">{maxPayload.toLocaleString("sr-RS")} kg</p>
                </div>
              ) : null}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

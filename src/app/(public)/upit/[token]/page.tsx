import { CircleCheck, Phone, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";

import { AcceptOfferButton, CancelRequestButton } from "@/components/offers/client-actions";
import { RequestDetails } from "@/components/requests/request-details";
import { JobProgressTimeline } from "@/components/jobs/job-progress";
import { CompanyIncidentForm } from "@/components/reviews/company-incident-form";
import { ReliabilityList, ReviewItem } from "@/components/reviews/reliability";
import { db } from "@/lib/db";
import { hasFeature } from "@/lib/plans";
import { publicFileUrl } from "@/lib/files";
import {
  formatDate,
  formatDateOnly,
  formatRsd,
  plural,
  todayInBelgrade,
  toDateInputValue,
} from "@/lib/format";
import { reviewDeadline, reviewOpen } from "@/lib/job-progress";
import { getCurrentUser } from "@/lib/permissions";
import { appointmentPassed } from "@/lib/reliability";
import { cn } from "@/lib/utils";
import { latestReviewsFor, reliabilityFor } from "@/server/services/reputation";

export const metadata: Metadata = { title: "Vaš upit", robots: { index: false, follow: false } };

const STATUS = {
  NEW: { text: "Čeka ponude", tone: "bg-muted" },
  OFFERS: { text: "Stigle su ponude", tone: "bg-brand-accent/15 text-brand" },
  ACCEPTED: { text: "Ponuda prihvaćena", tone: "bg-emerald-100 text-emerald-800" },
  CANCELLED: { text: "Otkazan", tone: "bg-muted text-muted-foreground" },
  EXPIRED: { text: "Istekao", tone: "bg-muted text-muted-foreground" },
} as const;

function phones(c: { phone: string; extraPhones: string[] }) {
  return [c.phone, ...c.extraPhones].filter(Boolean);
}

function rating(c: { ratingAvg: number; ratingCount: number }) {
  return c.ratingCount
    ? `${c.ratingAvg.toFixed(1).replace(".", ",")} (${c.ratingCount} ${plural(c.ratingCount, ["ocena", "ocene", "ocena"])})`
    : "Nova firma";
}

/** K6: status upita, firme kojima je poslat (sa telefonima), ponude, prihvatanje i otkazivanje. */
export default async function RequestStatusPage({
  params,
  searchParams,
}: PageProps<"/upit/[token]">) {
  const { token } = await params;
  const { poslato, sort } = await searchParams;
  const byRating = sort === "ocena";

  const request = await db.request.findUnique({
    where: { publicToken: token },
    include: {
      serviceType: { select: { name: true } },
      city: { select: { name: true } },
      addresses: { orderBy: { position: "asc" } },
      photos: { orderBy: { position: "asc" }, select: { id: true, note: true } },
      recipients: {
        where: { status: { not: "DECLINED" } },
        orderBy: { createdAt: "asc" },
        select: {
          companyId: true,
          company: {
            select: {
              id: true,
              name: true,
              slug: true,
              logoUrl: true,
              phone: true,
              extraPhones: true,
              ratingAvg: true,
              ratingCount: true,
              isVerified: true,
              subscription: { select: { planCode: true, status: true } },
              _count: { select: { jobs: { where: { status: "DONE", requestId: { not: null } } } } },
            },
          },
        },
      },
      offers: { orderBy: { createdAt: "asc" } },
      job: {
        select: {
          status: true,
          date: true,
          time: true,
          createdAt: true,
          startedAt: true,
          arrivedAt: true,
          loadedAt: true,
          completedAt: true,
          reviewToken: true,
          cancelReason: true,
          vehicle: { select: { name: true, plate: true } },
          driver: { select: { user: { select: { name: true, phone: true } } } },
          review: { select: { id: true } },
          incidents: {
            where: { kind: { in: ["COMPANY_NO_SHOW", "COMPANY_LATE_CANCEL"] } },
            select: { kind: true },
          },
        },
      },
    },
  });
  if (!request) notFound();

  const companies = request.recipients.map((r) => r.company);
  const companyById = new Map(companies.map((c) => [c.id, c]));
  const today = todayInBelgrade();
  const open = request.status === "NEW" || request.status === "OFFERS";
  const offers = request.offers
    .map((o) => ({
      ...o,
      company: companyById.get(o.companyId)!,
      expired: toDateInputValue(o.validUntil) < today,
    }))
    .filter((o) => o.company)
    .sort((a, b) =>
      byRating
        ? b.company.ratingAvg - a.company.ratingAvg || a.amount - b.amount
        : a.amount - b.amount,
    );
  const accepted = offers.find((o) => o.status === "ACCEPTED");
  const offerCompanyIds = accepted ? [] : offers.map((o) => o.companyId);
  const [reliability, reviews, viewer, account] = await Promise.all([
    reliabilityFor(offerCompanyIds),
    latestReviewsFor(offerCompanyIds, 2),
    getCurrentUser(),
    db.user.findUnique({ where: { email: request.customerEmail }, select: { id: true } }),
  ]);
  const job = request.job;
  const offeredIds = new Set(offers.map((o) => o.companyId));
  const waiting = companies.filter((c) => !offeredIds.has(c.id));

  // Telefoni firmi se prikazuju klijentu – beležimo jednom po upitu i firmi (statistika za firmu).
  if (companies.length) {
    after(async () => {
      const seen = await db.contactEvent.findMany({
        where: { requestId: request.id, kind: "PHONE_REVEAL" },
        select: { companyId: true },
      });
      const done = new Set(seen.map((s) => s.companyId));
      const missing = companies.filter((c) => !done.has(c.id));
      if (missing.length) {
        await db.contactEvent.createMany({
          data: missing.map((c) => ({
            companyId: c.id,
            kind: "PHONE_REVEAL" as const,
            requestId: request.id,
          })),
        });
      }
    });
  }

  const status = STATUS[request.status];

  return (
    <div className="mx-auto grid max-w-2xl gap-6 px-4 py-8">
      {poslato ? (
        <div className="border-brand-accent/50 bg-brand-accent/10 flex gap-3 rounded-xl border p-4">
          <CircleCheck className="text-brand-accent size-6 shrink-0" aria-hidden />
          <div>
            <h1 className="text-xl font-bold">Upit je poslat</h1>
            <p className="text-sm">
              Poslali smo Vam email sa linkom do ove stranice. Ponude firmi stižu na{" "}
              {request.customerEmail}.
            </p>
          </div>
        </div>
      ) : (
        <h1 className="text-2xl font-bold">Vaš upit</h1>
      )}

      <section className="bg-card grid gap-2 rounded-xl border p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">
            {request.serviceType.name} · {request.city.name}
          </h2>
          <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", status.tone)}>
            {status.text}
          </span>
        </div>
        <p className="text-muted-foreground text-sm">
          {formatDateOnly(request.date)}{" "}
          {request.flexible ? "(fleksibilno vreme)" : `u ${request.timeFrom}`}
        </p>
        {request.estimateMin && request.estimateMax ? (
          <p className="text-sm">
            {request.returnTripId ? "Cena prazne ture:" : "Okvirna cena:"}{" "}
            <b>
              {request.estimateMin === request.estimateMax
                ? formatRsd(request.estimateMin)
                : `${formatRsd(request.estimateMin)} – ${formatRsd(request.estimateMax)}`}
            </b>
          </p>
        ) : null}
      </section>

      {accepted ? (
        <section className="grid gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-4">
          <h2 className="font-semibold">Izabrali ste: {accepted.company.name}</h2>
          <p className="text-sm">
            Dogovorena cena {formatRsd(accepted.amount)}. Firma je dobila Vaše podatke i javiće Vam
            se da potvrdi termin. Možete i Vi da je pozovete:
          </p>
          <PhoneLinks numbers={phones(accepted.company)} />
          {job && (job.status === "SCHEDULED" || job.status === "IN_PROGRESS") ? (
            job.vehicle || job.driver ? (
              <div className="bg-card grid gap-1 rounded-lg border p-3 text-sm">
                <p className="font-semibold">Ko dolazi</p>
                {job.vehicle ? (
                  <p>
                    Kombi: {job.vehicle.name}
                    {job.vehicle.plate ? (
                      <>
                        , tablice <b>{job.vehicle.plate}</b>
                      </>
                    ) : null}
                  </p>
                ) : null}
                {job.driver ? (
                  <p>
                    Vozač: {job.driver.user.name}
                    {job.driver.user.phone ? (
                      <>
                        {" "}
                        –{" "}
                        <a
                          href={`tel:${job.driver.user.phone}`}
                          className="text-brand font-medium underline"
                        >
                          {job.driver.user.phone}
                        </a>
                      </>
                    ) : null}
                  </p>
                ) : null}
                <p className="text-muted-foreground text-xs">
                  Ako dođe drugi kombi, recite nam to u oceni posle prevoza.
                </p>
              </div>
            ) : null
          ) : null}
          {job ? <JobProgressTimeline job={job} /> : null}
          {job ? <JobState job={job} token={token} /> : null}
        </section>
      ) : null}

      {request.status === "CANCELLED" ? (
        <p className="bg-muted rounded-xl p-4 text-sm">
          Otkazali ste ovaj upit. Firme su obaveštene.
        </p>
      ) : null}
      {request.status === "EXPIRED" ? (
        <p className="bg-muted rounded-xl p-4 text-sm">
          Upit je istekao.{" "}
          <Link href="/zatrazi-ponudu" className="text-brand underline">
            Pošaljite novi upit
          </Link>
          .
        </p>
      ) : null}

      {open && companies.length === 0 ? (
        <section className="bg-card grid gap-2 rounded-xl border p-4 text-sm">
          <h2 className="font-semibold">Tražimo firmu za Vas</h2>
          <p>
            Trenutno nijedna firma u blizini ne radi ovu vrstu prevoza. Obavestili smo naš tim –
            javićemo Vam se emailom čim pronađemo prevoznika.
          </p>
        </section>
      ) : null}

      {!accepted && offers.length ? (
        <section className="grid gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">
              {offers.length} {plural(offers.length, ["ponuda", "ponude", "ponuda"])}
            </h2>
            {offers.length > 1 ? (
              <nav className="flex gap-1 text-sm" aria-label="Redosled ponuda">
                <Link
                  href={`/upit/${token}`}
                  className={cn(
                    "rounded-full border px-3 py-1",
                    !byRating && "border-brand bg-brand text-white",
                  )}
                >
                  Najniža cena
                </Link>
                <Link
                  href={`/upit/${token}?sort=ocena`}
                  className={cn(
                    "rounded-full border px-3 py-1",
                    byRating && "border-brand bg-brand text-white",
                  )}
                >
                  Najbolja ocena
                </Link>
              </nav>
            ) : null}
          </div>
          <ul className="grid gap-3">
            {offers.map((o) => (
              <li key={o.id} className="bg-card grid gap-2 rounded-xl border p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <CompanyLine company={o.company} />
                  <p className="text-xl font-bold whitespace-nowrap">{formatRsd(o.amount)}</p>
                </div>
                {o.includes ? <p>Uključeno: {o.includes}</p> : null}
                {o.note ? <p className="text-muted-foreground">„{o.note}“</p> : null}
                <p className="text-muted-foreground">
                  {o.expired ? "Ponuda je istekla" : `Važi do ${formatDateOnly(o.validUntil)}`}
                </p>
                <PhoneLinks numbers={phones(o.company)} />
                {hasFeature(o.company.subscription, "pdf_offers") ? (
                  <a
                    href={`/api/pdf/ponuda/${o.id}?t=${token}`}
                    target="_blank"
                    className="text-brand font-medium underline"
                  >
                    Preuzmi ponudu (PDF)
                  </a>
                ) : null}
                <details className="rounded-lg border px-3 py-2">
                  <summary className="cursor-pointer font-medium">
                    Pouzdanost i poslednje ocene
                  </summary>
                  <div className="mt-2 grid gap-3">
                    {reliability.get(o.companyId) ? (
                      <ReliabilityList reliability={reliability.get(o.companyId)!} />
                    ) : null}
                    {(reviews.get(o.companyId) ?? []).map((r) => (
                      <ReviewItem key={r.id} review={r} compact />
                    ))}
                    <Link
                      href={`/f/${o.company.slug}`}
                      target="_blank"
                      className="text-brand underline"
                    >
                      Ceo profil firme
                    </Link>
                  </div>
                </details>
                {open && !o.expired && o.status === "SENT" ? (
                  <AcceptOfferButton
                    token={token}
                    offerId={o.id}
                    companyName={o.company.name}
                    amountText={formatRsd(o.amount)}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {open && waiting.length ? (
        <section className="bg-card grid gap-3 rounded-xl border p-4 text-sm">
          <h2 className="font-semibold">
            {offers.length ? "Još čekamo ponudu od" : "Upit je poslat firmama"}
          </h2>
          <p className="text-muted-foreground">
            Firme obično odgovore u roku od nekoliko sati. Čim stigne ponuda, javljamo Vam emailom.
            Možete ih i pozvati direktno.
          </p>
          <ul className="grid gap-3">
            {waiting.map((c) => (
              <li key={c.id} className="grid gap-1 border-t pt-3 first:border-t-0 first:pt-0">
                <CompanyLine company={c} />
                <PhoneLinks numbers={phones(c)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <RequestDetails
        request={request}
        photoUrl={(id: string) => `/api/request-photo/${token}/${id}`}
      />

      <AccountCta
        email={request.customerEmail}
        signedIn={viewer?.email === request.customerEmail}
        hasAccount={!!account}
      />

      {open ? (
        <div className="grid gap-2 text-sm">
          <CancelRequestButton token={token} />
          <p className="text-muted-foreground">
            Ako ste se dogovorili telefonom ili Vam prevoz više ne treba, otkažite upit da firme ne
            čekaju.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function CompanyLine({
  company,
}: {
  company: {
    name: string;
    slug: string;
    logoUrl: string | null;
    ratingAvg: number;
    ratingCount: number;
    isVerified: boolean;
    _count: { jobs: number };
  };
}) {
  const logo = publicFileUrl(company.logoUrl);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="bg-muted size-10 shrink-0 overflow-hidden rounded-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo ? <img src={logo} alt="" className="size-full object-cover" /> : null}
      </div>
      <div className="min-w-0">
        <Link
          href={`/f/${company.slug}`}
          target="_blank"
          className="block truncate font-semibold hover:underline"
        >
          {company.name}
        </Link>
        <p className="text-muted-foreground flex items-center gap-1 text-xs">
          <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden />
          {rating(company)}
          {company._count.jobs
            ? ` · ${company._count.jobs} ${plural(company._count.jobs, ["posao", "posla", "poslova"])} preko Kombika`
            : ""}
        </p>
        {company.isVerified ? (
          <span className="text-brand text-xs font-medium">Registrovana firma</span>
        ) : null}
      </div>
    </div>
  );
}

function PhoneLinks({ numbers }: { numbers: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {numbers.map((n) => (
        <a
          key={n}
          href={`tel:${n}`}
          className="text-brand inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium"
        >
          <Phone className="size-3.5" aria-hidden /> {n}
        </a>
      ))}
    </div>
  );
}

/** Sprint 8: nalog klijenta sa istorijom svih upita poslatih sa ove adrese. */
function AccountCta({
  email,
  signedIn,
  hasAccount,
}: {
  email: string;
  signedIn: boolean;
  hasAccount: boolean;
}) {
  if (signedIn) {
    return (
      <p className="text-sm">
        <Link href="/moj-nalog" className="text-brand font-medium underline">
          Svi Vaši upiti i prevozi
        </Link>{" "}
        su u nalogu.
      </p>
    );
  }
  return (
    <section className="bg-card grid gap-2 rounded-xl border p-4 text-sm">
      <h2 className="font-semibold">Svi prevozi na jednom mestu</h2>
      <p className="text-muted-foreground">
        {hasAccount
          ? "Prijavite se i u nalogu pratite sve upite, prevoze i ocene."
          : `Napravite nalog sa adresom ${email} i u njemu ćete videti ovaj i sve buduće upite, statuse prevoza i ocene. Ništa od ranije se ne gubi.`}
      </p>
      <Link
        href={
          hasAccount
            ? "/prijava?next=/moj-nalog"
            : `/registracija?tip=klijent&email=${encodeURIComponent(email)}`
        }
        className="text-brand w-fit font-medium underline"
      >
        {hasAccount ? "Prijava" : "Napravite nalog"}
      </Link>
    </section>
  );
}

function JobState({
  job,
  token,
}: {
  job: {
    status: string;
    date: Date;
    time: string | null;
    reviewToken: string | null;
    completedAt: Date | null;
    review: { id: string } | null;
    incidents: { kind: string }[];
  };
  token: string;
}) {
  if (job.status === "DONE") {
    if (job.review) {
      return <p className="text-sm font-medium">Prevoz je završen. Hvala na oceni!</p>;
    }
    if (!job.reviewToken) return null;
    const completed = job.completedAt ?? job.date;
    return reviewOpen(completed) ? (
      <p className="text-sm">
        <Link href={`/ocena/${job.reviewToken}`} className="text-brand font-medium underline">
          Prevoz je završen – ocenite firmu
        </Link>{" "}
        <span className="text-muted-foreground">(do {formatDate(reviewDeadline(completed))})</span>
      </p>
    ) : (
      <p className="text-muted-foreground text-sm">
        Prevoz je završen. Rok za ocenu (30 dana) je istekao.
      </p>
    );
  }
  if (job.status === "CANCELLED") {
    return (
      <p className="text-sm font-medium">
        Firma je otkazala prevoz. Detalje smo Vam poslali emailom.
      </p>
    );
  }
  if (job.incidents.length) {
    return (
      <p className="text-sm font-medium">
        Poslali ste prijavu. Firma može da odgovori, a mi proveravamo slučaj.
      </p>
    );
  }
  return appointmentPassed(toDateInputValue(job.date), job.time, new Date()) ? (
    <CompanyIncidentForm token={token} />
  ) : null;
}

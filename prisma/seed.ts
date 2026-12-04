/**
 * Seed (SPEC 10). Bezbedno se pokreće više puta: postojeći podaci se ne dupliraju,
 * a podešavanja koja je admin izmenio se ne prepisuju.
 *
 *   pnpm db:seed              – gradovi, usluge, paketi, podešavanja, admin
 *   SEED_DEMO=1 pnpm db:seed  – plus demo firme i upiti (samo za razvoj!)
 */
import "dotenv/config";

import { randomBytes, randomUUID } from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";

import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { plateKey } from "../src/lib/plates";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL nije postavljen.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

const FEATURE_KEYS = [
  "priority_matching",
  "featured_badge",
  "advanced_stats",
  "pdf_offers",
  "gallery_30",
];

// Firme mogu biti iz bilo kog grada; upiti se u v1 primaju samo u pilot gradovima (isPilot).
// Admin dodaje nove gradove u /admin/sifarnici (Sprint 5).
const cities: {
  slug: string;
  name: string;
  lat: number;
  lng: number;
  radiusKm: number;
  isPilot?: boolean;
}[] = [
  { slug: "beograd", name: "Beograd", lat: 44.8125, lng: 20.4612, radiusKm: 15, isPilot: true },
  { slug: "novi-sad", name: "Novi Sad", lat: 45.2671, lng: 19.8335, radiusKm: 10, isPilot: true },
  { slug: "nis", name: "Niš", lat: 43.3209, lng: 21.8958, radiusKm: 10 },
  { slug: "kragujevac", name: "Kragujevac", lat: 44.0128, lng: 20.9114, radiusKm: 10 },
  { slug: "subotica", name: "Subotica", lat: 46.1003, lng: 19.6658, radiusKm: 8 },
  { slug: "zrenjanin", name: "Zrenjanin", lat: 45.3816, lng: 20.3686, radiusKm: 8 },
  { slug: "pancevo", name: "Pančevo", lat: 44.8708, lng: 20.6403, radiusKm: 8 },
  { slug: "cacak", name: "Čačak", lat: 43.8914, lng: 20.3497, radiusKm: 8 },
  { slug: "kraljevo", name: "Kraljevo", lat: 43.7258, lng: 20.6894, radiusKm: 8 },
  { slug: "krusevac", name: "Kruševac", lat: 43.58, lng: 21.3339, radiusKm: 8 },
  { slug: "novi-pazar", name: "Novi Pazar", lat: 43.1367, lng: 20.5122, radiusKm: 8 },
  { slug: "smederevo", name: "Smederevo", lat: 44.6628, lng: 20.93, radiusKm: 7 },
  { slug: "leskovac", name: "Leskovac", lat: 42.9981, lng: 21.9461, radiusKm: 7 },
  { slug: "valjevo", name: "Valjevo", lat: 44.2751, lng: 19.8982, radiusKm: 7 },
  { slug: "vranje", name: "Vranje", lat: 42.5514, lng: 21.9003, radiusKm: 7 },
  { slug: "sabac", name: "Šabac", lat: 44.7489, lng: 19.6908, radiusKm: 7 },
  { slug: "uzice", name: "Užice", lat: 43.8586, lng: 19.8488, radiusKm: 7 },
  { slug: "sombor", name: "Sombor", lat: 45.7742, lng: 19.1122, radiusKm: 7 },
  { slug: "pozarevac", name: "Požarevac", lat: 44.62, lng: 21.1872, radiusKm: 7 },
  { slug: "pirot", name: "Pirot", lat: 43.1531, lng: 22.5861, radiusKm: 6 },
  { slug: "zajecar", name: "Zaječar", lat: 43.9036, lng: 22.2847, radiusKm: 6 },
  { slug: "kikinda", name: "Kikinda", lat: 45.8297, lng: 20.4653, radiusKm: 6 },
  { slug: "sremska-mitrovica", name: "Sremska Mitrovica", lat: 44.9764, lng: 19.6122, radiusKm: 6 },
  { slug: "jagodina", name: "Jagodina", lat: 43.9772, lng: 21.2611, radiusKm: 6 },
  { slug: "vrsac", name: "Vršac", lat: 45.1167, lng: 21.3036, radiusKm: 6 },
  { slug: "bor", name: "Bor", lat: 44.0747, lng: 22.0956, radiusKm: 6 },
  { slug: "loznica", name: "Loznica", lat: 44.5333, lng: 19.2258, radiusKm: 6 },
  { slug: "prokuplje", name: "Prokuplje", lat: 43.2342, lng: 21.5881, radiusKm: 6 },
  { slug: "indjija", name: "Inđija", lat: 45.0483, lng: 20.0817, radiusKm: 6 },
  { slug: "ruma", name: "Ruma", lat: 45.0081, lng: 19.8225, radiusKm: 6 },
  { slug: "stara-pazova", name: "Stara Pazova", lat: 44.985, lng: 20.1608, radiusKm: 6 },
];

const services: { slug: string; name: string; isActive?: boolean }[] = [
  { slug: "selidba-stana", name: "Selidba stana" },
  { slug: "prevoz-namestaja", name: "Prevoz nameštaja" },
  // „Bela tehnika“ je uklonjena sa liste (SPEC 12, 3.12.2026.) – ostaje u bazi zbog starih upita.
  { slug: "bela-tehnika", name: "Bela tehnika", isActive: false },
  { slug: "prevoz-robe", name: "Prevoz robe" },
  { slug: "odnosenje-na-deponiju", name: "Odnošenje na deponiju" },
  { slug: "ostalo", name: "Ostalo" },
];

const plans = [
  { code: "BASIC" as const, name: "Osnovni", pricePerVehicleRsd: 600, features: [] },
  { code: "PRO" as const, name: "Pro", pricePerVehicleRsd: 1600, features: FEATURE_KEYS },
];

const settings: Record<string, Prisma.InputJsonValue> = {
  maxRecipientsPerRequest: 3,
  trialDays: 30,
  graceDays: 7,
  // Podaci za uplatu na predračunu; pravi podaci se upisuju u admin podešavanjima pred početak rada.
  paymentAccount: {
    recipientName: "Kombiko (probni podaci)",
    recipientAddress: "Novi Sad",
    accountNumber: "160-0000000000000-00",
    pib: "",
    mb: "",
  },
  // SPEC 7: množilac spratova za usko i spiralno/strmo stepenište
  stairsFactorNarrow: 1.25,
  stairsFactorSpiral: 1.5,
  clientNoShowLimit: 2,
};

async function seedBase() {
  for (const city of cities) {
    const data = { ...city, isPilot: city.isPilot ?? false };
    await db.city.upsert({
      where: { slug: city.slug },
      create: data,
      update: { name: data.name, lat: data.lat, lng: data.lng, isPilot: data.isPilot },
    });
  }

  for (const [index, service] of services.entries()) {
    await db.serviceType.upsert({
      where: { slug: service.slug },
      create: { ...service, sortOrder: index },
      update: { name: service.name, isActive: service.isActive ?? true },
    });
  }

  for (const plan of plans) {
    await db.plan.upsert({
      where: { code: plan.code },
      create: plan,
      update: {
        name: plan.name,
        pricePerVehicleRsd: plan.pricePerVehicleRsd,
        features: plan.features,
      },
    });
  }

  // Podešavanja se samo dodaju ako ne postoje – admin ih menja u /admin/sifarnici.
  for (const [key, value] of Object.entries(settings)) {
    await db.setting.upsert({ where: { key }, create: { key, value }, update: {} });
  }

  console.log("✔ Gradovi, usluge, paketi i podešavanja");
}

async function createCredentialUser(input: {
  email: string;
  password: string;
  name: string;
  phone?: string;
  role?: "USER" | "ADMIN";
}) {
  const userId = randomUUID();
  const passwordHash = await hashPassword(input.password);
  return db.user.create({
    data: {
      id: userId,
      email: input.email.toLowerCase(),
      name: input.name,
      phone: input.phone ?? null,
      role: input.role ?? "USER",
      emailVerified: true,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: userId,
          providerId: "credential",
          password: passwordHash,
        },
      },
    },
  });
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn("⚠ ADMIN_EMAIL ili ADMIN_PASSWORD nisu postavljeni – admin nalog se ne pravi.");
    return;
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    // Lozinku ne diramo; samo obezbedimo ulogu i potvrđen email.
    await db.user.update({
      where: { id: existing.id },
      data: { role: "ADMIN", emailVerified: true },
    });
    console.log(`✔ Admin već postoji: ${email}`);
    return;
  }

  if (password.length < 8) throw new Error("ADMIN_PASSWORD mora imati bar 8 znakova.");
  await createCredentialUser({ email, password, name: "Administrator", role: "ADMIN" });
  console.log(`✔ Admin napravljen: ${email}`);
}

// ─────────────────────────── Demo podaci (samo razvoj) ───────────────────────────

type DemoCompany = {
  slug: string;
  name: string;
  city: "beograd" | "novi-sad";
  phone: string;
  description: string;
  services: string[];
  base: { address: string; lat: number; lng: number };
  status: "ACTIVE" | "PENDING";
  isVerified: boolean;
  subscription: { planCode: "BASIC" | "PRO"; status: "TRIAL" | "ACTIVE" | "GRACE" | "EXPIRED" };
  vehicles: {
    name: string;
    payloadKg: number;
    volumeM3: number;
    hasLift?: boolean;
    bodyType?: "VAN" | "TARP" | "OPEN";
  }[];
  price: { baseCity: number; perKm: number; workerPerHour: number; minPrice: number };
  rating: [number, number];
};

const demoCompanies: DemoCompany[] = [
  {
    slug: "brza-selidba-bg",
    name: "Brza selidba BG",
    city: "beograd",
    phone: "+381641110001",
    description: "Selidbe stanova i kancelarija po celom Beogradu, sa radnicima i ambalažom.",
    services: ["selidba-stana", "prevoz-namestaja", "prevoz-robe"],
    base: { address: "Bulevar kralja Aleksandra 100, Beograd", lat: 44.8017, lng: 20.4789 },
    status: "ACTIVE",
    isVerified: true,
    subscription: { planCode: "PRO", status: "ACTIVE" },
    vehicles: [
      { name: "Renault Master L3H2", payloadKg: 1400, volumeM3: 13, hasLift: true },
      { name: "Iveco Daily 35S", payloadKg: 1200, volumeM3: 12 },
    ],
    price: { baseCity: 4000, perKm: 80, workerPerHour: 1200, minPrice: 4500 },
    rating: [4.8, 23],
  },
  {
    slug: "kombi-zemun",
    name: "Kombi Zemun",
    city: "beograd",
    phone: "+381641110002",
    description: "Prevoz nameštaja i robe, Zemun, Novi Beograd i okolina.",
    services: ["prevoz-namestaja", "prevoz-robe", "odnosenje-na-deponiju"],
    base: { address: "Glavna 20, Zemun, Beograd", lat: 44.8436, lng: 20.4108 },
    status: "ACTIVE",
    isVerified: false,
    subscription: { planCode: "BASIC", status: "ACTIVE" },
    vehicles: [{ name: "Fiat Ducato Maxi", payloadKg: 1300, volumeM3: 13 }],
    price: { baseCity: 3000, perKm: 70, workerPerHour: 1000, minPrice: 3500 },
    rating: [4.5, 11],
  },
  {
    slug: "selidbe-vozdovac",
    name: "Selidbe Voždovac",
    city: "beograd",
    phone: "+381641110003",
    description: "Porodična firma, 15 godina iskustva u selidbama.",
    services: ["selidba-stana", "prevoz-robe", "ostalo"],
    base: { address: "Vojvode Stepe 250, Voždovac, Beograd", lat: 44.7622, lng: 20.4785 },
    status: "ACTIVE",
    isVerified: true,
    subscription: { planCode: "PRO", status: "TRIAL" },
    vehicles: [{ name: "Mercedes Sprinter 316", payloadKg: 1500, volumeM3: 14 }],
    price: { baseCity: 3500, perKm: 75, workerPerHour: 1100, minPrice: 4000 },
    rating: [0, 0],
  },
  {
    slug: "ns-kombi-prevoz",
    name: "NS Kombi prevoz",
    city: "novi-sad",
    phone: "+381641110004",
    description: "Kombi prevoz u Novom Sadu i Vojvodini.",
    services: ["prevoz-namestaja", "prevoz-robe", "selidba-stana"],
    base: { address: "Bulevar oslobođenja 50, Novi Sad", lat: 45.255, lng: 19.842 },
    status: "ACTIVE",
    isVerified: true,
    subscription: { planCode: "PRO", status: "ACTIVE" },
    vehicles: [
      { name: "Ford Transit L3", payloadKg: 1200, volumeM3: 11 },
      { name: "VW Crafter", payloadKg: 1400, volumeM3: 14, hasLift: true },
    ],
    price: { baseCity: 3000, perKm: 70, workerPerHour: 1000, minPrice: 3500 },
    rating: [4.9, 31],
  },
  {
    slug: "liman-selidbe",
    name: "Liman selidbe",
    city: "novi-sad",
    phone: "+381641110005",
    description: "Selidbe studenata i porodica, brzo i povoljno.",
    services: ["selidba-stana", "odnosenje-na-deponiju"],
    base: { address: "Narodnog fronta 30, Novi Sad", lat: 45.242, lng: 19.838 },
    status: "ACTIVE",
    isVerified: false,
    subscription: { planCode: "BASIC", status: "GRACE" },
    vehicles: [{ name: "Peugeot Boxer", payloadKg: 1100, volumeM3: 11 }],
    price: { baseCity: 2500, perKm: 65, workerPerHour: 900, minPrice: 3000 },
    rating: [4.2, 6],
  },
  {
    slug: "petrovaradin-transport",
    name: "Petrovaradin transport",
    city: "novi-sad",
    phone: "+381641110006",
    description: "Nova firma, čeka odobrenje.",
    services: ["prevoz-robe", "prevoz-namestaja"],
    base: { address: "Preradovićeva 5, Petrovaradin", lat: 45.25, lng: 19.878 },
    status: "PENDING",
    isVerified: false,
    subscription: { planCode: "PRO", status: "TRIAL" },
    vehicles: [{ name: "Renault Trafic", payloadKg: 1000, volumeM3: 8 }],
    price: { baseCity: 2800, perKm: 70, workerPerHour: 1000, minPrice: 3200 },
    rating: [0, 0],
  },
];

const DAY = 24 * 60 * 60 * 1000;

async function seedDemo() {
  const demoPassword = process.env.DEMO_PASSWORD ?? "demo12345";
  const cityBySlug = Object.fromEntries(
    (await db.city.findMany()).map((city) => [city.slug, city]),
  );
  const serviceBySlug = Object.fromEntries(
    (await db.serviceType.findMany()).map((service) => [service.slug, service]),
  );

  for (const [index, demo] of demoCompanies.entries()) {
    const existing = await db.company.findUnique({
      where: { slug: demo.slug },
      select: { baseLat: true },
    });
    if (existing) {
      // Demo firme napravljene pre adrese baze (4.12.2026.) dobijaju je ovde.
      if (existing.baseLat === null) {
        await db.company.update({
          where: { slug: demo.slug },
          data: { baseAddress: demo.base.address, baseLat: demo.base.lat, baseLng: demo.base.lng },
        });
      }
      continue;
    }

    const city = cityBySlug[demo.city];
    const ownerEmail = `vlasnik${index + 1}@demo.kombiko.rs`;
    const owner =
      (await db.user.findUnique({ where: { email: ownerEmail } })) ??
      (await createCredentialUser({
        email: ownerEmail,
        password: demoPassword,
        name: `Vlasnik ${demo.name}`,
        phone: demo.phone,
      }));

    const now = Date.now();
    await db.company.create({
      data: {
        slug: demo.slug,
        name: demo.name,
        description: demo.description,
        phone: demo.phone,
        email: ownerEmail,
        cityId: city.id,
        status: demo.status,
        isVerified: demo.isVerified,
        baseAddress: demo.base.address,
        baseLat: demo.base.lat,
        baseLng: demo.base.lng,
        ratingAvg: demo.rating[0],
        ratingCount: demo.rating[1],
        onboardingStep: 4,
        cargoCapabilities: index % 2 === 0 ? ["heavy", "covered"] : ["covered"],
        members: { create: { userId: owner.id, role: "OWNER" } },
        serviceRadiusKm: index % 3 === 0 ? null : 150,
        services: {
          create: demo.services.map((slug) => ({ serviceTypeId: serviceBySlug[slug].id })),
        },
        vehicles: {
          create: demo.vehicles.map((vehicle, i) => ({
            ...vehicle,
            plate: `${demo.city === "beograd" ? "BG" : "NS"}-${100 + index}${i}-AA`,
            plateKey: plateKey(`${demo.city === "beograd" ? "BG" : "NS"}${100 + index}${i}AA`),
            documents: {
              create: [
                { type: "REGISTRATION", expiresAt: new Date(now + (20 + i * 90) * DAY) },
                { type: "INSURANCE", expiresAt: new Date(now + (6 + i * 120) * DAY) },
              ],
            },
          })),
        },
        priceList: {
          create: { ...demo.price, perFloorNoLift: 300, assemblyFee: 2000, weekendPct: 20 },
        },
        subscription: {
          create: {
            planCode: demo.subscription.planCode,
            status: demo.subscription.status,
            trialEndsAt:
              demo.subscription.status === "TRIAL"
                ? new Date(now + 25 * DAY)
                : new Date(now - 40 * DAY),
            currentPeriodEnd:
              demo.subscription.status === "ACTIVE"
                ? new Date(now + 60 * DAY)
                : demo.subscription.status === "GRACE"
                  ? new Date(now - 2 * DAY)
                  : null,
            graceEndsAt: demo.subscription.status === "GRACE" ? new Date(now + 5 * DAY) : null,
            billedVehicleCount: demo.vehicles.length,
          },
        },
      },
    });

    await db.trialClaim.upsert({
      where: { phone: demo.phone },
      create: {
        phone: demo.phone,
        companyId: (await db.company.findUniqueOrThrow({ where: { slug: demo.slug } })).id,
      },
      update: {},
    });
  }
  console.log(`✔ Demo firme (lozinka za vlasnik1…6@demo.kombiko.rs: ${demoPassword})`);

  // Demo vozači (5B1): vozac1 u firmi vlasnika 1, vozac2 u firmi vlasnika 2.
  for (const n of [1, 2]) {
    const email = `vozac${n}@demo.kombiko.rs`;
    if (await db.user.findUnique({ where: { email } })) continue;
    const owner = await db.user.findUnique({
      where: { email: `vlasnik${n}@demo.kombiko.rs` },
      select: { memberships: { where: { role: "OWNER" }, select: { companyId: true }, take: 1 } },
    });
    const companyId = owner?.memberships[0]?.companyId;
    if (!companyId) continue;
    const user = await createCredentialUser({
      email,
      password: demoPassword,
      name: n === 1 ? "Marko Vozač" : "Nikola Vozač",
      phone: n === 1 ? "+381641110101" : "+381641110202",
    });
    await db.companyMember.create({ data: { companyId, userId: user.id, role: "DRIVER" } });
  }
  console.log(`✔ Demo vozači (vozac1, vozac2@demo.kombiko.rs: ${demoPassword})`);

  // Demo troškovi (5B2) za firmu vlasnika 1: gorivo, putarina i plata vozača u tekućem mesecu.
  const firstOwner = await db.user.findUnique({
    where: { email: "vlasnik1@demo.kombiko.rs" },
    select: { memberships: { where: { role: "OWNER" }, select: { companyId: true }, take: 1 } },
  });
  const firstCompanyId = firstOwner?.memberships[0]?.companyId;
  if (firstCompanyId && (await db.expense.count({ where: { companyId: firstCompanyId } })) === 0) {
    const [van] = await db.vehicle.findMany({ where: { companyId: firstCompanyId }, take: 1 });
    const driver = await db.companyMember.findFirst({
      where: { companyId: firstCompanyId, role: "DRIVER" },
    });
    const day = (n: number) => {
      const d = new Date();
      d.setUTCDate(Math.max(1, d.getUTCDate() - n));
      return new Date(d.toISOString().slice(0, 10) + "T00:00:00.000Z");
    };
    await db.expense.createMany({
      data: [
        {
          companyId: firstCompanyId,
          vehicleId: van?.id,
          date: day(1),
          category: "FUEL",
          amount: 6500,
          note: "NIS pumpa",
        },
        {
          companyId: firstCompanyId,
          vehicleId: van?.id,
          date: day(2),
          category: "TOLL",
          amount: 1240,
        },
        {
          companyId: firstCompanyId,
          memberId: driver?.id,
          date: day(0),
          category: "SALARY",
          amount: 70000,
          note: "Plata",
        },
      ],
    });
    console.log("✔ Demo troškovi");
  }

  // Demo prazne ture (Sprint 6): Novi Sad → Beograd i Beograd → Novi Sad za nekoliko dana.
  if ((await db.returnTrip.count()) === 0) {
    const nsFirm = await db.company.findUnique({ where: { slug: "ns-kombi-prevoz" } });
    const bgFirm = await db.company.findUnique({ where: { slug: "brza-selidba-bg" } });
    const dayFromNow = (n: number) =>
      new Date(new Date(Date.now() + n * DAY).toISOString().slice(0, 10) + "T00:00:00.000Z");
    const NS = { name: "Novi Sad", lat: 45.2671, lng: 19.8335 };
    const BG = { name: "Beograd", lat: 44.8125, lng: 20.4612 };
    const trips = [
      nsFirm && { companyId: nsFirm.id, from: NS, to: BG, d: 3, fixedPrice: 6000 },
      bgFirm && { companyId: bgFirm.id, from: BG, to: NS, d: 5, discountPct: 30 },
    ].filter((t): t is NonNullable<typeof t> => !!t);
    for (const t of trips) {
      await db.returnTrip.create({
        data: {
          companyId: t.companyId,
          fromName: t.from.name,
          fromLat: t.from.lat,
          fromLng: t.from.lng,
          toName: t.to.name,
          toLat: t.to.lat,
          toLng: t.to.lng,
          departFrom: dayFromNow(t.d),
          departTo: dayFromNow(t.d + 1),
          timeFrom: "14:00",
          maxDetourKm: 20,
          priceType: "fixedPrice" in t ? "FIXED" : "DISCOUNT",
          fixedPrice: "fixedPrice" in t ? t.fixedPrice : null,
          discountPct: "discountPct" in t ? t.discountPct : null,
          note: "Vraćamo se prazni, može i usput.",
        },
      });
    }
    console.log("✔ Demo prazne ture");
  }

  if ((await db.request.count()) > 0) return;

  const bg = cityBySlug["beograd"];
  const ns = cityBySlug["novi-sad"];
  const bgCompanies = await db.company.findMany({
    where: { city: { slug: "beograd" }, status: "ACTIVE" },
    take: 3,
  });
  const nsCompanies = await db.company.findMany({
    where: { city: { slug: "novi-sad" }, status: "ACTIVE" },
    take: 2,
  });

  await db.request.create({
    data: {
      publicToken: randomBytes(24).toString("base64url"),
      serviceTypeId: serviceBySlug["selidba-stana"].id,
      cityId: bg.id,
      date: new Date(Date.now() + 7 * DAY),
      timeFrom: "09:00",
      description: "Selidba dvosobnog stana, 3. sprat bez lifta.",
      items: [
        { key: "krevet", qty: 2 },
        { key: "ormar", qty: 2 },
        { key: "frizider", qty: 1 },
        { key: "kutije", qty: 15 },
      ],
      workers: 2,
      needsAssembly: true,
      customerName: "Jelena Petrović",
      customerPhone: "+381651234567",
      customerEmail: "jelena@example.com",
      distanceKm: 8.4,
      estimateMin: 11000,
      estimateMax: 15000,
      consentAt: new Date(),
      addresses: {
        create: [
          {
            position: 0,
            kind: "PICKUP",
            address: "Bulevar kralja Aleksandra 100, Beograd",
            lat: 44.8001,
            lng: 20.4811,
            floor: 3,
            hasElevator: false,
            parkingDistanceM: 20,
          },
          {
            position: 1,
            kind: "DROPOFF",
            address: "Jurija Gagarina 50, Novi Beograd",
            lat: 44.8062,
            lng: 20.4013,
            floor: 5,
            hasElevator: true,
            parkingDistanceM: 10,
          },
        ],
      },
      recipients: { create: bgCompanies.map((company) => ({ companyId: company.id })) },
    },
  });

  await db.request.create({
    data: {
      publicToken: randomBytes(24).toString("base64url"),
      serviceTypeId: serviceBySlug["bela-tehnika"].id,
      cityId: ns.id,
      date: new Date(Date.now() + 3 * DAY),
      flexible: true,
      description: "Prevoz veš mašine i frižidera iz prodavnice.",
      items: [
        { key: "ves-masina", qty: 1 },
        { key: "frizider", qty: 1 },
      ],
      workers: 1,
      customerName: "Stefan Ilić",
      customerPhone: "+381631234567",
      customerEmail: "stefan@example.com",
      distanceKm: 5.1,
      estimateMin: 3400,
      estimateMax: 4600,
      consentAt: new Date(),
      addresses: {
        create: [
          {
            position: 0,
            kind: "PICKUP",
            address: "Bulevar oslobođenja 119, Novi Sad",
            lat: 45.2464,
            lng: 19.8437,
            floor: 0,
            hasElevator: false,
          },
          {
            position: 1,
            kind: "DROPOFF",
            address: "Fruškogorska 10, Novi Sad",
            lat: 45.2425,
            lng: 19.8306,
            floor: 2,
            hasElevator: false,
          },
        ],
      },
      recipients: { create: nsCompanies.map((company) => ({ companyId: company.id })) },
    },
  });
  console.log("✔ Demo upiti");
}

async function main() {
  await seedBase();
  await seedAdmin();
  if (process.env.SEED_DEMO === "1") {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_IN_PRODUCTION !== "1") {
      console.warn("⚠ SEED_DEMO=1 je ignorisan jer je NODE_ENV=production.");
    } else {
      await seedDemo();
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

import "server-only";

import { createElement } from "react";

import { db } from "@/lib/db";
import {
  JobsTomorrowEmail,
  SubscriptionExpiredEmail,
  SubscriptionExpiringEmail,
  SubscriptionGraceEmail,
  VehicleDocExpiringEmail,
} from "@/lib/email/templates/billing";
import { sendEmail } from "@/lib/email/send";
import { appUrl } from "@/lib/env";
import {
  addDays,
  formatDate,
  formatDateOnly,
  fromDateInputValue,
  plural,
  todayInBelgrade,
  toDateInputValue,
} from "@/lib/format";
import { deleteObject } from "@/lib/storage";
import { getSubscriptionState, reminderDue } from "@/lib/plans";
import {
  daysBetween,
  DOC_REMINDER_DAYS,
  DOC_TYPE_LABELS,
  docReminderDue,
} from "@/lib/vehicle-docs";
import { getGraceDays } from "@/server/services/billing";

const days = (n: number) => `${n} ${plural(n, ["dan", "dana", "dana"])}`;

/** SPEC 6: upisuje prelaze TRIAL/ACTIVE → GRACE → EXPIRED i šalje podsetnike 7/3/1. */
export async function runSubscriptions(now: Date) {
  const graceDays = await getGraceDays();
  const subs = await db.subscription.findMany({
    select: {
      id: true,
      status: true,
      trialEndsAt: true,
      currentPeriodEnd: true,
      graceEndsAt: true,
      lastReminderDays: true,
      company: { select: { email: true, status: true } },
    },
  });
  const url = `${appUrl()}/panel/paket`;
  let changed = 0;
  let reminders = 0;
  for (const sub of subs) {
    const state = getSubscriptionState(sub, now, graceDays);
    const due = reminderDue(state, sub.lastReminderDays);
    const statusChanged = state.status !== sub.status;
    const graceChanged = sub.graceEndsAt?.getTime() !== state.graceEndsAt.getTime();
    if (statusChanged || graceChanged || due !== null) {
      await db.subscription.update({
        where: { id: sub.id },
        data: {
          status: state.status,
          graceEndsAt: state.graceEndsAt,
          ...(due !== null ? { lastReminderDays: due } : {}),
        },
      });
    }
    if (statusChanged) changed++;
    // Emailovi samo odobrenim firmama.
    if (sub.company.status !== "ACTIVE") continue;
    const period = state.endsAt.toISOString();

    if (due !== null) {
      reminders++;
      await sendEmail({
        to: sub.company.email,
        subject:
          state.status === "TRIAL"
            ? `Probni period ističe za ${days(state.daysLeft)} – Kombiko`
            : `Paket ističe za ${days(state.daysLeft)} – Kombiko`,
        template: "subscription_expiring",
        entityId: `${sub.id}:${period}:${due}`,
        once: true,
        react: createElement(SubscriptionExpiringEmail, {
          isTrial: state.status === "TRIAL",
          daysText: days(state.daysLeft),
          endsText: formatDate(state.endsAt),
          url,
          appUrl: appUrl(),
        }),
      });
    }
    if (statusChanged && state.status === "GRACE") {
      await sendEmail({
        to: sub.company.email,
        subject: "Paket je istekao – Kombiko",
        template: "subscription_grace",
        entityId: `${sub.id}:${period}`,
        once: true,
        react: createElement(SubscriptionGraceEmail, {
          graceEndsText: formatDate(state.graceEndsAt),
          url,
          appUrl: appUrl(),
        }),
      });
    }
    if (statusChanged && state.status === "EXPIRED" && sub.status === "GRACE") {
      await sendEmail({
        to: sub.company.email,
        subject: "Profil je sakriven – Kombiko",
        template: "subscription_expired",
        entityId: `${sub.id}:${period}`,
        once: true,
        react: createElement(SubscriptionExpiredEmail, { url, appUrl: appUrl() }),
      });
    }
  }
  return { changed, reminders };
}

/** SPEC 7: upiti čiji je datum prošao bez prihvatanja i ponude kojima je istekao rok → EXPIRED. */
export async function runExpiry(today: string) {
  const todayDate = fromDateInputValue(today);
  const requests = await db.request.updateMany({
    where: { status: { in: ["NEW", "OFFERS"] }, date: { lt: todayDate } },
    data: { status: "EXPIRED" },
  });
  const offers = await db.offer.updateMany({
    where: {
      status: "SENT",
      OR: [
        { validUntil: { lt: todayDate } },
        { request: { status: { in: ["EXPIRED", "CANCELLED"] } } },
      ],
    },
    data: { status: "EXPIRED" },
  });
  // F14: otvorene ture kojima je prošao poslednji dan polaska.
  const trips = await db.returnTrip.updateMany({
    where: { status: "OPEN", departTo: { lt: todayDate } },
    data: { status: "EXPIRED" },
  });
  return { requests: requests.count, offers: offers.count, trips: trips.count };
}

/** F10: email 30, 7 i 1 dan pre isteka dokumenta vozila. */
export async function runVehicleDocs(today: string) {
  const until = fromDateInputValue(addDays(today, Math.max(...DOC_REMINDER_DAYS)));
  const docs = await db.vehicleDocument.findMany({
    where: {
      expiresAt: { gte: fromDateInputValue(today), lte: until },
      vehicle: { isActive: true, company: { status: "ACTIVE" } },
    },
    select: {
      id: true,
      type: true,
      label: true,
      expiresAt: true,
      lastRemindDays: true,
      vehicle: { select: { name: true, company: { select: { email: true } } } },
    },
  });
  let sent = 0;
  for (const doc of docs) {
    const left = daysBetween(today, toDateInputValue(doc.expiresAt));
    const due = docReminderDue(left, doc.lastRemindDays);
    if (due === null) continue;
    const docLabel = doc.type === "OTHER" && doc.label ? doc.label : DOC_TYPE_LABELS[doc.type];
    await sendEmail({
      to: doc.vehicle.company.email,
      subject: `${docLabel} za ${doc.vehicle.name} ističe za ${days(left)} – Kombiko`,
      template: "vehicle_doc_expiring",
      entityId: `${doc.id}:${toDateInputValue(doc.expiresAt)}:${due}`,
      once: true,
      react: createElement(VehicleDocExpiringEmail, {
        vehicleName: doc.vehicle.name,
        docLabel,
        dateText: formatDateOnly(doc.expiresAt),
        daysText: days(left),
        url: `${appUrl()}/panel/vozila`,
        appUrl: appUrl(),
      }),
    });
    await db.vehicleDocument.update({
      where: { id: doc.id },
      data: { lastRemindDays: due, lastRemindedAt: new Date() },
    });
    sent++;
  }
  return { sent };
}

/** „Posao sutra“: firma dobija spisak sutrašnjih zakazanih poslova. */
export async function runJobsTomorrow(today: string) {
  const tomorrow = addDays(today, 1);
  const jobs = await db.job.findMany({
    where: {
      date: fromDateInputValue(tomorrow),
      status: "SCHEDULED",
      company: { status: "ACTIVE" },
    },
    orderBy: [{ time: { sort: "asc", nulls: "last" } }],
    select: { companyId: true, time: true, title: true, company: { select: { email: true } } },
  });
  const byCompany = new Map<string, { email: string; jobs: { time: string; title: string }[] }>();
  for (const j of jobs) {
    const entry = byCompany.get(j.companyId) ?? { email: j.company.email, jobs: [] };
    entry.jobs.push({ time: j.time ?? "po dogovoru", title: j.title });
    byCompany.set(j.companyId, entry);
  }
  const dateText = formatDateOnly(fromDateInputValue(tomorrow));
  for (const [companyId, c] of byCompany) {
    await sendEmail({
      to: c.email,
      subject: `Sutra: ${c.jobs.length} ${plural(c.jobs.length, ["posao", "posla", "poslova"])} – Kombiko`,
      template: "jobs_tomorrow",
      entityId: `${companyId}:${tomorrow}`,
      once: true,
      react: createElement(JobsTomorrowEmail, {
        dateText,
        jobs: c.jobs,
        url: `${appUrl()}/panel/kalendar?dan=${tomorrow}`,
        appUrl: appUrl(),
      }),
    });
  }
  return { companies: byCompany.size };
}

export const ANONYMIZED_NAME = "Anonimizovano";

/** SPEC 7: upiti bez posla stariji od 12 meseci gube lične podatke klijenta. */
export async function runAnonymize(now: Date) {
  const cutoff = new Date(now);
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
  const where = {
    createdAt: { lt: cutoff },
    job: { is: null },
    customerName: { not: ANONYMIZED_NAME },
  };
  const ids = (await db.request.findMany({ where, select: { id: true }, take: 500 })).map(
    (r) => r.id,
  );
  if (ids.length === 0) return { requests: 0 };
  // Slike unutrašnjosti stana su lični podaci – brišu se iz bucket-a.
  const photos = await db.requestPhoto.findMany({
    where: { requestId: { in: ids } },
    select: { key: true },
  });
  for (const p of photos) await deleteObject(p.key).catch(() => undefined);
  await db.$transaction([
    db.requestPhoto.deleteMany({ where: { requestId: { in: ids } } }),
    db.requestAddress.updateMany({
      where: { requestId: { in: ids } },
      data: { address: "–", lat: null, lng: null, accessNote: null },
    }),
    db.request.updateMany({
      where: { id: { in: ids } },
      data: {
        customerName: ANONYMIZED_NAME,
        customerPhone: "",
        customerEmail: "",
        note: null,
        valuablesNote: null,
        description: null,
        ipHash: null,
      },
    }),
  ]);
  return { requests: ids.length };
}

/** Ceo dnevni posao (`/api/cron/daily`). Svaki deo radi i ako prethodni padne. */
export async function runDaily(now: Date = new Date()) {
  const today = todayInBelgrade(now);
  const steps = {
    subscriptions: () => runSubscriptions(now),
    expiry: () => runExpiry(today),
    vehicleDocs: () => runVehicleDocs(today),
    jobsTomorrow: () => runJobsTomorrow(today),
    anonymize: () => runAnonymize(now),
  };
  const result: Record<string, unknown> = { today };
  for (const [name, fn] of Object.entries(steps)) {
    try {
      result[name] = await fn();
    } catch (e) {
      console.error(`[cron] ${name} failed:`, e);
      result[name] = { error: true };
    }
  }
  return result;
}

import "server-only";

import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { createElement } from "react";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { ResetPassword } from "@/lib/email/templates/reset-password";
import { VerifyEmail } from "@/lib/email/templates/verify-email";
import { appUrl } from "@/lib/env";
import { PASSWORD_MIN_LENGTH } from "@/lib/validation/auth";
import { normalizePhone } from "@/lib/validation/phone";
import { checkDriverSignIn } from "@/server/services/driver-session";

export const auth = betterAuth({
  appName: "Kombiko",
  baseURL: process.env.BETTER_AUTH_URL ?? appUrl(),
  database: prismaAdapter(db, { provider: "postgresql" }),
  trustedOrigins: [appUrl()],

  user: {
    additionalFields: {
      // Uloga se nikad ne prima sa klijenta (input: false); ADMIN se dodeljuje samo kroz seed/admin.
      role: { type: "string", required: false, defaultValue: "USER", input: false },
      phone: { type: "string", required: false, input: true },
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Promena lozinke – Kombiko",
        template: "reset_password",
        entityId: user.id,
        react: createElement(ResetPassword, { name: user.name, url, appUrl: appUrl() }),
      });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Potvrdite email adresu – Kombiko",
        template: "verify_email",
        entityId: user.id,
        react: createElement(VerifyEmail, { name: user.name, url, appUrl: appUrl() }),
      });
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 dana – firma ostaje prijavljena na telefonu
    updateAge: 60 * 60 * 24,
  },

  // Rate limit (u memoriji za v1). Strože za prijavu, registraciju i reset lozinke.
  rateLimit: {
    enabled: process.env.NODE_ENV === "production" || process.env.AUTH_RATE_LIMIT === "1",
    storage: "memory",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60 * 10, max: 5 },
      "/request-password-reset": { window: 60 * 10, max: 3 },
      "/send-verification-email": { window: 60 * 10, max: 3 },
    },
  },

  databaseHooks: {
    session: {
      create: {
        // Jedan uređaj po vozaču: druga prijava se odbija, a prvi uređaj dobija obaveštenje.
        before: async (session) => {
          const block = await checkDriverSignIn(session.userId);
          if (block) {
            throw new APIError("FORBIDDEN", {
              code: block.code,
              message:
                block.code === "DRIVER_INACTIVE"
                  ? "Nalog vozača je isključen."
                  : "Na ovaj nalog je već neko prijavljen.",
            });
          }
          return { data: session };
        },
      },
    },
    user: {
      create: {
        before: async (user) => {
          const raw = (user as { phone?: string | null }).phone;
          if (raw == null || raw === "") return { data: { ...user, phone: null } };
          const phone = normalizePhone(raw);
          if (!phone) {
            throw new APIError("BAD_REQUEST", {
              code: "INVALID_PHONE",
              message: "Broj telefona nije ispravan.",
            });
          }
          return { data: { ...user, phone } };
        },
      },
    },
  },

  advanced: {
    ipAddress: {
      // Railway (i većina proxy-ja) upisuje pravu IP adresu posetioca u X-Real-IP.
      // Potrebno za rate limit; inače svi posetioci dele isti brojač.
      ipAddressHeaders: (process.env.AUTH_IP_HEADERS ?? "x-real-ip,x-forwarded-for")
        .split(",")
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean),
    },
  },

  plugins: [nextCookies()], // mora biti poslednji
});

export type AuthSession = typeof auth.$Infer.Session;
export type AuthUser = AuthSession["user"];

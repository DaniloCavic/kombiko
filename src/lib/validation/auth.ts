import { z } from "zod";

import { phoneSchema } from "./phone";

export const PASSWORD_MIN_LENGTH = 8;

const emailSchema = z
  .string()
  .trim()
  .min(1, "Unesite email adresu.")
  .pipe(z.email("Email adresa nije ispravna."));

const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Lozinka mora imati bar ${PASSWORD_MIN_LENGTH} znakova.`)
  .max(128, "Lozinka može imati najviše 128 znakova.");

export const signUpObject = z.object({
  name: z.string().trim().min(2, "Unesite ime i prezime.").max(100, "Ime je predugačko."),
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  passwordConfirm: z.string(),
  acceptTerms: z.literal(true, { error: "Morate prihvatiti uslove korišćenja." }),
});

export const signUpSchema = signUpObject
  .refine((data) => data.password === data.passwordConfirm, {
    message: "Lozinke se ne poklapaju.",
    path: ["passwordConfirm"],
  });
export type SignUpInput = z.input<typeof signUpSchema>;

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Unesite lozinku."),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({ password: passwordSchema, passwordConfirm: z.string() })
  .refine((data) => data.password === data.passwordConfirm, {
    message: "Lozinke se ne poklapaju.",
    path: ["passwordConfirm"],
  });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

import { redirect } from "next/navigation";

/** Pretraga sa početne (GET ?grad=&usluga=) → lepa adresa /prevoz/grad/usluga. */
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const clean = (v: string | null) => (v && /^[a-z0-9-]{1,60}$/.test(v) ? v : null);
  const grad = clean(params.get("grad")) ?? "beograd";
  const usluga = clean(params.get("usluga"));
  redirect(usluga ? `/prevoz/${grad}/${usluga}` : `/prevoz/${grad}`);
}

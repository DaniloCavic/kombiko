import type { ReactNode } from "react";

/** Okvir za info stranice (kako radi, uslovi, privatnost…): naslov, uvod i tekst. */
export function InfoPage({
  title,
  intro,
  updated,
  children,
}: {
  title: string;
  intro?: ReactNode;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {intro ? <p className="text-muted-foreground mt-2 text-lg">{intro}</p> : null}
        {updated ? (
          <p className="text-muted-foreground mt-2 text-sm">Poslednja izmena: {updated}</p>
        ) : null}
      </header>
      <div className="info-prose grid gap-4">{children}</div>
    </article>
  );
}

export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-2">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

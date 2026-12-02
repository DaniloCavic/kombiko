import { ClipboardList, MessageSquareText, Truck } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

// Privremena početna. Puna početna (K1: pretraga, istaknute firme, ocene) stiže u Sprintu 2.
const steps = [
  {
    icon: ClipboardList,
    title: "Opišite prevoz",
    text: "Adrese, datum i šta se prevozi. Bez registracije, za manje od 3 minuta.",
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

export default function HomePage() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-12 sm:pt-20">
        <h1 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">
          Kombi prevoz i selidbe, bez zvanja deset firmi
        </h1>
        <p className="text-muted-foreground mt-4 max-w-xl text-lg">
          Pošaljite jedan upit i dobijte ponude proverenih prevoznika u Beogradu i Novom Sadu.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/zatrazi-ponudu">Zatraži ponudu</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/za-prevoznike">Imam kombi – želim upite</Link>
          </Button>
        </div>
      </section>

      <section className="bg-muted/40 border-t">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-xl font-semibold">Kako radi</h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="bg-background rounded-xl border p-5">
                <step.icon className="text-brand size-6" aria-hidden />
                <h3 className="mt-3 font-medium">
                  {index + 1}. {step.title}
                </h3>
                <p className="text-muted-foreground mt-1 text-sm">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

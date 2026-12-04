import Link from "next/link";

const columns = [
  {
    title: "Kombiko",
    links: [
      { href: "/kako-radi", label: "Kako radi" },
      { href: "/zatrazi-ponudu", label: "Zatraži ponudu" },
      { href: "/prazne-ture", label: "Prazne ture" },
      { href: "/kontakt", label: "Kontakt" },
    ],
  },
  {
    title: "Za prevoznike",
    links: [
      { href: "/za-prevoznike", label: "Zašto Kombiko" },
      { href: "/cene", label: "Paketi i cene" },
      { href: "/registracija", label: "Registracija firme" },
    ],
  },
  {
    title: "Pravno",
    links: [
      { href: "/uslovi", label: "Uslovi korišćenja" },
      { href: "/privatnost", label: "Politika privatnosti" },
    ],
  },
];

export function PublicFooter() {
  return (
    <footer className="bg-muted/40 mt-auto border-t">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        {columns.map((column) => (
          <div key={column.title}>
            <h2 className="mb-3 text-sm font-semibold">{column.title}</h2>
            <ul className="text-muted-foreground space-y-2 text-sm">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        <p className="text-muted-foreground mx-auto max-w-6xl px-4 py-4 text-xs">
          © {new Date().getFullYear()} Kombiko. Platforma povezuje klijente i prevoznike i nije
          prevoznik.
        </p>
      </div>
    </footer>
  );
}

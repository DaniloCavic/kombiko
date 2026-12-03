import { Document, Page, Text, View } from "@react-pdf/renderer";

import { CARGO_ATTRIBUTES } from "@/lib/cargo";
import { formatDateOnly, formatRsd } from "@/lib/format";
import { itemLabel } from "@/lib/items";
import { ADDRESS_KIND_LABELS } from "@/lib/jobs";

import { Checkbox, Footer, Labeled, s } from "./base";

export type DeliveryNoteData = {
  number: string;
  company: { name: string; phone: string; email: string; pib: string | null; city: string };
  date: Date;
  time: string | null;
  title: string;
  customer: { name: string; phone: string | null } | null;
  vehicle: { name: string; plate: string | null } | null;
  addresses: {
    kind: keyof typeof ADDRESS_KIND_LABELS;
    address: string;
    details?: string | null;
  }[];
  items: { key: string; qty: number; attributes?: string[]; note?: string | null }[];
  description: string | null;
  valuablesNote: string | null;
  services: string[];
  clientNote: string | null;
  agreedAmount: number | null;
};

function attrText(attrs?: string[]) {
  return attrs?.length
    ? attrs.map((k) => CARGO_ATTRIBUTES.find((c) => c.key === k)?.label ?? k).join(", ")
    : "";
}

function SignBlock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View style={[s.box, { flex: 1 }]}>
      <Text style={s.h2}>{title}</Text>
      <Text style={{ marginBottom: 6 }}>Datum i vreme: ____________________</Text>
      {lines.map((l) => (
        <View key={l} style={{ marginBottom: 6 }}>
          <View style={s.signLine} />
          <Text style={s.muted}>{l}</Text>
        </View>
      ))}
    </View>
  );
}

/** Potvrda o preuzimanju i predaji (tovarni list): svi detalji pošiljke i potpisi obe strane. */
export function DeliveryNote({ d }: { d: DeliveryNoteData }) {
  return (
    <Document title={`Tovarni list ${d.number}`} author={d.company.name} creator="Kombiko">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.company}>{d.company.name}</Text>
            <Text style={s.muted}>
              {d.company.city} · {d.company.phone} · {d.company.email}
            </Text>
            {d.company.pib ? <Text style={s.muted}>PIB {d.company.pib}</Text> : null}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.h1}>Potvrda o preuzimanju i predaji</Text>
            <Text style={s.muted}>Broj {d.number}</Text>
          </View>
        </View>

        <View style={[s.row, s.section]}>
          <View style={[s.box, { flex: 1 }]}>
            <Text style={s.h2}>Prevoz</Text>
            <Labeled label="Posao">{d.title}</Labeled>
            <Labeled label="Termin">
              {formatDateOnly(d.date)}
              {d.time ? ` u ${d.time}` : ""}
            </Labeled>
            {d.vehicle ? (
              <Labeled label="Vozilo">
                {d.vehicle.name}
                {d.vehicle.plate ? ` (${d.vehicle.plate})` : ""}
              </Labeled>
            ) : null}
            {d.agreedAmount !== null ? (
              <Labeled label="Dogovorena cena">{formatRsd(d.agreedAmount)}</Labeled>
            ) : null}
          </View>
          <View style={[s.box, { flex: 1 }]}>
            <Text style={s.h2}>Klijent</Text>
            <Labeled label="Ime">{d.customer?.name ?? "—"}</Labeled>
            <Labeled label="Telefon">{d.customer?.phone ?? "—"}</Labeled>
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.h2}>Adrese</Text>
          {d.addresses.map((a, i) => (
            <View key={i} style={{ marginBottom: 3 }}>
              <Text>
                <Text style={s.bold}>
                  {i + 1}. {ADDRESS_KIND_LABELS[a.kind]}:{" "}
                </Text>
                {a.address}
              </Text>
              {a.details ? <Text style={[s.muted, { marginLeft: 12 }]}>{a.details}</Text> : null}
            </View>
          ))}
        </View>

        <View style={s.section}>
          <Text style={s.h2}>Šta se prevozi</Text>
          {d.items.length ? (
            <View style={{ borderTopWidth: 1, borderTopColor: "#D1D5DB" }}>
              {d.items.map((it, i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: "row",
                    borderBottomWidth: 1,
                    borderBottomColor: "#E5E7EB",
                    paddingVertical: 3,
                  }}
                >
                  <Text style={{ width: 24 }}>{i + 1}.</Text>
                  <Text style={{ flex: 2 }}>
                    {itemLabel(it.key)}
                    {it.note ? ` („${it.note}“)` : ""}
                  </Text>
                  <Text style={{ width: 40 }}>×{it.qty}</Text>
                  <Text style={[{ flex: 2 }, s.muted]}>{attrText(it.attributes)}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {d.description ? <Text style={{ marginTop: 4 }}>{d.description}</Text> : null}
          {d.valuablesNote ? <Labeled label="Dragoceno">{d.valuablesNote}</Labeled> : null}
          {d.services.length ? <Labeled label="Usluge">{d.services.join(", ")}</Labeled> : null}
          {d.clientNote ? <Labeled label="Napomena klijenta">{d.clientNote}</Labeled> : null}
        </View>

        <View style={[s.section, s.box]}>
          <Text style={s.h2}>Stanje pri predaji</Text>
          <View style={{ flexDirection: "row", marginBottom: 6 }}>
            <Checkbox label="Sve predato bez oštećenja" />
            <Checkbox label="Ima primedbi (upisati ispod)" />
          </View>
          <View style={s.signLine} />
          <View style={s.signLine} />
          <View style={{ flexDirection: "row", marginTop: 6 }}>
            <Text style={{ marginRight: 10 }}>Naplaćeno: ______________ din</Text>
            <Checkbox label="Gotovina" />
            <Checkbox label="Račun" />
          </View>
        </View>

        <View style={s.row} wrap={false}>
          <SignBlock title="Preuzeto" lines={["Potpis predavaoca (klijent)", "Potpis vozača"]} />
          <SignBlock title="Predato" lines={["Potpis primaoca", "Potpis vozača"]} />
        </View>

        <Footer left={`${d.company.name} · ${d.number}`} />
      </Page>
    </Document>
  );
}

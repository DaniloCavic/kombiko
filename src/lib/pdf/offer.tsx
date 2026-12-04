import { Document, Image, Page, Text, View } from "@react-pdf/renderer";

import { formatDateOnly, formatRsd } from "@/lib/format";
import { itemLabel } from "@/lib/items";
import { ADDRESS_KIND_LABELS } from "@/lib/jobs";

import { BRAND, Footer, Labeled, LINE, s } from "./base";

export type OfferPdfData = {
  number: string;
  createdAt: Date;
  validUntil: Date;
  amount: number;
  includes: string | null;
  note: string | null;
  company: {
    name: string;
    phone: string;
    email: string;
    pib: string | null;
    mb: string | null;
    address: string | null;
    city: string;
    rating: string | null;
    /** PNG logo (data URL) ili null. */
    logo: string | null;
  };
  request: {
    customerName: string;
    service: string;
    date: Date;
    timeFrom: string | null;
    flexible: boolean;
    addresses: { kind: keyof typeof ADDRESS_KIND_LABELS; address: string }[];
    items: { key: string; qty: number }[];
    services: string[];
    distanceKm: number | null;
  };
};

/** PDF ponude sa logom firme (Pro: pdf_offers) – klijent ga može sačuvati ili proslediti. */
export function OfferPdf({ d }: { d: OfferPdfData }) {
  const r = d.request;
  return (
    <Document title={`Ponuda ${d.number}`} author={d.company.name} creator="Kombiko">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            {d.company.logo ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image nema alt
              <Image src={d.company.logo} style={{ width: 54, height: 54, objectFit: "contain" }} />
            ) : null}
            <View>
              <Text style={s.company}>{d.company.name}</Text>
              <Text style={s.muted}>
                {d.company.address ?? d.company.city} · {d.company.phone}
              </Text>
              <Text style={s.muted}>{d.company.email}</Text>
              {d.company.pib || d.company.mb ? (
                <Text style={s.muted}>
                  {[d.company.pib && `PIB ${d.company.pib}`, d.company.mb && `MB ${d.company.mb}`]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.h1}>Ponuda za prevoz</Text>
            <Text style={s.muted}>Broj {d.number}</Text>
            <Text style={s.muted}>Datum {formatDateOnly(d.createdAt)}</Text>
          </View>
        </View>

        <View style={[s.row, s.section]}>
          <View style={[s.box, { flex: 1 }]}>
            <Text style={s.h2}>Za</Text>
            <Labeled label="Klijent">{r.customerName}</Labeled>
            <Labeled label="Usluga">{r.service}</Labeled>
            <Labeled label="Termin">
              {formatDateOnly(r.date)}
              {r.timeFrom ? ` od ${r.timeFrom}` : ""}
              {r.flexible ? " (fleksibilno)" : ""}
            </Labeled>
            {r.distanceKm ? (
              <Labeled label="Udaljenost">oko {Math.round(r.distanceKm)} km</Labeled>
            ) : null}
          </View>
          <View
            style={[
              s.box,
              { flex: 1, borderColor: BRAND, borderWidth: 2, justifyContent: "center" },
            ]}
          >
            <Text style={s.muted}>Cena</Text>
            <Text
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: BRAND,
                lineHeight: 1.2,
                marginVertical: 4,
              }}
            >
              {formatRsd(d.amount)}
            </Text>
            <Text style={s.muted}>Ponuda važi do {formatDateOnly(d.validUntil)}</Text>
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.h2}>Adrese</Text>
          {r.addresses.map((a, i) => (
            <Text key={i} style={{ marginBottom: 2 }}>
              <Text style={s.bold}>
                {i + 1}. {ADDRESS_KIND_LABELS[a.kind]}:{" "}
              </Text>
              {a.address}
            </Text>
          ))}
        </View>

        {r.items.length ? (
          <View style={s.section}>
            <Text style={s.h2}>Šta se prevozi</Text>
            <View style={{ borderTopWidth: 1, borderTopColor: LINE }}>
              {r.items.map((it, i) => (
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
                  <Text style={{ flex: 1 }}>{itemLabel(it.key)}</Text>
                  <Text style={{ width: 40 }}>×{it.qty}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={[s.section, s.box]}>
          <Text style={s.h2}>Šta je uključeno</Text>
          <Text>{d.includes || "Prevoz po opisu iz upita."}</Text>
          {r.services.length ? (
            <Labeled label="Traženo u upitu">{r.services.join(", ")}</Labeled>
          ) : null}
          {d.note ? (
            <View style={{ marginTop: 4 }}>
              <Labeled label="Napomena firme">{d.note}</Labeled>
            </View>
          ) : null}
        </View>

        {d.company.rating ? (
          <Text style={[s.muted, s.section]}>Ocena firme na Kombiku: {d.company.rating}</Text>
        ) : null}

        <Text style={s.muted}>
          Ponudu prihvatate na stranici svog upita (link iz emaila). Konačna cena se ne menja ako je
          opis stvari i adresa tačan. Plaćanje se dogovara direktno sa firmom.
        </Text>

        <Footer left={`${d.company.name} · ponuda ${d.number}`} />
      </Page>
    </Document>
  );
}

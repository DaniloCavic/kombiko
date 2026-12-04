import "server-only";

import { Document, Image, Page, Text, View } from "@react-pdf/renderer";

import { formatDate, formatRsd } from "@/lib/format";

import { BRAND, Footer, Labeled, LINE, MUTED, s } from "./base";

export type InvoiceDocData = {
  kind: "PROFORMA" | "INVOICE";
  number: string;
  issuedAt: Date;
  status: "ISSUED" | "PAID" | "CANCELLED";
  paidAt: Date | null;
  periodEnd: Date | null;
  platform: {
    recipientName: string;
    recipientAddress: string;
    accountNumber: string;
    pib?: string;
    mb?: string;
  };
  company: {
    name: string;
    city: string;
    email: string;
    phone: string;
    pib: string | null;
    mb: string | null;
  };
  planName: string;
  vehicleCount: number;
  months: number;
  /** Doplata za dodatne kombije do kraja perioda (dana); null za redovan paket. */
  topUpDays: number | null;
  pricePerVehicleRsd: number;
  amountRsd: number;
  reference: string;
  qrDataUrl: string | null;
};

const monthsText = (m: number) => (m === 1 ? "1 mesec" : m < 5 ? `${m} meseca` : `${m} meseci`);
const vehiclesText = (n: number) => (n === 1 ? "1 vozilo" : n < 5 ? `${n} vozila` : `${n} vozila`);

/** Predračun (sa IPS QR kodom za uplatu) ili račun za paket Kombika (F13, A7). */
export function InvoiceDoc({ d }: { d: InvoiceDocData }) {
  const proforma = d.kind === "PROFORMA";
  const title = proforma ? "Predračun" : "Račun";
  const item =
    d.topUpDays !== null
      ? `Kombiko ${d.planName} – doplata: ${vehiclesText(d.vehicleCount)} × ${d.topUpDays} ${d.topUpDays === 1 ? "dan" : "dana"}${d.periodEnd ? ` (do ${formatDate(d.periodEnd)})` : ""}`
      : `Kombiko ${d.planName} – ${vehiclesText(d.vehicleCount)} × ${monthsText(d.months)}`;
  return (
    <Document title={`${title} ${d.number}`} author="Kombiko">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.company}>Kombiko</Text>
            <Text style={s.muted}>{d.platform.recipientName}</Text>
            <Text style={s.muted}>{d.platform.recipientAddress}</Text>
            {d.platform.pib ? <Text style={s.muted}>PIB {d.platform.pib}</Text> : null}
            {d.platform.mb ? <Text style={s.muted}>MB {d.platform.mb}</Text> : null}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.h1}>
              {title} {d.number}
            </Text>
            <Text>Datum: {formatDate(d.issuedAt)}</Text>
            {proforma ? <Text>Rok za uplatu: 8 dana</Text> : null}
            {d.paidAt ? <Text>Plaćeno: {formatDate(d.paidAt)}</Text> : null}
            {d.status === "CANCELLED" ? (
              <Text style={{ color: "#B91C1C", fontWeight: 700 }}>STORNIRAN</Text>
            ) : null}
          </View>
        </View>

        <View style={[s.section, s.box]}>
          <Text style={s.h2}>Kupac</Text>
          <Text style={s.bold}>{d.company.name}</Text>
          <Text>{d.company.city}</Text>
          {d.company.pib ? <Labeled label="PIB">{d.company.pib}</Labeled> : null}
          {d.company.mb ? <Labeled label="MB">{d.company.mb}</Labeled> : null}
          <Text style={s.muted}>
            {d.company.email} · {d.company.phone}
          </Text>
        </View>

        <View style={s.section}>
          <View
            style={{
              flexDirection: "row",
              borderBottomWidth: 1,
              borderBottomColor: LINE,
              paddingBottom: 4,
              color: MUTED,
            }}
          >
            <Text style={{ flex: 1 }}>Opis</Text>
            <Text style={{ width: 90, textAlign: "right" }}>Cena po vozilu</Text>
            <Text style={{ width: 90, textAlign: "right" }}>Iznos</Text>
          </View>
          <View style={{ flexDirection: "row", paddingVertical: 6 }}>
            <Text style={{ flex: 1 }}>{item}</Text>
            <Text style={{ width: 90, textAlign: "right" }}>
              {formatRsd(d.pricePerVehicleRsd)}/mes.
            </Text>
            <Text style={{ width: 90, textAlign: "right" }}>{formatRsd(d.amountRsd)}</Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              borderTopWidth: 2,
              borderTopColor: BRAND,
              paddingTop: 6,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: 700 }}>Ukupno: {formatRsd(d.amountRsd)}</Text>
          </View>
          {d.periodEnd && d.topUpDays === null ? (
            <Text style={[s.muted, { marginTop: 4 }]}>Paket važi do {formatDate(d.periodEnd)}</Text>
          ) : null}
        </View>

        {proforma ? (
          <View style={[s.box, { flexDirection: "row", gap: 16 }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.h2}>Uplata</Text>
              <Labeled label="Primalac">
                {d.platform.recipientName}, {d.platform.recipientAddress}
              </Labeled>
              <Labeled label="Račun primaoca">{d.platform.accountNumber || "–"}</Labeled>
              <Labeled label="Iznos">{formatRsd(d.amountRsd)}</Labeled>
              <Labeled label="Šifra plaćanja">221</Labeled>
              <Labeled label="Model">97</Labeled>
              <Labeled label="Poziv na broj">{d.reference}</Labeled>
              <Labeled label="Svrha">{item}</Labeled>
              <Text style={[s.muted, { marginTop: 6 }]}>
                Paket se produžava kad uplata stigne (obično 1–2 radna dana). Uplatite tačno sa ovim
                pozivom na broj.
              </Text>
            </View>
            {d.qrDataUrl ? (
              <View style={{ alignItems: "center" }}>
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image src={d.qrDataUrl} style={{ width: 120, height: 120 }} />
                <Text style={[s.muted, { fontSize: 7.5 }]}>
                  IPS skeniraj u m-banking aplikaciji
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <Footer left={`${title} ${d.number}`} />
      </Page>
    </Document>
  );
}

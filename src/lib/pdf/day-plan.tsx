import { Document, Page, Text, View } from "@react-pdf/renderer";

import { formatDateOnly, formatRsd, plural } from "@/lib/format";
import { ADDRESS_KIND_LABELS, type JobAddress } from "@/lib/jobs";

import { Checkbox, Footer, LINE, s } from "./base";

export type DayPlanJob = {
  time: string | null;
  title: string;
  customer: { name: string; phone: string | null } | null;
  vehicle: string | null;
  addresses: JobAddress[];
  agreedAmount: number | null;
  note: string | null;
};

/** Plan dana za vozača: ture redom, sa kvadratićima za čekiranje. */
export function DayPlan({
  company,
  date,
  weekday,
  vehicle,
  jobs,
}: {
  company: string;
  date: Date;
  weekday: string;
  vehicle: string | null;
  jobs: DayPlanJob[];
}) {
  const total = jobs.reduce((sum, j) => sum + (j.agreedAmount ?? 0), 0);
  return (
    <Document title={`Plan dana ${formatDateOnly(date)}`} author={company} creator="Kombiko">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.company}>{company}</Text>
            <Text style={s.muted}>{vehicle ? `Vozilo: ${vehicle}` : "Sva vozila"}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.h1}>Plan dana</Text>
            <Text>
              {weekday}, {formatDateOnly(date)}
            </Text>
            <Text style={s.muted}>
              {jobs.length} {plural(jobs.length, ["posao", "posla", "poslova"])}
              {total ? ` · ukupno ${formatRsd(total)}` : ""}
            </Text>
          </View>
        </View>

        {jobs.map((j, i) => (
          <View
            key={i}
            wrap={false}
            style={{
              borderBottomWidth: 1,
              borderBottomColor: LINE,
              paddingVertical: 6,
              flexDirection: "row",
              gap: 10,
            }}
          >
            <View style={{ width: 44 }}>
              <Text style={{ fontSize: 13, fontWeight: 700 }}>{i + 1}.</Text>
              <Text style={s.bold}>{j.time ?? "—"}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.bold}>{j.title}</Text>
              {j.customer ? (
                <Text>
                  {j.customer.name}
                  {j.customer.phone ? ` · ${j.customer.phone}` : ""}
                </Text>
              ) : null}
              {j.addresses.map((a, k) => (
                <Text key={k}>
                  <Text style={s.muted}>{ADDRESS_KIND_LABELS[a.kind]}: </Text>
                  {a.address}
                </Text>
              ))}
              {j.note ? <Text style={s.muted}>Napomena: {j.note}</Text> : null}
              {j.vehicle && !vehicle ? <Text style={s.muted}>Vozilo: {j.vehicle}</Text> : null}
            </View>
            <View style={{ width: 120, alignItems: "flex-end", gap: 4 }}>
              {j.agreedAmount !== null ? (
                <Text style={s.bold}>{formatRsd(j.agreedAmount)}</Text>
              ) : null}
              <Checkbox label="Preuzeto" inline={false} />
              <Checkbox label="Predato" inline={false} />
              <Checkbox label="Naplaćeno" inline={false} />
            </View>
          </View>
        ))}

        <View style={{ marginTop: 14 }}>
          <Text style={s.h2}>Beleške</Text>
          <View style={s.signLine} />
          <View style={s.signLine} />
          <View style={s.signLine} />
        </View>
        <Footer left={`${company} · plan za ${formatDateOnly(date)}`} />
      </Page>
    </Document>
  );
}

import "server-only";

import path from "node:path";

import { Font, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";

const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");

let registered = false;
/** Inter sa svim srpskim slovima (č, ć, đ – standardni PDF fontovi ih nemaju). */
export function registerFonts() {
  if (registered) return;
  Font.register({
    family: "Inter",
    fonts: [
      { src: path.join(FONT_DIR, "Inter-Regular.ttf"), fontWeight: 400 },
      { src: path.join(FONT_DIR, "Inter-SemiBold.ttf"), fontWeight: 600 },
      { src: path.join(FONT_DIR, "Inter-Bold.ttf"), fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}

export const BRAND = "#0B2D6B";
export const ACCENT = "#14B8A6";
export const MUTED = "#6B7280";
export const LINE = "#D1D5DB";

export const s = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 9.5, padding: 32, color: "#111827", lineHeight: 1.35 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 2,
    borderBottomColor: BRAND,
    paddingBottom: 8,
    marginBottom: 12,
  },
  company: { fontSize: 13, fontWeight: 700, color: BRAND },
  muted: { color: MUTED },
  h1: { fontSize: 14, fontWeight: 700, marginBottom: 2 },
  h2: { fontSize: 10.5, fontWeight: 600, color: BRAND, marginBottom: 4 },
  section: { marginBottom: 10 },
  row: { flexDirection: "row", gap: 12 },
  box: { borderWidth: 1, borderColor: LINE, borderRadius: 4, padding: 8 },
  bold: { fontWeight: 600 },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: MUTED,
  },
  check: { width: 10, height: 10, borderWidth: 1, borderColor: "#111827", marginRight: 4 },
  signLine: { borderBottomWidth: 1, borderBottomColor: "#111827", height: 22, marginBottom: 2 },
});

export function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ marginBottom: 3 }}>
      <Text>
        <Text style={s.muted}>{label}: </Text>
        {children}
      </Text>
    </View>
  );
}

export function Checkbox({ label, inline = true }: { label: string; inline?: boolean }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        marginRight: inline ? 10 : 0,
        width: inline ? undefined : 70,
      }}
    >
      <View style={s.check} />
      <Text>{label}</Text>
    </View>
  );
}

export function Footer({ left }: { left: string }) {
  return (
    <View style={s.footer} fixed>
      <Text>{left}</Text>
      <Text
        render={({ pageNumber, totalPages }) =>
          `Strana ${pageNumber} od ${totalPages} · napravljeno preko Kombiko.rs`
        }
      />
    </View>
  );
}

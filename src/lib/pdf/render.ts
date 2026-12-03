import "server-only";

import { type DocumentProps, renderToBuffer } from "@react-pdf/renderer";
import type { ReactElement } from "react";

import { registerFonts } from "./base";

/** PDF kao odgovor; „inline“ da se otvori u pregledaču telefona (odatle štampa ili deli). */
export async function pdfResponse(doc: ReactElement, filename: string): Promise<Response> {
  registerFonts();
  const buffer = await renderToBuffer(doc as ReactElement<DocumentProps>);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

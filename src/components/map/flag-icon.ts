import L from "leaflet";

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

/**
 * Zastavica sa nazivom firme na tačnoj lokaciji baze (kao na Bookingu).
 * Vrh štapa je tačka na mapi; `active` = istaknuta (izabrana ili pod mišem).
 */
export function flagIcon(name: string, active = false) {
  const bg = active ? "#14B8A6" : "#0B2D6B";
  return L.divIcon({
    className: "",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `<div style="position:absolute;left:0;bottom:0;transform:translateX(-1px);pointer-events:auto">
      <div style="position:absolute;left:0;bottom:0;width:2px;height:34px;background:#1f2937;border-radius:1px"></div>
      <div style="position:absolute;left:2px;bottom:16px;display:flex;align-items:center;gap:4px;white-space:nowrap;background:${bg};color:#fff;font:600 12px/1 Inter,sans-serif;padding:5px 8px 5px 6px;border-radius:0 6px 6px 0;box-shadow:0 1px 4px rgba(0,0,0,.35)">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M4 22V4"/><path d="M4 4h13l-2 4 2 4H4"/></svg>${esc(name)}
      </div>
      <div style="position:absolute;left:-4px;bottom:-4px;width:10px;height:10px;border-radius:50%;background:${bg};border:2px solid #fff"></div>
    </div>`,
  });
}

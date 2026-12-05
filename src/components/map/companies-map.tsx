"use client";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";

import { formatRsd } from "@/lib/format";
import type { LatLng } from "@/lib/geo";

import { flagIcon } from "./flag-icon";

export type MapCompany = {
  slug: string;
  name: string;
  base: LatLng;
  rating: string;
  minPrice: number | null;
  distanceKm: number | null;
};

const youIcon = L.divIcon({
  className: "",
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  html: `<div title="Traženo mesto" style="width:18px;height:18px;border-radius:50%;background:#ef4444;border:3px solid #fff;box-shadow:0 0 0 2px #ef4444"></div>`,
});

function Fit({ points }: { points: LatLng[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) map.setView([44.2, 20.9], 7);
    else if (points.length === 1) map.setView([points[0].lat, points[0].lng], 12);
    else
      map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), {
        padding: [40, 40],
        maxZoom: 14,
      });
  }, [map, points]);
  return null;
}

/** Sve firme iz pretrage na mapi: zastavica sa nazivom na tačnoj adresi baze (kao na Bookingu). */
export default function CompaniesMap({
  companies,
  point,
  requestQuery,
}: {
  companies: MapCompany[];
  point: LatLng | null;
  requestQuery: string;
}) {
  const points = useMemo(
    () => [...companies.map((c) => c.base), ...(point ? [point] : [])],
    [companies, point],
  );
  return (
    <MapContainer
      center={[44.2, 20.9]}
      zoom={7}
      className="h-[70vh] min-h-96 w-full rounded-xl border"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {point ? <Marker position={[point.lat, point.lng]} icon={youIcon} /> : null}
      {companies.map((c) => (
        <Marker key={c.slug} position={[c.base.lat, c.base.lng]} icon={flagIcon(c.name)}>
          <Popup>
            <div style={{ display: "grid", gap: 4, minWidth: 180, font: "13px Inter,sans-serif" }}>
              <b style={{ fontSize: 14 }}>{c.name}</b>
              <span>
                ★ {c.rating}
                {c.distanceKm !== null ? ` · ${c.distanceKm} km od Vas` : ""}
              </span>
              <span>{c.minPrice ? `od ${formatRsd(c.minPrice)}` : "Cena na upit"}</span>
              <span style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <a href={`/f/${c.slug}`}>Profil</a>
                <a href={`/zatrazi-ponudu?firma=${c.slug}${requestQuery}`}>
                  <b>Zatraži ponudu</b>
                </a>
              </span>
            </div>
          </Popup>
        </Marker>
      ))}
      <Fit points={points} />
    </MapContainer>
  );
}

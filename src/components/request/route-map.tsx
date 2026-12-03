"use client";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";

import type { LatLng } from "@/lib/geo";

const colors = { PICKUP: "#0B2D6B", STOP: "#64748b", DROPOFF: "#14B8A6" } as const;

function pin(label: string, kind: keyof typeof colors) {
  return L.divIcon({
    className: "",
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    html: `<div style="background:${colors[kind]};color:#fff;width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"><span style="transform:rotate(45deg);font:600 12px Inter,sans-serif">${label}</span></div>`,
  });
}

function FitBounds({ points, fallback }: { points: LatLng[]; fallback: LatLng }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) map.setView([fallback.lat, fallback.lng], 12);
    else if (points.length === 1) map.setView([points[0].lat, points[0].lng], 14);
    else map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [30, 30] });
  }, [map, points, fallback]);
  return null;
}

/** Mapa sa adresama upita (Leaflet + OpenStreetMap). Linija je ilustracija, ne tačna ruta. */
export default function RouteMap({
  stops,
  center,
}: {
  stops: { kind: "PICKUP" | "STOP" | "DROPOFF"; lat: number; lng: number }[];
  center: LatLng;
}) {
  const points = stops.map(({ lat, lng }) => ({ lat, lng }));
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={12}
      scrollWheelZoom={false}
      className="h-56 w-full rounded-lg border sm:h-72"
      attributionControl
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {stops.map((s, i) => (
        <Marker
          key={`${s.lat},${s.lng},${i}`}
          position={[s.lat, s.lng]}
          icon={pin(s.kind === "PICKUP" ? "A" : s.kind === "DROPOFF" ? "B" : String(i), s.kind)}
        />
      ))}
      {points.length > 1 ? (
        <Polyline
          positions={points.map((p) => [p.lat, p.lng])}
          pathOptions={{ color: "#0B2D6B", weight: 3, dashArray: "6 6" }}
        />
      ) : null}
      <FitBounds points={points} fallback={center} />
    </MapContainer>
  );
}

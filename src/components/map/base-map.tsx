"use client";

import "leaflet/dist/leaflet.css";

import { useEffect } from "react";
import { Circle, MapContainer, Marker, TileLayer, useMap } from "react-leaflet";

import type { LatLng } from "@/lib/geo";

import { flagIcon } from "./flag-icon";

function Fit({ point, radiusKm }: { point: LatLng; radiusKm: number | null }) {
  const map = useMap();
  useEffect(() => {
    if (radiusKm) {
      const r = radiusKm / 111; // stepeni, približno
      map.fitBounds(
        [
          [point.lat - r, point.lng - r * 1.4],
          [point.lat + r, point.lng + r * 1.4],
        ],
        { padding: [10, 10] },
      );
    } else map.setView([point.lat, point.lng], radiusKm === null ? 7 : 14);
  }, [map, point, radiusKm]);
  return null;
}

/** Adresa baze firme sa zastavicom i krugom rada (panel: profil i onboarding). */
export default function BaseMap({
  point,
  name,
  radiusKm,
}: {
  point: LatLng;
  name: string;
  radiusKm: number | null;
}) {
  return (
    <MapContainer
      center={[point.lat, point.lng]}
      zoom={12}
      scrollWheelZoom={false}
      className="h-64 w-full rounded-lg border"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {radiusKm ? (
        <Circle
          center={[point.lat, point.lng]}
          radius={radiusKm * 1000}
          pathOptions={{ color: "#14B8A6", weight: 2, fillOpacity: 0.08 }}
        />
      ) : null}
      <Marker position={[point.lat, point.lng]} icon={flagIcon(name)} />
      <Fit point={point} radiusKm={radiusKm} />
    </MapContainer>
  );
}

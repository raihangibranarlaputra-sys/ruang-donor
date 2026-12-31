"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import { PETA_WARNA, type MapPoint } from "@/lib/peta";

// Pusat Bandar Lampung, hanya dipakai bila belum ada titik yang bisa ditampilkan.
const PUSAT: [number, number] = [-5.45, 105.2667];

/** Terbang ke titik yang dipilih dari daftar. */
function FlyTo({ point }: { point: MapPoint | null }) {
  const map = useMap();
  useEffect(() => {
    if (point) map.flyTo([point.lat, point.lng], 16, { duration: 0.8 });
  }, [map, point]);
  return null;
}

export default function MapView({ points, selected }: { points: MapPoint[]; selected: MapPoint | null }) {
  const bounds: [number, number][] = points.map((p) => [p.lat, p.lng]);
  // Ada titik: peta menyesuaikan diri supaya semuanya terlihat. Tidak ada titik: tampilkan pusat kota.
  const view = bounds.length
    ? { bounds, boundsOptions: { padding: [40, 40] as [number, number], maxZoom: 15 } }
    : { center: PUSAT, zoom: 12 };

  return (
    <MapContainer {...view} scrollWheelZoom className="h-full w-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {points.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lng]}
          radius={p.id === selected?.id ? 13 : 9}
          pathOptions={{ color: "#ffffff", weight: 2, fillColor: PETA_WARNA[p.kind], fillOpacity: 0.95 }}
        >
          <Popup>
            <strong>{p.name}</strong>
            {p.address && (<><br />{p.address}</>)}
            {p.info && (<><br />{p.info}</>)}
            <br />
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noopener noreferrer">Rute</a>
            {p.href && (<> · <a href={p.href}>Lihat kegiatan</a></>)}
          </Popup>
        </CircleMarker>
      ))}
      <FlyTo point={selected} />
    </MapContainer>
  );
}

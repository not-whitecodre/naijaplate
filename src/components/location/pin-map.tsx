"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";

/*
  A Leaflet map with one shop pin, on OpenStreetMap tiles.
  Interactive: drag the pin or tap the map to move it. On touch screens
  the map itself doesn't pan with one finger, so the page still scrolls.
  Static: no dragging, no zoom, just the pin.
  Load it with next/dynamic (ssr: false); see location/map.tsx.
*/

export const ILORIN = { lat: 8.49, lng: 4.55 };

const pinIcon = L.divIcon({
  className: "",
  iconSize: [36, 44],
  iconAnchor: [18, 42],
  html: `<svg width="36" height="44" viewBox="0 0 36 44" aria-hidden="true"><path d="M18 43s15-14.5 15-25A15 15 0 0 0 3 18c0 10.5 15 25 15 25z" fill="#1f4fd8" stroke="#fff" stroke-width="2.5"/><circle cx="18" cy="18" r="6" fill="#fff"/></svg>`,
});

export default function PinMap({
  lat,
  lng,
  accuracy,
  onMove,
  zoom = 16,
  interactive = true,
  label = "Map of your shop's location",
}: {
  lat: number | null;
  lng: number | null;
  accuracy?: number | null;
  onMove?: (lat: number, lng: number) => void;
  zoom?: number;
  interactive?: boolean;
  label?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pin = useRef<L.Marker | null>(null);
  const ring = useRef<L.Circle | null>(null);
  const moveRef = useRef(onMove);
  useEffect(() => {
    moveRef.current = onMove;
  }, [onMove]);

  // Create once.
  useEffect(() => {
    if (!box.current || map.current) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const m = L.map(box.current, {
      center: [lat ?? ILORIN.lat, lng ?? ILORIN.lng],
      zoom: lat != null ? zoom : 13,
      scrollWheelZoom: false,
      dragging: interactive && !coarse,
      touchZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: false,
      keyboard: interactive,
      zoomControl: interactive,
      attributionControl: true,
    });
    m.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }).addTo(m);
    if (interactive) {
      m.on("click", (e: L.LeafletMouseEvent) => moveRef.current?.(e.latlng.lat, e.latlng.lng));
    }
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      pin.current = null;
      ring.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow the pin.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (lat == null || lng == null) {
      pin.current?.remove();
      pin.current = null;
      return;
    }
    const at = L.latLng(lat, lng);
    if (!pin.current) {
      pin.current = L.marker(at, { icon: pinIcon, draggable: interactive, keyboard: false, title: "Your shop" }).addTo(m);
      pin.current.on("dragend", () => {
        const p = pin.current?.getLatLng();
        if (p) moveRef.current?.(p.lat, p.lng);
      });
      m.setView(at, Math.max(m.getZoom(), zoom));
    } else {
      pin.current.setLatLng(at);
      if (!m.getBounds().pad(-0.2).contains(at)) m.panTo(at);
    }
  }, [lat, lng, interactive, zoom]);

  // Accuracy circle from the device location.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    ring.current?.remove();
    ring.current = null;
    if (lat != null && lng != null && accuracy && accuracy > 0) {
      ring.current = L.circle([lat, lng], { radius: accuracy, color: "#1f4fd8", weight: 1, fillOpacity: 0.08, interactive: false }).addTo(m);
    }
  }, [lat, lng, accuracy]);

  // isolate: keep Leaflet's own z-indexes (up to 1000) from covering our headers and dialogs.
  return <div ref={box} role="region" aria-label={label} className="relative isolate z-0 h-full w-full bg-canvas" />;
}

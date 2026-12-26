"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const CAMPUS_CENTER: L.LatLngTuple = [32.6415, 74.1654];

const markerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

type Props = {
  onSelect?: (loc: { lat: number; lng: number }) => void;
};

export default function CampusMap({ onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current).setView(CAMPUS_CENTER, 16);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    // Campus ka main marker
    L.marker(CAMPUS_CENTER, { icon: markerIcon })
      .addTo(map)
      .bindPopup("University of Gujrat, Hafiz Hayat Campus");

    // Whole campus boundary: Nominatim se polygon lo, na mile to circle
    fetch(
      "https://nominatim.openstreetmap.org/search?q=University+of+Gujrat+Hafiz+Hayat&format=json&polygon_geojson=1&limit=1"
    )
      .then((r) => r.json())
      .then((data) => {
        const geo = data?.[0]?.geojson;
        if (geo && (geo.type === "Polygon" || geo.type === "MultiPolygon")) {
          const layer = L.geoJSON(geo, {
            style: { color: "#16a34a", weight: 2, fillOpacity: 0.1 },
          }).addTo(map);
          map.fitBounds(layer.getBounds());
        } else {
          L.circle(CAMPUS_CENTER, {
            radius: 450,
            color: "#16a34a",
            fillOpacity: 0.1,
          }).addTo(map);
        }
      })
      .catch(() => {
        L.circle(CAMPUS_CENTER, { radius: 450, color: "#16a34a" }).addTo(map);
      });

    // Report ke liye exact jagah choose karna
    let picked: L.Marker | null = null;
    map.on("click", (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      if (picked) picked.setLatLng(e.latlng);
      else picked = L.marker(e.latlng, { icon: markerIcon }).addTo(map);
      onSelect?.({ lat, lng });
    });

    return () => {
      map.remove();
    };
  }, [onSelect]);

  return (
    <div
      ref={containerRef}
      style={{ height: "400px", width: "100%", borderRadius: "12px" }}
    />
  );
}
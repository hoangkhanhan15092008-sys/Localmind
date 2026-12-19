import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { CATEGORY_META } from '../data/places';
import type { ItineraryStop, Place, PlaceReview } from '../types';
import { buildGoogleMapsSearchUrl } from '../utils/maps';
import { formatRatingScore, getPlaceRatingSummary } from '../utils/reviews';

interface LeafletMapProps {
  places: Place[];
  itineraryStops?: ItineraryStop[];
  showRoute?: boolean;
  focusedPlace?: Place | null;
  favoriteIds: string[];
  userReviews: PlaceReview[];
  onToggleFavorite: (placeId: string) => void;
  onSelectPlace: (place: Place) => void;
  heightClass?: string;
}

const HUE_CENTER: [number, number] = [16.4637, 107.5909];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function LeafletMap({
  places,
  itineraryStops = [],
  showRoute = false,
  focusedPlace = null,
  favoriteIds,
  userReviews,
  onToggleFavorite,
  onSelectPlace,
  heightClass = 'h-[540px]',
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map());
  const callbacksRef = useRef({ onToggleFavorite, onSelectPlace });
  const dataRef = useRef({ places, itineraryStops });

  useEffect(() => {
    callbacksRef.current = { onToggleFavorite, onSelectPlace };
  }, [onToggleFavorite, onSelectPlace]);

  useEffect(() => {
    dataRef.current = { places, itineraryStops };
  }, [places, itineraryStops]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: HUE_CENTER,
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    // Handle popup button clicks safely via event delegation
    map.on('popupopen', (event) => {
      const el = event.popup.getElement();
      if (!el) return;

      const favBtn = el.querySelector<HTMLButtonElement>('[data-action="fav"]');
      if (favBtn) {
        favBtn.onclick = () => {
          const id = favBtn.dataset.placeId;
          if (id) callbacksRef.current.onToggleFavorite(id);
        };
      }

      const detailBtn = el.querySelector<HTMLButtonElement>('[data-action="detail"]');
      if (detailBtn) {
        detailBtn.onclick = () => {
          const id = detailBtn.dataset.placeId;
          const found =
            dataRef.current.places.find((p) => p.id === id) ??
            dataRef.current.itineraryStops.find((s) => s.place.id === id)?.place;
          if (found) callbacksRef.current.onSelectPlace(found);
        };
      }
    });

    const timer = window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markersByIdRef.current.clear();
    };
  }, []);

  // Re-render markers & polyline when data changes
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markersByIdRef.current.clear();

    const routeOrderById = new Map<string, number>();
    if (showRoute) {
      itineraryStops.forEach((stop) => {
        routeOrderById.set(stop.place.id, stop.order);
      });
    }

    // Draw polyline route if itinerary is active
    if (showRoute && itineraryStops.length >= 2) {
      const latLngs: [number, number][] = itineraryStops.map((s) => [s.place.lat, s.place.lng]);
      L.polyline(latLngs, {
        color: '#B55331',
        weight: 3.5,
        opacity: 0.85,
        dashArray: '7, 7',
      }).addTo(group);
    }

    const activeBounds: [number, number][] = [];

    places.forEach((place) => {
      const meta = CATEGORY_META[place.category];
      const orderNum = routeOrderById.get(place.id);
      const isFav = favoriteIds.includes(place.id);
      const size = orderNum ? 30 : 22;

      const labelHtml = orderNum
        ? String(orderNum)
        : place.category === 'food'
          ? 'Ă'
          : place.category === 'tourism'
            ? 'D'
            : 'L';

      const icon = L.divIcon({
        className: '',
        html: `<div class="hue-marker-pin" style="width:${size}px;height:${size}px;background:${meta.color};">${labelHtml}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        popupAnchor: [0, -size / 2],
      });

      const mapsUrl = buildGoogleMapsSearchUrl(place);
      const ratingSummary = getPlaceRatingSummary(place.id, userReviews);
      const popupHtml = `
        <div style="padding:12px 14px;min-width:230px;max-width:270px;font-family:'Be Vietnam Pro',sans-serif;">
          <p style="font-size:11px;font-weight:600;color:${meta.textColor};margin:0;">
            ${escapeHtml(meta.label)}${orderNum ? ` · Điểm #${orderNum}` : ''} · <span style="color:#8C6324;">★ ${formatRatingScore(ratingSummary.averageRating)}</span> <span style="color:#625A4E;font-weight:400;">(${ratingSummary.reviewCount})</span>
          </p>
          <h4 style="font-family:'Lora',serif;font-size:15px;font-weight:600;color:#1C2A23;margin:4px 0 4px;">
            ${escapeHtml(place.name)}
          </h4>
          <p style="font-size:12px;color:#625A4E;margin:0 0 10px;line-height:1.45;">
            ${escapeHtml(place.address)}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <button type="button" data-action="fav" data-place-id="${escapeHtml(place.id)}"
              style="cursor:pointer;padding:5px 9px;border-radius:6px;border:1px solid ${isFav ? '#B55331' : '#DCD3C2'};background:${isFav ? '#F4E6DF' : '#FDFBF7'};color:${isFav ? '#933F22' : '#252320'};font-size:11px;font-weight:600;">
              ${isFav ? '♥ Đã lưu' : '♡ Lưu'}
            </button>
            <button type="button" data-action="detail" data-place-id="${escapeHtml(place.id)}"
              style="cursor:pointer;padding:5px 9px;border-radius:6px;border:1px solid #DCD3C2;background:#FDFBF7;color:#1C2A23;font-size:11px;font-weight:600;">
              Chi tiết
            </button>
            <a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer"
              style="display:inline-block;padding:5px 9px;border-radius:6px;background:#283B32;color:#FDFBF7;font-size:11px;font-weight:600;text-decoration:none;">
              Google Maps ↗
            </a>
          </div>
        </div>
      `;

      const marker = L.marker([place.lat, place.lng], { icon })
        .bindPopup(popupHtml)
        .addTo(group);

      markersByIdRef.current.set(place.id, marker);
      activeBounds.push([place.lat, place.lng]);
    });

    // Fit map cleanly
    if (showRoute && itineraryStops.length >= 2) {
      const routeBounds = L.latLngBounds(itineraryStops.map((s) => [s.place.lat, s.place.lng]));
      map.fitBounds(routeBounds, { padding: [48, 48], maxZoom: 15 });
    } else if (!focusedPlace && activeBounds.length > 0) {
      const downtownBounds = activeBounds.filter(([lat]) => lat > 16.38);
      const fitPoints = downtownBounds.length >= 3 ? downtownBounds : activeBounds;
      map.fitBounds(L.latLngBounds(fitPoints), { padding: [36, 36], maxZoom: 14 });
    }
  }, [places, itineraryStops, showRoute, favoriteIds, userReviews, focusedPlace]);

  // Pan to focused place when selected from list
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedPlace) return;
    map.flyTo([focusedPlace.lat, focusedPlace.lng], 15, { duration: 0.6 });
    const marker = markersByIdRef.current.get(focusedPlace.id);
    if (marker) {
      window.setTimeout(() => marker.openPopup(), 250);
    }
  }, [focusedPlace]);

  return (
    <div
      ref={containerRef}
      data-testid="leaflet-map-container"
      className={`w-full rounded-lg border border-[#DCD3C2] ${heightClass}`}
      aria-label="Bản đồ tương tác Leaflet khu vực Huế"
    />
  );
}

import type { Place } from '../types';

/**
 * Generates a Google Maps search URL for a single location.
 */
export function buildGoogleMapsSearchUrl(place: Pick<Place, 'name' | 'address'>): string {
  const query = `${place.name}, ${place.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/**
 * Generates a Google Maps directions URL for a multi-stop itinerary.
 */
export function buildGoogleMapsDirectionsUrl(places: Place[]): string {
  const seen = new Set<string>();
  const uniquePlaces = places.filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });

  if (uniquePlaces.length === 0) {
    return 'https://www.google.com/maps/search/?api=1&query=Hue+Vietnam';
  }
  if (uniquePlaces.length === 1) {
    return buildGoogleMapsSearchUrl(uniquePlaces[0]);
  }
  const toQuery = (p: Place) => `${p.name}, ${p.address}`;
  const origin = encodeURIComponent(toQuery(uniquePlaces[0]));
  const destination = encodeURIComponent(toQuery(uniquePlaces[uniquePlaces.length - 1]));
  // Google Maps supports up to 9 intermediate waypoints reliably in URL links
  const middle = uniquePlaces.slice(1, -1).slice(0, 9);

  if (middle.length === 0) {
    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
  }

  const waypoints = middle.map((p) => encodeURIComponent(toQuery(p))).join('%7C');
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&waypoints=${waypoints}&travelmode=driving`;
}

/**
 * Generates an embeddable Google Maps iframe URL without requiring an API key.
 */
export function buildGoogleMapsEmbedUrl(query: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
}

/**
 * Calculates approximate distance between two lat/lng points in kilometers (Haversine).
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

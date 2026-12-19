import type { PlaceReview, SavedItinerary, SiteFeedback } from '../types';

const FAVORITES_KEY = 'localmind_hue_favorites_v1';
const ITINERARIES_KEY = 'localmind_hue_itineraries_v1';
const REVIEWS_KEY = 'localmind_hue_reviews_v1';
const FEEDBACK_KEY = 'localmind_hue_feedback_v1';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadFavorites(): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadSavedItineraries(): SavedItinerary[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(ITINERARIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveItineraries(items: SavedItinerary[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(ITINERARIES_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadUserReviews(): PlaceReview[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserReviews(items: PlaceReview[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(REVIEWS_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadSiteFeedbacks(): SiteFeedback[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(FEEDBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSiteFeedbacks(items: SiteFeedback[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(FEEDBACK_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors gracefully
  }
}

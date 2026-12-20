export type PlaceCategory = 'food' | 'tourism' | 'stay';

export type NavTab = 'home' | 'planner' | 'map' | 'places' | 'saved' | 'feedback';

export type TimeSlot = 'Sáng' | 'Trưa' | 'Chiều' | 'Tối' | 'Nghỉ ngơi';

export interface Place {
  id: string;
  name: string;
  address: string;
  category: PlaceCategory;
  categoryLabel: string;
  district: string;
  lat: number;
  lng: number;
  image: string;
  galleryImages?: string[];
  summary: string;
  highlights: string[];
  bestTime: string;
  priceRange: string;
  openHours: string;
  keywords: string[];
}

export type BudgetLevel = 'any' | 'low' | 'medium' | 'high';

export interface ParsedIntent {
  rawQuery: string;
  days: number;
  nights: number;
  foodCount: number;
  tourismCount: number;
  stayCount: number;
  areaPreference: string;
  moodTags: string[];
  requestedKeywords: string[];
  budgetVnd: number | null;
  budgetLevel: BudgetLevel;
  budgetLabel: string;
  summary: string;
}

export interface ItineraryStop {
  order: number;
  day?: number;
  timeLabel: string;
  slot: TimeSlot;
  place: Place;
  reason: string;
  duration: string;
  estimatedCostVnd: number;
  isRepeatStay?: boolean;
  isBackupStay?: boolean;
}

export interface ItineraryCostBreakdown {
  totalVnd: number;
  foodVnd: number;
  tourismVnd: number;
  stayVnd: number;
  stayPerNightVnd: number;
  nights: number;
}

export interface SavedItinerary {
  id: string;
  title: string;
  query: string;
  createdAt: string;
  intent: ParsedIntent;
  stops: ItineraryStop[];
}

export interface ReviewMediaItem {
  id: string;
  type: 'image' | 'video';
  name: string;
  mimeType: string;
  size: number;
}

export interface PlaceReview {
  id: string;
  placeId: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
  isUserSubmitted?: boolean;
  media?: ReviewMediaItem[];
}

export type SiteFeedbackTopic =
  | 'Giao diện'
  | 'Dữ liệu địa điểm'
  | 'Lập lịch trình AI'
  | 'Bản đồ'
  | 'Khác';

export interface SiteFeedback {
  id: string;
  topic: SiteFeedbackTopic;
  rating: number;
  author: string;
  message: string;
  createdAt: string;
}

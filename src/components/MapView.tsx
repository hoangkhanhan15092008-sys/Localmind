import { useMemo, useState } from 'react';
import { ExternalLink, Layers, MapPin, Navigation, Star } from 'lucide-react';
import { CATEGORY_META, HUE_PLACES } from '../data/places';
import type { ItineraryStop, Place, PlaceCategory, PlaceReview } from '../types';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsSearchUrl,
} from '../utils/maps';
import { formatRatingScore, getPlaceRatingSummary } from '../utils/reviews';
import { LeafletMap } from './LeafletMap';

interface MapViewProps {
  itineraryStops: ItineraryStop[];
  favoriteIds: string[];
  userReviews: PlaceReview[];
  focusedPlace: Place | null;
  onFocusPlace: (place: Place | null) => void;
  onToggleFavorite: (placeId: string) => void;
  onSelectPlace: (place: Place) => void;
}

type MapMode = 'leaflet' | 'google';

export function MapView({
  itineraryStops,
  favoriteIds,
  userReviews,
  focusedPlace,
  onFocusPlace,
  onToggleFavorite,
  onSelectPlace,
}: MapViewProps) {
  const [mapMode, setMapMode] = useState<MapMode>('leaflet');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PlaceCategory>('all');
  const [showRoute, setShowRoute] = useState<boolean>(itineraryStops.length > 0);

  const visiblePlaces = useMemo(() => {
    if (showRoute && itineraryStops.length > 0) {
      return itineraryStops.map((s) => s.place);
    }
    return categoryFilter === 'all'
      ? HUE_PLACES
      : HUE_PLACES.filter((p) => p.category === categoryFilter);
  }, [categoryFilter, showRoute, itineraryStops]);

  const googleEmbedQuery = focusedPlace
    ? `${focusedPlace.name}, ${focusedPlace.address}`
    : 'Hoàng Thành Huế, Việt Nam';
  const googleEmbedUrl = buildGoogleMapsEmbedUrl(googleEmbedQuery);

  const fullRouteUrl = useMemo(
    () => buildGoogleMapsDirectionsUrl(itineraryStops.map((s) => s.place)),
    [itineraryStops]
  );

  return (
    <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-[#DCD3C2] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#283B32]">Bản đồ &amp; chỉ đường</p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C2A23]">
            Khám phá Huế trên bản đồ tương tác
          </h1>
          <p className="mt-1.5 text-sm text-[#625A4E]">
            Chuyển đổi linh hoạt giữa Leaflet (OpenStreetMap) và Google Maps Embed. Chạm từng điểm để xem địa chỉ, lưu yêu thích hoặc chỉ đường.
          </p>
        </div>

        {/* Map provider switcher */}
        <div
          role="group"
          aria-label="Chọn chế độ xem bản đồ"
          className="inline-flex shrink-0 items-center rounded-lg border border-[#DCD3C2] bg-[#EDE7DA] p-1"
        >
          <button
            type="button"
            onClick={() => setMapMode('leaflet')}
            aria-pressed={mapMode === 'leaflet'}
            className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              mapMode === 'leaflet'
                ? 'bg-[#FDFBF7] text-[#1C2A23] shadow-sm'
                : 'text-[#625A4E] hover:text-[#1C2A23]'
            }`}
          >
            Leaflet (OSM)
          </button>
          <button
            type="button"
            onClick={() => setMapMode('google')}
            aria-pressed={mapMode === 'google'}
            className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              mapMode === 'google'
                ? 'bg-[#FDFBF7] text-[#1C2A23] shadow-sm'
                : 'text-[#625A4E] hover:text-[#1C2A23]'
            }`}
          >
            Google Maps Embed
          </button>
        </div>
      </div>

      {/* Filter toolbar + Legend */}
      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'all', label: `Tất cả (${HUE_PLACES.length})` },
            { id: 'food', label: 'Ăn uống (11)' },
            { id: 'tourism', label: 'Du lịch (10)' },
            { id: 'stay', label: 'Lưu trú (5)' },
          ] as const).map((tab) => {
            const active = !showRoute && categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setShowRoute(false);
                  setCategoryFilter(tab.id);
                }}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#283B32] text-[#FDFBF7]'
                    : 'border border-[#DCD3C2] bg-[#FDFBF7] text-[#625A4E] hover:text-[#1C2A23]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}

          {itineraryStops.length > 0 && (
            <button
              type="button"
              onClick={() => setShowRoute((prev) => !prev)}
              aria-pressed={showRoute}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                showRoute
                  ? 'bg-[#B55331] text-[#FDFBF7]'
                  : 'border border-[#B55331]/40 bg-[#FBF4F0] text-[#933F22] hover:bg-[#F4E6DF]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lộ trình AI ({itineraryStops.length} điểm)</span>
            </button>
          )}
        </div>

        {/* Color Legend (plain text + tiny swatches) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#625A4E]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#B55331]" aria-hidden="true" />
            Ăn uống (Ă)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#283B32]" aria-hidden="true" />
            Du lịch (D)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#8C6324]" aria-hidden="true" />
            Lưu trú (L)
          </span>
        </div>
      </div>

      {/* Main map + sidebar layout */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {mapMode === 'leaflet' ? (
            <LeafletMap
              places={visiblePlaces}
              itineraryStops={itineraryStops}
              showRoute={showRoute && itineraryStops.length > 0}
              focusedPlace={focusedPlace}
              favoriteIds={favoriteIds}
              userReviews={userReviews}
              onToggleFavorite={onToggleFavorite}
              onSelectPlace={onSelectPlace}
              heightClass="h-[540px]"
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#DCD3C2] bg-[#FDFBF7]">
              <iframe
                title={`Google Maps - ${googleEmbedQuery}`}
                src={googleEmbedUrl}
                className="h-[500px] w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCD3C2] bg-[#EFE9DD] px-4 py-2.5 text-xs text-[#625A4E]">
                <span className="truncate">Đang hiển thị: {googleEmbedQuery}</span>
                <a
                  href={
                    focusedPlace
                      ? buildGoogleMapsSearchUrl(focusedPlace)
                      : 'https://www.google.com/maps/search/?api=1&query=Hue+Vietnam'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#283B32] hover:text-[#B55331]"
                >
                  Mở tab Google Maps <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          {itineraryStops.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#DCD3C2] bg-[#FDFBF7] px-4 py-3">
              <p className="text-sm text-[#252320]">
                Lộ trình AI hiện có <span className="font-semibold tabular-nums">{itineraryStops.length}</span> điểm dừng được nối thứ tự trên bản đồ.
              </p>
              <a
                href={fullRouteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#B55331] px-4 py-2 text-xs font-semibold text-[#FDFBF7] transition-colors hover:bg-[#933F22] whitespace-nowrap"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mở cả lộ trình trên Google Maps</span>
              </a>
            </div>
          )}
        </div>

        {/* Scrollable place list sidebar */}
        <aside className="flex max-h-[540px] flex-col overflow-hidden rounded-lg border border-[#DCD3C2] bg-[#FDFBF7] lg:col-span-4">
          <div className="border-b border-[#DCD3C2] bg-[#EFE9DD] px-4 py-3">
            <h2 className="text-sm font-semibold text-[#1C2A23] tabular-nums">
              {showRoute && itineraryStops.length > 0
                ? `Thứ tự lộ trình (${itineraryStops.length})`
                : `Danh sách hiển thị (${visiblePlaces.length})`}
            </h2>
          </div>

          <div className="divide-y divide-[#EDE7DA] overflow-y-auto">
            {visiblePlaces.map((place, index) => {
              const meta = CATEGORY_META[place.category];
              const isFocused = focusedPlace?.id === place.id;
              const ratingSummary = getPlaceRatingSummary(place.id, userReviews);
              return (
                <div
                  key={`${place.id}-${index}`}
                  className={`p-3.5 transition-colors ${isFocused ? 'bg-[#F4ECE0]' : 'hover:bg-[#F7F3EB]'}`}
                >
                  <button
                    type="button"
                    onClick={() => onFocusPlace(place)}
                    className="w-full cursor-pointer text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold" style={{ color: meta.textColor }}>
                        {showRoute && itineraryStops.length > 0
                          ? `Điểm #${index + 1} · ${meta.label}`
                          : meta.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8C6324] tabular-nums">
                        <Star className="h-3 w-3 fill-[#B57A1A] text-[#B57A1A]" aria-hidden="true" />
                        {formatRatingScore(ratingSummary.averageRating)}
                      </span>
                    </div>
                    <p className="font-display mt-0.5 text-sm font-semibold text-[#1C2A23]">
                      {place.name}
                    </p>
                    <p className="mt-0.5 flex items-start gap-1 text-xs text-[#625A4E]">
                      <MapPin className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{place.address}</span>
                    </p>
                  </button>

                  <div className="mt-2 flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => onSelectPlace(place)}
                      className="cursor-pointer font-medium text-[#1C2A23] underline decoration-[#DCD3C2] underline-offset-2 hover:text-[#B55331]"
                    >
                      Chi tiết
                    </button>
                    <a
                      href={buildGoogleMapsSearchUrl(place)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#283B32] hover:text-[#B55331]"
                    >
                      Google Maps ↗
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}

import { ArrowRight, Navigation, Trash2 } from 'lucide-react';
import { HUE_PLACES } from '../data/places';
import type { NavTab, Place, PlaceReview, SavedItinerary } from '../types';
import { buildGoogleMapsDirectionsUrl } from '../utils/maps';
import {
  calculateItineraryCost,
  countUniqueItineraryPlaces,
  formatDurationLabel,
  formatVnd,
} from '../utils/planner';
import { getPlaceRatingSummary } from '../utils/reviews';
import { PlaceCard } from './PlaceCard';

interface SavedViewProps {
  favoriteIds: string[];
  savedItineraries: SavedItinerary[];
  userReviews: PlaceReview[];
  onToggleFavorite: (placeId: string) => void;
  onSelectPlace: (place: Place) => void;
  onViewOnMap: (place: Place) => void;
  onLoadItinerary: (item: SavedItinerary) => void;
  onDeleteItinerary: (id: string) => void;
  onNavigate: (tab: NavTab) => void;
}

export function SavedView({
  favoriteIds,
  savedItineraries,
  userReviews,
  onToggleFavorite,
  onSelectPlace,
  onViewOnMap,
  onLoadItinerary,
  onDeleteItinerary,
  onNavigate,
}: SavedViewProps) {
  const favoritePlaces = HUE_PLACES.filter((p) => favoriteIds.includes(p.id));

  return (
    <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#DCD3C2] pb-6">
        <p className="text-xs font-semibold text-[#B55331]">Bộ sưu tập cá nhân</p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C2A23]">
          Địa điểm yêu thích &amp; lịch trình đã lưu
        </h1>
        <p className="mt-1.5 text-sm text-[#625A4E]">
          Mọi địa điểm và lịch trình được lưu trực tiếp trên trình duyệt của bạn bằng localStorage.
        </p>
      </div>

      {/* Saved Itineraries */}
      <div className="mt-8">
        <h2 className="font-display text-2xl font-semibold text-[#1C2A23]">
          Lịch trình đã lưu <span className="tabular-nums">({savedItineraries.length})</span>
        </h2>

        {savedItineraries.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#DCD3C2] bg-[#FDFBF7] p-8 text-center">
            <p className="text-sm text-[#625A4E]">
              Bạn chưa lưu lịch trình nào. Hãy tạo một lịch trình bằng AI rồi nhấn “Lưu lịch trình”.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#283B32] px-4 py-2 text-xs font-semibold text-[#FDFBF7] hover:bg-[#1C2A23]"
            >
              <span>Mở AI Lịch trình</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {savedItineraries.map((item) => {
              const routeUrl = buildGoogleMapsDirectionsUrl(item.stops.filter((s) => !s.isBackupStay).map((s) => s.place));
              const hasStay = item.stops.some((s) => s.place.category === 'stay' && !s.isBackupStay);
              const nights = item.intent.nights ?? (hasStay ? 1 : 0);
              const costTotal = calculateItineraryCost(item.stops, nights).totalVnd;
              const durationText = formatDurationLabel(item.intent.days ?? 1, nights);
              const uniqueCount = countUniqueItineraryPlaces(item.stops);
              return (
                <article
                  key={item.id}
                  className="flex flex-col rounded-xl border border-[#DCD3C2] bg-[#FDFBF7] p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#625A4E] tabular-nums">
                        {item.createdAt} · {durationText} · {uniqueCount} địa điểm · ~{formatVnd(costTotal, '0đ')}
                      </p>
                      <h3 className="font-display mt-1 text-lg font-semibold text-[#1C2A23]">
                        {item.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteItinerary(item.id)}
                      aria-label={`Xóa lịch trình ${item.title}`}
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#DCD3C2] text-[#625A4E] transition-colors hover:border-[#B55331] hover:text-[#B55331]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-[#625A4E]">{item.intent.summary}</p>

                  <ol className="mt-3 space-y-1 text-xs text-[#252320]">
                    {item.stops
                      .filter((s) => !s.isBackupStay && !s.isRepeatStay)
                      .slice(0, 5)
                      .map((s) => (
                        <li key={`${item.id}-${s.order}`} className="truncate">
                          {s.day && (
                            <span className="mr-1.5 font-semibold text-[#933F22] tabular-nums">N{s.day}</span>
                          )}
                          <span className="font-mono text-[#625A4E] tabular-nums">{s.timeLabel}</span>{' '}
                          <span className="font-medium">{s.place.name}</span>
                        </li>
                      ))}
                    {item.stops.filter((s) => !s.isBackupStay && !s.isRepeatStay).length > 5 && (
                      <li className="text-[#625A4E]">
                        + {item.stops.filter((s) => !s.isBackupStay && !s.isRepeatStay).length - 5} điểm dừng khác...
                      </li>
                    )}
                  </ol>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#EDE7DA] pt-4">
                    <button
                      type="button"
                      onClick={() => onLoadItinerary(item)}
                      className="cursor-pointer rounded-md bg-[#283B32] px-3.5 py-2 text-xs font-semibold text-[#FDFBF7] transition-colors hover:bg-[#1C2A23]"
                    >
                      Mở lại lịch trình
                    </button>
                    <a
                      href={routeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[#DCD3C2] bg-[#F7F3EB] px-3.5 py-2 text-xs font-semibold text-[#1C2A23] transition-colors hover:bg-[#EDE7DA]"
                    >
                      <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mở lộ trình Google Maps</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Favorite Places */}
      <div className="mt-12 border-t border-[#DCD3C2] pt-8">
        <h2 className="font-display text-2xl font-semibold text-[#1C2A23]">
          Địa điểm yêu thích <span className="tabular-nums">({favoritePlaces.length})</span>
        </h2>

        {favoritePlaces.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#DCD3C2] bg-[#FDFBF7] p-8 text-center">
            <p className="text-sm text-[#625A4E]">
              Chưa có địa điểm yêu thích nào. Nhấn biểu tượng trái tim trên bất kỳ quán ăn, điểm tham quan hay homestay nào để lưu lại.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('places')}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#B55331] px-4 py-2 text-xs font-semibold text-[#FDFBF7] hover:bg-[#933F22]"
            >
              <span>Khám phá 26 địa điểm</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {favoritePlaces.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                isFavorite={true}
                ratingSummary={getPlaceRatingSummary(place.id, userReviews)}
                onToggleFavorite={onToggleFavorite}
                onSelectPlace={onSelectPlace}
                onViewOnMap={onViewOnMap}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

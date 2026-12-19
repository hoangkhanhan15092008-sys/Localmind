import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { HUE_PLACES } from '../data/places';
import type { Place, PlaceCategory, PlaceReview } from '../types';
import { filterPlaces } from '../utils/planner';
import { getPlaceRatingSummary } from '../utils/reviews';
import { PlaceCard } from './PlaceCard';

type SortOption = 'default' | 'rating_desc' | 'name_asc';

interface PlacesViewProps {
  selectedCategory: 'all' | PlaceCategory;
  searchQuery: string;
  favoriteIds: string[];
  userReviews: PlaceReview[];
  onCategoryChange: (cat: 'all' | PlaceCategory) => void;
  onSearchChange: (q: string) => void;
  onToggleFavorite: (placeId: string) => void;
  onSelectPlace: (place: Place) => void;
  onViewOnMap: (place: Place) => void;
}

export function PlacesView({
  selectedCategory,
  searchQuery,
  favoriteIds,
  userReviews,
  onCategoryChange,
  onSearchChange,
  onToggleFavorite,
  onSelectPlace,
  onViewOnMap,
}: PlacesViewProps) {
  const [sortBy, setSortBy] = useState<SortOption>('default');

  const ratingByPlaceId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getPlaceRatingSummary>>();
    HUE_PLACES.forEach((p) => {
      map.set(p.id, getPlaceRatingSummary(p.id, userReviews));
    });
    return map;
  }, [userReviews]);

  const filteredPlaces = useMemo(() => {
    const base = filterPlaces(HUE_PLACES, selectedCategory, searchQuery);
    if (sortBy === 'rating_desc') {
      return [...base].sort((a, b) => {
        const ra = ratingByPlaceId.get(a.id) ?? { averageRating: 0, reviewCount: 0 };
        const rb = ratingByPlaceId.get(b.id) ?? { averageRating: 0, reviewCount: 0 };
        if (rb.averageRating !== ra.averageRating) {
          return rb.averageRating - ra.averageRating;
        }
        return rb.reviewCount - ra.reviewCount;
      });
    }
    if (sortBy === 'name_asc') {
      return [...base].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    }
    return base;
  }, [selectedCategory, searchQuery, sortBy, ratingByPlaceId]);

  const counts = useMemo(
    () => ({
      all: HUE_PLACES.length,
      food: HUE_PLACES.filter((p) => p.category === 'food').length,
      tourism: HUE_PLACES.filter((p) => p.category === 'tourism').length,
      stay: HUE_PLACES.filter((p) => p.category === 'stay').length,
    }),
    []
  );

  return (
    <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#DCD3C2] pb-6">
        <p className="text-xs font-semibold text-[#B55331]">Danh mục địa phương</p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C2A23]">
          Toàn bộ địa điểm tuyển chọn tại Huế
        </h1>
        <p className="mt-1.5 text-sm text-[#625A4E]">
          Tìm kiếm tức thì theo tên quán, địa chỉ hoặc phường — kèm đánh giá riêng từng điểm để dễ lựa chọn.
        </p>
      </div>

      {/* Filter tabs + sort + instant search bar */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Lọc theo danh mục địa điểm"
          className="flex flex-wrap items-center gap-1.5"
        >
          {([
            { id: 'all' as const, label: `Tất cả (${counts.all})` },
            { id: 'food' as const, label: `Ăn uống (${counts.food})` },
            { id: 'tourism' as const, label: `Du lịch (${counts.tourism})` },
            { id: 'stay' as const, label: `Lưu trú (${counts.stay})` },
          ]).map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(tab.id)}
                className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#283B32] text-[#FDFBF7]'
                    : 'border border-[#DCD3C2] bg-[#FDFBF7] text-[#625A4E] hover:text-[#1C2A23]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <label htmlFor="places-sort" className="shrink-0 text-xs font-medium text-[#625A4E]">
              Sắp xếp:
            </label>
            <select
              id="places-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="cursor-pointer rounded-lg border border-[#DCD3C2] bg-[#FDFBF7] px-3 py-2 text-xs font-semibold text-[#1C2A23] focus:border-[#B55331] focus:outline-none"
            >
              <option value="default">Mặc định</option>
              <option value="rating_desc">Đánh giá cao nhất</option>
              <option value="name_asc">Tên A – Z</option>
            </select>
          </div>

          <div className="relative w-full sm:w-72">
            <label htmlFor="places-search" className="sr-only">
              Tìm kiếm theo tên hoặc địa chỉ
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B7264]"
              aria-hidden="true"
            />
            <input
              id="places-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm quán, đường, phường..."
              className="w-full rounded-lg border border-[#DCD3C2] bg-[#FDFBF7] py-2 pl-9 pr-9 text-sm text-[#1C2A23] placeholder:text-[#7B7264] focus:border-[#B55331] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-[#625A4E] hover:text-[#1C2A23]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="mt-4 text-xs text-[#625A4E] tabular-nums">
        Hiển thị {filteredPlaces.length} trên tổng số {counts.all} địa điểm
      </p>

      {/* Grid or empty state */}
      {filteredPlaces.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-[#DCD3C2] bg-[#FDFBF7] p-12 text-center">
          <p className="font-display text-lg font-semibold text-[#1C2A23]">
            Không tìm thấy địa điểm phù hợp
          </p>
          <p className="mt-1 text-sm text-[#625A4E]">
            Thử đổi từ khóa ngắn hơn hoặc chọn mục “Tất cả”.
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('all');
              onSearchChange('');
            }}
            className="mt-4 cursor-pointer rounded-md bg-[#283B32] px-4 py-2 text-xs font-semibold text-[#FDFBF7] hover:bg-[#1C2A23]"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPlaces.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              isFavorite={favoriteIds.includes(place.id)}
              ratingSummary={
                ratingByPlaceId.get(place.id) ?? { averageRating: 0, reviewCount: 0 }
              }
              onToggleFavorite={onToggleFavorite}
              onSelectPlace={onSelectPlace}
              onViewOnMap={onViewOnMap}
            />
          ))}
        </div>
      )}
    </section>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Landmark,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { HUE_PLACES } from '../data/places';
import type { NavTab, Place, PlaceCategory, PlaceReview } from '../types';
import { getPlaceRatingSummary } from '../utils/reviews';
import {
  PRICE_TIER_OPTIONS,
  SEARCH_QUICK_CHIPS,
  type PriceTierFilter,
  type SearchSortOption,
  getDistrictOptions,
  searchAndFilterPlaces,
} from '../utils/search';
import { PlaceCard } from './PlaceCard';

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
  onNavigate: (tab: NavTab) => void;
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
  onNavigate,
}: PlacesViewProps) {
  const [sortBy, setSortBy] = useState<SearchSortOption>('default');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [priceTier, setPriceTier] = useState<PriceTierFilter>('all');

  const districtOptions = useMemo(
    () => getDistrictOptions(HUE_PLACES, selectedCategory),
    [selectedCategory]
  );

  // Reset district if switching category invalidates the chosen district
  useEffect(() => {
    if (selectedDistrict !== 'all' && !districtOptions.includes(selectedDistrict)) {
      setSelectedDistrict('all');
    }
  }, [districtOptions, selectedDistrict]);

  const ratingByPlaceId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getPlaceRatingSummary>>();
    HUE_PLACES.forEach((p) => {
      map.set(p.id, getPlaceRatingSummary(p.id, userReviews));
    });
    return map;
  }, [userReviews]);

  const filteredPlaces = useMemo(
    () =>
      searchAndFilterPlaces(HUE_PLACES, {
        category: selectedCategory,
        query: searchQuery,
        district: selectedDistrict,
        priceTier,
        sortBy,
        ratingMap: ratingByPlaceId,
      }),
    [selectedCategory, searchQuery, selectedDistrict, priceTier, sortBy, ratingByPlaceId]
  );

  const counts = useMemo(
    () => ({
      all: HUE_PLACES.length,
      food: HUE_PLACES.filter((p) => p.category === 'food').length,
      tourism: HUE_PLACES.filter((p) => p.category === 'tourism').length,
      stay: HUE_PLACES.filter((p) => p.category === 'stay').length,
    }),
    []
  );

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    searchQuery.trim() !== '' ||
    selectedDistrict !== 'all' ||
    priceTier !== 'all' ||
    sortBy !== 'default';

  const resetAllFilters = () => {
    onCategoryChange('all');
    onSearchChange('');
    setSelectedDistrict('all');
    setPriceTier('all');
    setSortBy('default');
  };

  const quickChips = SEARCH_QUICK_CHIPS[selectedCategory];

  return (
    <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-[#DCD3C2] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#283B32]">Tìm kiếm riêng</p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C2A23]">
            Tìm kiếm ăn uống, du lịch &amp; lưu trú tại Huế
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#625A4E]">
            Tra cứu độc lập từng nhóm địa điểm theo tên quán, đường, phường, mức giá và đánh giá thực tế.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('planner')}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-md border border-[#DCD3C2] bg-[#FDFBF7] px-3.5 py-2 text-xs font-semibold text-[#933F22] transition-colors hover:border-[#B55331] hover:bg-[#F4E6DF] md:self-auto whitespace-nowrap"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Muốn AI ghép lịch trình?</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Dedicated Search Control Card */}
      <div className="mt-6 rounded-xl border border-[#DCD3C2] bg-[#FDFBF7] p-5 sm:p-6">
        {/* Category selector tabs */}
        <div
          role="tablist"
          aria-label="Chọn nhóm địa điểm cần tìm"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          {([
            { id: 'all' as const, label: 'Tất cả', count: counts.all, icon: Search },
            { id: 'food' as const, label: 'Ăn uống', count: counts.food, icon: UtensilsCrossed },
            { id: 'tourism' as const, label: 'Du lịch', count: counts.tourism, icon: Landmark },
            { id: 'stay' as const, label: 'Khách sạn / Homestay', count: counts.stay, icon: BedDouble },
          ]).map((tab) => {
            const active = selectedCategory === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(tab.id)}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#283B32] bg-[#283B32] text-[#FDFBF7]'
                    : 'border-[#DCD3C2] bg-[#F7F3EB] text-[#625A4E] hover:border-[#283B32]/40 hover:text-[#1C2A23]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
                <span
                  className={`tabular-nums ${
                    active ? 'text-[#EDE7DA]' : 'text-[#8E8474]'
                  }`}
                >
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Main instant search box */}
        <div className="relative mt-4">
          <label htmlFor="places-search" className="sr-only">
            Tìm kiếm theo tên địa điểm, món ăn, đường hoặc phường
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#283B32]"
            aria-hidden="true"
          />
          <input
            id="places-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              selectedCategory === 'food'
                ? 'Tìm món hoặc quán ăn (VD: bún hến, bánh canh, Vỹ Dạ...)'
                : selectedCategory === 'tourism'
                  ? 'Tìm điểm du lịch, lăng tẩm, chùa (VD: Hoàng Thành, Thủy Xuân...)'
                  : selectedCategory === 'stay'
                    ? 'Tìm khách sạn, homestay, tên đường (VD: Lê Lợi, Chu Văn An...)'
                    : 'Tìm tên quán, khách sạn, điểm du lịch, đường hoặc phường...'
            }
            className="w-full rounded-lg border border-[#DCD3C2] bg-[#F7F3EB] py-3 pl-11 pr-10 text-sm text-[#1C2A23] placeholder:text-[#7B7264] focus:border-[#283B32] focus:bg-[#FDFBF7] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-[#625A4E] hover:text-[#1C2A23]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Quick keyword suggestions for the selected category */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium text-[#7B7264]">Gợi ý nhanh:</span>
          {quickChips.map((chip) => {
            const isSelected = searchQuery.trim().toLowerCase() === chip.toLowerCase();
            return (
              <button
                key={chip}
                type="button"
                onClick={() => onSearchChange(isSelected ? '' : chip)}
                className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'border-[#B55331] bg-[#F4E6DF] font-semibold text-[#933F22]'
                    : 'border-[#E6DFD2] bg-[#F7F3EB] text-[#625A4E] hover:border-[#283B32]/40 hover:text-[#1C2A23]'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        {/* Secondary filters: District, Price tier, Sort */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#EDE7DA] pt-4 sm:grid-cols-3">
          <div>
            <label htmlFor="places-district" className="block text-[11px] font-semibold text-[#625A4E]">
              Khu vực
            </label>
            <select
              id="places-district"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="mt-1 w-full cursor-pointer rounded-lg border border-[#DCD3C2] bg-[#F7F3EB] px-3 py-2 text-xs font-semibold text-[#1C2A23] focus:border-[#283B32] focus:outline-none"
            >
              <option value="all">Tất cả khu vực</option>
              {districtOptions.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="places-price" className="block text-[11px] font-semibold text-[#625A4E]">
              Khoảng giá tham khảo
            </label>
            <select
              id="places-price"
              value={priceTier}
              onChange={(e) => setPriceTier(e.target.value as PriceTierFilter)}
              className="mt-1 w-full cursor-pointer rounded-lg border border-[#DCD3C2] bg-[#F7F3EB] px-3 py-2 text-xs font-semibold text-[#1C2A23] focus:border-[#283B32] focus:outline-none"
            >
              {PRICE_TIER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="places-sort" className="block text-[11px] font-semibold text-[#625A4E]">
              Sắp xếp theo
            </label>
            <select
              id="places-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SearchSortOption)}
              className="mt-1 w-full cursor-pointer rounded-lg border border-[#DCD3C2] bg-[#F7F3EB] px-3 py-2 text-xs font-semibold text-[#1C2A23] focus:border-[#283B32] focus:outline-none"
            >
              <option value="default">Mặc định</option>
              <option value="rating_desc">Đánh giá cao nhất</option>
              <option value="price_asc">Giá thấp đến cao</option>
              <option value="name_asc">Tên A – Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results count & reset action */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#625A4E] tabular-nums">
          Tìm thấy <strong className="font-semibold text-[#1C2A23]">{filteredPlaces.length}</strong> trên tổng số {counts.all} địa điểm
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="cursor-pointer text-xs font-semibold text-[#B55331] underline decoration-[#B55331]/40 underline-offset-4 hover:text-[#933F22]"
          >
            Xóa bộ lọc
          </button>
        )}
      </div>

      {/* Grid or empty state */}
      {filteredPlaces.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[#DCD3C2] bg-[#FDFBF7] p-12 text-center">
          <p className="font-display text-lg font-semibold text-[#1C2A23]">
            Không tìm thấy địa điểm phù hợp
          </p>
          <p className="mt-1 text-sm text-[#625A4E]">
            Thử đổi từ khóa ngắn hơn, chọn “Tất cả khu vực” hoặc mở rộng khoảng giá.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-4 cursor-pointer rounded-md bg-[#283B32] px-4 py-2 text-xs font-semibold text-[#FDFBF7] hover:bg-[#1C2A23]"
          >
            Đặt lại tìm kiếm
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

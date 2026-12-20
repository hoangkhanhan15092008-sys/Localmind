import type { Place, PlaceCategory } from '../types';
import { estimatePlaceCostVnd, filterPlaces } from './planner';

export type PriceTierFilter = 'all' | 'under_50k' | '50k_200k' | '200k_500k' | 'over_500k';
export type SearchSortOption = 'default' | 'rating_desc' | 'price_asc' | 'name_asc';

export const PRICE_TIER_OPTIONS: Array<{ id: PriceTierFilter; label: string }> = [
  { id: 'all', label: 'Tất cả mức giá' },
  { id: 'under_50k', label: 'Miễn phí / dưới 50.000đ' },
  { id: '50k_200k', label: '50.000đ – 200.000đ' },
  { id: '200k_500k', label: '200.000đ – 500.000đ' },
  { id: 'over_500k', label: 'Trên 500.000đ' },
];

export const SEARCH_QUICK_CHIPS: Record<'all' | PlaceCategory, string[]> = {
  all: ['Bún hến', 'Hoàng Thành', 'Lê Lợi', 'Vỹ Dạ', 'Bánh khoái', 'Homestay'],
  food: ['Bún hến', 'Cơm hến', 'Bánh canh', 'Bánh khoái', 'Bánh ép', 'Vỹ Dạ'],
  tourism: ['Hoàng Thành', 'Thủy Xuân', 'Lăng', 'Sông Hương', 'Chùa', 'Lăng Cô'],
  stay: ['Lê Lợi', 'Vỹ Dạ', 'Chu Văn An', 'Homestay', 'Hotel'],
};

export function getDistrictOptions(places: Place[], category: 'all' | PlaceCategory): string[] {
  const pool = category === 'all' ? places : places.filter((p) => p.category === category);
  const unique = Array.from(new Set(pool.map((p) => p.district)));
  return unique.sort((a, b) => a.localeCompare(b, 'vi'));
}

export function matchesPriceTier(place: Place, tier: PriceTierFilter): boolean {
  if (tier === 'all') return true;
  const cost = estimatePlaceCostVnd(place);
  switch (tier) {
    case 'under_50k':
      return cost < 50_000;
    case '50k_200k':
      return cost >= 50_000 && cost <= 200_000;
    case '200k_500k':
      return cost > 200_000 && cost <= 500_000;
    case 'over_500k':
      return cost > 500_000;
  }
}

export function searchAndFilterPlaces(
  places: Place[],
  options: {
    category: 'all' | PlaceCategory;
    query: string;
    district: string;
    priceTier: PriceTierFilter;
    sortBy: SearchSortOption;
    ratingMap?: Map<string, { averageRating: number; reviewCount: number }>;
  }
): Place[] {
  const base = filterPlaces(places, options.category, options.query).filter((place) => {
    if (options.district !== 'all' && place.district !== options.district) {
      return false;
    }
    return matchesPriceTier(place, options.priceTier);
  });

  if (options.sortBy === 'rating_desc' && options.ratingMap) {
    const ratingMap = options.ratingMap;
    return [...base].sort((a, b) => {
      const ra = ratingMap.get(a.id) ?? { averageRating: 0, reviewCount: 0 };
      const rb = ratingMap.get(b.id) ?? { averageRating: 0, reviewCount: 0 };
      if (rb.averageRating !== ra.averageRating) {
        return rb.averageRating - ra.averageRating;
      }
      return rb.reviewCount - ra.reviewCount;
    });
  }

  if (options.sortBy === 'price_asc') {
    return [...base].sort((a, b) => estimatePlaceCostVnd(a) - estimatePlaceCostVnd(b));
  }

  if (options.sortBy === 'name_asc') {
    return [...base].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }

  return base;
}

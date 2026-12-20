import { useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Compass,
  Landmark,
  Map as MapIcon,
  Search,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import {
  CATEGORY_META,
  HERO_IMAGE,
  HUE_PLACES,
  QUICK_PROMPT_ITEMS,
  RIVER_IMAGE,
} from '../data/places';
import type { NavTab, Place, PlaceCategory, PlaceReview } from '../types';
import { getPlaceRatingSummary } from '../utils/reviews';
import { SEARCH_QUICK_CHIPS } from '../utils/search';
import { PlaceCard } from './PlaceCard';

interface HomeViewProps {
  favoriteIds: string[];
  userReviews: PlaceReview[];
  onSubmitPrompt: (query: string) => void;
  onSearchPlaces: (category: 'all' | PlaceCategory, query: string) => void;
  onNavigate: (tab: NavTab) => void;
  onBrowseCategory: (category: PlaceCategory) => void;
  onToggleFavorite: (placeId: string) => void;
  onSelectPlace: (place: Place) => void;
  onViewOnMap: (place: Place) => void;
}

export function HomeView({
  favoriteIds,
  userReviews,
  onSubmitPrompt,
  onSearchPlaces,
  onNavigate,
  onBrowseCategory,
  onToggleFavorite,
  onSelectPlace,
  onViewOnMap,
}: HomeViewProps) {
  const [heroMode, setHeroMode] = useState<'ai' | 'search'>('ai');
  const [prompt, setPrompt] = useState('');
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
  const [quickSearchCategory, setQuickSearchCategory] = useState<'all' | PlaceCategory>('all');

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroMode === 'ai') {
      const text = prompt.trim() || QUICK_PROMPT_ITEMS[0].prompt;
      onSubmitPrompt(text);
      return;
    }
    onSearchPlaces(quickSearchCategory, quickSearchQuery.trim());
  };

  const featuredPlaces = [
    HUE_PLACES.find((p) => p.id === 'food-bun-hen-ba-den')!,
    HUE_PLACES.find((p) => p.id === 'tour-hoang-thanh-hue')!,
    HUE_PLACES.find((p) => p.id === 'stay-tran-ly-hotel')!,
    HUE_PLACES.find((p) => p.id === 'food-banh-khoai-hong-mai')!,
    HUE_PLACES.find((p) => p.id === 'tour-chua-thien-mu')!,
    HUE_PLACES.find((p) => p.id === 'stay-mood-homestay')!,
  ].filter(Boolean);

  const countByCategory = (category: PlaceCategory) =>
    HUE_PLACES.filter((p) => p.category === category).length;

  return (
    <div>
      {/* Editorial Hero with AI quick prompt */}
      <section className="relative overflow-hidden bg-[#1C2A23]">
        <img
          src={HERO_IMAGE}
          alt="Hoàng Thành Huế soi bóng hồ sen lúc bình minh"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
          referrerPolicy="no-referrer"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1C2A23]/92 via-[#1C2A23]/58 to-[#1C2A23]/38"
        />

        <div className="relative mx-auto flex min-h-[540px] max-w-6xl flex-col justify-end px-5 py-14 sm:px-6 lg:min-h-[580px] lg:px-8 lg:py-20">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wider text-[#EDE7DA]">
              Cẩm nang khám phá địa phương thông minh tại cố đô Huế
            </p>
            <h1 className="font-display mt-3 text-[clamp(2.15rem,4.5vw,3.75rem)] font-semibold leading-[1.12] tracking-tight text-[#FDFBF7] [text-wrap:balance]">
              Đi Huế theo nhịp riêng của bạn, từ món hến sớm đến hoàng hôn sông Hương
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#EAE3D5]">
              Dùng mục <strong className="font-semibold text-[#FDFBF7]">AI Lịch trình</strong> để tự động sắp xếp chuyến đi theo ngày và ngân sách, hoặc chuyển sang <strong className="font-semibold text-[#FDFBF7]">Tìm kiếm riêng</strong> để tra cứu nhanh quán ăn, điểm tham quan và khách sạn.
            </p>

            {/* Dual-mode Hero Panel: AI Lịch trình vs. Tìm kiếm riêng */}
            <div className="mt-7">
              <div
                role="tablist"
                aria-label="Chọn chế độ khám phá"
                className="inline-flex rounded-t-xl border border-b-0 border-[#FDFBF7]/25 bg-[#1C2A23]/65 p-1 backdrop-blur-sm"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroMode === 'ai'}
                  onClick={() => setHeroMode('ai')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    heroMode === 'ai'
                      ? 'bg-[#FDFBF7] text-[#1C2A23] shadow-sm'
                      : 'text-[#EAE3D5] hover:text-[#FDFBF7]'
                  }`}
                >
                  <Sparkles
                    className={`h-3.5 w-3.5 ${heroMode === 'ai' ? 'text-[#B55331]' : 'text-[#EAE3D5]'}`}
                    aria-hidden="true"
                  />
                  <span>AI Lập lịch trình</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroMode === 'search'}
                  onClick={() => setHeroMode('search')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    heroMode === 'search'
                      ? 'bg-[#FDFBF7] text-[#1C2A23] shadow-sm'
                      : 'text-[#EAE3D5] hover:text-[#FDFBF7]'
                  }`}
                >
                  <Search
                    className={`h-3.5 w-3.5 ${heroMode === 'search' ? 'text-[#283B32]' : 'text-[#EAE3D5]'}`}
                    aria-hidden="true"
                  />
                  <span>Tìm kiếm riêng</span>
                </button>
              </div>

              <form
                onSubmit={handleFormSubmit}
                className="flex flex-col gap-2.5 rounded-b-xl rounded-tr-xl bg-[#FDFBF7]/96 p-2 shadow-xl backdrop-blur-sm sm:flex-row sm:items-center"
              >
                {heroMode === 'ai' ? (
                  <>
                    <label htmlFor="hero-ai-prompt" className="sr-only">
                      Nhập nhu cầu lịch trình Huế
                    </label>
                    <div className="flex flex-1 items-center gap-3 px-3 py-2">
                      <Sparkles className="h-4 w-4 shrink-0 text-[#B55331]" aria-hidden="true" />
                      <input
                        id="hero-ai-prompt"
                        type="text"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Ví dụ: 2 ngày 1 đêm 1,5tr ăn bún hến, thăm Hoàng Thành..."
                        className="w-full bg-transparent text-sm text-[#1C2A23] placeholder:text-[#7B7264] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#B55331] px-5 py-3 text-sm font-semibold text-[#FDFBF7] transition-colors hover:bg-[#933F22] whitespace-nowrap"
                    >
                      <span>Lập lịch trình AI</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <>
                    <label htmlFor="hero-search-category" className="sr-only">
                      Chọn danh mục cần tìm
                    </label>
                    <select
                      id="hero-search-category"
                      value={quickSearchCategory}
                      onChange={(e) => setQuickSearchCategory(e.target.value as 'all' | PlaceCategory)}
                      className="cursor-pointer rounded-lg border border-[#DCD3C2] bg-[#F7F3EB] px-3 py-2.5 text-xs font-semibold text-[#1C2A23] focus:border-[#283B32] focus:outline-none sm:w-44"
                    >
                      <option value="all">Tất cả danh mục</option>
                      <option value="food">Ăn uống</option>
                      <option value="tourism">Du lịch</option>
                      <option value="stay">Khách sạn / Homestay</option>
                    </select>

                    <label htmlFor="hero-direct-search" className="sr-only">
                      Tìm kiếm quán ăn, điểm du lịch hoặc khách sạn
                    </label>
                    <div className="flex flex-1 items-center gap-2.5 px-2.5 py-2">
                      <Search className="h-4 w-4 shrink-0 text-[#283B32]" aria-hidden="true" />
                      <input
                        id="hero-direct-search"
                        type="search"
                        value={quickSearchQuery}
                        onChange={(e) => setQuickSearchQuery(e.target.value)}
                        placeholder="Tìm tên quán, đường, phường..."
                        className="w-full bg-transparent text-sm text-[#1C2A23] placeholder:text-[#7B7264] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#283B32] px-5 py-3 text-sm font-semibold text-[#FDFBF7] transition-colors hover:bg-[#1C2A23] whitespace-nowrap"
                    >
                      <span>Tìm ngay</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </form>
            </div>

            {/* Quick suggestion chips matching active mode */}
            {heroMode === 'ai' ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {QUICK_PROMPT_ITEMS.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    onClick={() => onSubmitPrompt(item.prompt)}
                    title={item.prompt}
                    className="cursor-pointer rounded-md border border-[#FDFBF7]/32 bg-[#1C2A23]/48 px-3 py-1.5 text-xs font-medium text-[#F7F3EB] backdrop-blur-sm transition-colors hover:border-[#FDFBF7]/65 hover:bg-[#FDFBF7]/18 whitespace-nowrap"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {([
                  { id: 'food' as const, label: 'Ăn uống', icon: UtensilsCrossed },
                  { id: 'tourism' as const, label: 'Du lịch', icon: Landmark },
                  { id: 'stay' as const, label: 'Khách sạn / Homestay', icon: BedDouble },
                ]).map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onBrowseCategory(cat.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#FDFBF7]/45 bg-[#283B32]/65 px-3 py-1.5 text-xs font-semibold text-[#FDFBF7] backdrop-blur-sm transition-colors hover:bg-[#283B32] whitespace-nowrap"
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
                {SEARCH_QUICK_CHIPS[quickSearchCategory].slice(0, 4).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => onSearchPlaces(quickSearchCategory, chip)}
                    className="cursor-pointer rounded-md border border-[#FDFBF7]/28 bg-[#1C2A23]/45 px-3 py-1.5 text-xs font-medium text-[#F7F3EB] backdrop-blur-sm transition-colors hover:border-[#FDFBF7]/65 hover:bg-[#FDFBF7]/18 whitespace-nowrap"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Operational summary ribbon */}
      <section className="border-b border-[#DCD3C2] bg-[#EFE9DD]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-[#DCD3C2] px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
          <div className="py-5 sm:pr-6">
            <p className="font-display text-2xl font-semibold text-[#1C2A23] tabular-nums">
              {countByCategory('food')} quán ăn
            </p>
            <p className="mt-0.5 text-sm text-[#625A4E]">
              Cơm hến, bún hến, bánh canh, bánh khoái đúng vị Huế
            </p>
          </div>
          <div className="py-5 sm:px-6">
            <p className="font-display text-2xl font-semibold text-[#1C2A23] tabular-nums">
              {countByCategory('tourism')} điểm di sản
            </p>
            <p className="mt-0.5 text-sm text-[#625A4E]">
              Hoàng Thành, lăng tẩm Thủy Xuân, chùa cổ đến biển Lăng Cô
            </p>
          </div>
          <div className="py-5 sm:pl-6">
            <p className="font-display text-2xl font-semibold text-[#1C2A23] tabular-nums">
              {countByCategory('stay')} chốn dừng chân
            </p>
            <p className="mt-0.5 text-sm text-[#625A4E]">
              Homestay và khách sạn ngay trung tâm Phú Hội, Lê Lợi, Vỹ Dạ
            </p>
          </div>
        </div>
      </section>

      {/* 3-category editorial gallery */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#B55331]">Khám phá theo nhóm</p>
            <h2 className="font-display mt-1 text-3xl font-semibold text-[#1C2A23]">
              Ba mảnh ghép đặc trưng của chuyến đi Huế
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('places')}
            className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#283B32] underline decoration-[#DCD3C2] underline-offset-4 transition-colors hover:text-[#B55331] hover:decoration-[#B55331] whitespace-nowrap"
          >
            <span>Xem tất cả 26 địa điểm</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {(['food', 'tourism', 'stay'] as PlaceCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const count = countByCategory(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onBrowseCategory(cat)}
                className="group flex flex-col overflow-hidden rounded-lg border border-[#DCD3C2] bg-[#FDFBF7] text-left transition-shadow duration-200 hover:shadow-[0_12px_30px_rgba(28,42,35,0.09)] cursor-pointer"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#EDE7DA]">
                  <img
                    src={meta.coverImage}
                    alt={meta.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs font-medium tabular-nums" style={{ color: meta.textColor }}>
                    {meta.shortLabel} · {count} địa điểm
                  </p>
                  <h3 className="font-display mt-1.5 text-xl font-semibold text-[#1C2A23]">
                    {meta.label}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#625A4E]">
                    {meta.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C2A23] group-hover:text-[#B55331]">
                    Mở danh sách <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured curated picks */}
      <section className="mx-auto max-w-6xl border-t border-[#DCD3C2] px-5 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#283B32]">Gợi ý chọn lọc</p>
            <h2 className="font-display mt-1 text-3xl font-semibold text-[#1C2A23]">
              Những điểm dừng quen thuộc của người Huế
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#283B32] underline decoration-[#DCD3C2] underline-offset-4 transition-colors hover:text-[#B55331] whitespace-nowrap"
          >
            <MapIcon className="h-4 w-4" aria-hidden="true" />
            <span>Mở bản đồ tương tác</span>
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredPlaces.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              isFavorite={favoriteIds.includes(place.id)}
              ratingSummary={getPlaceRatingSummary(place.id, userReviews)}
              onToggleFavorite={onToggleFavorite}
              onSelectPlace={onSelectPlace}
              onViewOnMap={onViewOnMap}
            />
          ))}
        </div>
      </section>

      {/* Editorial Perfume River map invitation */}
      <section className="mx-auto max-w-6xl px-5 pb-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-[#DCD3C2] bg-[#283B32] lg:grid-cols-12">
          <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-5">
            <p className="text-xs font-medium text-[#D9CDB7]">Bản đồ &amp; chỉ đường</p>
            <h2 className="font-display mt-2 text-3xl font-semibold leading-tight text-[#FDFBF7]">
              Kết nối từng điểm dừng dọc bờ Bắc và bờ Nam sông Hương
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#E3DAC8]">
              Xem toàn bộ 26 địa điểm phân màu rõ ràng trên bản đồ tương tác Leaflet, tự động nối lộ trình AI và chuyển nhanh sang Google Maps để dẫn đường thực tế.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#B55331] px-5 py-2.5 text-sm font-semibold text-[#FDFBF7] transition-colors hover:bg-[#933F22] whitespace-nowrap"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Xem bản đồ Huế</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#FDFBF7]/35 px-5 py-2.5 text-sm font-semibold text-[#FDFBF7] transition-colors hover:bg-[#FDFBF7]/10 whitespace-nowrap"
              >
                <span>Thử AI Lịch trình</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[260px] lg:col-span-7 lg:min-h-[360px]">
            <img
              src={RIVER_IMAGE}
              alt="Chùa Thiên Mụ soi bóng dòng sông Hương lúc hoàng hôn"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

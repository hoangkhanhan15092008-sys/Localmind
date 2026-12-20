import {
  AlertCircle,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Heart,
  Map as MapIcon,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Wallet,
} from 'lucide-react';
import { CATEGORY_META, QUICK_PROMPT_CHIPS } from '../data/places';
import type { BudgetLevel, ItineraryStop, ParsedIntent, Place, PlaceReview } from '../types';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsSearchUrl,
  calculateDistanceKm,
} from '../utils/maps';
import {
  MAX_FOOD_COUNT,
  MAX_STAY_COUNT,
  MAX_TOURISM_COUNT,
  calculateItineraryCost,
  classifyBudgetLevel,
  countUniqueItineraryPlaces,
  formatDurationLabel,
  formatVnd,
  getBudgetPresetsForNights,
  groupStopsByDay,
} from '../utils/planner';
import { formatRatingScore, getPlaceRatingSummary } from '../utils/reviews';

interface PlannerViewProps {
  query: string;
  intent: ParsedIntent;
  stops: ItineraryStop[];
  favoriteIds: string[];
  userReviews: PlaceReview[];
  saveMessage: string | null;
  onQueryChange: (q: string) => void;
  onGenerate: (query: string) => void;
  onSwapSuggestions: () => void;
  onUpdateCounts: (next: { foodCount?: number; tourismCount?: number; stayCount?: number }) => void;
  onUpdateDuration: (next: { days: number; nights: number }) => void;
  onUpdateBudget: (next: { budgetVnd: number | null; budgetLevel: BudgetLevel }) => void;
  onSaveItinerary: () => void;
  onOpenRouteOnMap: () => void;
  onOpenSearch: () => void;
  onToggleFavorite: (placeId: string) => void;
  onSelectPlace: (place: Place) => void;
}

const DURATION_PRESETS: Array<{ label: string; days: number; nights: number }> = [
  { label: 'Trong ngày (1N0Đ)', days: 1, nights: 0 },
  { label: '2 ngày 1 đêm', days: 2, nights: 1 },
  { label: '3 ngày 2 đêm', days: 3, nights: 2 },
  { label: '4 ngày 3 đêm', days: 4, nights: 3 },
];

export function PlannerView({
  query,
  intent,
  stops,
  favoriteIds,
  userReviews,
  saveMessage,
  onQueryChange,
  onGenerate,
  onSwapSuggestions,
  onUpdateCounts,
  onUpdateDuration,
  onUpdateBudget,
  onSaveItinerary,
  onOpenRouteOnMap,
  onOpenSearch,
  onToggleFavorite,
  onSelectPlace,
}: PlannerViewProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(query);
  };

  const fullRouteUrl = buildGoogleMapsDirectionsUrl(stops.filter((s) => !s.isBackupStay).map((s) => s.place));
  const budgetPresets = getBudgetPresetsForNights(intent.nights);
  const costBreakdown = calculateItineraryCost(stops, intent.nights);
  const durationLabel = formatDurationLabel(intent.days, intent.nights);
  const dayGroups = groupStopsByDay(stops);
  const uniquePlaceCount = countUniqueItineraryPlaces(stops);
  const hasBudgetTarget = intent.budgetVnd !== null && intent.budgetVnd > 0;
  const budgetDiff = hasBudgetTarget ? (intent.budgetVnd as number) - costBreakdown.totalVnd : 0;
  const isWithinBudget = hasBudgetTarget ? budgetDiff >= 0 : true;
  const primaryStayStop = stops.find((s) => s.place.category === 'stay' && !s.isBackupStay && !s.isRepeatStay) ?? null;
  const primaryStayStopId = primaryStayStop?.place.id ?? null;

  return (
    <section className="mx-auto max-w-5xl px-5 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-[#DCD3C2] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B55331]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trợ lý lập lịch trình AI</span>
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C2A23]">
            Xây dựng lịch trình Huế theo nhu cầu &amp; ngân sách
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#625A4E]">
            Mô tả món muốn ăn, điểm muốn ghé hoặc chi phí dự kiến (ví dụ: 500k, 1 triệu). Hệ thống tự chọn địa điểm phù hợp ngân sách kèm điểm đánh giá riêng và sắp xếp theo từng ngày cụ thể.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-md border border-[#DCD3C2] bg-[#FDFBF7] px-3.5 py-2 text-xs font-semibold text-[#283B32] transition-colors hover:border-[#283B32] hover:bg-[#EDE7DA] md:self-auto whitespace-nowrap"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tìm riêng quán ăn, khách sạn</span>
        </button>
      </div>

      {/* Prompt composer & count steppers */}
      <div className="mt-6 rounded-xl border border-[#DCD3C2] bg-[#FDFBF7] p-5 sm:p-6">
        <form onSubmit={handleSubmit}>
          <label htmlFor="planner-query-input" className="block text-sm font-semibold text-[#1C2A23]">
            Bạn muốn trải nghiệm gì tại Huế?
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input
              id="planner-query-input"
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Ví dụ: 1 ngày ăn bún hến, thăm Hoàng Thành và ở homestay gần trung tâm"
              className="flex-1 rounded-lg border border-[#DCD3C2] bg-[#F7F3EB] px-4 py-3 text-sm text-[#1C2A23] placeholder:text-[#7B7264] focus:border-[#B55331] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#B55331] px-5 py-3 text-sm font-semibold text-[#FDFBF7] transition-colors hover:bg-[#933F22] whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Tạo lịch trình</span>
            </button>
          </div>
        </form>

        {/* Quick suggestions */}
        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_PROMPT_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                onQueryChange(chip);
                onGenerate(chip);
              }}
              className="cursor-pointer rounded-md border border-[#DCD3C2] bg-[#F7F3EB] px-2.5 py-1 text-left text-xs text-[#625A4E] transition-colors hover:border-[#283B32]/40 hover:text-[#1C2A23]"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Duration selector: days & nights */}
        <div className="mt-5 border-t border-[#EDE7DA] pt-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0 text-[#283B32]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#1C2A23]">
                Thời gian ở Huế
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Chọn số ngày và số đêm"
                className="flex flex-wrap items-center gap-1.5"
              >
                {DURATION_PRESETS.map((preset) => {
                  const isActive = intent.days === preset.days && intent.nights === preset.nights;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onUpdateDuration({ days: preset.days, nights: preset.nights })}
                      className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#283B32] text-[#FDFBF7]'
                          : 'border border-[#DCD3C2] bg-[#F7F3EB] text-[#625A4E] hover:text-[#1C2A23]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-md border border-[#DCD3C2] bg-[#F7F3EB] px-2 py-1">
                  <span className="text-[11px] font-medium text-[#625A4E]">Ngày</span>
                  <button
                    type="button"
                    aria-label="Giảm số ngày"
                    onClick={() =>
                      onUpdateDuration({
                        days: Math.max(1, intent.days - 1),
                        nights: Math.min(intent.nights, Math.max(0, intent.days - 2)),
                      })
                    }
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-[#DCD3C2] bg-[#FDFBF7] text-[#1C2A23] hover:bg-[#EDE7DA]"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-4 text-center text-xs font-semibold text-[#1C2A23] tabular-nums">
                    {intent.days}
                  </span>
                  <button
                    type="button"
                    aria-label="Tăng số ngày"
                    onClick={() =>
                      onUpdateDuration({
                        days: Math.min(7, intent.days + 1),
                        nights: intent.nights,
                      })
                    }
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-[#DCD3C2] bg-[#FDFBF7] text-[#1C2A23] hover:bg-[#EDE7DA]"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 rounded-md border border-[#DCD3C2] bg-[#F7F3EB] px-2 py-1">
                  <span className="text-[11px] font-medium text-[#625A4E]">Đêm</span>
                  <button
                    type="button"
                    aria-label="Giảm số đêm"
                    onClick={() =>
                      onUpdateDuration({
                        days: intent.days,
                        nights: Math.max(0, intent.nights - 1),
                      })
                    }
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-[#DCD3C2] bg-[#FDFBF7] text-[#1C2A23] hover:bg-[#EDE7DA]"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-4 text-center text-xs font-semibold text-[#1C2A23] tabular-nums">
                    {intent.nights}
                  </span>
                  <button
                    type="button"
                    aria-label="Tăng số đêm"
                    onClick={() =>
                      onUpdateDuration({
                        days: Math.max(intent.days, Math.min(7, intent.nights + 2)),
                        nights: Math.min(6, intent.nights + 1),
                      })
                    }
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-[#DCD3C2] bg-[#FDFBF7] text-[#1C2A23] hover:bg-[#EDE7DA]"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Budget selector & custom VND input */}
        <div className="mt-5 border-t border-[#EDE7DA] pt-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 shrink-0 text-[#8C6324]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#1C2A23]">
                Ngân sách tổng ({intent.nights > 0 ? `${intent.days}N${intent.nights}Đ` : 'trong ngày'})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Chọn mức ngân sách gợi ý"
                className="flex flex-wrap items-center gap-1.5"
              >
                {budgetPresets.map((preset) => {
                  const isActive =
                    preset.amount === null
                      ? intent.budgetVnd === null
                      : intent.budgetVnd === preset.amount;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() =>
                        onUpdateBudget({ budgetVnd: preset.amount, budgetLevel: preset.id })
                      }
                      className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#283B32] text-[#FDFBF7]'
                          : 'border border-[#DCD3C2] bg-[#F7F3EB] text-[#625A4E] hover:text-[#1C2A23]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 rounded-md border border-[#DCD3C2] bg-[#F7F3EB] px-2.5 py-1">
                <label htmlFor="budget-custom-input" className="text-[11px] font-medium text-[#625A4E] whitespace-nowrap">
                  Tùy chỉnh:
                </label>
                <input
                  id="budget-custom-input"
                  type="number"
                  min={0}
                  step={50000}
                  inputMode="numeric"
                  value={intent.budgetVnd ?? ''}
                  placeholder="VD: 1500000"
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (!raw) {
                      onUpdateBudget({ budgetVnd: null, budgetLevel: 'any' });
                      return;
                    }
                    const num = Number(raw);
                    if (Number.isFinite(num) && num >= 0) {
                      onUpdateBudget({
                        budgetVnd: num > 0 ? num : null,
                        budgetLevel: classifyBudgetLevel(num > 0 ? num : null, intent.nights),
                      });
                    }
                  }}
                  className="w-24 bg-transparent text-xs font-semibold text-[#1C2A23] tabular-nums placeholder:font-normal placeholder:text-[#8E8474] focus:outline-none"
                />
                <span className="text-[11px] text-[#625A4E]">đ</span>
              </div>
            </div>
          </div>
        </div>

        {/* Customization steppers — full dataset choices, no artificial 6/2 cap */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#EDE7DA] pt-5 sm:grid-cols-3">
          {([
            {
              key: 'foodCount' as const,
              label: 'Số quán ăn',
              value: intent.foodCount,
              min: 0,
              max: MAX_FOOD_COUNT,
            },
            {
              key: 'tourismCount' as const,
              label: 'Số điểm tham quan',
              value: intent.tourismCount,
              min: 0,
              max: MAX_TOURISM_COUNT,
            },
            {
              key: 'stayCount' as const,
              label: 'Số nơi lưu trú',
              value: intent.stayCount,
              min: 0,
              max: MAX_STAY_COUNT,
            },
          ]).map((ctrl) => (
            <div
              key={ctrl.key}
              className="flex items-center justify-between rounded-lg border border-[#E6DFD2] bg-[#F7F3EB] px-4 py-2.5"
            >
              <div className="min-w-0">
                <span className="block text-sm font-medium text-[#1C2A23]">{ctrl.label}</span>
                <span className="block text-[11px] text-[#7B7264] tabular-nums">tối đa {ctrl.max}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateCounts({ [ctrl.key]: Math.max(ctrl.min, ctrl.value - 1) })}
                  aria-label={`Giảm ${ctrl.label}`}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#DCD3C2] bg-[#FDFBF7] text-[#1C2A23] transition-colors hover:bg-[#EDE7DA]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-semibold text-[#1C2A23] tabular-nums">
                  {ctrl.value}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateCounts({ [ctrl.key]: Math.min(ctrl.max, ctrl.value + 1) })}
                  aria-label={`Tăng ${ctrl.label}`}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#DCD3C2] bg-[#FDFBF7] text-[#1C2A23] transition-colors hover:bg-[#EDE7DA]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Full-width balanced itinerary timeline grouped by day */}
      <div className="mt-8">
        <div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold text-[#1C2A23]">
                Gợi ý lộ trình (<span className="tabular-nums">{uniquePlaceCount}</span> địa điểm)
              </h2>
              <p className="mt-0.5 text-sm text-[#625A4E]">{intent.summary}</p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
              <button
                type="button"
                onClick={onSwapSuggestions}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DCD3C2] bg-[#FDFBF7] px-3.5 py-2 text-xs font-semibold text-[#1C2A23] transition-colors hover:bg-[#EDE7DA] whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đổi gợi ý khác</span>
              </button>
              <button
                type="button"
                onClick={onSaveItinerary}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#283B32] bg-[#283B32] px-3.5 py-2 text-xs font-semibold text-[#FDFBF7] transition-colors hover:bg-[#1C2A23] whitespace-nowrap"
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lưu lịch trình</span>
              </button>
            </div>
          </div>

          {saveMessage && (
            <p role="status" className="mt-3 rounded-md border border-[#283B32]/25 bg-[#E4EBE6] px-4 py-2 text-xs font-medium text-[#1C2A23]">
              {saveMessage}
            </p>
          )}

          {stops.length > 0 && (
            <div className="mt-4 rounded-xl border border-[#DCD3C2] bg-[#FDFBF7] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium text-[#625A4E]">
                    Tổng chi phí ước tính ({durationLabel})
                  </p>
                  <p className="font-display text-2xl font-semibold text-[#1C2A23] tabular-nums">
                    {formatVnd(costBreakdown.totalVnd, '0đ (Miễn phí)')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#625A4E] tabular-nums">
                  <span>
                    Ăn uống: <strong className="font-semibold text-[#1C2A23]">{formatVnd(costBreakdown.foodVnd, '0đ')}</strong>
                  </span>
                  <span>
                    Tham quan: <strong className="font-semibold text-[#1C2A23]">{formatVnd(costBreakdown.tourismVnd, '0đ')}</strong>
                  </span>
                  <span>
                    {costBreakdown.nights > 0 ? `Lưu trú (${costBreakdown.nights} đêm): ` : 'Lưu trú: '}
                    <strong className="font-semibold text-[#1C2A23]">{formatVnd(costBreakdown.stayVnd, '0đ')}</strong>
                    {costBreakdown.nights > 1 && costBreakdown.stayPerNightVnd > 0 && (
                      <span className="ml-1 text-[#7B7264]">
                        ({formatVnd(costBreakdown.stayPerNightVnd)}/đêm × {costBreakdown.nights})
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {hasBudgetTarget && (
                <div
                  role="status"
                  className={`mt-3 flex items-start gap-2 border-t border-[#EDE7DA] pt-3 text-xs font-medium ${
                    isWithinBudget ? 'text-[#1F4A33]' : 'text-[#933F22]'
                  }`}
                >
                  {isWithinBudget ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="tabular-nums">
                    {isWithinBudget
                      ? `Nằm trong ngân sách ${formatVnd(intent.budgetVnd as number)} (dư dự phòng ~${formatVnd(budgetDiff, '0đ')}).`
                      : `Vượt ngân sách ${formatVnd(intent.budgetVnd as number)} khoảng ${formatVnd(Math.abs(budgetDiff))}. Gợi ý giảm số điểm dừng hoặc bỏ lưu trú qua đêm để vừa túi tiền.`}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Action bar for maps */}
          {stops.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <a
                href={fullRouteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#B55331] px-4 py-2 text-xs font-semibold text-[#FDFBF7] transition-colors hover:bg-[#933F22] whitespace-nowrap"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mở cả lộ trình trên Google Maps</span>
              </a>
              <button
                type="button"
                onClick={onOpenRouteOnMap}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DCD3C2] bg-[#FDFBF7] px-4 py-2 text-xs font-semibold text-[#1C2A23] transition-colors hover:bg-[#EDE7DA] whitespace-nowrap"
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Vẽ đường nối trên bản đồ Leaflet</span>
              </button>
            </div>
          )}

          {/* Day-by-day grouped timeline */}
          {stops.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-[#DCD3C2] bg-[#FDFBF7] p-10 text-center">
              <p className="font-display text-lg font-semibold text-[#1C2A23]">
                Chưa có điểm dừng nào được chọn
              </p>
              <p className="mt-1 text-sm text-[#625A4E]">
                Hãy tăng số lượng quán ăn, điểm tham quan hoặc nơi lưu trú ở phía trên để tạo lịch trình.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              {dayGroups.map((group) => {
                const routePlacesForDay = group.stops.filter((s) => !s.isBackupStay).map((s) => s.place);
                const dayRouteUrl = buildGoogleMapsDirectionsUrl(routePlacesForDay);
                const mainStopCount = group.stops.filter((s) => !s.isBackupStay).length;
                const priorMainCount = dayGroups
                  .filter((g) => g.day < group.day)
                  .reduce((sum, g) => sum + g.stops.filter((s) => !s.isBackupStay).length, 0);
                let mainStepOffset = priorMainCount;
                return (
                  <div key={`day-${group.day}`} className="space-y-4">
                    <div className="flex flex-col gap-2 border-b border-[#DCD3C2] pb-3 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <h3 className="font-display text-xl font-semibold text-[#1C2A23]">
                          Ngày {group.day}
                        </h3>
                        <p className="text-xs text-[#625A4E] tabular-nums">
                          {mainStopCount} điểm trong lịch trình
                          {group.dayActivityCostVnd > 0 && (
                            <>
                              {' · '}Ăn uống &amp; tham quan: <strong className="font-semibold text-[#1C2A23]">~{formatVnd(group.dayActivityCostVnd)}</strong>
                            </>
                          )}
                          {group.stops.some((s) => s.place.category === 'stay' && !s.isBackupStay) && (
                            <>
                              {' · '}Có nghỉ đêm
                            </>
                          )}
                        </p>
                      </div>

                      {routePlacesForDay.length >= 2 && (
                        <a
                          href={dayRouteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#283B32] transition-colors hover:text-[#B55331] whitespace-nowrap"
                        >
                          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Chỉ đường Ngày {group.day}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    <ol className="space-y-3.5">
                      {group.stops.map((stop, idx) => {
                        const meta = CATEGORY_META[stop.place.category];
                        const isFav = favoriteIds.includes(stop.place.id);
                        const ratingSummary = getPlaceRatingSummary(stop.place.id, userReviews);
                        const prevStop = !stop.isBackupStay && idx > 0 && !group.stops[idx - 1].isBackupStay
                          ? group.stops[idx - 1]
                          : null;
                        const distKm = prevStop && prevStop.place.id !== stop.place.id
                          ? calculateDistanceKm(
                              prevStop.place.lat,
                              prevStop.place.lng,
                              stop.place.lat,
                              stop.place.lng
                            )
                          : null;

                        const costLabel =
                          stop.place.category === 'stay'
                            ? stop.isBackupStay
                              ? `~${formatVnd(stop.estimatedCostVnd)}/đêm (dự phòng)`
                              : stop.isRepeatStay
                                ? 'Đã tính trong tổng lưu trú'
                                : stop.place.id === primaryStayStopId && intent.nights > 1
                                  ? `~${formatVnd(stop.estimatedCostVnd)}/đêm (${intent.nights} đêm = ~${formatVnd(stop.estimatedCostVnd * intent.nights)})`
                                  : `~${formatVnd(stop.estimatedCostVnd)}/đêm`
                            : stop.estimatedCostVnd > 0
                              ? `~${formatVnd(stop.estimatedCostVnd)}`
                              : 'Miễn phí';

                        const displayOrder = stop.isBackupStay ? null : ++mainStepOffset;

                        return (
                          <li
                            key={`${stop.place.id}-${stop.order}`}
                            className={`flex gap-4 rounded-xl border p-4 sm:p-5 ${
                              stop.isBackupStay
                                ? 'border-dashed border-[#C9BFA9] bg-[#FAF6EE]'
                                : 'border-[#DCD3C2] bg-[#FDFBF7]'
                            }`}
                          >
                            {/* Order & time rail */}
                            <div className="flex w-16 shrink-0 flex-col items-center border-r border-[#EDE7DA] pr-3 text-center">
                              {stop.isBackupStay ? (
                                <span
                                  aria-label="Lựa chọn lưu trú dự phòng"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-[#8C6324] bg-[#F3ECE0] text-[10px] font-bold tracking-tight text-[#8C6324]"
                                >
                                  DP
                                </span>
                              ) : (
                                <span
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-[#FDFBF7] tabular-nums"
                                  style={{ backgroundColor: meta.color }}
                                >
                                  {displayOrder}
                                </span>
                              )}
                              <span className="mt-2 font-mono text-[11px] font-medium text-[#1C2A23] tabular-nums">
                                {stop.timeLabel}
                              </span>
                              <span className="mt-0.5 text-[11px] text-[#625A4E]">{stop.slot}</span>
                            </div>

                            {/* Stop details */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="flex flex-wrap items-center gap-y-0.5 text-xs font-medium" style={{ color: meta.textColor }}>
                                    <span>{meta.label}</span>
                                    <span aria-hidden="true" className="mx-1.5 text-[#A79E8E]">·</span>
                                    <span className="text-[#625A4E]">{stop.duration}</span>
                                    <span aria-hidden="true" className="mx-1.5 text-[#A79E8E]">·</span>
                                    <span className="font-semibold text-[#1C2A23] tabular-nums">
                                      {costLabel}
                                    </span>
                                    <span aria-hidden="true" className="mx-1.5 text-[#A79E8E]">·</span>
                                    <span className="inline-flex items-center gap-1 font-semibold text-[#8C6324] tabular-nums">
                                      <Star className="h-3 w-3 fill-[#B57A1A] text-[#B57A1A]" aria-hidden="true" />
                                      {formatRatingScore(ratingSummary.averageRating)}
                                      <span className="font-normal text-[#625A4E]">({ratingSummary.reviewCount})</span>
                                    </span>
                                    {distKm !== null && (
                                      <>
                                        <span aria-hidden="true" className="mx-1.5 text-[#A79E8E]">·</span>
                                        <span className="text-[#625A4E] tabular-nums">Cách điểm trước ~{distKm} km</span>
                                      </>
                                    )}
                                  </p>
                                  <h4 className="font-display mt-1 text-lg font-semibold text-[#1C2A23]">
                                    <button
                                      type="button"
                                      onClick={() => onSelectPlace(stop.place)}
                                      className="cursor-pointer text-left hover:text-[#B55331]"
                                    >
                                      {stop.place.name}
                                    </button>
                                  </h4>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => onToggleFavorite(stop.place.id)}
                                  aria-label={isFav ? `Bỏ lưu ${stop.place.name}` : `Lưu ${stop.place.name}`}
                                  aria-pressed={isFav}
                                  className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                                    isFav
                                      ? 'border-[#B55331]/40 bg-[#F4E6DF] text-[#B55331]'
                                      : 'border-[#DCD3C2] text-[#625A4E] hover:text-[#B55331]'
                                  }`}
                                >
                                  <Heart className="h-3.5 w-3.5" fill={isFav ? 'currentColor' : 'none'} />
                                </button>
                              </div>

                              <p className="mt-1.5 flex items-start gap-1.5 text-sm text-[#625A4E]">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C6324]" aria-hidden="true" />
                                <span>{stop.place.address}</span>
                              </p>

                              <p className="mt-2 text-sm text-[#3E3932]">{stop.reason}</p>

                              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                                <button
                                  type="button"
                                  onClick={() => onSelectPlace(stop.place)}
                                  className="cursor-pointer font-semibold text-[#1C2A23] underline decoration-[#DCD3C2] underline-offset-4 hover:text-[#B55331]"
                                >
                                  Xem chi tiết &amp; đánh giá
                                </button>
                                <a
                                  href={buildGoogleMapsSearchUrl(stop.place)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[#283B32] hover:text-[#B55331]"
                                >
                                  Mở Google Maps <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

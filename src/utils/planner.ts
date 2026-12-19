import type {
  BudgetLevel,
  ItineraryCostBreakdown,
  ItineraryStop,
  ParsedIntent,
  Place,
  TimeSlot,
} from '../types';

export const MAX_FOOD_COUNT = 11;
export const MAX_TOURISM_COUNT = 10;
export const MAX_STAY_COUNT = 5;

/**
 * Normalize Vietnamese text for accent-insensitive search & intent matching.
 */
export function normalizeVietnamese(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .trim();
}

/**
 * Format a VND integer cleanly (e.g. 500000 -> "500.000đ", 0 -> "Miễn phí").
 */
export function formatVnd(amount: number, freeLabel = 'Miễn phí'): string {
  if (amount <= 0) return freeLabel;
  const rounded = Math.round(amount / 1000) * 1000;
  return `${rounded.toLocaleString('vi-VN')}đ`;
}

/**
 * Estimate average cost in VND per person/night from a place's priceRange text.
 */
export function estimatePlaceCostVnd(place: Pick<Place, 'priceRange' | 'category'>): number {
  const norm = normalizeVietnamese(place.priceRange);
  if (
    norm.includes('mien phi') ||
    norm.includes('tu do')
  ) {
    return 0;
  }

  // Extract all numbers formatted like "15.000" or "1.100.000" or "200000"
  const rawMatches = place.priceRange.match(/\d{1,3}(?:[.,]\d{3})+|\d{4,}/g);
  if (!rawMatches || rawMatches.length === 0) {
    if (place.category === 'stay') return 650_000;
    if (place.category === 'tourism') return 100_000;
    return 40_000;
  }

  const values = rawMatches
    .map((token) => Number(token.replace(/[.,]/g, '')))
    .filter((n) => Number.isFinite(n) && n >= 0);

  if (values.length === 0) return 0;

  const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
  // Round to nearest 5.000đ for clean human estimates
  return Math.round(avg / 5000) * 5000;
}

/**
 * Extract explicit numeric budget in VND from Vietnamese text.
 * Supports patterns like "500k", "800 nghìn", "1 triệu", "1tr5", "1.5 triệu", "1,200,000đ".
 */
export function extractBudgetVndFromQuery(rawQuery: string): number | null {
  const norm = normalizeVietnamese(rawQuery);

  // "1tr5", "2tr2", "1 tr 5"
  const trCompact = norm.match(/(\d+)\s*tr(?:ieu)?\s*(\d)\b/);
  if (trCompact) {
    const major = Number(trCompact[1]);
    const minor = Number(trCompact[2]);
    return major * 1_000_000 + minor * 100_000;
  }

  // "1 triệu rưỡi", "2 trieu ruoi"
  const trHalf = norm.match(/(\d+)\s*(?:trieu|tr|cu)\s*ruoi\b/);
  if (trHalf) {
    return Number(trHalf[1]) * 1_000_000 + 500_000;
  }

  // "1.5 triệu", "1,5tr", "2 triệu", "1 cu"
  const trDecimal = norm.match(/(\d+(?:[.,]\d+)?)\s*(?:trieu|tr|cu)\b/);
  if (trDecimal) {
    const value = Number(trDecimal[1].replace(',', '.'));
    if (Number.isFinite(value) && value > 0) {
      return Math.round(value * 1_000_000);
    }
  }

  // "500k", "800 nghìn", "350 ngan"
  const kMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*(?:k|nghin|ngan)\b/);
  if (kMatch) {
    const value = Number(kMatch[1].replace(',', '.'));
    if (Number.isFinite(value) && value > 0) {
      return Math.round(value * 1_000);
    }
  }

  // "1.200.000", "500.000đ", "800000 vnd"
  const explicitVnd = norm.match(/\b(\d{1,2}(?:[.,]\d{3}){2}|\d{3}[.,]\d{3}|\d{6,8})\s*(?:d|dong|vnd)?\b/);
  if (explicitVnd) {
    const num = Number(explicitVnd[1].replace(/[.,]/g, ''));
    if (Number.isFinite(num) && num >= 50_000 && num <= 50_000_000) {
      return num;
    }
  }

  return null;
}

/**
 * Extract trip duration (days & nights) from Vietnamese text.
 * Supports patterns like "3 ngày 2 đêm", "2n1đ", "3n2d", "2 ngày", "2 đêm", "cuối tuần", "trong ngày".
 */
export function extractTripDuration(rawQuery: string): { days: number; nights: number } {
  const norm = normalizeVietnamese(rawQuery);

  // Explicit day-trip indicators
  if (
    norm.includes('khong o') ||
    norm.includes('khong luu tru') ||
    norm.includes('di ve trong ngay') ||
    norm.includes('trong ngay')
  ) {
    return { days: 1, nights: 0 };
  }

  // "3 ngày 2 đêm", "2 ngay 1 dem", "1 ngay 0 dem"
  const fullMatch = norm.match(/(\d+)\s*ngay\s*(\d+)\s*dem/);
  if (fullMatch) {
    const days = Math.max(1, Math.min(7, Number(fullMatch[1])));
    const nights = Math.max(0, Math.min(6, Number(fullMatch[2])));
    return { days, nights };
  }

  // Compact "2n1d", "3n2đ" (already normalized to d)
  const compactMatch = norm.match(/(\d+)\s*n\s*(\d+)\s*d\b/);
  if (compactMatch) {
    const days = Math.max(1, Math.min(7, Number(compactMatch[1])));
    const nights = Math.max(0, Math.min(6, Number(compactMatch[2])));
    return { days, nights };
  }

  // Only days specified: "3 ngày" -> 3 ngày 2 đêm; "1 ngày" -> 1 ngày 1 đêm (unless low budget later clears it)
  const dayMatch = norm.match(/(\d+)\s*ngay/);
  if (dayMatch) {
    const days = Math.max(1, Math.min(7, Number(dayMatch[1])));
    const nights = days >= 2 ? days - 1 : 1;
    return { days, nights };
  }

  // Only nights specified: "2 đêm" -> 3 ngày 2 đêm
  const nightMatch = norm.match(/(\d+)\s*dem/);
  if (nightMatch) {
    const nights = Math.max(0, Math.min(6, Number(nightMatch[1])));
    const days = Math.max(1, Math.min(7, nights + 1));
    return { days, nights };
  }

  if (norm.includes('cuoi tuan')) {
    return { days: 2, nights: 1 };
  }

  return { days: 1, nights: 1 };
}

export function formatDurationLabel(days: number, nights: number): string {
  if (nights <= 0) return `${days} ngày (trong ngày)`;
  return `${days} ngày ${nights} đêm`;
}

export function getBudgetThresholdsForNights(nights: number): { low: number; medium: number; high: number } {
  const extraNights = Math.max(0, nights - 1);
  return {
    low: nights === 0 ? 450_000 : 750_000 + extraNights * 600_000,
    medium: nights === 0 ? 800_000 : 1_200_000 + extraNights * 800_000,
    high: nights === 0 ? 1_300_000 : 1_900_000 + extraNights * 1_100_000,
  };
}

export function getBudgetPresetsForNights(
  nights: number
): Array<{ id: BudgetLevel; label: string; amount: number | null }> {
  const t = getBudgetThresholdsForNights(nights);
  const fmtShort = (val: number) => {
    if (val >= 1_000_000) {
      const m = val / 1_000_000;
      const str = Number.isInteger(m) ? `${m}` : m.toFixed(1).replace('.', ',');
      return `${str}tr`;
    }
    return `${Math.round(val / 1000)}k`;
  };
  return [
    { id: 'any', label: 'Linh hoạt', amount: null },
    { id: 'low', label: `Tiết kiệm (~${fmtShort(t.low)})`, amount: t.low },
    { id: 'medium', label: `Vừa phải (~${fmtShort(t.medium)})`, amount: t.medium },
    { id: 'high', label: `Thoải mái (~${fmtShort(t.high)})`, amount: t.high },
  ];
}

export function classifyBudgetLevel(budgetVnd: number | null, nights = 1): BudgetLevel {
  if (budgetVnd === null || budgetVnd <= 0) return 'any';
  const t = getBudgetThresholdsForNights(nights);
  if (budgetVnd <= t.low + 150_000) return 'low';
  if (budgetVnd <= t.medium + 350_000) return 'medium';
  return 'high';
}

export function getBudgetLabel(level: BudgetLevel, budgetVnd: number | null, nights = 1): string {
  const t = getBudgetThresholdsForNights(nights);
  if (budgetVnd !== null && budgetVnd > 0) {
    const levelText =
      level === 'low' ? 'Tiết kiệm' : level === 'medium' ? 'Vừa phải' : 'Thoải mái';
    return `${levelText} (~${formatVnd(budgetVnd)})`;
  }
  if (level === 'low') return `Tiết kiệm (dưới ${formatVnd(t.low + 150_000)})`;
  if (level === 'medium') return `Vừa phải (~${formatVnd(t.medium)})`;
  if (level === 'high') return `Thoải mái (từ ${formatVnd(t.high)})`;
  return 'Linh hoạt';
}

const KNOWN_KEYWORDS = [
  'bún hến',
  'cơm hến',
  'bánh canh',
  'bánh khoái',
  'bánh ép',
  'bánh bèo',
  'bánh nậm',
  'cơm âm phủ',
  'bắp',
  'hoàng thành',
  'đại nội',
  'cung an định',
  'quốc học',
  'thanh toàn',
  'tự đức',
  'khải định',
  'lăng tẩm',
  'làng hương',
  'thiên mụ',
  'chùa',
  'triều châu',
  'lăng cô',
  'biển',
  'homestay',
  'khách sạn',
  'hotel',
  'trung tâm',
  'vỹ dạ',
  'thủy xuân',
  'phú xuân',
  'lê lợi',
  'kim long',
  'hoàng hôn',
  'chụp ảnh',
  'yên tĩnh',
];

/**
 * Parse natural Vietnamese travel request into a structured Intent object.
 */
export function parseVietnameseIntent(
  rawQuery: string,
  overrides?: Partial<
    Pick<
      ParsedIntent,
      'days' | 'nights' | 'foodCount' | 'tourismCount' | 'stayCount' | 'budgetVnd' | 'budgetLevel'
    >
  >
): ParsedIntent {
  const cleaned = rawQuery.trim() || '1 ngày ăn bún hến, thăm Hoàng Thành và ở homestay gần trung tâm';
  const norm = normalizeVietnamese(cleaned);

  // Detect number of days & nights
  const extractedDuration = extractTripDuration(cleaned);
  let days = overrides?.days !== undefined ? Math.max(1, Math.min(7, overrides.days)) : extractedDuration.days;
  let nights =
    overrides?.nights !== undefined ? Math.max(0, Math.min(6, overrides.nights)) : extractedDuration.nights;

  // Detect budget from natural Vietnamese text
  let budgetVnd: number | null = extractBudgetVndFromQuery(cleaned);

  // If budget is very tight (< 550k) and user didn't explicitly ask for a hotel/homestay or multi-night stay, default to day-trip without stay
  const explicitlyWantsStay =
    norm.includes('homestay') ||
    norm.includes('khach san') ||
    norm.includes('hotel') ||
    norm.includes('qua dem') ||
    norm.includes('o lai') ||
    /\d+\s*dem/.test(norm) ||
    /\d+\s*n\s*\d+\s*d\b/.test(norm);

  if (
    overrides?.nights === undefined &&
    overrides?.stayCount === undefined &&
    budgetVnd !== null &&
    budgetVnd < 550_000 &&
    !explicitlyWantsStay
  ) {
    nights = 0;
  }

  let budgetLevel: BudgetLevel = classifyBudgetLevel(budgetVnd, nights);
  const thresholds = getBudgetThresholdsForNights(nights);

  if (budgetVnd === null) {
    if (
      norm.includes('tiet kiem') ||
      norm.includes('gia re') ||
      norm.includes('binh dan') ||
      norm.includes('sinh vien') ||
      norm.includes('it tien') ||
      norm.includes('hat de')
    ) {
      budgetLevel = 'low';
      budgetVnd = thresholds.low;
    } else if (norm.includes('vua phai') || norm.includes('tam trung')) {
      budgetLevel = 'medium';
      budgetVnd = thresholds.medium;
    } else if (
      norm.includes('thoai mai') ||
      norm.includes('cao cap') ||
      norm.includes('sang trong') ||
      norm.includes('du da')
    ) {
      budgetLevel = 'high';
      budgetVnd = thresholds.high;
    }
  }

  // Apply explicit UI budget override if provided (including explicit null to clear)
  if (overrides && 'budgetVnd' in overrides) {
    budgetVnd = overrides.budgetVnd ?? null;
    budgetLevel = overrides.budgetLevel ?? classifyBudgetLevel(budgetVnd, nights);
  } else if (overrides?.budgetLevel !== undefined) {
    budgetLevel = overrides.budgetLevel;
  }

  // Detect counts heuristically from query (no artificial 6/2 cap!)
  let foodCount = days >= 4 ? 8 : days >= 3 ? 6 : days >= 2 ? 4 : 3;
  let tourismCount = days >= 4 ? 7 : days >= 3 ? 6 : days >= 2 ? 4 : 3;
  let stayCount = nights === 0 ? 0 : 1;

  if (norm.includes('am thuc') || norm.includes('an uong') || norm.includes('food tour')) {
    foodCount = Math.min(MAX_FOOD_COUNT, foodCount + 1);
  }
  if (norm.includes('lang tam') || norm.includes('tham quan') || norm.includes('di san')) {
    tourismCount = Math.min(MAX_TOURISM_COUNT, tourismCount + 1);
  }

  // Parse explicit counts from natural Vietnamese text (e.g. "8 quán ăn", "7 điểm tham quan", "3 homestay")
  const explicitFoodMatch = norm.match(/(\d+)\s*(?:quan an|mon an|quan|diem an)/);
  if (explicitFoodMatch) {
    foodCount = Math.max(0, Math.min(MAX_FOOD_COUNT, Number(explicitFoodMatch[1])));
  }
  const explicitTourMatch = norm.match(/(\d+)\s*(?:diem du lich|diem tham quan|dia diem tham quan|cho choi|diem choi)/);
  if (explicitTourMatch) {
    tourismCount = Math.max(0, Math.min(MAX_TOURISM_COUNT, Number(explicitTourMatch[1])));
  }
  const explicitStayMatch = norm.match(/(\d+)\s*(?:homestay|khach san|hotel|noi luu tru|cho o|cho nghi)/);
  if (explicitStayMatch) {
    stayCount = Math.max(0, Math.min(MAX_STAY_COUNT, Number(explicitStayMatch[1])));
    if (stayCount > 0 && nights === 0) nights = 1;
  }

  // Apply explicit UI stepper overrides & keep stayCount/nights consistent
  if (overrides?.foodCount !== undefined) {
    foodCount = Math.max(0, Math.min(MAX_FOOD_COUNT, overrides.foodCount));
  }
  if (overrides?.tourismCount !== undefined) {
    tourismCount = Math.max(0, Math.min(MAX_TOURISM_COUNT, overrides.tourismCount));
  }
  if (overrides?.stayCount !== undefined) {
    stayCount = Math.max(0, Math.min(MAX_STAY_COUNT, overrides.stayCount));
    if (stayCount === 0 && overrides.nights === undefined) {
      nights = 0;
    } else if (stayCount > 0 && nights === 0 && overrides.nights === undefined) {
      nights = 1;
    }
  } else if (nights === 0) {
    stayCount = 0;
  } else if (stayCount === 0) {
    stayCount = 1;
  }

  // Detect area preference
  let areaPreference = 'Trung tâm & quanh sông Hương';
  if (norm.includes('vy da') || norm.includes('con hen')) areaPreference = 'Vỹ Dạ';
  else if (norm.includes('thuy xuan')) areaPreference = 'Thủy Xuân';
  else if (norm.includes('phu xuan') || norm.includes('bo bac') || norm.includes('hoang thanh')) {
    areaPreference = 'Phú Xuân & Trung tâm';
  } else if (norm.includes('lang co') || norm.includes('bien')) {
    areaPreference = 'Lăng Cô & trục phía Nam';
  } else if (norm.includes('le loi')) {
    areaPreference = 'Đường Lê Lợi (Bờ Nam)';
  }

  // Detect mood tags
  const moodTags: string[] = [];
  if (budgetLevel === 'low') moodTags.push('Tối ưu chi phí');
  if (budgetLevel === 'high') moodTags.push('Trải nghiệm thoải mái');
  if (norm.includes('yen tinh') || norm.includes('nhe nhang') || norm.includes('chill')) {
    moodTags.push('Thư thả, yên tĩnh');
  }
  if (norm.includes('chup anh') || norm.includes('check in') || norm.includes('aesthetic')) {
    moodTags.push('Ưa góc chụp đẹp');
  }
  if (norm.includes('di san') || norm.includes('lich su') || norm.includes('hoang thanh') || norm.includes('lang')) {
    moodTags.push('Khám phá di sản');
  }
  if (norm.includes('am thuc') || norm.includes('an ') || norm.includes('bun hen') || norm.includes('banh')) {
    moodTags.push('Trải nghiệm ẩm thực bản địa');
  }
  if (norm.includes('hoang hon') || norm.includes('chieu')) {
    moodTags.push('Ngắm hoàng hôn');
  }
  if (moodTags.length === 0) {
    moodTags.push('Cân bằng di sản & ẩm thực');
  }

  const requestedKeywords = KNOWN_KEYWORDS.filter((kw) => norm.includes(normalizeVietnamese(kw)));
  const budgetLabel = getBudgetLabel(budgetLevel, budgetVnd, nights);
  const durationLabel = formatDurationLabel(days, nights);

  const summaryParts = [
    durationLabel,
    foodCount > 0 ? `${foodCount} quán ăn` : null,
    tourismCount > 0 ? `${tourismCount} điểm tham quan` : null,
    stayCount > 0 && nights > 0 ? `${stayCount} nơi lưu trú (${nights} đêm)` : 'không lưu trú',
  ].filter(Boolean);

  const budgetNote =
    budgetVnd !== null ? ` Ngân sách dự kiến ~${formatVnd(budgetVnd)}.` : '';

  return {
    rawQuery: cleaned,
    days,
    nights,
    foodCount,
    tourismCount,
    stayCount,
    areaPreference,
    moodTags,
    requestedKeywords,
    budgetVnd,
    budgetLevel,
    budgetLabel,
    summary: `Lịch trình ${summaryParts.join(', ')} quanh ${areaPreference}.${budgetNote}`,
  };
}

function isPlaceExplicitlyRequested(place: Place, intent: ParsedIntent): boolean {
  const nameNorm = normalizeVietnamese(place.name);
  return intent.requestedKeywords.some((kw) => {
    const nkw = normalizeVietnamese(kw);
    return nkw.length >= 4 && nameNorm.includes(nkw);
  });
}

function scorePlaceForIntent(place: Place, intent: ParsedIntent, seedOffset: number): number {
  const haystack = normalizeVietnamese(
    `${place.name} ${place.address} ${place.district} ${place.summary} ${place.keywords.join(' ')}`
  );
  let score = 0;

  // Match extracted Vietnamese keywords
  for (const kw of intent.requestedKeywords) {
    const nkw = normalizeVietnamese(kw);
    if (haystack.includes(nkw)) {
      score += 18;
    }
    if (normalizeVietnamese(place.name).includes(nkw)) {
      score += 10;
    }
  }

  // Area preference bonus
  const normArea = normalizeVietnamese(intent.areaPreference);
  if (normArea.includes('vy da') && haystack.includes('vy da')) score += 12;
  if (normArea.includes('thuy xuan') && haystack.includes('thuy xuan')) score += 14;
  if (normArea.includes('le loi') && haystack.includes('le loi')) score += 15;
  if (normArea.includes('lang co') && haystack.includes('lang co')) score += 25;
  if (normArea.includes('trung tam') && haystack.includes('trung tam')) score += 8;

  // Direct preference for hotel vs homestay
  const rawNorm = normalizeVietnamese(intent.rawQuery);
  if (place.category === 'stay') {
    if (rawNorm.includes('khach san') || rawNorm.includes('hotel')) {
      score += haystack.includes('hotel') ? 22 : 0;
    } else if (rawNorm.includes('homestay')) {
      score += haystack.includes('homestay') ? 16 : 0;
    }
  }

  // Budget scoring
  const cost = estimatePlaceCostVnd(place);
  if (intent.budgetLevel === 'low') {
    if (place.category === 'food') {
      if (cost <= 35_000) score += 20;
      else if (cost <= 55_000) score += 6;
      else score -= 18;
    } else if (place.category === 'tourism') {
      if (cost === 0) score += 22;
      else if (cost <= 60_000) score += 10;
      else score -= 22;
    } else if (place.category === 'stay') {
      if (cost <= 650_000) score += 18;
      else score -= 20;
    }
  } else if (intent.budgetLevel === 'medium') {
    if (place.category === 'food' && cost <= 65_000) score += 8;
    if (place.category === 'stay' && cost <= 700_000) score += 8;
    if (place.category === 'tourism' && cost <= 150_000) score += 6;
  } else if (intent.budgetLevel === 'high') {
    if (place.category === 'stay' && cost >= 650_000) score += 14;
    if (place.category === 'food' && cost >= 55_000) score += 10;
    if (place.category === 'tourism' && cost >= 100_000) score += 10;
  }

  // Avoid Lăng Cô unless explicitly requested (it's ~60km from downtown)
  if (place.id === 'tour-bien-lang-co' && !rawNorm.includes('lang co') && !rawNorm.includes('bien')) {
    score -= 40;
  }

  // Deterministic rotation so "Đổi gợi ý khác" yields fresh curated alternatives
  const idHash = place.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const rotationBonus = ((idHash + seedOffset * 7) % 13) * 0.9;
  return score + rotationBonus;
}

/**
 * Greedily swap the priciest non-requested stops with cheaper unused alternatives
 * in the same category until estimated total fits inside intent.budgetVnd.
 */
function optimizeSelectionForBudget(
  allPlaces: Place[],
  selectedFoods: Place[],
  selectedTours: Place[],
  selectedStays: Place[],
  intent: ParsedIntent
): { foods: Place[]; tours: Place[]; stays: Place[] } {
  if (!intent.budgetVnd || intent.budgetVnd <= 0) {
    return { foods: selectedFoods, tours: selectedTours, stays: selectedStays };
  }

  const foods = [...selectedFoods];
  const tours = [...selectedTours];
  const stays = [...selectedStays];
  const effectiveNights = Math.max(0, intent.nights);

  const getTotal = () => {
    const foodSum = foods.reduce((sum, p) => sum + estimatePlaceCostVnd(p), 0);
    const tourSum = tours.reduce((sum, p) => sum + estimatePlaceCostVnd(p), 0);
    const primaryStayCost = stays[0] && effectiveNights > 0 ? estimatePlaceCostVnd(stays[0]) * effectiveNights : 0;
    return foodSum + tourSum + primaryStayCost;
  };

  let guard = 0;
  while (getTotal() > intent.budgetVnd && guard < 15) {
    guard++;
    const groups: Array<{ list: Place[]; category: Place['category']; multiplier: number }> = [
      { list: stays, category: 'stay', multiplier: effectiveNights > 0 ? effectiveNights : 0 },
      { list: tours, category: 'tourism', multiplier: 1 },
      { list: foods, category: 'food', multiplier: 1 },
    ];

    let bestSwap: { list: Place[]; index: number; replacement: Place; savings: number } | null = null;

    for (const group of groups) {
      if (group.multiplier <= 0) continue;
      const usedIds = new Set(group.list.map((p) => p.id));
      const cheapestCandidate = allPlaces
        .filter((p) => p.category === group.category && !usedIds.has(p.id))
        .filter((p) => p.id !== 'tour-bien-lang-co' || normalizeVietnamese(intent.rawQuery).includes('lang co'))
        .sort((a, b) => estimatePlaceCostVnd(a) - estimatePlaceCostVnd(b))[0];

      if (!cheapestCandidate) continue;
      const candidateCost = estimatePlaceCostVnd(cheapestCandidate);

      // For stays, only the primary stay (index 0) drives the lodging cost across nights
      const maxIndex = group.category === 'stay' ? Math.min(1, group.list.length) : group.list.length;
      for (let index = 0; index < maxIndex; index++) {
        const current = group.list[index];
        if (isPlaceExplicitlyRequested(current, intent)) continue;
        const savings = (estimatePlaceCostVnd(current) - candidateCost) * group.multiplier;
        if (savings > 0 && (!bestSwap || savings > bestSwap.savings)) {
          bestSwap = { list: group.list, index, replacement: cheapestCandidate, savings };
        }
      }
    }

    if (!bestSwap) break;
    bestSwap.list[bestSwap.index] = bestSwap.replacement;
  }

  return { foods, tours, stays };
}

function buildReason(place: Place, slot: TimeSlot): string {
  if (place.category === 'stay') {
    return `Gợi ý dừng chân khu ${place.district}, thuận tiện di chuyển giữa các điểm trong ngày.`;
  }
  if (place.category === 'food') {
    return `Hợp khung giờ ${slot.toLowerCase()}: ${place.highlights[0].toLowerCase()}.`;
  }
  if (place.id === 'tour-chua-thien-mu') {
    return 'Thời điểm đẹp để dạo bước và ngắm ánh hoàng hôn trên dòng sông Hương.';
  }
  if (place.id === 'tour-hoang-thanh-hue') {
    return 'Nên đi buổi sáng khi thời tiết dịu mát để khám phá trọn vẹn quần thể di sản.';
  }
  return `Điểm tham quan nổi bật khu ${place.district}, phù hợp xếp vào buổi ${slot.toLowerCase()}.`;
}

/**
 * Distribute an array into `dayCount` balanced buckets (round-robin or balanced chunking).
 */
function distributeAcrossDays<T>(items: T[], dayCount: number): T[][] {
  const safeDays = Math.max(1, dayCount);
  const buckets: T[][] = Array.from({ length: safeDays }, () => []);
  items.forEach((item, idx) => {
    buckets[idx % safeDays].push(item);
  });
  return buckets;
}

/**
 * Generate a day-by-day chronological morning -> noon -> afternoon -> evening itinerary,
 * honoring natural-language preferences, full uncapped selection counts, and customer budget.
 */
export function generateItinerary(
  places: Place[],
  intent: ParsedIntent,
  variationSeed = 0
): ItineraryStop[] {
  const rank = (category: Place['category'], count: number) =>
    places
      .filter((p) => p.category === category)
      .map((p) => ({ place: p, score: scorePlaceForIntent(p, intent, variationSeed) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, count)
      .map((item) => item.place);

  const initialFoods = rank('food', intent.foodCount);
  const initialTours = rank('tourism', intent.tourismCount);
  const initialStays = rank('stay', intent.stayCount);

  const optimized = optimizeSelectionForBudget(
    places,
    initialFoods,
    initialTours,
    initialStays,
    intent
  );

  // Sort morning-friendly foods first (bún hến, cơm hến, bánh canh)
  const isMorningFood = (p: Place) =>
    normalizeVietnamese(p.bestTime).includes('sang');
  const sortedFoods = [...optimized.foods].sort(
    (a, b) => Number(isMorningFood(b)) - Number(isMorningFood(a))
  );

  // Keep Hoàng Thành / Thanh Toàn early and Thiên Mụ / sunset spots in the afternoon
  const isAfternoonSpot = (p: Place) =>
    p.id === 'tour-chua-thien-mu' || normalizeVietnamese(p.bestTime).includes('hoang hon');
  const isMorningSpot = (p: Place) =>
    p.id === 'tour-hoang-thanh-hue' || p.id === 'tour-cau-ngoi-thanh-toan';

  const sortedTours = [...optimized.tours].sort((a, b) => {
    const scoreA = isMorningSpot(a) ? 0 : isAfternoonSpot(a) ? 2 : 1;
    const scoreB = isMorningSpot(b) ? 0 : isAfternoonSpot(b) ? 2 : 1;
    return scoreA - scoreB;
  });

  const selectedStays = optimized.stays;
  const totalDays = Math.max(1, intent.days);
  const totalNights = Math.max(0, intent.nights);
  const primaryStay = selectedStays[0] ?? null;
  const backupStays = selectedStays.slice(1);

  const foodByDay = distributeAcrossDays(sortedFoods, totalDays);
  const tourByDay = distributeAcrossDays(sortedTours, totalDays);

  const timelineDraft: Array<{
    day: number;
    place: Place;
    slot: TimeSlot;
    timeLabel: string;
    duration: string;
    reason?: string;
    isRepeatStay?: boolean;
    isBackupStay?: boolean;
  }> = [];

  for (let d = 1; d <= totalDays; d++) {
    // Re-sort within each day so morning foods/spots come first and sunset spots come later
    const dayFoods = [...foodByDay[d - 1]].sort(
      (a, b) => Number(isMorningFood(b)) - Number(isMorningFood(a))
    );
    const dayTours = [...tourByDay[d - 1]].sort((a, b) => {
      const scoreA = isMorningSpot(a) ? 0 : isAfternoonSpot(a) ? 2 : 1;
      const scoreB = isMorningSpot(b) ? 0 : isAfternoonSpot(b) ? 2 : 1;
      return scoreA - scoreB;
    });

    let fIdx = 0;
    let tIdx = 0;

    if (dayFoods[fIdx]) {
      timelineDraft.push({
        day: d,
        place: dayFoods[fIdx++],
        slot: 'Sáng',
        timeLabel: '07:30',
        duration: '45 phút',
      });
    }
    if (dayTours[tIdx]) {
      timelineDraft.push({
        day: d,
        place: dayTours[tIdx++],
        slot: 'Sáng',
        timeLabel: '08:30',
        duration: '1 giờ 45 phút',
      });
    }
    if (dayFoods[fIdx]) {
      timelineDraft.push({
        day: d,
        place: dayFoods[fIdx++],
        slot: 'Trưa',
        timeLabel: '11:30',
        duration: '1 giờ',
      });
    }

    // Include midday check-in on Day 1 for the primary overnight stay
    if (d === 1 && primaryStay && totalNights >= 1) {
      timelineDraft.push({
        day: d,
        place: primaryStay,
        slot: 'Nghỉ ngơi',
        timeLabel: '13:30',
        duration: totalNights > 1 ? 'Nhận phòng & nghỉ đêm 1' : 'Nhận phòng & nghỉ ngơi',
        reason: `Điểm nghỉ chính khu ${primaryStay.district}, thuận tiện cất hành lý và di chuyển các ngày ở Huế.`,
      });
    }

    const afternoonTimes = ['15:00', '16:15', '17:00', '17:30'];
    let afIdx = 0;
    while (tIdx < dayTours.length) {
      timelineDraft.push({
        day: d,
        place: dayTours[tIdx++],
        slot: 'Chiều',
        timeLabel: afternoonTimes[afIdx++] ?? '16:45',
        duration: '1 giờ 15 phút',
      });
    }

    const eveningTimes = ['18:30', '19:45', '20:45', '21:15'];
    let evIdx = 0;
    while (fIdx < dayFoods.length) {
      timelineDraft.push({
        day: d,
        place: dayFoods[fIdx++],
        slot: 'Tối',
        timeLabel: eveningTimes[evIdx++] ?? '20:00',
        duration: '1 giờ',
      });
    }

    // Repeat primary stay as end-of-day rest on subsequent nights (day 2..nights)
    if (d >= 2 && d <= totalNights && primaryStay) {
      timelineDraft.push({
        day: d,
        place: primaryStay,
        slot: 'Nghỉ ngơi',
        timeLabel: '21:30',
        duration: `Về nghỉ đêm ${d}`,
        reason: `Quay lại ${primaryStay.name} nghỉ ngơi sau ngày ${d} khám phá Huế (không tính trùng phí phòng).`,
        isRepeatStay: true,
      });
    }
  }

  // Place additional chosen stays cleanly at the end of Day 1 (or spread across days) as optional alternatives
  backupStays.forEach((stayPlace, idx) => {
    const targetDay = totalNights >= 1 ? Math.min(totalDays, (idx % Math.max(1, totalNights)) + 1) : 1;
    timelineDraft.push({
      day: targetDay,
      place: stayPlace,
      slot: 'Nghỉ ngơi',
      timeLabel: 'Dự phòng',
      duration: 'Lựa chọn lưu trú thêm',
      reason: `Gợi ý nơi ở thay thế khu ${stayPlace.district} để bạn linh hoạt so sánh giá và vị trí.`,
      isBackupStay: true,
    });
  });

  // Sort cleanly by day number while preserving intra-day order
  const grouped = new Map<number, typeof timelineDraft>();
  for (const item of timelineDraft) {
    const bucket = grouped.get(item.day) ?? [];
    bucket.push(item);
    grouped.set(item.day, bucket);
  }
  const orderedDraft = Array.from(grouped.entries())
    .sort(([dayA], [dayB]) => dayA - dayB)
    .flatMap(([, list]) => list);

  return orderedDraft.map((item, idx) => ({
    order: idx + 1,
    day: item.day,
    timeLabel: item.timeLabel,
    slot: item.slot,
    place: item.place,
    reason: item.reason ?? buildReason(item.place, item.slot),
    duration: item.duration,
    estimatedCostVnd: estimatePlaceCostVnd(item.place),
    ...(item.isRepeatStay ? { isRepeatStay: true } : {}),
    ...(item.isBackupStay ? { isBackupStay: true } : {}),
  }));
}

/**
 * Group itinerary stops by day number (Day 1, Day 2, ...), keeping intra-day order.
 */
export function groupStopsByDay(
  stops: ItineraryStop[]
): Array<{ day: number; stops: ItineraryStop[]; dayActivityCostVnd: number }> {
  const map = new Map<number, ItineraryStop[]>();
  for (const stop of stops) {
    const d = Math.max(1, stop.day ?? 1);
    const list = map.get(d) ?? [];
    list.push(stop);
    map.set(d, list);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a - b)
    .map(([day, list]) => ({
      day,
      stops: list,
      dayActivityCostVnd: list
        .filter((s) => s.place.category !== 'stay')
        .reduce((sum, s) => sum + s.estimatedCostVnd, 0),
    }));
}

/**
 * Count distinct places in an itinerary (excluding repeated overnight stay cards).
 */
export function countUniqueItineraryPlaces(stops: ItineraryStop[]): number {
  return new Set(stops.map((s) => s.place.id)).size;
}

/**
 * Sum estimated VND costs across an itinerary grouped by category,
 * multiplying the primary accommodation's nightly rate by `nights`
 * without double-counting repeated overnight cards or backup stay suggestions.
 */
export function calculateItineraryCost(stops: ItineraryStop[], nights = 1): ItineraryCostBreakdown {
  let foodVnd = 0;
  let tourismVnd = 0;
  let primaryStayPerNightVnd = 0;
  let foundPrimaryStay = false;

  for (const stop of stops) {
    if (stop.place.category === 'food') {
      foodVnd += stop.estimatedCostVnd;
    } else if (stop.place.category === 'tourism') {
      tourismVnd += stop.estimatedCostVnd;
    } else if (!foundPrimaryStay && !stop.isBackupStay && !stop.isRepeatStay) {
      primaryStayPerNightVnd = stop.estimatedCostVnd;
      foundPrimaryStay = true;
    }
  }

  const effectiveNights = foundPrimaryStay ? Math.max(0, nights) : 0;
  const stayVnd = primaryStayPerNightVnd * effectiveNights;

  return {
    foodVnd,
    tourismVnd,
    stayVnd,
    stayPerNightVnd: primaryStayPerNightVnd,
    nights: effectiveNights,
    totalVnd: foodVnd + tourismVnd + stayVnd,
  };
}

/**
 * Filter places by category and Vietnamese accent-insensitive search query.
 */
export function filterPlaces(
  places: Place[],
  category: 'all' | Place['category'],
  searchQuery: string
): Place[] {
  const normQuery = normalizeVietnamese(searchQuery);
  return places.filter((place) => {
    const matchesCategory = category === 'all' || place.category === category;
    if (!matchesCategory) return false;
    if (!normQuery) return true;

    const target = normalizeVietnamese(
      `${place.name} ${place.address} ${place.district} ${place.categoryLabel} ${place.summary} ${place.keywords.join(' ')}`
    );
    return target.includes(normQuery);
  });
}

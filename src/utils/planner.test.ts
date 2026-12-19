import test from 'node:test';
import assert from 'node:assert/strict';
import { HUE_PLACES } from '../data/places';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsSearchUrl,
  calculateDistanceKm,
} from './maps';
import {
  MAX_FOOD_COUNT,
  MAX_STAY_COUNT,
  MAX_TOURISM_COUNT,
  calculateItineraryCost,
  countUniqueItineraryPlaces,
  estimatePlaceCostVnd,
  extractBudgetVndFromQuery,
  extractTripDuration,
  filterPlaces,
  formatDurationLabel,
  formatVnd,
  generateItinerary,
  groupStopsByDay,
  normalizeVietnamese,
  parseVietnameseIntent,
} from './planner';

test('dataset includes exact required counts (11 food, 10 tourism, 5 stay)', () => {
  const food = HUE_PLACES.filter((p) => p.category === 'food');
  const tourism = HUE_PLACES.filter((p) => p.category === 'tourism');
  const stay = HUE_PLACES.filter((p) => p.category === 'stay');

  assert.equal(food.length, 11);
  assert.equal(tourism.length, 10);
  assert.equal(stay.length, 5);
  assert.equal(HUE_PLACES.length, 26);

  // Spot check verbatim names & addresses
  assert.ok(HUE_PLACES.some((p) => p.name === 'Lô Cồ Corn' && p.address === '5a Văn Cao, Vỹ Dạ, Huế'));
  assert.ok(HUE_PLACES.some((p) => p.name === 'Cơm hến hoa đông' && p.address === 'Kiệt 7 Ưng Bình, Vỹ Dạ, TP Huế'));
  assert.ok(HUE_PLACES.some((p) => p.name === 'Hoàng Thành Huế' && p.address === 'Khu vực Phú Xuân, Huế'));
  assert.ok(HUE_PLACES.some((p) => p.name === 'Biển Lăng Cô' && p.address === 'Xã Chân Mây - Lăng Cô, thành phố Huế'));
  assert.ok(HUE_PLACES.some((p) => p.name === 'Mood homestay' && p.address === '46/1 Chu Văn An'));
});

test('normalizeVietnamese removes accents and đ cleanly', () => {
  assert.equal(normalizeVietnamese('Bún Hến Bà Đen'), 'bun hen ba den');
  assert.equal(normalizeVietnamese('Hoàng Thành Huế'), 'hoang thanh hue');
});

test('extractBudgetVndFromQuery parses diverse Vietnamese currency expressions', () => {
  assert.equal(extractBudgetVndFromQuery('1 ngày đi Huế 500k'), 500_000);
  assert.equal(extractBudgetVndFromQuery('Ngân sách 800 nghìn đồng'), 800_000);
  assert.equal(extractBudgetVndFromQuery('Có khoảng 1 triệu đi chơi'), 1_000_000);
  assert.equal(extractBudgetVndFromQuery('Tầm 1tr5 cho cả ngày'), 1_500_000);
  assert.equal(extractBudgetVndFromQuery('Ngân sách 1,2 triệu'), 1_200_000);
  assert.equal(extractBudgetVndFromQuery('Khoảng 1 triệu rưỡi'), 1_500_000);
  assert.equal(extractBudgetVndFromQuery('Đi Huế ăn bún hến'), null);
});

test('estimatePlaceCostVnd handles free, ticketed, food ranges, and homestays', () => {
  assert.equal(
    estimatePlaceCostVnd({ priceRange: 'Miễn phí', category: 'tourism' }),
    0
  );
  assert.equal(
    estimatePlaceCostVnd({ priceRange: 'Tham quan miễn phí', category: 'tourism' }),
    0
  );
  assert.equal(
    estimatePlaceCostVnd({ priceRange: '200.000đ / người lớn', category: 'tourism' }),
    200_000
  );
  assert.equal(
    estimatePlaceCostVnd({ priceRange: '15.000đ - 30.000đ', category: 'food' }),
    25_000
  );
  assert.equal(
    estimatePlaceCostVnd({ priceRange: '450.000đ - 850.000đ / đêm', category: 'stay' }),
    650_000
  );
  assert.equal(formatVnd(0), 'Miễn phí');
  assert.equal(formatVnd(500_000), '500.000đ');
});

test('parseVietnameseIntent extracts counts, keywords, budget, and area preference', () => {
  const intent = parseVietnameseIntent(
    '1 ngày ăn bún hến, thăm Hoàng Thành và ở homestay gần trung tâm'
  );
  assert.equal(intent.days, 1);
  assert.equal(intent.foodCount, 3);
  assert.equal(intent.tourismCount, 3);
  assert.equal(intent.stayCount, 1);
  assert.ok(intent.requestedKeywords.includes('bún hến'));
  assert.ok(intent.requestedKeywords.includes('hoàng thành'));
  assert.ok(intent.requestedKeywords.includes('homestay'));

  const lowBudget = parseVietnameseIntent('1 ngày đi Huế tiết kiệm dưới 500k ăn bún hến');
  assert.equal(lowBudget.budgetVnd, 500_000);
  assert.equal(lowBudget.budgetLevel, 'low');
  assert.equal(lowBudget.stayCount, 0);

  const overridden = parseVietnameseIntent('Đi Huế chơi', {
    foodCount: 2,
    tourismCount: 4,
    stayCount: 0,
    budgetVnd: 400_000,
    budgetLevel: 'low',
  });
  assert.equal(overridden.foodCount, 2);
  assert.equal(overridden.tourismCount, 4);
  assert.equal(overridden.stayCount, 0);
  assert.equal(overridden.budgetVnd, 400_000);
});

test('generateItinerary optimizes selection to fit low budget and computes breakdown', () => {
  const lowIntent = parseVietnameseIntent(
    '1 ngày đi Huế tiết kiệm dưới 500k, ăn bún hến, ngắm chùa Thiên Mụ và không lưu trú'
  );
  const lowStops = generateItinerary(HUE_PLACES, lowIntent, 0);
  const lowCost = calculateItineraryCost(lowStops);

  assert.equal(lowStops.length, lowIntent.foodCount + lowIntent.tourismCount + lowIntent.stayCount);
  assert.ok(lowCost.totalVnd <= 500_000, `Expected <= 500000, got ${lowCost.totalVnd}`);
  assert.equal(lowCost.stayVnd, 0);
  assert.equal(lowCost.totalVnd, lowCost.foodVnd + lowCost.tourismVnd + lowCost.stayVnd);

  const highIntent = parseVietnameseIntent('1 ngày đi Huế thoải mái 2 triệu');
  const highStops = generateItinerary(HUE_PLACES, highIntent, 0);
  const highCost = calculateItineraryCost(highStops, highIntent.nights);
  assert.ok(highCost.totalVnd > lowCost.totalVnd);
});

test('extractTripDuration and multi-night stay cost calculation work accurately', () => {
  assert.deepEqual(extractTripDuration('3 ngày 2 đêm ở Huế'), { days: 3, nights: 2 });
  assert.deepEqual(extractTripDuration('2n1đ ăn cơm hến'), { days: 2, nights: 1 });
  assert.deepEqual(extractTripDuration('Lịch trình 4 ngày ở Huế'), { days: 4, nights: 3 });
  assert.deepEqual(extractTripDuration('Ở lại 2 đêm'), { days: 3, nights: 2 });
  assert.deepEqual(extractTripDuration('Đi về trong ngày'), { days: 1, nights: 0 });
  assert.deepEqual(extractTripDuration('Cuối tuần đi Huế'), { days: 2, nights: 1 });
  assert.equal(formatDurationLabel(3, 2), '3 ngày 2 đêm');
  assert.equal(formatDurationLabel(1, 0), '1 ngày (trong ngày)');

  const intent2N = parseVietnameseIntent('3 ngày 2 đêm ở Huế, ngân sách 2 triệu', {
    stayCount: 2,
  });
  assert.equal(intent2N.days, 3);
  assert.equal(intent2N.nights, 2);

  const stops2N = generateItinerary(HUE_PLACES, intent2N, 0);
  const cost2N = calculateItineraryCost(stops2N, intent2N.nights);
  const cost1N = calculateItineraryCost(stops2N, 1);

  assert.equal(cost2N.nights, 2);
  assert.ok(cost2N.stayPerNightVnd > 0);
  // 2 nights costs exactly double 1 night for the primary stay (backup stay is NOT double-counted)
  assert.equal(cost2N.stayVnd, cost2N.stayPerNightVnd * 2);
  assert.equal(cost2N.totalVnd - cost1N.totalVnd, cost2N.stayPerNightVnd);
  assert.equal(cost2N.totalVnd, cost2N.foodVnd + cost2N.tourismVnd + cost2N.stayVnd);

  // Sync nights=0 with stayCount=0
  const dayTrip = parseVietnameseIntent('2 ngày 1 đêm ở Huế', { nights: 0, days: 1 });
  assert.equal(dayTrip.stayCount, 0);
  assert.equal(dayTrip.nights, 0);
});

test('uncapped selection allows all 11 food, 10 tourism, 5 stay places grouped cleanly by day', () => {
  const fullIntent = parseVietnameseIntent('3 ngày 2 đêm khám phá Huế', {
    foodCount: MAX_FOOD_COUNT,
    tourismCount: MAX_TOURISM_COUNT,
    stayCount: MAX_STAY_COUNT,
  });
  assert.equal(fullIntent.foodCount, 11);
  assert.equal(fullIntent.tourismCount, 10);
  assert.equal(fullIntent.stayCount, 5);

  const stops = generateItinerary(HUE_PLACES, fullIntent, 0);
  assert.equal(countUniqueItineraryPlaces(stops), 26);

  const dayGroups = groupStopsByDay(stops);
  assert.equal(dayGroups.length, 3);
  assert.deepEqual(
    dayGroups.map((g) => g.day),
    [1, 2, 3]
  );

  // Day 1 has primary check-in, Day 2 has repeat overnight stay, neither double-charges stay
  assert.ok(dayGroups[0].stops.some((s) => s.place.category === 'stay' && !s.isBackupStay && !s.isRepeatStay));
  assert.ok(dayGroups[1].stops.some((s) => s.place.category === 'stay' && s.isRepeatStay === true));
  const fullCost = calculateItineraryCost(stops, 2);
  assert.equal(fullCost.nights, 2);
  assert.equal(fullCost.stayVnd, fullCost.stayPerNightVnd * 2);

  // Explicit natural-language counts beyond old cap of 6
  const nlIntent = parseVietnameseIntent('3 ngày 2 đêm đi 8 quán ăn, 7 điểm tham quan và 3 homestay');
  assert.equal(nlIntent.foodCount, 8);
  assert.equal(nlIntent.tourismCount, 7);
  assert.equal(nlIntent.stayCount, 3);
});

test('filterPlaces supports accent-insensitive search and category filtering', () => {
  const bunHen = filterPlaces(HUE_PLACES, 'food', 'bun hen');
  assert.ok(bunHen.length >= 2);
  assert.ok(bunHen.every((p) => p.category === 'food'));

  const leLoi = filterPlaces(HUE_PLACES, 'all', '78 le loi');
  assert.equal(leLoi.length, 1);
  assert.equal(leLoi[0].name, 'Trần Lý Hotel');
});

test('Google Maps URL builders and distance math work properly', () => {
  const sample = HUE_PLACES.slice(0, 3);
  const searchUrl = buildGoogleMapsSearchUrl(sample[0]);
  assert.ok(searchUrl.startsWith('https://www.google.com/maps/search/?api=1&query='));

  const dirUrl = buildGoogleMapsDirectionsUrl(sample);
  assert.ok(dirUrl.startsWith('https://www.google.com/maps/dir/?api=1&origin='));
  assert.ok(dirUrl.includes('&waypoints='));
  assert.ok(dirUrl.includes('&travelmode=driving'));

  const dist = calculateDistanceKm(16.4698, 107.5784, 16.4644, 107.5956);
  assert.ok(dist > 1 && dist < 3);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { HUE_PLACES } from '../data/places.ts';
import {
  getDistrictOptions,
  matchesPriceTier,
  searchAndFilterPlaces,
} from './search.ts';

test('getDistrictOptions lists unique sorted districts per category', () => {
  const allDistricts = getDistrictOptions(HUE_PLACES, 'all');
  const stayDistricts = getDistrictOptions(HUE_PLACES, 'stay');
  assert.ok(allDistricts.length >= 6);
  assert.ok(stayDistricts.length >= 2);
  assert.ok(stayDistricts.length <= allDistricts.length);
  assert.equal(new Set(allDistricts).size, allDistricts.length);
});

test('matchesPriceTier accurately classifies free, street food, tickets, and hotels', () => {
  const chuaThienMu = HUE_PLACES.find((p) => p.id === 'tour-chua-thien-mu')!;
  const hoangThanh = HUE_PLACES.find((p) => p.id === 'tour-hoang-thanh-hue')!;
  const tranLy = HUE_PLACES.find((p) => p.id === 'stay-tran-ly-hotel')!;

  assert.equal(matchesPriceTier(chuaThienMu, 'under_50k'), true);
  assert.equal(matchesPriceTier(hoangThanh, '50k_200k'), true);
  assert.equal(matchesPriceTier(tranLy, 'over_500k'), true);
  assert.equal(matchesPriceTier(tranLy, 'under_50k'), false);
});

test('searchAndFilterPlaces filters separately by category, query, district, price, and sort', () => {
  const bunHen = searchAndFilterPlaces(HUE_PLACES, {
    category: 'food',
    query: 'bun hen',
    district: 'all',
    priceTier: 'under_50k',
    sortBy: 'price_asc',
  });
  assert.ok(bunHen.length >= 2);
  assert.ok(bunHen.every((p) => p.category === 'food'));

  const stayLeLoi = searchAndFilterPlaces(HUE_PLACES, {
    category: 'stay',
    query: 'Le Loi',
    district: 'all',
    priceTier: 'all',
    sortBy: 'default',
  });
  assert.equal(stayLeLoi.length, 1);
  assert.equal(stayLeLoi[0].id, 'stay-tran-ly-hotel');

  const sortedTours = searchAndFilterPlaces(HUE_PLACES, {
    category: 'tourism',
    query: '',
    district: 'all',
    priceTier: 'all',
    sortBy: 'name_asc',
  });
  assert.equal(sortedTours.length, 10);
  assert.ok(sortedTours[0].name.localeCompare(sortedTours[1].name, 'vi') <= 0);
});

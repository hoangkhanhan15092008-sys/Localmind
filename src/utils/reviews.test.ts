import assert from 'node:assert/strict';
import test from 'node:test';
import { HUE_PLACES } from '../data/places';
import {
  buildPlaceReviewRecord,
  buildSiteFeedbackRecord,
  getPlaceRatingSummary,
  getPlaceReviews,
  validatePlaceReview,
  validateSiteFeedback,
} from './reviews';

test('every single one of the 26 Huế places has curated seed reviews and valid ratings', () => {
  assert.equal(HUE_PLACES.length, 26);
  for (const place of HUE_PLACES) {
    const reviews = getPlaceReviews(place.id, []);
    const summary = getPlaceRatingSummary(place.id, []);
    assert.ok(reviews.length >= 2, `Missing seed reviews for ${place.name}`);
    assert.ok(
      summary.averageRating >= 4 && summary.averageRating <= 5,
      `Unexpected rating ${summary.averageRating} for ${place.name}`
    );
    assert.equal(summary.reviewCount, reviews.length);
  }
});

test('user-submitted review prepends first and recalculates average rating accurately', () => {
  const targetId = 'food-lo-co-corn'; // Seed reviews: 4 and 5 (avg 4.5, count 2)
  const before = getPlaceRatingSummary(targetId, []);
  assert.equal(before.averageRating, 4.5);
  assert.equal(before.reviewCount, 2);

  const userReview = buildPlaceReviewRecord(
    targetId,
    '',
    3,
    'Bắp ngon nhưng cuối tuần hơi đông một chút.',
    new Date('2026-12-18T10:00:00Z')
  );
  assert.equal(userReview.author, 'Du khách ẩn danh');
  assert.equal(userReview.isUserSubmitted, true);

  const combined = getPlaceReviews(targetId, [userReview]);
  assert.equal(combined[0].id, userReview.id);

  const after = getPlaceRatingSummary(targetId, [userReview]);
  assert.equal(after.reviewCount, 3);
  assert.equal(after.averageRating, 4.0);
});

test('place review validation rejects bad stars or too-short comments', () => {
  assert.ok(validatePlaceReview({ rating: 0, comment: 'Rất ngon và sạch sẽ' }));
  assert.ok(validatePlaceReview({ rating: 5, comment: 'Ngắn' }));
  assert.equal(validatePlaceReview({ rating: 5, comment: 'Rất ngon, nước dùng đậm đà chuẩn Huế.' }), null);
});

test('site feedback validation and record builder work properly', () => {
  assert.ok(validateSiteFeedback({ rating: 6, message: 'Cần bổ sung thêm quán chè Huế.' }));
  assert.ok(validateSiteFeedback({ rating: 4, message: 'Quá ngắn' }));
  assert.equal(
    validateSiteFeedback({ rating: 4, message: 'Mong web bổ sung thêm quán chè và ảnh thực tế.' }),
    null
  );

  const record = buildSiteFeedbackRecord(
    'Dữ liệu địa điểm',
    4,
    '   ',
    'Mong web bổ sung thêm quán chè và ảnh thực tế.',
    new Date('2026-12-18T10:00:00Z')
  );
  assert.equal(record.author, 'Người dùng LocalMind Huế');
  assert.equal(record.topic, 'Dữ liệu địa điểm');
  assert.equal(record.createdAt, '18/12/2026');
});

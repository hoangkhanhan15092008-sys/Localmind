import { SEED_PLACE_REVIEWS } from '../data/reviews';
import type { PlaceReview, SiteFeedback, SiteFeedbackTopic } from '../types';

export interface PlaceRatingSummary {
  averageRating: number;
  reviewCount: number;
}

export const FEEDBACK_TOPICS: SiteFeedbackTopic[] = [
  'Giao diện',
  'Dữ liệu địa điểm',
  'Lập lịch trình AI',
  'Bản đồ',
  'Khác',
];

export const RATING_LABELS: Record<number, string> = {
  1: 'Chưa hài lòng',
  2: 'Cần cải thiện nhiều',
  3: 'Tạm ổn',
  4: 'Hài lòng',
  5: 'Rất hài lòng',
};

export function getPlaceReviews(placeId: string, userReviews: PlaceReview[]): PlaceReview[] {
  const custom = userReviews.filter((item) => item.placeId === placeId);
  const seed = SEED_PLACE_REVIEWS[placeId] ?? [];
  return [...custom, ...seed];
}

export function getPlaceRatingSummary(
  placeId: string,
  userReviews: PlaceReview[]
): PlaceRatingSummary {
  const all = getPlaceReviews(placeId, userReviews);
  if (all.length === 0) {
    return { averageRating: 0, reviewCount: 0 };
  }
  const sum = all.reduce((acc, item) => acc + item.rating, 0);
  return {
    averageRating: Math.round((sum / all.length) * 10) / 10,
    reviewCount: all.length,
  };
}

export function formatRatingScore(score: number): string {
  return score.toFixed(1);
}

export function formatTodayVi(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function validatePlaceReview(input: {
  rating: number;
  comment: string;
}): string | null {
  if (!Number.isFinite(input.rating) || input.rating < 1 || input.rating > 5) {
    return 'Vui lòng chọn số sao từ 1 đến 5.';
  }
  if (input.comment.trim().length < 8) {
    return 'Vui lòng nhập nhận xét tối thiểu 8 ký tự để giúp người khác dễ lựa chọn.';
  }
  return null;
}

export function validateSiteFeedback(input: {
  rating: number;
  message: string;
}): string | null {
  if (!Number.isFinite(input.rating) || input.rating < 1 || input.rating > 5) {
    return 'Vui lòng chọn mức độ hài lòng của bạn (1–5 sao).';
  }
  if (input.message.trim().length < 10) {
    return 'Vui lòng chia sẻ góp ý tối thiểu 10 ký tự để chúng mình hiểu rõ hơn cần cải thiện điều gì.';
  }
  return null;
}

export function buildPlaceReviewRecord(
  placeId: string,
  author: string,
  rating: number,
  comment: string,
  now: Date = new Date(),
  media?: PlaceReview['media']
): PlaceReview {
  return {
    id: `user-rev-${now.getTime()}`,
    placeId,
    author: author.trim() || 'Du khách ẩn danh',
    rating,
    comment: comment.trim(),
    createdAt: formatTodayVi(now),
    isUserSubmitted: true,
    ...(media && media.length > 0 ? { media } : {}),
  };
}

export function buildSiteFeedbackRecord(
  topic: SiteFeedbackTopic,
  rating: number,
  author: string,
  message: string,
  now: Date = new Date()
): SiteFeedback {
  return {
    id: `fb-${now.getTime()}`,
    topic,
    rating,
    author: author.trim() || 'Người dùng LocalMind Huế',
    message: message.trim(),
    createdAt: formatTodayVi(now),
  };
}

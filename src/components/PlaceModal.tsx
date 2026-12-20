import { useEffect, useState } from 'react';
import { Clock, Compass, ExternalLink, Heart, MapPin, Plus, Star, Trash2, X } from 'lucide-react';
import { CATEGORY_META } from '../data/places';
import type { Place, PlaceReview } from '../types';
import { buildGoogleMapsSearchUrl } from '../utils/maps';
import {
  formatRatingScore,
  getPlaceRatingSummary,
  getPlaceReviews,
  RATING_LABELS,
  validatePlaceReview,
} from '../utils/reviews';

interface PlaceModalProps {
  place: Place | null;
  isFavorite: boolean;
  userReviews: PlaceReview[];
  onAddReview: (placeId: string, author: string, rating: number, comment: string) => void;
  onDeleteReview: (reviewId: string) => void;
  onClose: () => void;
  onToggleFavorite: (placeId: string) => void;
  onShowOnMap: (place: Place) => void;
  onPlanWithPlace: (place: Place) => void;
}

export function PlaceModal({
  place,
  isFavorite,
  userReviews,
  onAddReview,
  onDeleteReview,
  onClose,
  onToggleFavorite,
  onShowOnMap,
  onPlanWithPlace,
}: PlaceModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [activeImage, setActiveImage] = useState<string>('');
  const [rating, setRating] = useState(5);
  const [author, setAuthor] = useState('');
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    setImgFailed(false);
    setActiveImage(place?.image ?? '');
    setRating(5);
    setAuthor('');
    setComment('');
    setFormError(null);
    setFormSuccess(null);
  }, [place?.id, place?.image]);

  useEffect(() => {
    if (!place) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [place, onClose]);

  if (!place) return null;

  const meta = CATEGORY_META[place.category];
  const googleMapsUrl = buildGoogleMapsSearchUrl(place);
  const allReviews = getPlaceReviews(place.id, userReviews);
  const ratingSummary = getPlaceRatingSummary(place.id, userReviews);
  const gallery = place.galleryImages && place.galleryImages.length > 1 ? place.galleryImages : [];
  const displayedImage = activeImage || place.image;

  const handleSubmitReview = (event: React.FormEvent) => {
    event.preventDefault();
    const error = validatePlaceReview({ rating, comment });
    if (error) {
      setFormError(error);
      setFormSuccess(null);
      return;
    }
    onAddReview(place.id, author, rating, comment);
    setAuthor('');
    setComment('');
    setRating(5);
    setFormError(null);
    setFormSuccess('Cảm ơn bạn! Đánh giá đã được lưu và cập nhật ngay.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2A23]/55 p-4 backdrop-blur-[2px]"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-modal-title"
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#DCD3C2] bg-[#FDFBF7] shadow-2xl"
      >
        {/* Top image header */}
        <div className="relative aspect-[16/9] max-h-60 w-full shrink-0 overflow-hidden bg-[#EDE7DA]">
          {!imgFailed ? (
            <img
              src={displayedImage}
              alt={place.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#EDE7DA] to-[#DCD3C2]">
              <MapPin className="h-10 w-10 text-[#283B32]/60" />
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1C2A23]/78 via-[#1C2A23]/20 to-transparent" />

          {gallery.length > 1 && (
            <div
              role="group"
              aria-label="Chọn ảnh địa điểm"
              className="absolute bottom-3 right-4 z-10 flex items-center gap-1.5"
            >
              {gallery.map((src, idx) => {
                const isSelected = displayedImage === src;
                return (
                  <button
                    key={src}
                    type="button"
                    aria-label={`Xem ảnh ${idx + 1} của ${place.name}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setImgFailed(false);
                      setActiveImage(src);
                    }}
                    className={`h-10 w-14 cursor-pointer overflow-hidden rounded-md border-2 transition-opacity ${
                      isSelected
                        ? 'border-[#FDFBF7] opacity-100 shadow-sm'
                        : 'border-[#FDFBF7]/50 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={src}
                      alt={`${place.name} - ảnh ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại chi tiết"
            className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#FDFBF7]/92 text-[#1C2A23] shadow-sm transition-colors hover:bg-[#FDFBF7]"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute inset-x-5 bottom-4 text-[#FDFBF7]">
            <div className="flex flex-wrap items-center gap-x-2 text-xs font-medium text-[#EDE7DA]">
              <span>{meta.label} · {place.district}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#F7D794] tabular-nums">
                <Star className="h-3.5 w-3.5 fill-[#F7D794] text-[#F7D794]" aria-hidden="true" />
                {formatRatingScore(ratingSummary.averageRating)} ({ratingSummary.reviewCount} đánh giá)
              </span>
            </div>
            <h2
              id="place-modal-title"
              className="font-display mt-0.5 text-2xl font-semibold leading-tight"
            >
              {place.name}
            </h2>
          </div>
        </div>

        {/* Scrollable details + reviews */}
        <div className="overflow-y-auto p-6">
          <div className="flex items-start gap-2.5 text-sm font-medium text-[#1C2A23]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B55331]" aria-hidden="true" />
            <span>{place.address}</span>
          </div>

          <p className="mt-3.5 text-sm leading-relaxed text-[#3E3932]">
            {place.summary}
          </p>

          {/* Hairline definition list */}
          <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 border-y border-[#E6DFD2] py-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="flex items-center gap-1.5 text-xs text-[#625A4E]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Khung giờ gợi ý
              </dt>
              <dd className="mt-1 font-medium text-[#1C2A23]">{place.bestTime}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#625A4E]">Giờ mở cửa tham khảo</dt>
              <dd className="mt-1 font-medium text-[#1C2A23] tabular-nums">{place.openHours}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#625A4E]">Mức giá tham khảo</dt>
              <dd className="mt-1 font-medium text-[#1C2A23] tabular-nums">{place.priceRange}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#625A4E]">Tọa độ bản đồ</dt>
              <dd className="mt-1 font-mono text-xs text-[#252320] tabular-nums">
                {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <h3 className="text-xs font-semibold text-[#625A4E]">Điểm nổi bật</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-[#252320]">
              {place.highlights.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#B55331]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#283B32] px-3.5 py-2 text-xs font-semibold text-[#FDFBF7] transition-colors hover:bg-[#1C2A23] whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mở Google Maps</span>
            </a>

            <button
              type="button"
              onClick={() => onToggleFavorite(place.id)}
              aria-pressed={isFavorite}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                isFavorite
                  ? 'border-[#B55331] bg-[#F4E6DF] text-[#933F22]'
                  : 'border-[#DCD3C2] bg-[#FDFBF7] text-[#1C2A23] hover:bg-[#EDE7DA]'
              }`}
            >
              <Heart className="h-3.5 w-3.5" fill={isFavorite ? 'currentColor' : 'none'} />
              <span>{isFavorite ? 'Đã lưu yêu thích' : 'Lưu yêu thích'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onShowOnMap(place);
                onClose();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DCD3C2] bg-[#FDFBF7] px-3.5 py-2 text-xs font-semibold text-[#1C2A23] transition-colors hover:bg-[#EDE7DA] whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Xem trên bản đồ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onPlanWithPlace(place);
                onClose();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#B55331]/40 bg-[#FBF4F0] px-3.5 py-2 text-xs font-semibold text-[#933F22] transition-colors hover:bg-[#F4E6DF] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thêm vào lịch trình</span>
            </button>
          </div>

          {/* Individual Place Reviews */}
          <div className="mt-7 border-t border-[#E6DFD2] pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#1C2A23]">
                Đánh giá địa điểm
              </h3>
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1C2A23] tabular-nums">
                <Star className="h-4 w-4 fill-[#B57A1A] text-[#B57A1A]" aria-hidden="true" />
                <span>{formatRatingScore(ratingSummary.averageRating)} / 5</span>
                <span className="text-xs font-normal text-[#625A4E]">
                  ({ratingSummary.reviewCount} lượt đánh giá)
                </span>
              </p>
            </div>

            {/* Review list */}
            <ul className="mt-4 space-y-3">
              {allReviews.map((review) => (
                <li
                  key={review.id}
                  className="rounded-lg border border-[#E6DFD2] bg-[#F7F3EB] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 text-xs text-[#625A4E]">
                        <span className="font-semibold text-[#1C2A23]">{review.author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 text-[#8C6324] tabular-nums">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={`h-3 w-3 ${
                                idx < review.rating
                                  ? 'fill-[#B57A1A] text-[#B57A1A]'
                                  : 'text-[#DCD3C2]'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{review.createdAt}</span>
                        {review.isUserSubmitted && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#283B32]">Đánh giá của bạn</span>
                          </>
                        )}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#3E3932]">
                        {review.comment}
                      </p>
                    </div>
                    {review.isUserSubmitted && (
                      <button
                        type="button"
                        onClick={() => onDeleteReview(review.id)}
                        aria-label="Xóa đánh giá của bạn"
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#625A4E] transition-colors hover:bg-[#EDE7DA] hover:text-[#B55331]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {/* Submit new review form */}
            <form
              onSubmit={handleSubmitReview}
              className="mt-5 rounded-lg border border-[#DCD3C2] bg-[#FDFBF7] p-4"
            >
              <p className="text-sm font-semibold text-[#1C2A23]">Gửi đánh giá của bạn</p>

              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <div role="group" aria-label="Chọn số sao đánh giá" className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const active = starValue <= rating;
                    return (
                      <button
                        key={starValue}
                        type="button"
                        onClick={() => setRating(starValue)}
                        aria-label={`Đánh giá ${starValue} sao`}
                        aria-pressed={starValue === rating}
                        className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            active ? 'fill-[#B57A1A] text-[#B57A1A]' : 'text-[#DCD3C2]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-medium text-[#625A4E]">
                  {RATING_LABELS[rating]}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3">
                <div>
                  <label htmlFor="review-author-input" className="sr-only">
                    Tên của bạn (không bắt buộc)
                  </label>
                  <input
                    id="review-author-input"
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Tên hiển thị (không bắt buộc)"
                    className="w-full rounded-md border border-[#DCD3C2] bg-[#F7F3EB] px-3 py-2 text-sm text-[#1C2A23] placeholder:text-[#7B7264] focus:border-[#B55331] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="review-comment-input" className="sr-only">
                    Nhận xét trải nghiệm của bạn
                  </label>
                  <textarea
                    id="review-comment-input"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={`Chia sẻ cảm nhận về ${place.name} để người đi sau dễ lựa chọn...`}
                    className="w-full rounded-md border border-[#DCD3C2] bg-[#F7F3EB] px-3 py-2 text-sm text-[#1C2A23] placeholder:text-[#7B7264] focus:border-[#B55331] focus:outline-none"
                  />
                </div>
              </div>

              {formError && (
                <p role="alert" className="mt-2 text-xs font-medium text-[#933F22]">
                  {formError}
                </p>
              )}
              {formSuccess && (
                <p role="status" className="mt-2 text-xs font-medium text-[#1F4A33]">
                  {formSuccess}
                </p>
              )}

              <button
                type="submit"
                className="mt-3 cursor-pointer rounded-md bg-[#B55331] px-4 py-2 text-xs font-semibold text-[#FDFBF7] transition-colors hover:bg-[#933F22]"
              >
                Gửi đánh giá
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

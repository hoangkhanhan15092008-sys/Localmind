import { useState } from 'react';
import { ExternalLink, Heart, MapPin, Star } from 'lucide-react';
import { CATEGORY_META } from '../data/places';
import type { Place } from '../types';
import { buildGoogleMapsSearchUrl } from '../utils/maps';
import { formatRatingScore, type PlaceRatingSummary } from '../utils/reviews';

interface PlaceCardProps {
  place: Place;
  isFavorite: boolean;
  ratingSummary: PlaceRatingSummary;
  onToggleFavorite: (placeId: string) => void;
  onSelectPlace: (place: Place) => void;
  onViewOnMap?: (place: Place) => void;
}

export function PlaceCard({
  place,
  isFavorite,
  ratingSummary,
  onToggleFavorite,
  onSelectPlace,
  onViewOnMap,
}: PlaceCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = CATEGORY_META[place.category];
  const googleMapsUrl = buildGoogleMapsSearchUrl(place);

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-[#DCD3C2] bg-[#FDFBF7] transition-shadow duration-200 hover:shadow-[0_10px_28px_rgba(28,42,35,0.08)]">
      {/* Image frame with resilient gradient fallback */}
      <button
        type="button"
        onClick={() => onSelectPlace(place)}
        aria-label={`Xem chi tiết ${place.name}`}
        className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[#EDE7DA] text-left"
      >
        {!imgFailed ? (
          <img
            src={place.image}
            alt={place.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#EDE7DA] to-[#DCD3C2] px-4 text-center">
            <MapPin className="h-7 w-7 text-[#283B32]/60" />
            <span className="font-display mt-2 text-sm font-medium text-[#1C2A23]">
              {place.name}
            </span>
          </div>
        )}
      </button>

      {/* Content body with zero-pill unboxed metadata */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium" style={{ color: meta.textColor }}>
              {meta.label}
              <span aria-hidden="true" className="mx-1.5 text-[#A79E8E]">·</span>
              <span className="text-[#625A4E]">{place.district}</span>
            </p>
            <h3 className="font-display mt-1 text-lg font-semibold leading-snug text-[#1C2A23]">
              <button
                type="button"
                onClick={() => onSelectPlace(place)}
                className="cursor-pointer text-left transition-colors hover:text-[#B55331]"
              >
                {place.name}
              </button>
            </h3>
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(place.id)}
            aria-label={isFavorite ? `Bỏ lưu ${place.name}` : `Lưu yêu thích ${place.name}`}
            aria-pressed={isFavorite}
            className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors ${
              isFavorite
                ? 'border-[#B55331]/40 bg-[#F4E6DF] text-[#B55331]'
                : 'border-[#DCD3C2] bg-[#FDFBF7] text-[#625A4E] hover:border-[#B55331]/50 hover:text-[#B55331]'
            }`}
          >
            <Heart className="h-4 w-4" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        </div>

        <p className="mt-2 flex items-start gap-1.5 text-sm text-[#625A4E]">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C6324]" aria-hidden="true" />
          <span>{place.address}</span>
        </p>

        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#443F38]">
          {place.summary}
        </p>

        <div className="mt-3 space-y-1 text-xs text-[#625A4E] tabular-nums">
          <p className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-semibold text-[#1C2A23]">
              <Star className="h-3.5 w-3.5 fill-[#B57A1A] text-[#B57A1A]" aria-hidden="true" />
              {formatRatingScore(ratingSummary.averageRating)}
            </span>
            <span>({ratingSummary.reviewCount} đánh giá)</span>
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{place.bestTime}</span>
            <span aria-hidden="true">·</span>
            <span>{place.priceRange}</span>
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#EDE7DA] pt-4 mt-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectPlace(place)}
              className="cursor-pointer text-xs font-semibold text-[#1C2A23] underline decoration-[#DCD3C2] underline-offset-4 transition-colors hover:text-[#B55331] hover:decoration-[#B55331] whitespace-nowrap"
            >
              Xem chi tiết
            </button>
            {onViewOnMap && (
              <button
                type="button"
                onClick={() => onViewOnMap(place)}
                className="cursor-pointer text-xs font-medium text-[#625A4E] transition-colors hover:text-[#1C2A23] whitespace-nowrap"
              >
                Vị trí
              </button>
            )}
          </div>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#283B32] transition-colors hover:text-[#B55331] whitespace-nowrap"
          >
            <span>Mở Google Maps</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}

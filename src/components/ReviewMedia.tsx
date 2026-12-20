import { useEffect, useState } from 'react';
import { Film, X } from 'lucide-react';
import type { ReviewMediaItem } from '../types';
import { formatFileSize, getReviewMediaBlob } from '../utils/mediaStorage';

interface ReviewMediaGalleryProps {
  media: ReviewMediaItem[];
  onOpenImage: (url: string, alt: string) => void;
}

export function ReviewMediaGallery({ media, onOpenImage }: ReviewMediaGalleryProps) {
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    async function hydrate() {
      const next: Record<string, string> = {};
      await Promise.all(
        media.map(async (item) => {
          const blob = await getReviewMediaBlob(item.id);
          if (!blob || cancelled) return;
          const objectUrl = URL.createObjectURL(blob);
          createdUrls.push(objectUrl);
          next[item.id] = objectUrl;
        })
      );
      if (!cancelled) {
        setUrls(next);
      }
    }

    void hydrate();

    return () => {
      cancelled = true;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [media]);

  if (media.length === 0) return null;

  return (
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      {media.map((item) => {
        const src = urls[item.id];
        if (!src) {
          return (
            <div
              key={item.id}
              className="flex aspect-[4/3] items-center justify-center rounded-md border border-[#E6DFD2] bg-[#EFE9DD] text-[11px] text-[#7B7264]"
            >
              Đang tải...
            </div>
          );
        }

        if (item.type === 'video') {
          return (
            <div
              key={item.id}
              className="relative col-span-2 overflow-hidden rounded-md border border-[#DCD3C2] bg-[#1C2A23] sm:col-span-2"
            >
              <video
                src={src}
                controls
                playsInline
                preload="metadata"
                className="max-h-56 w-full object-contain"
              />
              <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-[#1C2A23]/75 px-1.5 py-0.5 text-[10px] font-medium text-[#FDFBF7] tabular-nums">
                <Film className="h-3 w-3" aria-hidden="true" />
                {formatFileSize(item.size)}
              </span>
            </div>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpenImage(src, item.name)}
            aria-label={`Xem phóng to ảnh ${item.name}`}
            className="group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-md border border-[#DCD3C2] bg-[#EFE9DD] focus:outline-none focus:ring-2 focus:ring-[#B55331]"
          >
            <img
              src={src}
              alt={item.name}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
          </button>
        );
      })}
    </div>
  );
}

interface ReviewLightboxProps {
  src: string;
  alt: string;
  onClose: () => void;
}

export function ReviewLightbox({ src, alt, onClose }: ReviewLightboxProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh đánh giá phóng to"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1C2A23]/90 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng ảnh phóng to"
        className="absolute right-4 top-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#FDFBF7] text-[#1C2A23] shadow-lg hover:bg-[#EDE7DA]"
      >
        <X className="h-5 w-5" />
      </button>
      <img
        src={src}
        alt={alt}
        className="max-h-[86vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
      />
    </div>
  );
}

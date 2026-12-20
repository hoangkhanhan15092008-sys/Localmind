export const MAX_REVIEW_MEDIA = 4;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB before compression
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024; // 30 MB per video

export const ACCEPTED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export const ACCEPTED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

const DB_NAME = 'localmind_hue_media_v1';
const STORE_NAME = 'review_media';
const DB_VERSION = 1;

// In-memory fallback when IndexedDB is unavailable (e.g., restricted private mode)
const memoryBlobCache = new Map<string, Blob>();

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function classifyReviewMediaType(mimeType: string): 'image' | 'video' | null {
  const lower = mimeType.toLowerCase();
  if (ACCEPTED_IMAGE_TYPES.has(lower) || lower.startsWith('image/')) return 'image';
  if (ACCEPTED_VIDEO_TYPES.has(lower) || lower.startsWith('video/')) return 'video';
  return null;
}

export function validateReviewMediaFile(file: {
  name: string;
  type: string;
  size: number;
}): { ok: true; kind: 'image' | 'video' } | { ok: false; error: string } {
  const kind = classifyReviewMediaType(file.type);
  if (!kind) {
    return {
      ok: false,
      error: `Tệp "${file.name}" không được hỗ trợ. Vui lòng chọn ảnh (JPG, PNG, WebP) hoặc video (MP4, WebM, MOV).`,
    };
  }
  if (kind === 'image' && file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: `Ảnh "${file.name}" vượt quá ${formatFileSize(MAX_IMAGE_BYTES)}.`,
    };
  }
  if (kind === 'video' && file.size > MAX_VIDEO_BYTES) {
    return {
      ok: false,
      error: `Video "${file.name}" vượt quá ${formatFileSize(MAX_VIDEO_BYTES)}. Hãy chọn video ngắn hơn.`,
    };
  }
  return { ok: true, kind };
}

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Không thể mở bộ nhớ tệp media.'));
  });
}

/**
 * Downscales large uploaded images smoothly on canvas (max 1200px wide, JPEG 0.82)
 * while leaving GIFs and small WebP/PNG assets intact.
 */
export async function prepareReviewImageBlob(file: File): Promise<Blob> {
  if (
    typeof document === 'undefined' ||
    file.type === 'image/gif' ||
    file.size < 350 * 1024
  ) {
    return file;
  }

  return new Promise<Blob>((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1200;
      let { naturalWidth: width, naturalHeight: height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          resolve(blob && blob.size < file.size ? blob : file);
        },
        'image/jpeg',
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export async function saveReviewMediaBlob(id: string, blob: Blob): Promise<void> {
  memoryBlobCache.set(id, blob);
  if (!hasIndexedDb()) return;
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Keep memory cache fallback silently if storage quota is blocked
  }
}

export async function getReviewMediaBlob(id: string): Promise<Blob | null> {
  const cached = memoryBlobCache.get(id);
  if (cached) return cached;
  if (!hasIndexedDb()) return null;
  try {
    const db = await openMediaDb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        db.close();
        resolve(req.result instanceof Blob ? req.result : null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
    if (blob) {
      memoryBlobCache.set(id, blob);
    }
    return blob;
  } catch {
    return null;
  }
}

export async function deleteReviewMediaBlobs(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  ids.forEach((id) => memoryBlobCache.delete(id));
  if (!hasIndexedDb()) return;
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      ids.forEach((id) => store.delete(id));
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore deletion errors cleanly
  }
}

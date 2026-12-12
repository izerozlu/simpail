// Rules for image bytes that come from a message (inline images) or from the
// web (remote images). Both are untrusted. Only raster types that a browser
// shows without scripts are allowed (no SVG). Each image has a size limit, so
// one message cannot send a very large payload to the renderer.

export const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'] as const;

export type ImageMimeType = (typeof IMAGE_MIME_TYPES)[number];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// Returns the allowed type for a MIME type or a Content-Type header value
// (parameters such as `; charset=` are ignored), or null. `image/jpg` is a
// common wrong name for `image/jpeg`.
export const toImageMimeType = (mimeType: string): ImageMimeType | null => {
  const normalized = (mimeType.split(';')[0] ?? '').trim().toLowerCase();
  const canonical = normalized === 'image/jpg' ? 'image/jpeg' : normalized;
  return IMAGE_MIME_TYPES.find((allowed) => allowed === canonical) ?? null;
};

export const isAllowedImageSize = (byteLength: number): boolean =>
  byteLength > 0 && byteLength <= MAX_IMAGE_BYTES;

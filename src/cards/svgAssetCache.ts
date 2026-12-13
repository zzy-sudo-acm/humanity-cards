const svgUrlCache = new Map<string, string>();

export function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/**
 * Caches static self-contained SVG artwork as an immutable Blob URL in the browser
 * (or deterministic UTF-8 data URI during Node SSR / markup verification).
 * Guarantees strict SVG ID isolation across instances and lets the browser share
 * a single rasterized GPU texture across thumbnails, modals, and avatars.
 */
export function getCachedSvgImageUrl(cacheKey: string, buildSvg: () => string): string {
  const cached = svgUrlCache.get(cacheKey);
  if (cached) return cached;
  const svg = buildSvg();
  const url =
    typeof window !== 'undefined' &&
    typeof Blob !== 'undefined' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
      : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  svgUrlCache.set(cacheKey, url);
  return url;
}

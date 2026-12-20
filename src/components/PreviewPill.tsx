/**
 * Shown on every page while Next draft mode is on (opened from a CMS preview
 * link), so editors know they are looking at unpublished content.
 * A plain <a> (not next/link) so leaving drops the draft cookie with a full
 * navigation instead of a client-side prefetch.
 */
export default function PreviewPill() {
  return (
    <div className="cms-preview-pill" role="status">
      <span className="cms-preview-pill-dot" aria-hidden="true" />
      <span>Preview mode</span>
      <span aria-hidden="true">·</span>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/api/draft/disable">Exit</a>
    </div>
  );
}

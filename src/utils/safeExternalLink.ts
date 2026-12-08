/**
 * Safely opens an external HTTPS/HTTP/mailto/tel link via a temporary anchor element
 * with noopener/noreferrer instead of window.open (blocked or flagged inside iframes).
 */
export function openExternalUrlSafe(rawUrl: string): void {
  if (typeof document === 'undefined' || !rawUrl) return;
  const trimmed = rawUrl.trim();
  if (!/^(https?:\/\/|mailto:|tel:|upi:\/\/)/i.test(trimmed)) return;
  const anchor = document.createElement('a');
  anchor.href = trimmed;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

/** Start time asked for in the page address (?t=seconds); null when absent or past the end. */
export function startFromAddress(duration?: number | null): number | null {
  const t = Number(new URLSearchParams(window.location.search).get("t"));
  return Number.isFinite(t) && t > 0 && (!duration || t < duration) ? Math.floor(t) : null;
}

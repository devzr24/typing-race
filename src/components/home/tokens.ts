/** Durée d'un jeton CSS (`--duration-*`) en millisecondes : le JavaScript n'a pas de durée à lui. */
export function tokenMs(name: `--duration-${string}`): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
}

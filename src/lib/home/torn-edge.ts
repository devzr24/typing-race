/** Bord inférieur déchiré d'un décret : forme fixe (pas animée), déterministe pour un même numéro. */
export function tornEdge(seed: number): string {
  const points = ["0 0", "100% 0"];
  let x = 100;
  let state = 7 + seed;
  while (x > 0) {
    state = (state * 9301 + 49297) % 233280;
    points.push(`${x.toFixed(1)}% ${(100 - (state / 233280) * 3.2).toFixed(2)}%`);
    x -= 4 + (state % 5);
  }
  points.push("0 98%");
  return `polygon(${points.join(",")})`;
}

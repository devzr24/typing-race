// Dessine les marqueurs dans un canvas unique à chaque état reçu, avec effacements locaux (mesures : ADR 0020).
import type { RaceSnapshot } from "@/lib/race/engine";

type Racer = RaceSnapshot["racers"][number];
const MAX_CANVAS_PIXELS = 8_000_000;
const HEAD_RADIUS = 16;
const CLEAR_RADIUS = HEAD_RADIUS + 5;
const images = new Map<string, HTMLImageElement>();
const decodedImages = new WeakSet<HTMLImageElement>();
const imageLoads = new WeakMap<HTMLImageElement, Promise<void>>();

function preloadImage(url: string) {
  let image = images.get(url);
  if (!image) {
    image = new Image(HEAD_RADIUS * 2, HEAD_RADIUS * 2);
    image.decoding = "async";
    image.src = url;
    images.set(url, image);
    const loaded = image;
    imageLoads.set(image, image.decode().then(() => { decodedImages.add(loaded); }, () => {}));
  }
  return image;
}
type TrackStore = {
  getSnapshot: () => RaceSnapshot | null;
  subscribe: (subscriber: () => void) => () => void;
};
type Point = {
  bar: HTMLElement;
  left: number; width: number; y: number;
  progress: number;
  drawnX: number | null;
  dirty: boolean;
  image?: HTMLImageElement;
  color: string;
  background: string;
  initial: string;
  self: boolean;
};

export function mountTrackCanvas(container: HTMLElement, canvas: HTMLCanvasElement, store: TrackStore, results?: Racer[]) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const points = new Map<string, Point>();
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  let color = getComputedStyle(canvas).color;
  let font = getComputedStyle(canvas).font;
  let frame: number | null = null;
  let active = true;

  for (const bar of container.querySelectorAll<HTMLElement>("[data-racer-id]")) {
    points.set(bar.dataset.racerId!, {
      bar, left: 0, width: 0, y: 0, progress: 0, drawnX: null, dirty: true,
      image: bar.dataset.racerImage ? preloadImage(bar.dataset.racerImage) : undefined,
      color: "", background: "", initial: bar.dataset.initial ?? "", self: bar.dataset.self === "true",
    });
  }

  const schedule = () => {
    if (frame === null) frame = requestAnimationFrame(draw);
  };
  const draw = () => {
    frame = null;
    context.font = font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (const point of points.values()) {
      const x = point.left + point.width * point.progress;
      if (point.drawnX === x && !point.dirty) continue;
      // Inclut le double contour et ses pixels anticrénelés, sans effacer la piste entière.
      if (point.drawnX !== null) context.clearRect(point.drawnX - CLEAR_RADIUS, point.y - CLEAR_RADIUS, CLEAR_RADIUS * 2, CLEAR_RADIUS * 2);
      context.beginPath();
      context.arc(x, point.y, HEAD_RADIUS, 0, Math.PI * 2);
      context.fillStyle = point.background;
      context.fill();
      if (point.image && decodedImages.has(point.image)) {
        context.save();
        context.clip();
        const side = Math.min(point.image.naturalWidth, point.image.naturalHeight);
        context.drawImage(point.image, (point.image.naturalWidth - side) / 2, (point.image.naturalHeight - side) / 2, side, side,
          x - HEAD_RADIUS, point.y - HEAD_RADIUS, HEAD_RADIUS * 2, HEAD_RADIUS * 2);
        context.restore();
      } else {
        context.fillStyle = color;
        context.fillText(point.initial, x, point.y);
      }
      context.strokeStyle = point.color;
      context.lineWidth = point.self ? 3 : 2;
      context.stroke();
      if (point.self) {
        context.beginPath();
        context.arc(x, point.y, HEAD_RADIUS + 4, 0, Math.PI * 2);
        context.lineWidth = 1;
        context.stroke();
      }
      point.drawnX = x;
      point.dirty = false;
    }
  };
  const update = () => {
    for (const racer of results ?? store.getSnapshot()?.racers ?? []) {
      const point = points.get(racer.id);
      if (!point) continue;
      const progress = Math.max(0, Math.min(1, racer.progress));
      if (point.drawnX === null || point.progress !== progress) {
        point.progress = progress;
        schedule();
      }
    }
  };
  const invalidate = () => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const point of points.values()) point.drawnX = null;
    schedule();
  };
  const measure = () => {
    const bounds = container.getBoundingClientRect();
    const cssWidth = Math.max(1, bounds.width);
    const cssHeight = Math.max(1, bounds.height);
    const ratio = Math.min(window.devicePixelRatio || 1, Math.sqrt(MAX_CANVAS_PIXELS / (cssWidth * cssHeight)));
    const width = Math.max(1, Math.floor(cssWidth * ratio));
    const height = Math.max(1, Math.floor(cssHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (const point of points.values()) {
      const bar = point.bar.getBoundingClientRect();
      const style = getComputedStyle(point.bar);
      const left = parseFloat(style.paddingLeft);
      point.left = bar.left - bounds.left + left;
      point.width = Math.max(0, bar.width - left - parseFloat(style.paddingRight));
      point.y = bar.top - bounds.top + bar.height / 2;
      point.color = style.color;
      point.background = style.backgroundColor;
    }
    invalidate();
  };
  const themeChanged = () => {
    // La propriété calculée résout light-dark(), contrairement au jeton --color-cyan.
    color = getComputedStyle(canvas).color;
    font = getComputedStyle(canvas).font;
    for (const point of points.values()) {
      const style = getComputedStyle(point.bar);
      point.color = style.color;
      point.background = style.backgroundColor;
    }
    invalidate();
  };
  for (const point of points.values()) {
    if (!point.image) continue;
    imageLoads.get(point.image)?.then(() => {
      if (!active || !point.image || !decodedImages.has(point.image)) return;
      point.dirty = true;
      schedule();
    });
  }
  // L'initiale suit la police du site même si son chargement finit après le premier dessin.
  document.fonts.ready.then(() => {
    if (!active) return;
    font = getComputedStyle(canvas).font;
    for (const point of points.values()) if (!point.image || !decodedImages.has(point.image)) point.dirty = true;
    schedule();
  });
  let resolution = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
  const resolutionChanged = () => {
    resolution.removeEventListener("change", resolutionChanged);
    resolution = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    resolution.addEventListener("change", resolutionChanged);
    measure();
  };
  resolution.addEventListener("change", resolutionChanged);
  const resize = new ResizeObserver(measure);
  resize.observe(container);
  for (const point of points.values()) {
    resize.observe(point.bar);
    if (point.bar.parentElement) resize.observe(point.bar.parentElement);
  }
  const theme = new MutationObserver(themeChanged);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  scheme.addEventListener("change", themeChanged);
  window.addEventListener("resize", measure);
  const unsubscribe = store.subscribe(update);
  // Le premier dessin part de l'état reçu, sans glissement depuis zéro au montage.
  for (const racer of results ?? store.getSnapshot()?.racers ?? []) {
    const point = points.get(racer.id);
    if (point) point.progress = Math.max(0, Math.min(1, racer.progress));
  }
  measure();
  return () => {
    active = false;
    unsubscribe();
    resize.disconnect();
    theme.disconnect();
    scheme.removeEventListener("change", themeChanged);
    resolution.removeEventListener("change", resolutionChanged);
    window.removeEventListener("resize", measure);
    if (frame !== null) cancelAnimationFrame(frame);
  };
}

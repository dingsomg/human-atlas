import * as T from 'three';
import type {View} from './anatomy';

export interface ViewPlan {
  view: View;
  /** Pieces hidden because the target is covered from every side. */
  hide: number[];
  /** Share of the target that can be seen once those pieces are hidden. */
  seen: number;
}

/** Straight-on views win when several sides show the target about equally well. */
const VIEWS: [View, number][] = [['front', 1.2], ['three-quarter', 1.12], ['side', 1], ['right', 1], ['back', 1], ['top', 0.85], ['bottom', 0.75]];
const POINTS = 14;
const MAX_HIDE = 8;

/**
 * Finds a side of the body from which the target can be clicked. Rays run from the camera to points
 * spread over the target, and whatever they meet first is recorded as covering it.
 */
export function planView(
  meshes: (T.Mesh | undefined)[],
  boxes: T.Box3[],
  pool: number[],
  elements: number[],
  cameraAt: (view: View) => T.Vector3
): ViewPlan {
  const answer = new Set(elements);
  const others = pool.filter(i => !answer.has(i) && meshes[i]);
  const own = elements.filter(i => meshes[i]);
  const points: T.Vector3[] = [];
  const step = Math.max(1, own.length / POINTS);
  const each = Math.max(1, Math.round(POINTS / own.length));
  for (let k = 0; k < own.length; k += step) {
    const position = meshes[own[Math.floor(k)]]!.geometry.attributes.position;
    for (let n = 0; n < each; n++) {
      points.push(new T.Vector3().fromBufferAttribute(position, Math.floor(((n + 0.5) / each) * position.count)));
    }
  }
  const raycaster = new T.Raycaster();
  const entry = new T.Vector3();
  const firstHit = (i: number, limit: number) => {
    if (!raycaster.ray.intersectBox(boxes[i], entry) || entry.distanceTo(raycaster.ray.origin) > limit) return Infinity;
    return raycaster.intersectObject(meshes[i]!, false)[0]?.distance ?? Infinity;
  };

  const plans = VIEWS.map(([view, weight]) => {
    const eye = cameraAt(view);
    const covers = points.map(point => {
      const distance = eye.distanceTo(point);
      raycaster.set(eye, point.clone().sub(eye).normalize());
      const surface = Math.min(distance, ...own.map(i => firstHit(i, distance)));
      return others.filter(i => firstHit(i, surface) < surface - 0.0004);
    });
    const hide = new Set<number>();
    const open = () => covers.filter(c => c.every(i => hide.has(i))).length / Math.max(1, covers.length);
    // A side that already shows enough of the target is used as it is. Hiding pieces is the last resort.
    const flat = view === 'top' || view === 'bottom';
    const clear = open() >= (flat ? 0.5 : 0.4);
    // Otherwise the piece that covers the most of the target is hidden until enough of it shows.
    while (!clear && open() < 0.5 && hide.size < MAX_HIDE) {
      const weights = new Map<number, number>();
      for (const c of covers) {
        const left = c.filter(i => !hide.has(i));
        for (const i of left) weights.set(i, (weights.get(i) ?? 0) + 1 / left.length ** 2);
      }
      const worst = [...weights].sort((a, b) => b[1] - a[1])[0];
      if (!worst) break;
      hide.add(worst[0]);
    }
    const seen = open();
    // When pieces have to go anyway, looking from above or below is only worth it if fewer of them do.
    const rank = clear ? 20 + seen * weight : (seen >= 0.25 ? 10 : seen * 10) - hide.size * 0.5 - (flat ? 0.6 : 0) + seen * weight;
    return {view, hide: [...hide], seen, rank};
  });
  return plans.reduce((best, p) => (p.rank > best.rank ? p : best));
}

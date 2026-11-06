export type Point = [number, number];
export type MapSize = { width: number; height: number };
export type MapView = { zoom: number; center: Point };
export const MAX_MAP_ZOOM = 8;
export const initialMapView: MapView = { zoom: 1, center: [500, 250] };

export function constrainMap(view: MapView): MapView {
  const zoom = Math.max(1, Math.min(MAX_MAP_ZOOM, view.zoom));
  return { zoom, center: [
    Math.max(500 / zoom, Math.min(1000 - 500 / zoom, view.center[0])),
    Math.max(250 / zoom, Math.min(500 - 250 / zoom, view.center[1])),
  ] };
}

// Matches SVG's xMidYMid meet projection, including letterboxed phone layouts.
function scale(size: MapSize, zoom: number) {
  return Math.max(.0001, Math.min(size.width / 1000, size.height / 500)) * zoom;
}
export function mapPoint(view: MapView, point: Point, size: MapSize): Point {
  const pixels = scale(size, view.zoom);
  return [view.center[0] + (point[0] - size.width / 2) / pixels,
    view.center[1] + (point[1] - size.height / 2) / pixels];
}

export function transformMap(view: MapView, from: Point, to: Point, zoom: number, size: MapSize): MapView {
  const anchor = mapPoint(view, from, size);
  const nextZoom = Math.max(1, Math.min(MAX_MAP_ZOOM, zoom));
  const pixels = scale(size, nextZoom);
  return constrainMap({ zoom: nextZoom, center: [
    anchor[0] - (to[0] - size.width / 2) / pixels,
    anchor[1] - (to[1] - size.height / 2) / pixels,
  ] });
}

type GestureOptions = {
  read: () => MapView;
  write: (view: MapView) => void;
  select: (point: Point) => void;
};
export function createMapGesture(options: GestureOptions) {
  const pointers = new Map<number, Point>();
  let start: { view: MapView; point: Point; distance: number } | undefined;
  let moved = false;
  function points() {
    const [a, b] = [...pointers.values()];
    return { point: b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point : a,
      distance: b ? Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) : 1 };
  }
  function rebase() {
    start = pointers.size ? { view: options.read(), ...points() } : undefined;
  }
  return {
    down(id: number, point: Point) {
      if (!pointers.size) moved = false;
      pointers.set(id, point);
      if (pointers.size > 1) moved = true;
      rebase();
    },
    move(id: number, point: Point, size: MapSize) {
      if (!pointers.has(id) || !start) return;
      pointers.set(id, point);
      const current = points();
      if (Math.hypot(current.point[0] - start.point[0], current.point[1] - start.point[1]) > 5) moved = true;
      if (!moved) return;
      options.write(transformMap(start.view, start.point, current.point,
        start.view.zoom * current.distance / start.distance, size));
    },
    up(id: number, point: Point, size: MapSize, cancelled = false) {
      if (!pointers.has(id)) return;
      if (cancelled || (start && Math.hypot(point[0] - start.point[0], point[1] - start.point[1]) > 5)) moved = true;
      pointers.delete(id);
      if (!pointers.size && !moved) options.select(mapPoint(options.read(), point, size));
      rebase();
    },
  };
}

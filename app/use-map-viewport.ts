'use client';
import { useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react';
import { constrainMap, createMapGesture, initialMapView, transformMap, type MapView, type Point } from '@/lib/map-viewport';

export function useMapViewport(onSelect: (point: Point) => void) {
  const [view, setView] = useState(initialMapView);
  const current = useRef(initialMapView);
  const selection = useRef(onSelect);
  const frame = useRef<number | null>(null);
  useEffect(() => { selection.current = onSelect; }, [onSelect]);
  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);
  function update(next: MapView) {
    current.current = constrainMap(next);
    if (frame.current === null) frame.current = requestAnimationFrame(() => {
      frame.current = null;
      setView(current.current);
    });
  }
  const gesture = useRef<ReturnType<typeof createMapGesture> | null>(null);
  function position(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { point: [e.clientX - rect.left, e.clientY - rect.top] as Point,
      size: { width: rect.width, height: rect.height } };
  }
  function end(e: PointerEvent<SVGSVGElement>, cancelled = false) {
    const { point, size } = position(e);
    gesture.current?.up(e.pointerId, point, size, cancelled);
  }
  function zoomBy(delta: number) { update({ ...current.current, zoom: current.current.zoom + delta }); }
  function reset() { update(initialMapView); }
  function focus(center: Point) { update({ zoom: 3, center }); }
  function keyDown(e: KeyboardEvent<SVGSVGElement>) {
    const delta: Record<string, Point> = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] };
    if (delta[e.key]) {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect(), [x, y] = delta[e.key];
      update(transformMap(current.current, [0, 0], [-x, -y], current.current.zoom, rect));
    } else if (['+', '=', '-', 'Home'].includes(e.key)) {
      e.preventDefault();
      if (e.key === 'Home') reset(); else zoomBy(e.key === '-' ? -1 : 1);
    }
  }
  return { view, zoomBy, reset, focus, handlers: {
    onPointerDown(e: PointerEvent<SVGSVGElement>) {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (!gesture.current) gesture.current = createMapGesture({
        read: () => current.current, write: update, select: point => selection.current(point),
      });
      gesture.current.down(e.pointerId, position(e).point);
    },
    onPointerMove(e: PointerEvent<SVGSVGElement>) {
      const { point, size } = position(e); gesture.current?.move(e.pointerId, point, size);
    },
    onPointerUp: (e: PointerEvent<SVGSVGElement>) => end(e),
    onPointerCancel: (e: PointerEvent<SVGSVGElement>) => end(e, true),
    onLostPointerCapture: (e: PointerEvent<SVGSVGElement>) => end(e, true),
    onKeyDown: keyDown,
  } };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { constrainMap, createMapGesture, initialMapView, mapPoint, transformMap } from '../lib/map-viewport.ts';

const size = { width: 1000, height: 500 };
const close = (actual, expected) => actual.forEach((n, i) => assert.ok(Math.abs(n - expected[i]) < 1e-8, `${actual} != ${expected}`));
function fixture(view = { zoom: 3, center: [500, 250] }) {
  const selected = [];
  const gesture = createMapGesture({ read: () => view, write: value => { view = value; }, select: point => selected.push(point) });
  return { gesture, selected, get view() { return view; } };
}

test('pinch keeps the map coordinate under the moving midpoint in wide and letterboxed maps', () => {
  for (const rect of [size, { width: 280, height: 180 }]) {
    const view = { zoom: 3, center: [500, 250] };
    const from = [rect.width * .6, rect.height * .4], to = [rect.width * .7, rect.height * .6];
    const anchor = mapPoint(view, from, rect);
    const next = transformMap(view, from, to, 5, rect);
    close(mapPoint(next, to, rect), anchor);
  }
});

test('dragging and selecting use the updated viewport instead of the original world center', () => {
  const f = fixture();
  f.gesture.down(1, [500, 250]); f.gesture.move(1, [650, 250], size); f.gesture.up(1, [650, 250], size);
  close(f.view.center, [450, 250]); assert.equal(f.selected.length, 0);
  f.gesture.down(2, [500, 250]); f.gesture.up(2, [500, 250], size);
  close(f.selected[0], [450, 250]);
});

test('two-finger zoom changes scale around the fingers without selecting a city', () => {
  const f = fixture({ zoom: 2, center: [500, 250] });
  f.gesture.down(1, [450, 250]); f.gesture.down(2, [550, 250]);
  f.gesture.move(1, [400, 250], size); f.gesture.move(2, [600, 250], size);
  assert.equal(f.view.zoom, 4); close(f.view.center, [500, 250]);
  f.gesture.up(1, [400, 250], size); f.gesture.up(2, [600, 250], size);
  assert.equal(f.selected.length, 0);
});

test('lifting one finger allows continuous panning without a viewport jump', () => {
  const f = fixture();
  f.gesture.down(1, [450, 250]); f.gesture.down(2, [550, 250]); f.gesture.move(2, [600, 250], size);
  const before = f.view;
  f.gesture.up(2, [600, 250], size); f.gesture.move(1, [450, 250], size);
  close(f.view.center, before.center); assert.equal(f.view.zoom, before.zoom);
  f.gesture.move(1, [495, 250], size);
  assert.ok(f.view.center[0] < before.center[0]);
  f.gesture.up(1, [495, 250], size); assert.equal(f.selected.length, 0);
});

test('cancellation and a completed drag cannot turn into accidental map selection', () => {
  const f = fixture();
  f.gesture.down(1, [300, 200]); f.gesture.up(1, [300, 200], size, true);
  f.gesture.move(1, [700, 350], size); f.gesture.up(1, [700, 350], size);
  assert.equal(f.selected.length, 0);
  f.gesture.down(2, [300, 200]); f.gesture.up(2, [300, 200], size);
  assert.equal(f.selected.length, 1);
});

test('zoom, extreme panning, and reset always keep the viewport within the world', () => {
  for (const zoom of [.001, 1, 1.8, 3, 9, 100]) {
    for (const center of [[-10000, -10000], [20000, 20000], [500, 250]]) {
      const view = constrainMap({ zoom, center });
      assert.ok(view.zoom >= 1 && view.zoom <= 8);
      assert.ok(view.center[0] - 500 / view.zoom >= -1e-8);
      assert.ok(view.center[0] + 500 / view.zoom <= 1000 + 1e-8);
      assert.ok(view.center[1] - 250 / view.zoom >= -1e-8);
      assert.ok(view.center[1] + 250 / view.zoom <= 500 + 1e-8);
    }
  }
  assert.deepEqual(constrainMap({ zoom: 1, center: [20, 480] }), initialMapView);
});

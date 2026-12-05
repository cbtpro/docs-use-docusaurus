import test from 'node:test';
import assert from 'node:assert/strict';
import {createImageGestures} from '../../src/components/reading/createImageGestures.ts';

function setup() {
  const frames = new Map(); let next = 0;
  const oldRequest = globalThis.requestAnimationFrame, oldCancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = (fn) => { frames.set(++next, fn); return next; };
  globalThis.cancelAnimationFrame = (id) => frames.delete(id);
  const captured = new Set();
  const stage = {getBoundingClientRect: () => ({width: 500, height: 400, left: 0, top: 0}),
    setPointerCapture: id => captured.add(id), hasPointerCapture: id => captured.has(id), releasePointerCapture: id => captured.delete(id)};
  const style = {transform: '', removeProperty: () => {style.transform = '';}};
  const image = {naturalWidth: 1000, naturalHeight: 800, style};
  let taps = 0; const swipes = [];
  const gestures = createImageGestures(() => stage, () => image, () => taps++, (delta) => swipes.push(delta));
  return {gestures, style, swipes, get taps() {return taps;},
    flush() {for (const [id, fn] of frames) {frames.delete(id); fn();}},
    dispose() {gestures.reset(); globalThis.requestAnimationFrame = oldRequest; globalThis.cancelAnimationFrame = oldCancel;}};
}
const point = (x, y, pointerId = 1) => ({button: 0, pointerId, clientX: x, clientY: y});

test('wheel zoom is anchored and bounded, and reset removes its transform', () => {
  const s = setup();
  try {
    s.gestures.wheel({deltaY: -9999, deltaMode: 0, clientX: 250, clientY: 200, preventDefault() {}}); s.flush();
    assert.match(s.style.transform, /translate3d\(0px, 0px, 0\) scale\(5\)/);
    s.gestures.pointerDown(point(250, 200));
    s.gestures.pointerMove(point(9999, 9999)); s.flush();
    assert.match(s.style.transform, /translate3d\(1000px, 800px, 0\) scale\(5\)/);
    s.gestures.reset(); assert.equal(s.style.transform, '');
  } finally {s.dispose();}
});

test('horizontal swipes change slides while vertical movement does not', () => {
  const s = setup();
  try {
    s.gestures.pointerDown(point(250, 200)); s.gestures.pointerUp(point(150, 205)); s.gestures.pointerClick();
    assert.deepEqual(s.swipes, [1]); assert.equal(s.taps, 0);
    s.gestures.pointerDown(point(250, 200)); s.gestures.pointerUp(point(255, 300));
    assert.deepEqual(s.swipes, [1]);
  } finally {s.dispose();}
});

test('a tap closes once, but a pinch and cancelled pointer never close the gallery', () => {
  const s = setup();
  try {
    s.gestures.pointerDown(point(100, 100)); s.gestures.pointerUp(point(100, 100));
    assert.equal(s.taps, 0); s.gestures.pointerClick(); s.gestures.pointerClick(); assert.equal(s.taps, 1);
    s.gestures.pointerDown(point(100, 100)); s.gestures.pointerDown(point(200, 100, 2));
    s.gestures.pointerMove(point(300, 100, 2)); s.gestures.pointerUp(point(300, 100, 2));
    s.gestures.pointerUp(point(100, 100)); s.gestures.pointerClick(); assert.equal(s.taps, 1);
    s.gestures.pointerDown(point(100, 100)); s.gestures.pointerCancel(point(100, 100));
    s.gestures.pointerClick(); assert.equal(s.taps, 1);
  } finally {s.dispose();}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';

const root = new URL('../../static/demos/anatomy-zipper/', import.meta.url);
const sources = JSON.parse(fs.readFileSync(new URL('sources.json', root), 'utf8'));
test('all four zipper demos preserve the exact original HTML bytes', () => {
  assert.deepEqual(sources.map(source => source.id).sort(), ['chatgpt', 'deepseek', 'trae', 'workbuddy']);
  for (const source of sources) {
    const bytes = fs.readFileSync(new URL(`${source.id}/index.html`, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), source.sourceSha256,
      `${source.id}: keep the supplied original unchanged`);
  }
});

import {createFrameActivity} from '../../src/components/AnatomyZipper/frameActivity.ts';
function activityHarness() {
  const changes = [], pending = new Set();
  const activity = createFrameActivity(value => changes.push(value), (callback, delay) => {
    assert.equal(delay, 1200);
    pending.add(callback);
    return () => pending.delete(callback);
  });
  return {activity, changes, pending, flush() {
    for (const callback of [...pending]) { pending.delete(callback); callback(); }
  }};
}
test('distant demos stay unloaded, release after leaving, and remount on return', () => {
  const h = activityHarness();
  h.activity.setNear(false);
  assert.deepEqual(h.changes, []);
  h.activity.setNear(true);
  assert.deepEqual(h.changes, [true]);
  h.activity.setNear(false);
  assert.deepEqual(h.changes, [true]);
  h.flush();
  assert.deepEqual(h.changes, [true, false]);
  h.activity.setNear(true);
  assert.deepEqual(h.changes, [true, false, true]);
});
test('brief scroll and background changes cancel release without restarting the demo', () => {
  const h = activityHarness();
  h.activity.setNear(true);
  h.activity.setNear(false);
  h.activity.setNear(true);
  h.flush();
  h.activity.setVisible(false);
  h.activity.setVisible(true);
  h.flush();
  assert.deepEqual(h.changes, [true]);
  h.activity.setVisible(false);
  h.flush();
  assert.deepEqual(h.changes, [true, false]);
  h.activity.setNear(false);
  h.activity.setVisible(true);
  assert.deepEqual(h.changes, [true, false]);
});
test('hidden pages do not mount demos, and disposal cancels pending releases', () => {
  const h = activityHarness();
  h.activity.setVisible(false);
  h.activity.setNear(true);
  assert.deepEqual(h.changes, []);
  h.activity.setVisible(true);
  h.activity.setNear(false);
  assert.equal(h.pending.size, 1);
  h.activity.dispose();
  assert.equal(h.pending.size, 0);
  h.flush();
  h.activity.setNear(true);
  assert.deepEqual(h.changes, [true]);
});

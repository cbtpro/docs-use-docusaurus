import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {terms, relations, neighbors, categories} from '../../src/components/JargonExplorer/data.ts';
const article = fs.readFileSync(new URL('../../blog/2026-11-03-互联网黑话解析.md', import.meta.url), 'utf8');
const headings = [...article.matchAll(/^### (.+)$/gm)].map(m => m[1]);
const slug = text => text.toLowerCase().replace(/[、]/g, '').replace(/ /g, '-');
test('every article term has a visualization entry pointing to an existing heading', () => {
  const ids = new Set(terms.map(t => t.id));
  assert.equal(ids.size, terms.length);
  const actual = new Set(headings.map(slug));
  assert.deepEqual(new Set(terms.map(t => t.heading)), actual);
  for (const term of terms) assert.ok(term.category >= 0 && term.category < categories.length);
});
test('all semantic links have valid endpoints, explanations and no duplicates', () => {
  const ids = new Set(terms.map(t => t.id)), pairs = new Set();
  for (const [a, b, reason] of relations) {
    assert.ok(ids.has(a) && ids.has(b)); assert.notEqual(a, b); assert.ok(reason.length > 5);
    const pair = [a, b].sort().join('|'); assert.ok(!pairs.has(pair)); pairs.add(pair);
    assert.ok(neighbors(a).some(t => t.id === b && t.reason === reason));
    assert.ok(neighbors(b).some(t => t.id === a && t.reason === reason));
  }
  assert.ok(terms.some(t => neighbors(t.id).length === 0), 'independent terms remain in the complete node dataset');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {imagePosition, imageUrl} from '../../src/components/reading/articleDom.ts';

test('image links are one-based and reject malformed or unavailable positions', () => {
  assert.equal(imagePosition('?image=1', 3), 0);
  assert.equal(imagePosition('?image=3', 3), 2);
  for (const value of ['', '0', '-1', '1.5', '01', '4', 'NaN', '999999999999999999999']) {
    assert.equal(imagePosition(`?image=${value}`, 3), null, value);
  }
  assert.equal(imagePosition('?image=1', 0), null);
});

test('sharing an image preserves deployment prefix, other query values and chapter anchor', () => {
  const url = imageUrl('https://example.com/docs-use-docusaurus/blog/guide/?view=full#章节', 2);
  assert.equal(url.pathname, '/docs-use-docusaurus/blog/guide/');
  assert.equal(url.searchParams.get('view'), 'full');
  assert.equal(url.searchParams.get('image'), '3');
  assert.equal(decodeURIComponent(url.hash), '#章节');
  assert.equal(imagePosition(url.search, 4), 2);
});

test('closing a directly shared image only removes its own query parameter', () => {
  const url = imageUrl('https://example.com/blog/guide/?image=2&view=full#chapter', null);
  assert.equal(url.search, '?view=full');
  assert.equal(url.hash, '#chapter');
  assert.equal(url.pathname, '/blog/guide/');
});

test('embedded image titles use their description rather than a base64 URL tail', async () => {
  const {toSlide} = await import('../../src/components/reading/articleDom.ts');
  const oldDocument = globalThis.document;
  globalThis.document = {baseURI: 'https://example.com/blog/'};
  try {
    const image = {currentSrc: 'data:image/jpeg;base64,/abc/XYZ', src: '', srcset: '',
      title: '', alt: '用量面板示例', closest: () => null};
    assert.equal(toSlide(image, 0).name, '用量面板示例');
    image.currentSrc = 'https://example.com/assets/sample.jpg';
    assert.equal(toSlide(image, 0).name, 'sample.jpg');
  } finally {globalThis.document = oldDocument;}
});

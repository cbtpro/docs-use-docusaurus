import test from 'node:test';
import assert from 'node:assert/strict';
import {imagePosition, imageUrl, revealHash, headingOffset} from '../../src/components/reading/articleDom.ts';

function articleLocation(href, elements, check) {
  const oldWindow = globalThis.window, oldDocument = globalThis.document;
  const url = new URL(href), state = {key: 'article', index: 4};
  const scrolls = [], replacements = [];
  globalThis.window = {
    location: url,
    history: {state, replaceState(nextState, _title, nextUrl) {
      replacements.push({state: nextState, url: String(nextUrl)});
      url.href = String(nextUrl);
    }},
    scrollTo(options) {scrolls.push(options);},
  };
  globalThis.document = {getElementById: (id) => elements[id] ?? null};
  try {check({url, state, scrolls, replacements});}
  finally {globalThis.window = oldWindow; globalThis.document = oldDocument;}
}

test('retired chapter links return to the article and preserve query parameters and router state', () => {
  articleLocation('https://example.com/docs-use-docusaurus/blog/guide/?view=full&image=2#old-title', {},
    ({url, state, scrolls, replacements}) => {
      revealHash();
      assert.equal(url.href, 'https://example.com/docs-use-docusaurus/blog/guide/?view=full&image=2');
      assert.deepEqual(scrolls, [{top: 0, behavior: 'instant'}]);
      assert.equal(replacements.length, 1);
      assert.equal(replacements[0].state, state);
      revealHash();
      assert.equal(replacements.length, 1, 'fallback must not add history entries or repeat');
    });
});

test('malformed chapter encoding falls back without throwing', () => {
  articleLocation('https://example.com/blog/guide/#%E0%A4%A', {}, ({url, scrolls}) => {
    assert.doesNotThrow(() => revealHash());
    assert.equal(url.hash, '');
    assert.equal(scrolls.length, 1);
  });
});

test('existing encoded headings and other valid element anchors keep their URL and position', () => {
  for (const id of ['中文章节', '__docusaurus_skipToContent_fallback']) {
    articleLocation(`https://example.com/blog/guide/#${encodeURIComponent(id)}`,
      {[id]: {getClientRects: () => [{}]}}, ({url, scrolls, replacements}) => {
        const href = url.href;
        revealHash();
        assert.equal(url.href, href);
        assert.deepEqual(scrolls, []);
        assert.deepEqual(replacements, []);
      });
  }
});

test('bare article links and browser text fragments are not mistaken for missing chapters', () => {
  for (const hash of ['', '#:~:text=selected%20text', '#chapter:~:text=selected%20text']) {
    articleLocation(`https://example.com/blog/guide/${hash}`,
      {chapter: {getClientRects: () => [{}]}}, ({url, scrolls, replacements}) => {
        const href = url.href;
        revealHash();
        assert.equal(url.href, href);
        assert.deepEqual(scrolls, []);
        assert.deepEqual(replacements, []);
      });
  }
});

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


test('heading clearance includes a visible sticky mobile outline and additional layout bars', () => {
  const oldDocument = globalThis.document, oldStyle = globalThis.getComputedStyle;
  let visible = false, height = 37, stickyTop = '60px';
  const compact = {getClientRects: () => visible ? [{}] : [], getBoundingClientRect: () => ({height})};
  globalThis.document = {querySelector: selector => selector === '.navbar'
    ? {getBoundingClientRect: () => ({height: 60})} : compact};
  globalThis.getComputedStyle = () => ({top: stickyTop});
  try {
    assert.equal(headingOffset(), 80, 'hidden desktop outline adds no clearance');
    visible = true;
    assert.equal(headingOffset(), 117, 'mobile title clears the 37px outline');
    height = 45;
    assert.equal(headingOffset(), 125, 'larger touch targets also clear the title');
    height = 37; stickyTop = '92px';
    assert.equal(headingOffset(), 149, 'additional sticky layout rows are included');
  } finally {globalThis.document = oldDocument; globalThis.getComputedStyle = oldStyle;}
});

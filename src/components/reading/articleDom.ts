export type Slide = {src: string; srcset: string; alt: string; name: string; link: string};

export function imagePosition(search: string, total: number): number | null {
  const value = new URLSearchParams(search).get('image') ?? '';
  const index = /^[1-9]\d*$/.test(value) ? Number(value) - 1 : -1;
  return Number.isSafeInteger(index) && index >= 0 && index < total ? index : null;
}

export function imageUrl(href: string, index: number | null): URL {
  const url = new URL(href);
  if (index === null) url.searchParams.delete('image');
  else url.searchParams.set('image', String(index + 1));
  return url;
}

export function revealAncestors(element: Element): HTMLDetailsElement[] {
  const ancestors: HTMLDetailsElement[] = [];
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement) ancestors.push(parent);
  }
  // Docusaurus Details also controls an inner Collapsible. Its summary must run
  // the React handler; assigning details.open alone leaves that content hidden.
  const closed = ancestors.reverse().filter((details) => !details.open || details.dataset.collapsed === 'true');
  for (const details of closed) {
    const summary = details.querySelector<HTMLElement>(':scope > summary');
    if (summary) summary.click(); else details.open = true;
  }
  return closed;
}

let pendingReveal: HTMLElement | null = null;
export function isRevealingHeading() {return Boolean(pendingReveal?.isConnected);}

export async function revealHeading(heading: HTMLElement): Promise<void> {
  const opened = revealAncestors(heading);
  if (!opened.length) return;
  pendingReveal = heading;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const animations = opened.flatMap((details) => details.getAnimations({subtree: true}))
      .filter((animation) => animation.playState === 'running' && animation.effect?.getTiming().iterations !== Infinity);
    if (!animations.length) return;
    await Promise.race([
      Promise.all(animations.map((animation) => animation.finished.catch(() => undefined))),
      new Promise<void>((resolve) => {timer = setTimeout(resolve, 700);}),
    ]);
  } finally {
    clearTimeout(timer);
    if (pendingReveal === heading) pendingReveal = null;
  }
}

export function headingOffset() {
  const navbar = document.querySelector<HTMLElement>('.navbar')?.getBoundingClientRect().height ?? 60;
  const compact = document.querySelector<HTMLElement>('.article-outline--compact');
  if (compact?.getClientRects().length) {
    const stickyTop = Number.parseFloat(getComputedStyle(compact).top);
    return Math.max(navbar, Number.isFinite(stickyTop) ? stickyTop : navbar) + compact.getBoundingClientRect().height + 20;
  }
  return navbar + 20;
}

export function revealHash() {
  // Keep browser text-fragment links intact; they need not name a DOM element.
  const fragment = window.location.hash.slice(1).split(':~:')[0];
  if (!fragment) return;
  const fallback = () => {
    const url = new URL(window.location.href);
    url.hash = '';
    window.history.replaceState(window.history.state, '', url);
    window.scrollTo({top: 0, behavior: 'instant'});
  };
  let id: string;
  try { id = decodeURIComponent(fragment); } catch { fallback(); return; }
  const heading = document.getElementById(id);
  if (!heading) { fallback(); return; }
  if (heading.getClientRects().length) return;
  void revealHeading(heading).then(() => {
    let current = '';
    try {current = decodeURIComponent(window.location.hash.slice(1).split(':~:')[0]);} catch {return;}
    if (heading.isConnected && current === id) {
      window.scrollTo({top: heading.getBoundingClientRect().top + window.scrollY - headingOffset()});
    }
  });
}

export function articleImages(article: HTMLElement): HTMLImageElement[] {
  return Array.from(article.querySelectorAll<HTMLImageElement>('img[src], img[srcset]'))
    .filter((image) => !image.closest('button, [data-no-image-preview], [role="dialog"], dialog, .ant-image, .ant-upload, .ant-card'));
}

export function imageTrigger(image: HTMLImageElement): HTMLElement {
  const link = image.closest<HTMLAnchorElement>('a[href]');
  return link && !link.textContent?.trim() && link.querySelectorAll('img').length === 1 ? link : image;
}

export function toSlide(image: HTMLImageElement, index: number): Slide {
  const caption = [image.closest('figure')?.querySelector('figcaption')?.textContent,
    image.title, image.alt].find((text) => text?.trim())?.trim() ?? '';
  let src = image.currentSrc || image.src;
  let srcset = image.srcset;
  let link = '';
  const href = image.closest<HTMLAnchorElement>('a[href]')?.href;
  if (href) {
    try {
      const url = new URL(href, document.baseURI);
      if (/^https?:$/.test(url.protocol)) {
        if (/\.(?:png|jpe?g|gif|webp|svg|bmp|avif|ico)$/i.test(url.pathname)) { src = url.href; srcset = ''; }
        else if (url.href !== src) link = url.href;
      }
    } catch { /* Keep the valid inline image when its surrounding link is malformed. */ }
  }
  let name = caption || `图片 ${index + 1}`;
  try {
    const url = new URL(src, document.baseURI);
    if (/^https?:$/.test(url.protocol)) {
      const filename = decodeURIComponent(url.pathname.split('/').pop() ?? '');
      if (filename) name = filename;
    }
  } catch { /* Data URLs and malformed names keep their accessible description. */ }
  return {src, srcset, alt: caption || name, name, link};
}

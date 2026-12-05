import React, {useEffect, useId, useRef, useState} from 'react';
import {articleImages, imagePosition, imageTrigger, imageUrl, toSlide, type Slide} from './articleDom';
import {createImageGestures} from './createImageGestures';
import './gallery.css';

type View = {slide?: Slide; index: number; total: number; loading: boolean; failed: boolean};
const empty: View = {index: 0, total: 0, loading: false, failed: false};
const stateKey = 'docsArticleImagePreview';
type Controls = {close: () => void; change: (delta: number) => void; flush: () => void};

export default function ImageGallery({article}: {article: HTMLElement}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLImageElement>(null);
  const second = useRef<HTMLImageElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const controls = useRef<Controls | null>(null);
  const [view, setView] = useState<View>(empty);
  const [shareStatus, setShareStatus] = useState('');
  const title = useId();

  useEffect(() => {
    const modal = dialog.current;
    const surface = stage.current;
    if (!modal || !surface || typeof modal.showModal !== 'function') return;
    let slides: Slide[] = [];
    let index = 0;
    let picture: HTMLImageElement | null = null;
    let trigger: HTMLElement | null = null;
    let unlock: (() => void) | undefined;
    let urlTimer: ReturnType<typeof setTimeout> | undefined;
    let loadingTimer: ReturnType<typeof setTimeout> | undefined;
    let generation = 0;
    let disposed = false;
    let closing = false;
    const restore: (() => void)[] = [];
    const triggers = new Map<Element, HTMLImageElement>();
    const gestures = createImageGestures(() => surface, () => picture, close, change);
    function mark(element: Element, name: string, value: string) {
      const old = element.getAttribute(name);
      if (old === value) return;
      element.setAttribute(name, value);
      restore.push(() => {
        if (element.getAttribute(name) !== value) return;
        if (old === null) element.removeAttribute(name); else element.setAttribute(name, old);
      });
    }
    function write(index: number | null, push = false) {
      const url = imageUrl(window.location.href, index);
      if (url.href === window.location.href) return;
      const state = {...window.history.state};
      if (push) window.history.pushState({...state, [stateKey]: true}, '', url);
      else {
        if (index === null) delete state[stateKey];
        window.history.replaceState(state, '', url);
      }
    }
    function flush() {
      clearTimeout(urlTimer);
      urlTimer = undefined;
      if (modal.open) write(index);
    }
    function hide(restoreFocus = true) {
      clearTimeout(urlTimer);
      clearTimeout(loadingTimer);
      generation++;
      if (modal.open) modal.close();
      unlock?.(); unlock = undefined;
      gestures.reset();
      first.current?.classList.remove('gallery-image--active');
      second.current?.classList.remove('gallery-image--active');
      picture = null;
      slides = [];
      if (!disposed) setView(empty);
      if (restoreFocus && trigger?.isConnected) trigger.focus({preventScroll: true});
      trigger = null;
    }
    function close() {
      if (!modal.open) return;
      const owned = window.history.state?.[stateKey] && new URLSearchParams(window.location.search).has('image');
      flush();
      hide();
      if (owned) { closing = true; window.history.back(); }
      else write(null);
    }
    function fit() {
      const viewport = window.visualViewport;
      if (modal.open && viewport) Object.assign(modal.style, {
        width: `${viewport.width}px`, height: `${viewport.height}px`,
        left: `${viewport.offsetLeft}px`, top: `${viewport.offsetTop}px`,
      });
      gestures.reset();
    }
    function load() {
      const slide = slides[index];
      const buffer = picture === first.current ? second.current : first.current;
      if (!slide || !buffer) return;
      const request = ++generation;
      const requestedIndex = index;
      setShareStatus('');
      setView((previous) => ({...previous, loading: false, failed: false}));
      clearTimeout(loadingTimer);
      loadingTimer = setTimeout(() => {
        if (request === generation && !disposed) setView((previous) => ({...previous, loading: true}));
      }, 160);
      buffer.alt = slide.alt;
      if (slide.srcset) { buffer.sizes = '100vw'; buffer.srcset = slide.srcset; }
      else { buffer.removeAttribute('srcset'); buffer.removeAttribute('sizes'); }
      buffer.src = slide.src;
      const finish = (available: boolean) => {
        if (disposed || request !== generation || !modal.open) return;
        clearTimeout(loadingTimer);
        if (available) {
          gestures.reset();
          buffer.style.removeProperty('transform');
          picture?.classList.remove('gallery-image--active');
          picture?.setAttribute('aria-hidden', 'true');
          picture = buffer;
          picture.classList.add('gallery-image--active');
          picture.setAttribute('aria-hidden', 'false');
        }
        if (!available) picture?.classList.remove('gallery-image--active');
        setView({slide, index: requestedIndex, total: slides.length, loading: false, failed: !available});
      };
      void buffer.decode().then(() => finish(true), () => finish(buffer.complete && buffer.naturalWidth > 0));
    }
    function show(images: HTMLImageElement[], position: number) {
      slides = images.map(toSlide); index = position;
      trigger = imageTrigger(images[position]);
      const style = document.documentElement.style;
      const overflow = style.getPropertyValue('overflow');
      const priority = style.getPropertyPriority('overflow');
      const gutter = style.getPropertyValue('scrollbar-gutter');
      const gutterPriority = style.getPropertyPriority('scrollbar-gutter');
      if (window.innerWidth > document.documentElement.clientWidth) style.setProperty('scrollbar-gutter', 'stable');
      style.setProperty('overflow', 'hidden');
      unlock = () => {
        style.setProperty('overflow', overflow, priority);
        style.setProperty('scrollbar-gutter', gutter, gutterPriority);
      };
      setView({slide: slides[index], index, total: slides.length, loading: false, failed: false});
      modal.showModal(); fit(); load();
      closeButton.current?.focus({preventScroll: true});
    }
    function change(delta: number) {
      if (slides.length < 2) return;
      index = (index + delta + slides.length) % slides.length;
      load();
      clearTimeout(urlTimer);
      urlTimer = setTimeout(flush, 180);
    }
    function sync() {
      closing = false;
      clearTimeout(urlTimer);
      const images = articleImages(article);
      const position = imagePosition(window.location.search, images.length);
      if (position === null) { hide(); return; }
      if (modal.open) { if (position !== index) {index = position; load();} }
      else show(images, position);
    }
    function open(event: MouseEvent | KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || closing) return;
      if (event instanceof MouseEvent && event.button !== 0) return;
      if (event instanceof KeyboardEvent && event.key !== 'Enter' && event.key !== ' ') return;
      if (!(event.target instanceof Element) || modal.open) return;
      const image = triggers.get(event.target) ?? triggers.get(event.target.closest('[data-article-image-zoom]')!);
      if (!image) return;
      const images = articleImages(article), position = images.indexOf(image);
      if (position < 0) return;
      event.preventDefault(); event.stopPropagation();
      write(position, true); show(images, position);
    }
    function bind() {
      restore.splice(0).forEach((undo) => undo()); triggers.clear();
      articleImages(article).forEach((image, position) => {
        const target = imageTrigger(image);
        triggers.set(image, image); triggers.set(target, image);
        mark(target, 'data-article-image-zoom', '');
        mark(target, 'aria-haspopup', 'dialog');
        if (target === image) {
          if (!image.hasAttribute('tabindex')) mark(image, 'tabindex', '0');
          if (!image.hasAttribute('role')) mark(image, 'role', 'button');
        }
        if (!target.hasAttribute('aria-label')) mark(target, 'aria-label', `查看大图：${image.alt || `图片 ${position + 1}`}`);
      });
    }
    function key(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); change(event.key === 'ArrowRight' ? 1 : -1);
      }
    }
    function cancel(event: Event) {event.preventDefault(); close();}
    const click = (event: MouseEvent) => {event.preventDefault(); gestures.pointerClick();};
    controls.current = {close, change, flush};
    article.addEventListener('click', open, true);
    article.addEventListener('keydown', open, true);
    modal.addEventListener('cancel', cancel);
    modal.addEventListener('keydown', key);
    surface.addEventListener('pointerdown', gestures.pointerDown);
    surface.addEventListener('pointermove', gestures.pointerMove);
    surface.addEventListener('pointerup', gestures.pointerUp);
    surface.addEventListener('pointercancel', gestures.pointerCancel);
    surface.addEventListener('lostpointercapture', gestures.pointerCancel);
    surface.addEventListener('click', click);
    surface.addEventListener('wheel', gestures.wheel, {passive: false});
    window.addEventListener('popstate', sync);
    window.visualViewport?.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('scroll', fit);
    const observer = new MutationObserver(bind);
    observer.observe(article, {childList: true, subtree: true});
    bind(); sync();
    return () => {
      disposed = true; observer.disconnect(); hide(false); controls.current = null;
      restore.splice(0).forEach((undo) => undo());
      article.removeEventListener('click', open, true);
      article.removeEventListener('keydown', open, true);
      modal.removeEventListener('cancel', cancel); modal.removeEventListener('keydown', key);
      surface.removeEventListener('pointerdown', gestures.pointerDown);
      surface.removeEventListener('pointermove', gestures.pointerMove);
      surface.removeEventListener('pointerup', gestures.pointerUp);
      surface.removeEventListener('pointercancel', gestures.pointerCancel);
      surface.removeEventListener('lostpointercapture', gestures.pointerCancel);
      surface.removeEventListener('click', click); surface.removeEventListener('wheel', gestures.wheel);
      window.removeEventListener('popstate', sync);
      window.visualViewport?.removeEventListener('resize', fit);
      window.visualViewport?.removeEventListener('scroll', fit);
    };
  }, [article]);

  const copy = async () => {
    controls.current?.flush();
    try {await navigator.clipboard.writeText(window.location.href); setShareStatus('链接已复制');}
    catch {setShareStatus('请从地址栏复制图片链接');}
  };
  return <dialog ref={dialog} className="article-image-gallery" aria-labelledby={title}>
    <header className="gallery-header">
      <h2 id={title} title={view.slide?.name}>{view.slide?.name ?? '图片预览'}</h2>
      <button type="button" className="gallery-header-action" onClick={copy}>{shareStatus === '链接已复制' ? '已复制' : '复制链接'}</button>
      <button ref={closeButton} type="button" className="gallery-header-action" onClick={() => controls.current?.close()}>关闭</button>
      <span className="reading-visually-hidden" role="status">{shareStatus}</span>
    </header>
    <div className="gallery-viewport">
      <div ref={stage} className="gallery-stage">
        <img ref={first} className="gallery-image" aria-hidden="true" alt="" decoding="async" draggable={false}/>
        <img ref={second} className="gallery-image" aria-hidden="true" alt="" decoding="async" draggable={false}/>
      </div>
      {view.loading && <p className="gallery-loading" role="status">正在加载图片…</p>}
      {view.failed && <div className="image-error" role="status"><p>图片暂时无法显示。</p><a href={view.slide?.src} target="_blank" rel="noopener noreferrer">打开原图</a></div>}
    </div>
    <footer className="gallery-footer">
      {view.total > 1 && <div className="gallery-arrows">
        <button type="button" className="gallery-prev" aria-label="上一张" onClick={() => controls.current?.change(-1)}/>
        <button type="button" className="gallery-next" aria-label="下一张" onClick={() => controls.current?.change(1)}/>
      </div>}
      {view.slide?.link && <a href={view.slide.link} target="_blank" rel="noopener noreferrer">打开图片链接</a>}
      <span className="gallery-counter" aria-live="polite">{view.index + 1} / {view.total}</span>
    </footer>
  </dialog>;
}

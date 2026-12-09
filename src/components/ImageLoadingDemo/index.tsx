import React, {useEffect, useMemo, useRef, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

const imageCount = 100;
const pageSize = 10;

type GalleryBatch = {
  page: number;
  images: string[];
};

function isGalleryBatch(value: unknown): value is GalleryBatch {
  return value !== null
    && typeof value === 'object'
    && 'page' in value
    && typeof value.page === 'number'
    && 'images' in value
    && Array.isArray(value.images)
    && value.images.every(image => typeof image === 'string');
}

function WaitingImage({src, index, eager = false}: {src: string; index: number; eager?: boolean}) {
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 500 + (index % 4) * 180);
    return () => window.clearTimeout(timer);
  }, [index]);

  return (
    <span className={styles.image}>
      {!loaded && <span className={styles.cover} aria-hidden="true">♥</span>}
      {ready && (
        <img
          src={src}
          alt={`示例图片 ${String(index + 1).padStart(3, '0')}`}
          loading={eager ? 'eager' : 'lazy'}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
      {failed && <span className={styles.error}>图片加载失败</span>}
    </span>
  );
}

type ImageLoadingDemoProps = {
  preloadCount?: number;
};

export default function ImageLoadingDemo({preloadCount: requestedPreloadCount = 3}: ImageLoadingDemoProps) {
  const preloadCount = Number.isFinite(requestedPreloadCount)
    ? Math.min(pageSize, Math.max(0, Math.floor(requestedPreloadCount)))
    : 3;
  const serviceWorkerUrl = useBaseUrl('/image-gallery-sw.js');
  const apiUrl = useBaseUrl('/mock-api/image-gallery');
  const images = useRef<string[]>([]);
  const [loadedImages, setLoadedImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const loadedPage = useRef(0);
  const loadingRef = useRef(false);
  const pendingIndex = useRef<number | null>(null);
  const previousTop = useRef(0);
  const preloadedImages = useRef(new Set<string>());
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const swipeStart = useRef<{x: number; y: number} | null>(null);

  images.current = loadedImages;

  async function loadMore() {
    if (loadingRef.current || loadedPage.current * pageSize >= imageCount) return;
    loadingRef.current = true;
    setLoading(true);
    setLoadError(null);

    try {
      if (!('serviceWorker' in navigator)) {
        throw new Error('当前浏览器不支持 Service Worker，无法加载演示图片列表。');
      }

      await navigator.serviceWorker.register(serviceWorkerUrl);
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise<void>((resolve, reject) => {
          const timeout = window.setTimeout(() => {
            navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
            reject(new Error('等待图片列表模拟服务就绪超时，请重试。'));
          }, 5000);
          const onControllerChange = () => {
            if (!navigator.serviceWorker.controller) return;
            window.clearTimeout(timeout);
            navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
            resolve();
          };
          navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
          onControllerChange();
        });
      }

      const requestedPage = loadedPage.current + 1;
      const response = await fetch(`${apiUrl}?page=${requestedPage}`, {cache: 'no-store'});
      if (!response.ok) {
        throw new Error(`图片列表请求失败：HTTP ${response.status}`);
      }

      const payload: unknown = await response.json();
      const expectedLength = Math.min(pageSize, imageCount - images.current.length);
      if (!isGalleryBatch(payload) || payload.page !== requestedPage || payload.images.length !== expectedLength) {
        throw new Error(`第 ${requestedPage} 页图片列表响应格式不正确。`);
      }

      payload.images.forEach(src => preloadedImages.current.add(src));
      const nextImages = [...images.current, ...payload.images];
      images.current = nextImages;
      loadedPage.current = requestedPage;
      setLoadedImages(nextImages);
      if (pendingIndex.current !== null && pendingIndex.current < nextImages.length) {
        setActive(pendingIndex.current);
        pendingIndex.current = null;
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error));
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMore();
  }, []);

  useEffect(() => {
    if (active === null || !dialog.current) return;
    if (!dialog.current.open) dialog.current.showModal();
    dialog.current.focus({preventScroll: true});
  }, [active]);

  useEffect(() => {
    if (active === null) return;
    for (let offset = -preloadCount; offset <= preloadCount; offset++) {
      if (offset === 0) continue;
      const index = active + offset;
      if (index < 0 || index >= loadedImages.length) continue;
      const src = loadedImages[index];
      if (preloadedImages.current.has(src)) continue;
      preloadedImages.current.add(src);
      const image = new window.Image();
      image.fetchPriority = 'high';
      image.src = src;
    }
  }, [active, loadedImages, preloadCount]);

  useEffect(() => {
    if (preloadCount > 0 && active !== null && active >= loadedImages.length - preloadCount
      && loadedImages.length < imageCount && !loading && !loadError) {
      void loadMore();
    }
  }, [active, loadedImages.length, loading, loadError, preloadCount]);

  useEffect(() => {
    const root = document.scrollingElement;
    if (!root) return;

    previousTop.current = root.scrollTop;
    const onScroll = () => {
      const bottom = root.scrollHeight - root.clientHeight;
      if (root.scrollTop > previousTop.current && Math.ceil(previousTop.current) < bottom && Math.ceil(root.scrollTop) >= bottom) {
        void loadMore();
      }
      previousTop.current = root.scrollTop;
    };

    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, [loadedImages.length, loading]);

  function open(index: number, button: HTMLButtonElement) {
    opener.current = button;
    setActive(index);
  }

  function close() {
    pendingIndex.current = null;
    dialog.current?.close();
  }

  function select(index: number) {
    const nextIndex = Math.max(0, Math.min(imageCount - 1, index));
    if (nextIndex >= loadedImages.length) {
      pendingIndex.current = nextIndex;
      void loadMore();
      return;
    }
    setActive(nextIndex);
  }

  return (
    <section className={styles.demo} aria-label="100 张大图加载与相册交互演示">
      <div className={styles.grid}>
        {loadedImages.map((src, index) => (
          <button key={src} type="button" className={styles.card} onClick={event => open(index, event.currentTarget)}>
            <WaitingImage src={src} index={index} eager={index >= loadedImages.length - pageSize} />
            <span>示例图片 {String(index + 1).padStart(3, '0')} · 点击预览</span>
          </button>
        ))}
        {loading && <div className={styles.pending}><span aria-hidden="true">♥</span> 正在加载下一页</div>}
      </div>
      <div className={styles.footer}>
        {loadError && <span className={styles.errorMessage} role="alert">{loadError}</span>}
        <button type="button" onClick={() => void loadMore()} disabled={loading || loadedImages.length === imageCount}>
          {loadError ? '重试' : '加载更多'}
        </button>
      </div>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label="图片预览"
        tabIndex={-1}
        onClose={() => {
          setActive(null);
          opener.current?.focus();
        }}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft') { event.preventDefault(); select((active ?? 0) - 1); }
          if (event.key === 'ArrowRight') { event.preventDefault(); select((active ?? 0) + 1); }
        }}
        onTouchStart={event => {
          const touch = event.changedTouches[0];
          swipeStart.current = {x: touch.clientX, y: touch.clientY};
        }}
        onTouchCancel={() => { swipeStart.current = null; }}
        onTouchEnd={event => {
          const start = swipeStart.current;
          swipeStart.current = null;
          if (!start) return;
          const touch = event.changedTouches[0];
          const dx = touch.clientX - start.x;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(touch.clientY - start.y)) {
            select((active ?? 0) + (dx < 0 ? 1 : -1));
          }
        }}
      >
        {active !== null && (
          <>
            <div className={styles.stage} role="group" aria-label="前后图片错位叠加预览">
              {[-2, -1, 0, 1, 2].map(offset => {
                const index = active + offset;
                if (index < 0 || index >= loadedImages.length) return null;
                return (
                  <button
                    key={loadedImages[index]}
                    type="button"
                    className={styles.frame}
                    data-offset={offset}
                    onClick={() => offset !== 0 && select(index)}
                    aria-label={offset === 0 ? `当前图片 ${index + 1}` : `切换到图片 ${index + 1}`}
                    aria-current={offset === 0 ? 'true' : undefined}
                    tabIndex={offset === 0 ? 0 : -1}
                  >
                    <WaitingImage src={loadedImages[index]} index={index} eager />
                  </button>
                );
              })}
            </div>
            <div className={styles.navigation}>
              <button type="button" onClick={() => select((active ?? 0) - 1)} disabled={active === 0} aria-label="上一张">&lt;</button>
              <button type="button" onClick={close} aria-label="关闭">×</button>
              <button type="button" onClick={() => select((active ?? 0) + 1)} disabled={active === imageCount - 1} aria-label="下一张">&gt;</button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}

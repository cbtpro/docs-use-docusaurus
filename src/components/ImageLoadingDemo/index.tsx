import React, {useEffect, useMemo, useRef, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

const imageCount = 100;
const pageSize = 10;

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

export default function ImageLoadingDemo() {
  const imageRoot = useBaseUrl('/img/image-loading-demo');
  const imageBatches = useMemo(() => [
    [
      `${imageRoot}/image-001.jpg`, `${imageRoot}/image-002.jpg`,
      `${imageRoot}/image-003.jpg`, `${imageRoot}/image-004.jpg`,
      `${imageRoot}/image-005.jpg`, `${imageRoot}/image-006.jpg`,
      `${imageRoot}/image-007.jpg`, `${imageRoot}/image-008.jpg`,
      `${imageRoot}/image-009.jpg`, `${imageRoot}/image-010.jpg`,
    ],
    [
      `${imageRoot}/image-011.jpg`, `${imageRoot}/image-012.jpg`,
      `${imageRoot}/image-013.jpg`, `${imageRoot}/image-014.jpg`,
      `${imageRoot}/image-015.jpg`, `${imageRoot}/image-016.jpg`,
      `${imageRoot}/image-017.jpg`, `${imageRoot}/image-018.jpg`,
      `${imageRoot}/image-019.jpg`, `${imageRoot}/image-020.jpg`,
    ],
    [
      `${imageRoot}/image-021.jpg`, `${imageRoot}/image-022.jpg`,
      `${imageRoot}/image-023.jpg`, `${imageRoot}/image-024.jpg`,
      `${imageRoot}/image-025.jpg`, `${imageRoot}/image-026.jpg`,
      `${imageRoot}/image-027.jpg`, `${imageRoot}/image-028.jpg`,
      `${imageRoot}/image-029.jpg`, `${imageRoot}/image-030.jpg`,
    ],
    [
      `${imageRoot}/image-031.jpg`, `${imageRoot}/image-032.jpg`,
      `${imageRoot}/image-033.jpg`, `${imageRoot}/image-034.jpg`,
      `${imageRoot}/image-035.jpg`, `${imageRoot}/image-036.jpg`,
      `${imageRoot}/image-037.jpg`, `${imageRoot}/image-038.jpg`,
      `${imageRoot}/image-039.jpg`, `${imageRoot}/image-040.jpg`,
    ],
    [
      `${imageRoot}/image-041.jpg`, `${imageRoot}/image-042.jpg`,
      `${imageRoot}/image-043.jpg`, `${imageRoot}/image-044.jpg`,
      `${imageRoot}/image-045.jpg`, `${imageRoot}/image-046.jpg`,
      `${imageRoot}/image-047.jpg`, `${imageRoot}/image-048.jpg`,
      `${imageRoot}/image-049.jpg`, `${imageRoot}/image-050.jpg`,
    ],
    [
      `${imageRoot}/image-051.jpg`, `${imageRoot}/image-052.jpg`,
      `${imageRoot}/image-053.jpg`, `${imageRoot}/image-054.jpg`,
      `${imageRoot}/image-055.jpg`, `${imageRoot}/image-056.jpg`,
      `${imageRoot}/image-057.jpg`, `${imageRoot}/image-058.jpg`,
      `${imageRoot}/image-059.jpg`, `${imageRoot}/image-060.jpg`,
    ],
    [
      `${imageRoot}/image-061.jpg`, `${imageRoot}/image-062.jpg`,
      `${imageRoot}/image-063.jpg`, `${imageRoot}/image-064.jpg`,
      `${imageRoot}/image-065.jpg`, `${imageRoot}/image-066.jpg`,
      `${imageRoot}/image-067.jpg`, `${imageRoot}/image-068.jpg`,
      `${imageRoot}/image-069.jpg`, `${imageRoot}/image-070.jpg`,
    ],
    [
      `${imageRoot}/image-071.jpg`, `${imageRoot}/image-072.jpg`,
      `${imageRoot}/image-073.jpg`, `${imageRoot}/image-074.jpg`,
      `${imageRoot}/image-075.jpg`, `${imageRoot}/image-076.jpg`,
      `${imageRoot}/image-077.jpg`, `${imageRoot}/image-078.jpg`,
      `${imageRoot}/image-079.jpg`, `${imageRoot}/image-080.jpg`,
    ],
    [
      `${imageRoot}/image-081.jpg`, `${imageRoot}/image-082.jpg`,
      `${imageRoot}/image-083.jpg`, `${imageRoot}/image-084.jpg`,
      `${imageRoot}/image-085.jpg`, `${imageRoot}/image-086.jpg`,
      `${imageRoot}/image-087.jpg`, `${imageRoot}/image-088.jpg`,
      `${imageRoot}/image-089.jpg`, `${imageRoot}/image-090.jpg`,
    ],
    [
      `${imageRoot}/image-091.jpg`, `${imageRoot}/image-092.jpg`,
      `${imageRoot}/image-093.jpg`, `${imageRoot}/image-094.jpg`,
      `${imageRoot}/image-095.jpg`, `${imageRoot}/image-096.jpg`,
      `${imageRoot}/image-097.jpg`, `${imageRoot}/image-098.jpg`,
      `${imageRoot}/image-099.jpg`, `${imageRoot}/image-100.jpg`,
    ],
  ], [imageRoot]);
  const images = useMemo(() => imageBatches.flat(), [imageBatches]);
  const [count, setCount] = useState(pageSize);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const loadingRef = useRef(false);
  const pendingIndex = useRef<number | null>(null);
  const previousTop = useRef(0);
  const preloadedImages = useRef(new Set<string>());
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const swipeStart = useRef<{x: number; y: number} | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    imageBatches[0].forEach(src => {
      preloadedImages.current.add(src);
      const image = new window.Image();
      image.src = src;
    });
  }, [imageBatches]);

  useEffect(() => {
    if (active !== null && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
  }, [active]);

  useEffect(() => {
    if (active === null) return;
    [-2, -1, 1, 2].forEach(offset => {
      const index = active + offset;
      if (index < 0 || index >= count) return;
      const src = images[index];
      if (preloadedImages.current.has(src)) return;
      preloadedImages.current.add(src);
      const image = new window.Image();
      image.fetchPriority = 'high';
      image.src = src;
    });
  }, [active, count, images]);

  function loadMore() {
    if (loadingRef.current || count >= imageCount) return;
    loadingRef.current = true;
    setLoading(true);
    const nextBatchIndex = count / pageSize;
    imageBatches[nextBatchIndex]?.forEach(src => {
      if (preloadedImages.current.has(src)) return;
      preloadedImages.current.add(src);
      const image = new window.Image();
      image.fetchPriority = 'high';
      image.src = src;
    });
    timer.current = window.setTimeout(() => {
      const nextCount = Math.min(count + pageSize, imageCount);
      setCount(nextCount);
      if (pendingIndex.current !== null && pendingIndex.current < nextCount) {
        setActive(pendingIndex.current);
        pendingIndex.current = null;
      }
      setLoading(false);
      loadingRef.current = false;
      timer.current = null;
    }, 800);
  }

  useEffect(() => {
    if (active !== null && active >= count - 3 && count < imageCount) {
      loadMore();
    }
  }, [active, count, loading]);

  useEffect(() => {
    const root = document.scrollingElement;
    if (!root) return;

    previousTop.current = root.scrollTop;
    const onScroll = () => {
      const bottom = root.scrollHeight - root.clientHeight;
      if (root.scrollTop > previousTop.current && Math.ceil(previousTop.current) < bottom && Math.ceil(root.scrollTop) >= bottom) {
        loadMore();
      }
      previousTop.current = root.scrollTop;
    };

    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, [count, loading]);

  function open(index: number, button: HTMLButtonElement) {
    opener.current = button;
    setActive(index);
  }

  function close() {
    dialog.current?.close();
  }

  function select(index: number) {
    const nextIndex = Math.max(0, Math.min(imageCount - 1, index));
    if (nextIndex >= count) {
      pendingIndex.current = nextIndex;
      loadMore();
      return;
    }
    setActive(nextIndex);
  }

  return (
    <section className={styles.demo} aria-label="100 张大图加载与相册交互演示">
      <div className={styles.grid}>
        {images.slice(0, count).map((src, index) => (
          <button key={src} type="button" className={styles.card} onClick={event => open(index, event.currentTarget)}>
            <WaitingImage src={src} index={index} eager={index >= count - pageSize} />
            <span>示例图片 {String(index + 1).padStart(3, '0')} · 点击预览</span>
          </button>
        ))}
        {loading && <div className={styles.pending}><span aria-hidden="true">♥</span> 正在加载下一页</div>}
      </div>
      <div className={styles.footer}>
        <button type="button" onClick={loadMore} disabled={loading || count === imageCount}>加载更多</button>
      </div>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="image-demo-title"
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
                if (index < 0 || index >= count) return null;
                return (
                  <button
                    key={index}
                    type="button"
                    className={styles.frame}
                    data-offset={offset}
                    onClick={() => offset !== 0 && select(index)}
                    aria-label={offset === 0 ? `当前图片 ${index + 1}` : `切换到图片 ${index + 1}`}
                    aria-current={offset === 0 ? 'true' : undefined}
                    tabIndex={offset === 0 ? 0 : -1}
                  >
                    <WaitingImage src={images[index]} index={index} eager={Math.abs(offset) <= 2} />
                  </button>
                );
              })}
            </div>
            <div className={styles.navigation}>
              <button type="button" onClick={() => select(active - 1)} disabled={active === 0} aria-label="上一张">&lt;</button>
              <button type="button" onClick={close} aria-label="关闭">×</button>
              <button type="button" onClick={() => select(active + 1)} disabled={active === imageCount - 1} aria-label="下一张">&gt;</button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}

import React, {useEffect, useMemo, useRef, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

const imageCount = 100;
const pageSize = 12;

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
  const imageUrl = useBaseUrl('/img/image-loading-demo/space-interlaced.png');
  const images = useMemo(() => Array.from({length: imageCount}, (_, index) =>
    `${imageUrl}?image=${String(index + 1).padStart(3, '0')}`,
  ), [imageUrl]);
  const [count, setCount] = useState(pageSize);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const loadingRef = useRef(false);
  const pendingIndex = useRef<number | null>(null);
  const previousTop = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const swipeStart = useRef<{x: number; y: number} | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (active !== null && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
  }, [active]);

  function loadMore() {
    if (loadingRef.current || count >= imageCount) return;
    loadingRef.current = true;
    setLoading(true);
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
      <div className={styles.heading}>
        <strong>100 张大图 · 触底加载与立体相册</strong>
        <span>本地 Adam7 隔行 PNG · 每页 12 张</span>
      </div>
      <div className={styles.grid}>
        {images.slice(0, count).map((src, index) => (
          <button key={src} type="button" className={styles.card} onClick={event => open(index, event.currentTarget)}>
            <WaitingImage src={src} index={index} />
            <span>示例图片 {String(index + 1).padStart(3, '0')} · 点击预览</span>
          </button>
        ))}
        {loading && <div className={styles.pending}><span aria-hidden="true">♥</span> 正在加载下一页</div>}
      </div>
      <div className={styles.footer}>
        <span aria-live="polite">
          {loading ? '正在加载下一页' : count === imageCount ? `已加载全部 ${imageCount} 张图片` : `已加载 ${count} / ${imageCount} 张 · 继续向下滚动加载`}
        </span>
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
            <div className={styles.dialogHeader}>
              <strong id="image-demo-title">图片 {String(active + 1).padStart(3, '0')} / {imageCount}</strong>
              <button type="button" onClick={close}>关闭</button>
            </div>
            <div className={styles.stage} role="group" aria-label="前后图片错位叠加预览">
              {[-2, -1, 0, 1, 2].map(offset => {
                const index = active + offset;
                if (index < 0 || index >= count) return null;
                const position = styles[`offset${offset}`];
                return (
                  <button
                    key={index}
                    type="button"
                    className={`${styles.frame} ${position}`}
                    onClick={() => offset !== 0 && select(index)}
                    aria-label={offset === 0 ? `当前图片 ${index + 1}` : `切换到图片 ${index + 1}`}
                    aria-current={offset === 0 ? 'true' : undefined}
                    tabIndex={offset === 0 ? 0 : -1}
                  >
                    <WaitingImage src={images[index]} index={index} eager={offset === 0} />
                  </button>
                );
              })}
            </div>
            <div className={styles.navigation}>
              <button type="button" onClick={() => select(active - 1)} disabled={active === 0}>上一张</button>
              <span>方向键、点击侧图或左右滑动切换</span>
              <button type="button" onClick={() => select(active + 1)} disabled={active === imageCount - 1}>下一张</button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}

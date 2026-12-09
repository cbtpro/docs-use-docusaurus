import React, {useEffect, useRef, useState} from 'react';
import styles from './styles.module.css';

const colors = [
  ['#fb923c', '#7c3aed'], ['#38bdf8', '#2563eb'],
  ['#34d399', '#0f766e'], ['#f472b6', '#be185d'],
  ['#facc15', '#ea580c'], ['#a78bfa', '#4338ca'],
];

const images = colors.map(([start, end], index) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
    <defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient></defs>
    <rect width="640" height="420" fill="url(#g)"/><circle cx="${160 + index * 45}" cy="130" r="72" fill="white" opacity=".35"/>
    <path d="M0 370 L160 210 280 320 410 170 640 370 V420 H0Z" fill="white" opacity=".45"/>
    <text x="32" y="65" font-family="sans-serif" font-size="30" fill="white">PHOTO 0${index + 1}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
});

function WaitingImage({index, eager = false}: {index: number; eager?: boolean}) {
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 700);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <span className={styles.image}>
      {!loaded && <span className={styles.cover} aria-hidden="true">♥</span>}
      {ready && (
        <img
          src={images[index]}
          alt={`示例图片 ${index + 1}`}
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
  const [count, setCount] = useState(3);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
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
    if (loading || count >= images.length || timer.current !== null) return;
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setCount(images.length);
      setLoading(false);
      timer.current = null;
    }, 800);
  }

  function open(index: number, button: HTMLButtonElement) {
    opener.current = button;
    setActive(index);
  }

  function close() {
    dialog.current?.close();
  }

  function select(step: number) {
    setActive(current => current === null ? null : Math.max(0, Math.min(count - 1, current + step)));
  }

  return (
    <section className={styles.demo} aria-label="图片加载与相册交互演示">
      <div className={styles.heading}>
        <strong>图片加载与相册演示</strong>
        <span>本地样例 · 地址和分页延迟为模拟</span>
      </div>
      <div
        className={styles.scroll}
        tabIndex={0}
        aria-label="示例作品列表，向下滚动加载"
        onScroll={event => {
          const root = event.currentTarget;
          const bottom = root.scrollHeight - root.clientHeight;
          if (root.scrollTop > previousTop.current && Math.ceil(previousTop.current) < bottom && Math.ceil(root.scrollTop) >= bottom) {
            loadMore();
          }
          previousTop.current = root.scrollTop;
        }}
      >
        <div className={styles.grid}>
          {images.slice(0, count).map((_, index) => (
            <button key={index} type="button" className={styles.card} onClick={event => open(index, event.currentTarget)}>
              <WaitingImage index={index} />
              <span>示例作品 0{index + 1} · 点击预览</span>
            </button>
          ))}
          {loading && <div className={styles.pending}><span aria-hidden="true">♥</span> 正在加载下一页</div>}
        </div>
      </div>
      <div className={styles.footer}>
        <span aria-live="polite">{loading ? '正在加载下一页' : count === images.length ? '已加载全部作品' : '滚动到列表底部，或点击加载更多'}</span>
        <button type="button" onClick={loadMore} disabled={loading || count === images.length}>加载更多</button>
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
          if (event.key === 'ArrowLeft') { event.preventDefault(); select(-1); }
          if (event.key === 'ArrowRight') { event.preventDefault(); select(1); }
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
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(touch.clientY - start.y)) select(dx < 0 ? 1 : -1);
        }}
      >
        {active !== null && (
          <>
            <div className={styles.dialogHeader}>
              <strong id="image-demo-title">示例作品 0{active + 1} / 0{count}</strong>
              <button type="button" onClick={close}>关闭</button>
            </div>
            <WaitingImage key={active} index={active} eager />
            <div className={styles.navigation}>
              <button type="button" onClick={() => select(-1)} disabled={active === 0}>上一张</button>
              <span>方向键或左右滑动切换</span>
              <button type="button" onClick={() => select(1)} disabled={active === count - 1}>下一张</button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}

import React, {useEffect, useRef, useState, type ReactNode} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';
import {createFrameActivity} from './frameActivity';

const versions = {
  workbuddy: 'WorkBuddy',
  trae: 'Trae',
  chatgpt: 'ChatGPT',
  deepseek: 'DeepSeek',
};

type Props = {version: keyof typeof versions};

export default function AnatomyZipper({version}: Props) {
  const [height, setHeight] = useState(760);
  const [active, setActive] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const src = useBaseUrl(`/demos/anatomy-zipper/${version}/`);
  useEffect(() => {
    const activity = createFrameActivity(setActive, (callback, delay) => {
      const timer = window.setTimeout(callback, delay);
      return () => window.clearTimeout(timer);
    });
    const syncVisibility = () => activity.setVisible(!document.hidden);
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    const intersection = typeof IntersectionObserver === 'undefined' ? null
      : new IntersectionObserver(([entry]) => activity.setNear(entry.isIntersecting), {rootMargin: '240px 0px'});
    if (intersection && root.current) intersection.observe(root.current);
    else activity.setNear(true);
    return () => {
      activity.dispose();
      intersection?.disconnect();
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, []);
  useEffect(() => () => {
    observer.current?.disconnect();
    observer.current = null;
  }, [active]);
  function fitFrame() {
    observer.current?.disconnect();
    const doc = frame.current?.contentDocument;
    const content = doc?.querySelector('main, .iso-page');
    if (!content || !doc?.defaultView) return;
    const view = doc.defaultView;
    const measure = () => {
      // Read the original layout; resize only the outer iframe, never its document.
      const margin = view.getComputedStyle(content);
      const size = content.getBoundingClientRect().height
        + (parseFloat(margin.marginTop) || 0) + (parseFloat(margin.marginBottom) || 0);
      setHeight(Math.max(250, Math.min(2400, Math.ceil(size + 2))));
    };
    observer.current = new ResizeObserver(measure);
    observer.current.observe(content);
    measure();
  }
  return <div ref={root} className={styles.demo} data-anatomy-version={version}>
    <div className={styles.toolbar}>
      <a href={src} target="_blank" rel="noopener noreferrer">独立打开原版 ↗</a>
    </div>
    <div className={styles.stage} style={{height}}>
      {active ? <iframe ref={frame} className={styles.frame}
        src={src} title={`${versions[version]} 原版拉链 SVG 交互模型`}
        loading="lazy" onLoad={fitFrame} />
        : <div className={styles.placeholder}>滚动到此处加载 {versions[version]} 演示</div>}
    </div>
  </div>;
}

export function ScreenshotGrid({children}: {children: ReactNode}) {
  return <div className={styles.screenshots}>{children}</div>;
}

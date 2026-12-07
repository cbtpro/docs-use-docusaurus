import React, {useEffect, useRef, useState, type ReactNode} from 'react';
import {useLocation} from '@docusaurus/router';
import ImageGallery from './ImageGallery';
import ReadingOutline, {type OutlineProps} from './ReadingOutline';
type Props = {children: ReactNode; outline?: Omit<OutlineProps, 'compact' | 'className'>};
import {revealHash} from './articleDom';
import './reading.css';

export default function ArticleReading({children, outline}: Props) {
  const {pathname} = useLocation();
  return <ReadingContent key={pathname} outline={outline}>{children}</ReadingContent>;
}

function ReadingContent({children, outline}: Props) {
  const {hash} = useLocation();
  const root = useRef<HTMLDivElement>(null);
  const [article, setArticle] = useState<HTMLElement | null>(null);
  const [status, setStatus] = useState('');
  useEffect(() => {
    setArticle(root.current?.querySelector<HTMLElement>('.markdown') ?? null);
    revealHash();
    const sync = () => revealHash();
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, [hash]);
  const share = async () => {
    try {await navigator.clipboard.writeText(window.location.href); setStatus('阅读位置链接已复制');}
    catch {setStatus('请从地址栏复制当前链接');}
  };
  return <div ref={root} data-reading-article="">
    {outline && <ReadingOutline {...outline} compact/>}
    <div className="article-reading-actions">
      <span role="status">{status}</span>
      <button type="button" onClick={share} aria-label="复制当前阅读位置链接">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m10 13 4-4m-6 6-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 2 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/></svg>
        复制阅读位置
      </button>
    </div>
    {children}
    {article && <ImageGallery article={article}/>}
  </div>;
}

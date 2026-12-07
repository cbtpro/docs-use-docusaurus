import React, {useEffect, useId, useRef, useState, type MouseEvent} from 'react';
import {useLocation} from '@docusaurus/router';
import {revealHeading, headingOffset, isRevealingHeading} from './articleDom';
import './reading.css';

type Item = {id: string; value: string; level: number};
type Node = Item & {children: Node[]; depth: number};
export type OutlineProps = {toc: readonly Item[]; className?: string; minHeadingLevel?: number; maxHeadingLevel?: number; compact?: boolean};

function buildTree(items: readonly Item[], min: number, max: number) {
  const roots: Node[] = [], parents: Node[] = [];
  for (const item of items.filter(({level}) => level >= min && level <= max)) {
    while (parents.length && parents[parents.length - 1].level >= item.level) parents.pop();
    const node: Node = {...item, children: [], depth: parents.length};
    (parents.length ? parents[parents.length - 1].children : roots).push(node);
    parents.push(node);
  }
  return roots;
}

export default function ReadingOutline({toc, className = '', minHeadingLevel = 2, maxHeadingLevel = 4, compact = false}: OutlineProps) {
  const {pathname} = useLocation();
  const [current, setCurrent] = useState('');
  const [active, setActive] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [rail, setRail] = useState({path: '', start: 0, end: 0});
  const sectionId = useId();
  const navigation = useRef(0);
  const items = toc.filter(({level}) => level >= minHeadingLevel && level <= maxHeadingLevel);
  const signature = items.map(({id}) => id).join('\n');
  const tree = buildTree(toc, minHeadingLevel, maxHeadingLevel);

  useEffect(() => {
    setOpen(false); setCurrent(''); setActive([]);
    const wide = window.matchMedia('(min-width: 997px)');
    let frame = 0, timer: ReturnType<typeof setTimeout> | undefined;
    let fromScroll = false, lastWrite = 0;
    let positions: {id: string; top: number; bottom: number; anchor: number}[] | undefined;
    const offset = headingOffset;
    const enabled = () => compact ? !wide.matches : wide.matches;
    const measure = () => {
      const limit = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      return items.flatMap(({id}) => {
        const element = document.getElementById(id);
        if (!element?.getClientRects().length) return [];
        const box = element.getBoundingClientRect(), top = box.top + window.scrollY;
        return [{id, top, bottom: box.bottom + window.scrollY, anchor: Math.max(0, Math.min(limit, top - offset()))}];
      });
    };
    const reflect = (id: string) => {
      if (!id || isRevealingHeading() || document.querySelector('dialog[open]')) return;
      // Returning to an article without a valid chapter must keep its clean URL.
      if (window.scrollY === 0 && !window.location.hash) return;
      const url = new URL(window.location.href); url.hash = id;
      if (url.href !== window.location.href) window.history.replaceState({...window.history.state}, '', url);
      lastWrite = performance.now();
    };
    const update = () => {
      frame = 0;
      if (!enabled()) return;
      const headings = positions ??= measure();
      if (!headings.length) return;
      const y = window.scrollY, limit = document.documentElement.scrollHeight - window.innerHeight;
      let hash = ''; try {hash = decodeURIComponent(window.location.hash.slice(1));} catch { /* Ignore malformed fragments. */ }
      const anchor = headings.find(({id, anchor}) => id === hash && Math.abs(y - anchor) <= 3);
      const bottom = limit > 3 && y >= limit - 6;
      const nearest = headings.filter(({top}) => top <= y + offset() + 16).at(-1) ?? headings[0];
      const primary = anchor ?? (bottom ? headings.at(-1)! : nearest);
      const visible = headings.filter(({top, bottom: end}) => top >= y + 20 && end <= y + window.innerHeight * .6).map(({id}) => id);
      if (!visible.includes(primary.id)) visible.push(primary.id);
      setCurrent(primary.id);
      setActive((previous) => previous.join('\n') === visible.join('\n') ? previous : visible);
      if (fromScroll) {
        clearTimeout(timer);
        const delay = Math.max(0, 180 - (performance.now() - lastWrite));
        timer = setTimeout(() => reflect(primary.id), delay);
      }
      fromScroll = false;
    };
    const schedule = () => {if (!frame) frame = requestAnimationFrame(update);};
    const scroll = () => {fromScroll = document.documentElement.style.overflow !== 'hidden'; schedule();};
    const invalidate = () => {positions = undefined; schedule();};
    const location = () => {clearTimeout(timer); fromScroll = false; invalidate();};
    const resize = new ResizeObserver(invalidate);
    const article = document.querySelector<HTMLElement>('[data-reading-article] .markdown');
    if (article) resize.observe(article);
    window.addEventListener('scroll', scroll, {passive: true});
    window.addEventListener('resize', invalidate);
    window.addEventListener('hashchange', location);
    window.addEventListener('popstate', location);
    wide.addEventListener('change', invalidate);
    document.addEventListener('toggle', invalidate, true);
    document.addEventListener('load', invalidate, true);
    schedule();
    return () => {
      clearTimeout(timer); cancelAnimationFrame(frame); resize.disconnect();
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', invalidate);
      window.removeEventListener('hashchange', location);
      window.removeEventListener('popstate', location);
      wide.removeEventListener('change', invalidate);
      document.removeEventListener('toggle', invalidate, true);
      document.removeEventListener('load', invalidate, true);
    };
  }, [pathname, signature, compact]);

  useEffect(() => {
    if (!content.current || !panel.current || (compact && !open)) return;
    const container = content.current, viewport = panel.current;
    const measure = () => {
      const origin = container.getBoundingClientRect();
      const links = Array.from(container.querySelectorAll<HTMLAnchorElement>('a[data-outline-id]'));
      const segments = links.map((link) => {
        const rect = link.getBoundingClientRect(), style = getComputedStyle(link);
        return {id: link.dataset.outlineId!, x: 1 + Number(link.dataset.depth) * 12,
          top: rect.top - origin.top + parseFloat(style.paddingTop), bottom: rect.bottom - origin.top - parseFloat(style.paddingBottom)};
      });
      const visible = segments.filter(({id}) => active.includes(id));
      setRail({path: segments.map((row, i) => `${i ? 'L' : 'M'}${row.x},${row.top}L${row.x},${row.bottom}`).join(' '),
        start: visible[0]?.top ?? 0, end: visible.at(-1)?.bottom ?? 0});
      const selected = segments.find(({id}) => id === current);
      if (selected && (selected.top < viewport.scrollTop || selected.bottom > viewport.scrollTop + viewport.clientHeight)) {
        viewport.scrollTo({top: (selected.top + selected.bottom - viewport.clientHeight) / 2,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
      }
    };
    measure();
    const observer = new ResizeObserver(measure); observer.observe(container);
    return () => observer.disconnect();
  }, [signature, current, active, compact, open]);

  useEffect(() => {
    if (!compact || !open) return;
    const outside = (event: PointerEvent) => {if (event.target instanceof Node && !nav.current?.contains(event.target)) setOpen(false);};
    const escape = (event: KeyboardEvent) => {if (event.key === 'Escape') {setOpen(false); toggle.current?.focus();}};
    document.addEventListener('pointerdown', outside); window.addEventListener('keydown', escape);
    return () => {document.removeEventListener('pointerdown', outside); window.removeEventListener('keydown', escape);};
  }, [compact, open]);

  const share = async () => {
    try {await navigator.clipboard.writeText(window.location.href); setShareStatus('当前章节链接已复制');}
    catch {setShareStatus('请从地址栏复制当前链接');}
  };
  const shareButton = <button type="button" className="article-outline-share" aria-label="复制当前章节链接" title={shareStatus || '复制当前章节链接'} onClick={share}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m9 15 6-6M7 17l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4 8a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1"/></svg>
  </button>;
  const navigate = async (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const heading = document.getElementById(id);
    if (!heading) return;
    event.preventDefault();
    const request = ++navigation.current;
    setOpen(false);
    await revealHeading(heading);
    if (!heading.isConnected || request !== navigation.current) return;
    const url = new URL(window.location.href); url.hash = id;
    if (url.href !== window.location.href) window.history.pushState({...window.history.state}, '', url);
    if (event.detail === 0) {
      if (!heading.hasAttribute('tabindex')) {heading.tabIndex = -1; heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), {once: true});}
      heading.focus({preventScroll: true});
    }
    const offset = headingOffset();
    window.scrollTo({top: heading.getBoundingClientRect().top + window.scrollY - offset,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    setCurrent(id);
  };
  const list = (nodes: Node[], root = false): React.ReactNode => <ol className={`article-outline-list ${root ? 'article-outline-list--root' : ''}`}>
    {nodes.map((node) => <li key={node.id}>
      <a className="article-outline-link" href={`#${encodeURIComponent(node.id)}`} data-outline-id={node.id} data-depth={node.depth}
        data-active={active.includes(node.id) ? '' : undefined} aria-current={node.id === current ? 'location' : undefined}
        data-last={node.id === items.at(-1)?.id ? '' : undefined} onClick={(event) => navigate(event, node.id)}
        dangerouslySetInnerHTML={{__html: node.value}}/>
      {node.children.length > 0 && list(node.children)}
    </li>)}
  </ol>;
  if (!tree.length) return null;
  const title = items.find(({id}) => id === current)?.value ?? '';
  return <nav ref={nav} className={`article-outline ${compact ? 'article-outline--compact' : 'article-outline--desktop'} ${className}`} aria-label={compact ? '本页目录' : '目录'}>
    {compact ? <button ref={toggle} type="button" className="article-outline-toggle" aria-expanded={open} aria-controls={sectionId} onClick={() => setOpen(!open)}>
      {open ? <>
        <span>本页目录</span><span className="article-outline-chevron" aria-hidden="true"/>
        <span className="article-outline-current" dangerouslySetInnerHTML={{__html: title}}/>
      </> : <>
        <span className="article-outline-title-icon" aria-hidden="true"/><span className="article-outline-label">本页目录</span>
        <span className="article-outline-current" dangerouslySetInnerHTML={{__html: title}}/>
        <span className="article-outline-chevron" aria-hidden="true"/>
      </>}
    </button> : <div className="article-outline-heading"><p className="article-outline-title"><span className="article-outline-title-icon"/>目录</p>{shareButton}</div>}
    <span className="reading-visually-hidden" role="status">{shareStatus}</span>
    <div id={sectionId} className="article-outline-frame" hidden={compact && !open}>
      <div ref={panel} className="article-outline-panel"><div ref={content} className="article-outline-content">
        <svg className="article-outline-rail" aria-hidden="true"><path d={rail.path}/></svg>
        <svg className="article-outline-rail article-outline-rail-active" aria-hidden="true" style={{clipPath: `inset(${rail.start}px 0 calc(100% - ${rail.end}px) 0)`}}><path d={rail.path}/></svg>
        {list(tree, true)}
      </div></div>
      {compact && shareButton}
    </div>
  </nav>;
}

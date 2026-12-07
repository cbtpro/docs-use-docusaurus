import React, {useEffect, useRef, useState} from 'react';
import type {SimulationNodeDatum} from 'd3';
import {colors, terms, relations, neighbors, type Term} from './data';
import styles from './styles.module.css';
type Node = Term & SimulationNodeDatum;
export default function Network({selected, onSelect}: {selected: string; onSelect: (id: string) => void}) {
  const svg = useRef<SVGSVGElement>(null);
  const controller = useRef<{scale: (factor: number) => void; reset: () => void; focus: (id: string) => void} | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [containerWidth, setWidth] = useState(600);
  // Grow the virtual canvas with the vocabulary, preserving space per label.
  const density = Math.max(1, Math.sqrt(terms.length / 32));
  const width = Math.round(containerWidth * density);
  const height = Math.round(520 * density);
  const currentSelection = useRef(selected);
  currentSelection.current = selected;
  useEffect(() => {
    if (!svg.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    observer.observe(svg.current);
    return () => observer.disconnect();
  }, []);
  const callback = useRef(onSelect);
  callback.current = onSelect;
  useEffect(() => {
    let disposed = false, cleanup = () => {};
    void import('d3').then(d3 => {
      if (disposed || !svg.current) return;
      const element = svg.current, root = d3.select(element);
      const nodes: Node[] = terms.map(term => ({...term}));
      const links = relations.map(([source, target, reason]) => ({source, target, reason}));
      const simulation = d3.forceSimulation(nodes)
        .force('link', d3.forceLink<Node, typeof links[number]>(links).id(d => d.id).distance(95))
        .force('charge', d3.forceManyBody().strength(-65))
        .force('center', d3.forceCenter(width / 2, height / 2))
        .force('collision', () => {
          // Rectangular labels pack better than large collision circles in narrow columns.
          for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i], b = nodes[j], dx = b.x! - a.x!, dy = b.y! - a.y!;
            const overlapX = (a.id.length + b.id.length) * 6 + 26 - Math.abs(dx);
            const overlapY = 39 - Math.abs(dy);
            if (overlapX <= 0 || overlapY <= 0) continue;
            if (overlapX < overlapY) {
              const shift = (Math.sign(dx) || 1) * overlapX / 2;
              a.x! -= shift; b.x! += shift;
            } else {
              const shift = (Math.sign(dy) || 1) * overlapY / 2;
              a.y! -= shift; b.y! += shift;
            }
          }
          for (const d of nodes) {
            const half = d.id.length * 6 + 15;
            d.x = Math.max(half, Math.min(width - half, d.x!));
            d.y = Math.max(24, Math.min(height - 24, d.y!));
          }
        })
        .force('x', d3.forceX(width / 2).strength(.035))
        .force('y', d3.forceY(height / 2).strength(.05)).stop();
      simulation.tick(450);
      const viewport = root.append('g');
      const lines = viewport.append('g').selectAll('line').data(links).join('line')
        .attr('stroke', 'var(--ifm-color-emphasis-400)').attr('stroke-width', 1.5);
      lines.append('title').text(d => d.reason);
      const groups = viewport.append('g').selectAll<SVGGElement, Node>('g').data(nodes).join('g')
        .attr('data-term', d => d.id).attr('role', 'button').attr('tabindex', 0)
        .attr('aria-label', d => `查看${d.id}的关系`).style('cursor', 'pointer')
        .on('click', (event, d) => {if (!event.defaultPrevented) callback.current(d.id);})
        .on('keydown', (event, d) => {if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); callback.current(d.id);}});
      groups.append('rect').attr('x', d => -(d.id.length * 12 + 20) / 2).attr('y', -17)
        .attr('width', d => d.id.length * 12 + 20).attr('height', 34).attr('rx', 17)
        .attr('fill', 'var(--ifm-background-surface-color)').attr('stroke', d => colors[d.category]);
      groups.append('text').text(d => d.id).attr('text-anchor', 'middle').attr('dy', '.35em')
        .attr('fill', 'var(--ifm-font-color-base)').attr('font-size', 12).style('pointer-events', 'none');
      function draw() {
        // Keep isolated nodes in the viewport too; forceLink only knows connected nodes.
        for (const d of nodes) {const half = d.id.length * 6 + 15; d.x = Math.max(half, Math.min(width - half, d.x!)); d.y = Math.max(28, Math.min(height - 28, d.y!));}
        groups.attr('transform', d => `translate(${d.x},${d.y})`);
        lines.attr('x1', d => (d.source as unknown as Node).x!).attr('y1', d => (d.source as unknown as Node).y!)
          .attr('x2', d => (d.target as unknown as Node).x!).attr('y2', d => (d.target as unknown as Node).y!);
      }
      draw();
      highlight(element, currentSelection.current);
      groups.call(d3.drag<SVGGElement, Node>().on('drag', (event, d) => {d.x = event.x; d.y = event.y; draw();}));
      const zoom = d3.zoom<SVGSVGElement, unknown>().scaleExtent([.6, 4])
        .filter(event => event.type !== 'wheel' && event.type !== 'dblclick' && !event.button)
        .on('zoom', event => viewport.attr('transform', event.transform.toString()));
      root.call(zoom);
      const reset = () => root.call(zoom.transform, d3.zoomIdentity);
      const focus = (id: string) => {
        if (!id) {reset(); return;}
        const related = new Set([id, ...neighbors(id).map(term => term.id)]);
        const visible = nodes.filter(node => related.has(node.id));
        if (!visible.length) return;
        const minX = Math.min(...visible.map(node => node.x! - node.id.length * 6 - 25));
        const maxX = Math.max(...visible.map(node => node.x! + node.id.length * 6 + 25));
        const minY = Math.min(...visible.map(node => node.y! - 40));
        const maxY = Math.max(...visible.map(node => node.y! + 40));
        const scale = Math.min(3, width / (maxX - minX), height / (maxY - minY));
        root.call(zoom.transform, d3.zoomIdentity.translate(width / 2, height / 2)
          .scale(scale).translate(-(minX + maxX) / 2, -(minY + maxY) / 2));
      };
      controller.current = {scale: factor => root.call(zoom.scaleBy, factor), reset, focus};
      focus(currentSelection.current);
      cleanup = () => {simulation.stop(); controller.current = undefined; root.on('.zoom', null); viewport.remove();};
    }).catch(() => {if (!disposed) setFailed(true);});
    return () => {disposed = true; cleanup();};
  }, [width, height]);
  useEffect(() => {
    if (!svg.current) return;
    highlight(svg.current, selected);
    controller.current?.focus(selected);
  }, [selected]);
  return <>
    <div className={styles.toolbar}><div>
      <button type="button" title="放大" aria-label="放大关系图" onClick={() => controller.current?.scale(1.2)}>＋</button>
      <button type="button" title="缩小" aria-label="缩小关系图" onClick={() => controller.current?.scale(.8)}>−</button>
      <button type="button" title="复位" aria-label="复位关系图" onClick={() => {controller.current?.reset(); callback.current('');}}>↺</button>
    </div></div>
    {failed && <p role="status">关系图暂时无法加载，可使用下方词条列表。</p>}
    <svg ref={svg} viewBox={`0 0 ${width} ${height}`} className={styles.network} aria-label="互联网黑话关系网" />
  </>;
}

function highlight(svg: SVGSVGElement, selected: string) {
  const related = new Set([selected, ...neighbors(selected).map(d => d.id)]);
  svg.querySelectorAll<SVGGElement>('[data-term]').forEach(node => {
    node.style.opacity = !selected || related.has(node.dataset.term!) ? '1' : '.3';
    node.querySelector('rect')?.setAttribute('stroke-width', node.dataset.term === selected ? '3' : '1.3');
  });
}

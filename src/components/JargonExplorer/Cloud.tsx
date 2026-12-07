import React, {useEffect, useRef, useState} from 'react';
import {colors, terms} from './data';
import styles from './styles.module.css';

export default function Cloud({onSelect}: {onSelect: (id: string) => void}) {
  const host = useRef<HTMLDivElement>(null);
  const callback = useRef(onSelect);
  callback.current = onSelect;
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState(false);
  const pause = useRef(false);
  pause.current = paused;
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    void Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js')]).then(([T, {OrbitControls}]) => {
      if (disposed || !host.current) return;
      const root = host.current;
      let renderer: InstanceType<typeof T.WebGLRenderer>;
      try {renderer = new T.WebGLRenderer({alpha: true, antialias: true});}
      catch {setError(true); return;}
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.domElement.setAttribute('aria-hidden', 'true');
      root.prepend(renderer.domElement);
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(40, 1, .1, 100);
      camera.position.z = 4.4;
      // Keep pointer capture on the canvas: labels must receive their own clicks.
      const controls = new OrbitControls(camera, renderer.domElement);
      // Leave vertical touch gestures available for reading the article.
      root.style.touchAction = 'pan-y';
      renderer.domElement.style.touchAction = 'pan-y';
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.autoRotateSpeed = .55;
      const geometry = new T.SphereGeometry(1.02, 24, 12);
      const material = new T.MeshBasicMaterial({color: '#8c9cae', wireframe: true, transparent: true, opacity: .07});
      scene.add(new T.Mesh(geometry, material));
      const labels = terms.map((term, i) => {
        const y = 1 - 2 * (i + .5) / terms.length;
        const radius = Math.sqrt(1 - y * y), angle = i * Math.PI * (3 - Math.sqrt(5));
        const point = new T.Vector3(radius * Math.cos(angle), y, radius * Math.sin(angle));
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = term.id;
        button.className = styles.word; button.style.color = colors[term.category];
        // The complete keyboard-accessible list is rendered by React below.
        button.tabIndex = -1;
        button.onclick = () => callback.current(term.id);
        root.append(button);
        return {point, button};
      });
      let width = 0, height = 0, frame = 0, visible = false;
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (motion.matches) setPaused(true);
      const motionChanged = () => {if (motion.matches) setPaused(true);};
      motion.addEventListener('change', motionChanged);
      const draw = () => {
        camera.updateMatrixWorld();
        const direction = camera.position.clone().normalize();
        const occupied: {x: number; y: number; w: number}[] = [];
        const projected = labels.map(label => {
          const p = label.point.clone().project(camera);
          return {...label, x: (p.x + 1) * width / 2, y: (1 - p.y) * height / 2, depth: p.z, front: label.point.dot(direction)};
        }).sort((a, b) => a.depth - b.depth);
        for (const {button, y, front, ...point} of projected) {
          const x = Math.max(button.offsetWidth / 2 + 4, Math.min(width - button.offsetWidth / 2 - 4, point.x));
          const w = button.offsetWidth;
          const hidden = occupied.some(p => Math.abs(p.x - x) < (p.w + w) / 2 + 3 && Math.abs(p.y - y) < 27);
          button.style.visibility = hidden ? 'hidden' : 'visible';
          button.style.left = `${x}px`; button.style.top = `${y}px`;
          button.style.opacity = String(.4 + .6 * (front + 1) / 2);
          if (!hidden) occupied.push({x, y, w});
        }
        renderer.render(scene, camera);
      };
      const resize = new ResizeObserver(() => {
        width = root.clientWidth; height = root.clientHeight;
        if (!width || !height) return;
        renderer.setSize(width, height); camera.aspect = width / height;
        camera.position.setLength(Math.max(4.4, height / (Math.max(120, width - 100) * Math.tan(Math.PI / 9))));
        camera.updateProjectionMatrix(); draw();
      });
      resize.observe(root);
      controls.addEventListener('change', draw);
      const run = () => {
        cancelAnimationFrame(frame);
        if (disposed || !visible || document.hidden) return;
        let last = 0;
        const tick = (now: number) => {
          controls.autoRotate = !pause.current && !root.matches(':hover, :focus-within');
          if (controls.autoRotate && now - last >= 1000 / 24) {controls.update(); last = now;}
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      };
      const visibility = new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; run();});
      visibility.observe(root);
      document.addEventListener('visibilitychange', run);
      cleanup = () => {
        cancelAnimationFrame(frame); resize.disconnect(); visibility.disconnect();
        document.removeEventListener('visibilitychange', run); motion.removeEventListener('change', motionChanged); controls.removeEventListener('change', draw); controls.dispose();
        geometry.dispose(); material.dispose(); renderer.dispose();
        renderer.domElement.remove(); labels.forEach(({button}) => button.remove());
      };
    }).catch(() => {if (!disposed) setError(true);});
    return () => {disposed = true; cleanup();};
  }, []);
  return <>
    <div className={styles.toolbar}><button type="button" title={paused ? '继续旋转' : '暂停旋转'} aria-label={paused ? '继续旋转' : '暂停旋转'} onClick={() => setPaused(!paused)} aria-pressed={paused}>{paused ? '▶' : 'Ⅱ'}</button></div>
    <div ref={host} className={styles.cloud} aria-label="三维黑话词云">{error && <p>当前浏览器无法显示 3D 词云，可使用下方词条列表。</p>}</div>
  </>;
}

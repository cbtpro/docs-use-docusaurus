import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const outputDirectory = fileURLToPath(new URL('../static/img/image-loading-demo/', import.meta.url));
const palettes = [
  ['#f97316', '#7c3aed', '#ffdd91'], ['#0ea5e9', '#1e3a8a', '#fef08a'],
  ['#10b981', '#134e4a', '#fde68a'], ['#ec4899', '#4c1d95', '#fbcfe8'],
  ['#eab308', '#7c2d12', '#fff7ae'], ['#8b5cf6', '#1e1b4b', '#c4b5fd'],
  ['#14b8a6', '#164e63', '#fed7aa'], ['#ef4444', '#581c87', '#fde68a'],
  ['#3b82f6', '#312e81', '#fca5a5'], ['#84cc16', '#365314', '#fef3c7'],
];

function randomGenerator(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

await mkdir(outputDirectory, {recursive: true});

for (let index = 0; index < 100; index++) {
  const [sky, ground, sun] = palettes[index % palettes.length];
  const random = randomGenerator(index + 1);
  const horizon = 470 + Math.floor(random() * 260);
  const details = Array.from({length: 720}, () => {
    const x = Math.floor(random() * 1600);
    const y = Math.floor(random() * 1200);
    const length = 4 + Math.floor(random() * 42);
    const rise = Math.floor(random() * 18) - 9;
    const opacity = (0.08 + random() * 0.3).toFixed(2);
    return `<path d="M${x} ${y}l${length} ${rise}" stroke="#fff" stroke-opacity="${opacity}" stroke-width="${random() > 0.8 ? 2 : 1}"/>`;
  }).join('');
  const stars = Array.from({length: 70}, () => {
    const x = Math.floor(random() * 1600);
    const y = Math.floor(random() * horizon);
    const radius = (1 + random() * 3).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="${radius}" fill="#fff" opacity="${(0.25 + random() * 0.6).toFixed(2)}"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200">
<defs>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${ground}"/></linearGradient>
  <radialGradient id="sun"><stop stop-color="${sun}" stop-opacity=".95"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="1200" fill="url(#sky)"/>
<circle cx="${250 + Math.floor(random() * 1100)}" cy="${170 + Math.floor(random() * 230)}" r="290" fill="url(#sun)"/>
${stars}
<path d="M0 ${horizon + 180}L${Math.floor(random() * 400)} ${horizon - 90}L${Math.floor(450 + random() * 350)} ${horizon + 70}L${Math.floor(900 + random() * 300)} ${horizon - 130}L1600 ${horizon + 140}V1200H0Z" fill="${ground}" opacity=".72"/>
<path d="M0 ${horizon + 330}Q400 ${horizon + 60} 780 ${horizon + 300}T1600 ${horizon + 230}V1200H0Z" fill="#111827" opacity=".3"/>
<path d="M0 ${horizon + 480}Q450 ${horizon + 190} 850 ${horizon + 430}T1600 ${horizon + 370}V1200H0Z" fill="#0f172a" opacity=".34"/>
<g fill="none" stroke-linecap="round">${details}</g>
<text x="52" y="1120" fill="#fff" fill-opacity=".72" font-family="sans-serif" font-size="30" letter-spacing="8">IMAGE ${String(index + 1).padStart(3, '0')} · 1600 × 1200</text>
</svg>`;
  await writeFile(path.join(outputDirectory, `image-${String(index + 1).padStart(3, '0')}.svg`), svg);
}

console.log('Generated 100 high-resolution SVG images.');

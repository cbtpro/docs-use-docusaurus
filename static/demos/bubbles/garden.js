// Paint the distant, out-of-focus garden once per resize or change of light.
function gardenTexture(width, height, scene) {
  const canvas = document.createElement('canvas');
  const ratio = Math.min(1.25, 1550 / Math.max(width, height));
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  const w = canvas.width,
    h = canvas.height,
    s = Math.min(w, h);
  let seed = 321;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const [top, bottom, cool, leaf, glow, warm, light] = [
    ['#103942', '#021523', '#228c8d', '#65946b', '#ffe6ae', '#ffc36d', '#83e6e9'],
    ['#552e53', '#17182f', '#ad5584', '#e08975', '#ffe2af', '#ffaf65', '#ffa4db'],
    ['#161b4f', '#060e24', '#3556a8', '#6951a0', '#97daff', '#c19bff', '#64cffe'],
  ][scene];
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, top);
  sky.addColorStop(1, bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  function spot(x, y, r, color, alpha, hardness = 0) {
    const g = ctx.createRadialGradient(x, y, r * hardness, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  spot(0.1 * w, 0.43 * h, 0.54 * h, cool, 0.56);
  spot(0.76 * w, 0.21 * h, 0.68 * h, leaf, 0.79);
  spot(0.84 * w, 0.09 * h, 0.41 * h, warm, 0.52);
  // A canopy broken up into clusters at different focal distances.
  for (let i = 0; i < 110; i++) {
    const x = random() * w,
      y = random() * h;
    const sunny = x / w - (0.25 * y) / h > 0.47;
    const color = random() < 0.57 ? bottom : sunny ? leaf : cool;
    for (let j = 0; j < 7; j++) {
      spot(
        x + (random() - 0.5) * s * 0.34,
        y + (random() - 0.5) * s * 0.39,
        (0.024 + random() ** 2 * 0.165) * s,
        color,
        0.045 + random() * 0.19,
      );
    }
  }
  ctx.globalCompositeOperation = 'lighter';
  const sunX = 0.845 * w,
    sunY = 0.105 * h;
  spot(sunX, sunY, 0.44 * s, glow, 0.25);
  spot(sunX - 0.09 * s, sunY + 0.09 * s, 0.18 * s, glow, 0.22);
  for (let i = 0; i < 28; i++) {
    ctx.save();
    ctx.translate(sunX + 0.04 * s * (random() - 0.5), sunY);
    ctx.rotate(0.27 + random() * 0.95);
    ctx.scale(0.011 + random() ** 3 * 0.115, 1);
    spot(0, s * 0.22, s * (0.34 + 0.64 * random()), glow, 0.012 + random() * 0.048);
    ctx.restore();
  }
  // Vary the edge softness and hue of individual bokeh discs.
  for (let i = 0; i < 160; i++) {
    const x = random() * w,
      y = random() * h,
      u = x / w,
      v = y / h;
    const r = (0.006 + 0.068 * random() ** 2) * s;
    const weight = 0.15 + 0.85 * Math.min(1, Math.abs(u - 0.47) * 2 + 0.46 - v * 0.75);
    const color = u - 0.34 * v > 0.4 ? (random() < 0.37 ? glow : warm) : random() < 0.6 ? cool : light;
    const alpha = weight * (0.024 + random() ** 3 * 0.29);
    spot(x, y, r * 1.9, color, alpha * 0.54);
    spot(x, y, r, color, alpha, random() ** 2 * 0.92);
  }
  for (let i = 0; i < 30; i++) {
    const x = sunX + (random() - 0.5) * s * 0.51,
      y = sunY + (random() - 0.5) * s * 0.42;
    spot(x, y, (0.009 + random() * 0.046) * s, glow, 0.03 + random() ** 2 * 0.23, random() * 0.75);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, '#02091769');
  shade.addColorStop(0.2, '#02091700');
  shade.addColorStop(0.63, '#0209170a');
  shade.addColorStop(1, '#02091797');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
  // Subtle grain keeps gradual changes in the sky from banding.
  const pixels = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (random() - 0.5) * 4;
    for (let k = 0; k < 3; k++) pixels.data[i + k] += grain;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

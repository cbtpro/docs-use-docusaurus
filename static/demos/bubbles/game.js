(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const play = $('#play'),
    canvas = $('#view'),
    effects = $('#effects');
  const ctx = effects.getContext('2d'),
    dialog = $('dialog');
  const meter = $('#meter'),
    hint = $('#hint'),
    status = $('#status'),
    fill = $('#fill');
  const clock = $('time'),
    count = $('#count'),
    score = $('#score');
  const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(x, max));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (x) => {
    const t = clamp(x);
    return t * t * (3 - 2 * t);
  };
  const rand = (a, b) => mix(a, b, Math.random());
  const giantChance = 0.12,
    clusterChance = 0.25;
  let zen = false,
    breathLevel = 0,
    micReady = false,
    toolsTimer;
  let renderer;
  try {
    renderer = createRenderer(canvas);
  } catch (error) {
    console.error(error);
    $('#notice').textContent = '此游戏需要 WebGL 2，请启用硬件加速或换用其他浏览器';
    $('#notice').style.opacity = 1;
    return;
  }

  let w,
    h,
    s,
    unit,
    portrait,
    scene = 0;
  let elapsed = 0,
    previous = performance.now(),
    timeLeft = 45,
    timed = false,
    started = false,
    ended = false;
  let released = 0,
    points = 0,
    best = 0,
    toastTimer;
  let bubbles = [],
    particles = [],
    labels = [];
  let state = 'ready',
    power = 0.54,
    transition = 0,
    active = null,
    target = 0,
    direction = 0;
  let angle,
    wx,
    wy,
    tint = 0.09,
    shape;
  let tapCandidate = null,
    pressTime = 0;
  const keys = new Set();
  const dust = Array.from({ length: 105 }, () => ({
    x: Math.random(),
    y: Math.random(),
    size: rand(0.4, 2),
    freq: rand(0.4, 1.5),
    offset: rand(0, 6.28),
  }));
  try {
    best = Number(localStorage.getItem('bubble-best')) || 0;
  } catch {}
  let sound = true,
    audio;
  function unlock() {
    if (!sound || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
  }
  function note(hz, end, length, volume = 0.07, delay = 0) {
    if (!sound || !audio || audio.state === 'suspended') return;
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    const start = audio.currentTime + delay;
    osc.frequency.setValueAtTime(hz, start);
    osc.frequency.exponentialRampToValueAtTime(end, start + length * 0.72);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + length);
  }
  function notify(text) {
    clearTimeout(toastTimer);
    $('#notice').textContent = text;
    $('#notice').style.opacity = 1;
    toastTimer = setTimeout(() => ($('#notice').style.opacity = 0), 1750);
  }

  function revealTools() {
    if (!zen) return;
    document.body.classList.add('showTools');
    clearTimeout(toolsTimer);
    toolsTimer = setTimeout(() => document.body.classList.remove('showTools'), 2500);
  }

  const microphone = createBreathInput(
    $('#microphone'),
    (mode) => {
      if (mode === 'waiting') unlock();
      micReady = mode === 'on';
      if (!micReady && active === 'breath') cancelInput();
      breathLevel = 0;
      $('#gesture').setAttribute(
        'href',
        micReady ? '#mic' : matchMedia('(pointer: coarse)').matches ? '#hand' : '#mouse',
      );
      $('#inflateText').textContent = micReady ? '轻吹或按住' : '长按吹泡';
      $('#releaseText').textContent = micReady ? '停吹放飞' : '松手放飞';
      if (micReady) notify('轻吹麦克风，停下放飞');
      if (mode === 'off') notify('麦克风已关闭');
      revealTools();
    },
    notify,
  );

  function updateBreath(dt) {
    const last = breathLevel;
    breathLevel = microphone.read(dt);
    // Only claim input at the start of a breath. A held breath cannot
    // retrigger a burst in challenge mode or steal control from a finger.
    if (!last && breathLevel > 0 && active === null) {
      active = 'breath';
      blow();
    } else if (!breathLevel && active === 'breath') {
      active = null;
      release();
    }
  }

  function resize() {
    if (!play.clientWidth || !play.clientHeight) return;
    // Particle and label coordinates use pixels and expire within one second.
    particles = [];
    labels = [];
    w = play.clientWidth;
    h = play.clientHeight;
    s = Math.min(w, h);
    portrait = w < h;
    unit = Math.min(h * 0.294, w * 0.35);
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(2200000 / (w * h)));
    canvas.width = effects.width = Math.round(w * scale);
    canvas.height = effects.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    renderer.resize(w, h, gardenTexture(w, h, scene));
  }
  // World units span the short side at the wand. Positive z faces the viewer.
  function project(b) {
    const scale = (s * 2.65) / (2.65 - b.z);
    b.px = w * 0.5 + b.x * scale;
    b.py = h * 0.5 + b.y * scale;
    // The giant keeps the same silhouette as the normal film at detachment,
    // then expands into view. Rendering and hit testing use this same radius.
    const expansion = b.giant ? ease(b.age / 0.78) : 0;
    const growth = b.small ? ease(b.age / 0.16) : 1;
    b.pr = mix(b.radius, 0.46, expansion) * scale * growth;
  }
  function ambient(x, y, r, z) {
    const scale = (s * 2.65) / (2.65 - z);
    const b = {
      x: ((x - 0.5) * w) / scale,
      y: ((y - 0.5) * h) / scale,
      z,
      radius: (r * s) / scale,
      vx: rand(-0.006, 0.006),
      vy: rand(-0.021, -0.009),
      vz: 0,
      age: 0,
      life: rand(22, 38),
      tint: rand(-0.6, 0.8),
      phase: rand(0, 6),
      tilt: 0,
      decor: true,
    };
    project(b);
    return b;
  }
  function seedBubbles() {
    const positions = portrait
      ? [
          [0.15, 0.26, 0.065],
          [0.73, 0.235, 0.046],
          [0.92, 0.36, 0.099],
          [0.23, 0.38, 0.03],
          [0.06, 0.68, 0.052],
          [0.78, 0.68, 0.075],
          [0.89, 0.59, 0.028],
          [0.49, 0.784, 0.032],
        ]
      : [
          [0.106, 0.36, 0.073],
          [0.184, 0.56, 0.031],
          [0.256, 0.22, 0.046],
          [0.071, 0.74, 0.021],
          [0.57, 0.18, 0.023],
          [0.709, 0.305, 0.071],
          [0.86, 0.458, 0.029],
          [0.797, 0.67, 0.109],
          [0.67, 0.796, 0.033],
          [0.93, 0.23, 0.041],
          [0.475, 0.853, 0.016],
        ];
    bubbles = positions.map(([x, y, r], i) => ambient(x, y, r, -0.5 - (i % 3) * 0.62));
  }
  const inGoldZone = () => power >= 0.72 && power <= 0.94;
  function showPower() {
    if (zen) return;
    const perfect = inGoldZone();
    const action = active === 'breath' ? '停吹' : '松手';
    status.textContent = timed
      ? perfect
        ? '现在' + action + '  +30'
        : power > 0.94
          ? '快' + action + '！'
          : '在金色区间' + action
      : action + '放飞';
    fill.style.width = power * 100 + '%';
    fill.style.background = timed && power > 0.94 ? '#ff9873' : timed && perfect ? '#ffe18b' : '';
  }
  function blow() {
    if (state !== 'ready' || active === null || tapCandidate) return;
    state = 'blow';
    started = true;
    power = Math.max(0.002, power);
    hint.hidden = true;
    meter.hidden = false;
    showPower();
    if (!zen && active !== 'breath') note(220, 460, 0.22, 0.035);
  }
  function release() {
    if (state !== 'blow') return;
    // A brief tap completes the initial cap as the film leaves the ring.
    power = Math.max(power, 0.12);
    meter.hidden = true;
    hint.hidden = false;
    if (timed && power >= 1) {
      const x = wx + unit * 1.3 * Math.cos(angle),
        y = wy - unit * 1.3 * Math.sin(angle);
      burst(x, y, unit * 0.87);
      feedback('吹破了', x, y);
      state = 'recover';
      transition = 0;
      power = 0;
      active = null;
      return;
    }
    state = 'release';
    transition = 0;
  }
  // The last section of the neck and the detached sphere meet at m = 0.
  function wand(dt) {
    if (active === 'keyboard')
      target = clamp(
        target +
          dt *
            1.9 *
            (Number(keys.has('ArrowUp') || keys.has('ArrowLeft')) -
              Number(keys.has('ArrowDown') || keys.has('ArrowRight'))),
        -1,
        1,
      );
    if (active === null && state !== 'release') target *= Math.exp(-3 * dt);
    direction = mix(direction, target, 1 - Math.exp(-12 * dt));
    angle =
      (portrait ? 0.7 : 0.49) + direction * (portrait ? 0.49 : 0.59) + 0.028 * Math.sin(elapsed * 0.83);
    wx =
      w * 0.5 -
      unit * (portrait ? 0.71 : 0.96) +
      unit *
        (0.035 * Math.sin(elapsed * 0.76) +
          (portrait ? 0.16 * Math.min(0, direction) : -0.28 * direction));
    wy =
      h * 0.48 +
      unit * (portrait ? 0.65 : 0.49) +
      unit * (0.028 * Math.cos(elapsed * 0.93) - 0.21 * direction);
    if (state === 'blow') {
      const rate = active === 'breath' ? (breathLevel < 0 ? 0 : 0.55 + 0.72 * breathLevel) : 1;
      power = clamp(power + (rate * dt) / (timed ? 1.95 : 1.8));
      showPower();
      if (power >= 1) release();
    }
    if (state === 'release') transition = clamp(transition + dt / 0.18);
    if (state === 'recover') {
      transition = clamp(transition + dt / 0.25);
      if (transition === 1) {
        state = 'ready';
        blow();
      }
    }
    if (state === 'recover') {
      shape = [0.052 + 0.395 * (1 - ease(transition)), 0, 0, 0];
    } else if (state === 'ready' && power === 0) {
      shape = [0.054 + 0.011 * Math.sin(elapsed * 2), 0, 0, 0];
    } else if (state === 'blow' && power < 0.12) {
      // Inflate the flat film into a hemisphere before stretching the neck.
      shape = [mix(0.054, 0.475, ease(power / 0.12)), 0, 0, 0];
    } else {
      const k = state === 'release' ? ease(transition) : 0;
      const growth = clamp((power - 0.12) / 0.88);
      const g = Math.sqrt(growth),
        r = 0.475 + 0.411 * g;
      const m = 0.475 * (1 - 0.6 * growth) * (1 - k);
      const a = mix(0.42 * g, 0.45, k);
      const c = a + Math.sqrt(Math.max(0, r * r - m * m)) + 0.15 * g * (1 - k);
      shape = [r, m, a, c];
      if (state === 'release' && transition === 1) detach(r, c);
    }
  }
  // Smaller films peel off the two sides of the rim. Each pair takes
  // a different path, so even a five-bubble release can spread out.
  function addCompanions(main, amount) {
    const firstSide = Math.random() < 0.5 ? -1 : 1;
    const dx = Math.cos(angle),
      dy = -Math.sin(angle);
    for (let i = 0; i < amount; i++) {
      const side = i % 2 === 0 ? firstSide : -firstSide;
      const outer = i >= 2;
      const offset = side * unit * (outer ? 0.42 : 0.26);
      const forward = outer ? rand(0.15, 0.23) : rand(0.39, 0.48);
      const lateral = side * (outer ? rand(0.36, 0.45) : rand(0.2, 0.29));
      const b = {
        ...main,
        small: true,
        x: (wx - w * 0.5 + dy * offset + dx * unit * 0.32) / s,
        y: (wy - h * 0.5 - dx * offset + dy * unit * 0.32) / s,
        radius: main.radius * (rand(0.49, 0.54) - i * 0.095),
        vx: dx * forward + dy * lateral,
        vy: dy * forward - dx * lateral - 0.08,
        vz: rand(-0.34, 0.16),
        life: rand(6, 10),
        phase: rand(0, 2 * Math.PI),
        tint: rand(-0.52, 0.77),
        tilt: angle + Math.atan2(lateral, forward),
      };
      project(b);
      bubbles.push(b);
    }
  }

  function detach(r, c) {
    const x = wx + unit * c * 0.925 * Math.cos(angle),
      y = wy - unit * c * 0.925 * Math.sin(angle);
    const roll = Math.random();
    const giant = roll < giantChance;
    const cluster = !giant && roll < giantChance + clusterChance;
    const amount = cluster ? 2 + Math.floor(Math.random() * 4) : 1;
    const speed = (0.33 - 0.096 * power) * (giant ? 0.45 : 1);
    const b = {
      x: (x - w * 0.5) / s,
      y: (y - h * 0.5) / s,
      z: 0,
      radius: (r * unit) / s,
      vx: speed * Math.cos(angle),
      vy: -speed * Math.sin(angle) - 0.035,
      giant,
      vz: giant ? -0.045 : rand(-0.32, 0.13),
      age: 0,
      life: rand(8, 13),
      tint,
      phase: elapsed * 1.23,
      tilt: angle,
      decor: false,
    };
    project(b);
    // Reserve the whole group before adding any of its members.
    if (bubbles.length + amount > 36) bubbles.splice(0, bubbles.length + amount - 36);
    bubbles.push(b);
    if (cluster) addCompanions(b, amount - 1);
    released += amount;
    count.textContent = released;
    const perfect = timed && inGoldZone();
    if (timed) {
      points += perfect ? 30 : 10;
      score.textContent = points;
      feedback(perfect ? '完美  +30' : '+10', x, y);
    }
    if (giant && !zen) notify('巨型泡泡！');
    if (cluster && !zen) notify(`一口气吹出 ${amount} 个泡泡！`);
    if (zen) {
      const pitch = [392, 440, 523, 587, 659][released % 5] * (giant ? 0.5 : 1);
      note(pitch, pitch, 1.35, 0.032);
      note(pitch * 1.5, pitch * 1.5, 1.1, 0.012, 0.14);
    } else note(360 + 140 * (1 - power), 850, 0.22);
    if (perfect) note(800, 1280, 0.29, 0.07, 0.1);
    state = 'recover';
    transition = 0;
    power = 0;
    tint = rand(-0.52, 0.77);
    shape = [0.447, 0, 0, 0];
  }
  function animateBubbles(dt) {
    let decor = 0;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.age += dt;
      if (b.giant && b.age < 0.85) {
        const center = 1 - Math.exp(-dt * 4);
        b.x = mix(b.x, 0, center);
        b.y = mix(b.y, 0, center);
      }
      b.phase += dt * (b.decor ? 0.48 : 1.23);
      if (!b.decor) {
        // Air drag draws the initial impulse toward a gently rising breeze.
        b.vx = mix(b.vx, 0.022 + 0.041 * Math.sin(b.phase), 1 - Math.exp(-1.35 * dt));
        b.vy = mix(b.vy, -0.056 - 0.024 * b.radius, 1 - Math.exp(-1.65 * dt));
        b.vz *= Math.exp(-dt * 0.4);
      }
      b.x += dt * (b.vx + 0.011 * Math.cos(b.phase));
      b.y += dt * (b.vy + 0.006 * Math.sin(b.phase * 1.8));
      b.z += dt * b.vz;
      project(b);
      if (b.age > b.life || b.py < -b.pr || b.px > w + b.pr || b.px < -b.pr) bubbles.splice(i, 1);
      else if (b.decor) decor++;
    }
    if (decor < 7 && Math.random() < dt * 0.5) {
      bubbles.unshift(ambient(Math.random(), 1.05, rand(0.02, 0.074), rand(-2, -0.4)));
    }
    bubbles.sort((a, b) => a.z - b.z);
  }
  function drawBubble(b) {
    if (!b.pr) return;
    const wobble = b.decor ? 0 : 0.106 * Math.sin(21 * b.age) * Math.exp(-3.8 * b.age);
    const v = 1 + wobble + 0.012 * Math.sin(b.phase * 3.5);
    const alpha = b.decor ? 0.88 + 0.14 * b.z : 1;
    renderer.draw(
      false,
      b.px,
      b.py,
      b.pr / 0.67,
      b.tilt,
      b.phase,
      b.tint,
      alpha * clamp(b.life - b.age),
      [v, 0, 0, 0],
    );
  }
  function burst(x, y, r) {
    note(460, 1340, 0.125, zen ? 0.035 : 0.12);
    for (let i = 0; i < 35; i++) {
      const angle = i * 2.39996,
        v = rand(24, 154),
        dx = Math.cos(angle),
        dy = Math.sin(angle);
      particles.push({
        x: x + dx * r * 0.91,
        y: y + dy * r * 0.91,
        vx: dx * v,
        vy: dy * v,
        age: 0,
        life: rand(0.18, 0.6),
        r: rand(0.8, 3.2),
        color: ['#affffa', '#fff3d7', '#ffb4e6'][i % 3],
      });
    }
  }
  function hitBubble(x, y) {
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if (b.pr > 0 && Math.hypot(b.px - x, b.py - y) <= Math.max(17, b.pr)) return b;
    }
    return null;
  }
  function pop(b) {
    const i = bubbles.indexOf(b);
    if (i < 0) return;
    bubbles.splice(i, 1);
    burst(b.px, b.py, b.pr);
    if (timed && !b.decor) {
      points += 5;
      score.textContent = points;
      feedback('+5', b.px, b.py);
    }
  }
  function feedback(text, x, y) {
    labels.push({ text, x: clamp(x, 58, w - 58), y: clamp(y, 120, h - 60), age: 0 });
  }
  function paintEffects(dt) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = scene === 2 ? '#b6fff9' : '#ffedaa';
    for (const d of dust) {
      const t = elapsed * d.freq + d.offset;
      ctx.globalAlpha = (0.5 + 0.5 * Math.sin(t)) * 0.75;
      const x = (d.x * w + elapsed * 3 + Math.cos(t * 0.35) * 11) % w;
      const y = (((d.y * h - elapsed * d.size * 4) % h) + h) % h;
      ctx.beginPath();
      ctx.arc(x, y, d.size * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    particles = particles.filter((p) => {
      p.age += dt;
      p.x += p.vx * dt;
      p.vy += 225 * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = clamp(1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      return p.age < p.life;
    });
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px system-ui';
    ctx.shadowColor = '#152033';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fff4b9';
    labels = labels.filter((l) => {
      l.age += dt;
      ctx.globalAlpha = clamp((1 - l.age) * 2);
      ctx.fillText(l.text, l.x, l.y - 63 * l.age);
      return l.age < 1;
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function reset(challenge, peaceful = false) {
    zen = peaceful;
    document.body.classList.toggle('zen', zen);
    $('#zen').setAttribute('aria-pressed', zen);
    $('#leaveZen').hidden = !zen;
    revealTools();
    active = null;
    tapCandidate = null;
    keys.clear();
    timed = challenge;
    started = ended = false;
    released = points = target = direction = transition = 0;
    timeLeft = 45;
    state = 'ready';
    power = timed ? 0 : 0.54;
    tint = 0.09;
    particles = [];
    labels = [];
    seedBubbles();
    $('#free').setAttribute('aria-pressed', !timed && !zen);
    $('#challenge').setAttribute('aria-pressed', timed);
    document.body.classList.toggle('timed', timed);
    $('#hud').hidden = !timed;
    clock.classList.remove('urgent');
    clock.textContent = '45 s';
    count.textContent = score.textContent = '0';
    meter.hidden = true;
    hint.hidden = false;
    if (zen) notify(micReady ? '轻吹或长按，让泡泡慢慢飘走' : '长按吹泡，松手放飞');
    else if (timed)
      notify(micReady ? '吹气开始计时，金色区间停吹得 30 分' : '长按开始计时，金色区间松手得 30 分');
    else $('#notice').style.opacity = 0;
  }
  function endRound() {
    ended = true;
    cancelInput();
    best = Math.max(best, points);
    try {
      localStorage.setItem('bubble-best', best);
    } catch {}
    note(580, 440, 0.38);
    note(440, 300, 0.42, 0.08, 0.19);
    $('#total').textContent = points + ' 分';
    $('#summary').textContent = '吹出 ' + released + ' 个泡泡 · 最高 ' + best + ' 分';
    openDialog(true);
  }
  function openDialog(result = false) {
    if (active !== null) cancelInput();
    $('#result').hidden = !result;
    $('#guide').hidden = result;
    $('#ok').textContent = result ? '再来一局' : '继续游戏';
    microphone.pause(true);
    dialog.showModal();
    $('#ok').focus();
  }
  $('#ok').onclick = () => {
    if (ended) reset(true);
    dialog.close();
  };
  $('#dismiss').onclick = () => dialog.close();
  dialog.onclose = () => {
    microphone.pause(false);
    if (ended) reset(false);
    previous = performance.now();
  };
  $('#instructions').onclick = () => openDialog();
  $('#zen').onclick = () => {
    unlock();
    reset(false, true);
  };
  $('#leaveZen').onclick = () => reset(false);
  $('#free').onclick = () => {
    if (timed) reset(false);
  };
  $('#challenge').onclick = () => {
    if (!timed) reset(true);
  };
  $('#again').onclick = () => {
    reset(timed);
    if (!timed) notify('重新开始');
  };
  function setIcon(button, icon, label) {
    button.title = label;
    button.setAttribute('aria-label', label);
    button.querySelector('use').setAttribute('href', '#' + icon);
  }
  $('#audio').onclick = () => {
    sound = !sound;
    setIcon($('#audio'), sound ? 'sound' : 'muted', sound ? '关闭音效' : '开启音效');
    if (sound) {
      unlock();
      note(550, 830, 0.25);
    }
  };
  const full = $('#screen');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notify('浏览器未允许全屏');
    }
  };
  document.onfullscreenchange = () =>
    setIcon(
      full,
      document.fullscreenElement ? 'compress' : 'expand',
      document.fullscreenElement ? '退出全屏' : '进入全屏',
    );
  const scenes = document.querySelectorAll('.scenes button');
  scenes.forEach(
    (button, i) =>
      (button.onclick = () => {
        if (i === scene) return;
        scenes[scene].setAttribute('aria-pressed', false);
        scene = i;
        button.setAttribute('aria-pressed', true);
        renderer.resize(w, h, gardenTexture(w, h, scene));
        notify(button.title);
      }),
  );

  let startX, startY, origin;
  function cancelInput() {
    active = null;
    tapCandidate = null;
    keys.clear();
    if (state === 'blow') {
      state = 'recover';
      transition = power = 0;
      hint.hidden = false;
      meter.hidden = true;
    }
  }
  if (matchMedia('(pointer: coarse)').matches) $('#gesture').setAttribute('href', '#hand');
  play.oncontextmenu = (e) => e.preventDefault();
  play.onpointerdown = (e) => {
    if ((active !== null && active !== 'breath') || !e.isPrimary || e.button !== 0 || dialog.open)
      return;
    revealTools();
    e.preventDefault();
    document.activeElement.blur();
    if (e.pointerType === 'mouse') unlock();
    // Keep the hit on pointer-down: a moving bubble may leave the finger
    // before pointer-up. A hold or drag always switches to blowing.
    tapCandidate = active === 'breath' ? null : hitBubble(e.clientX, e.clientY);
    pressTime = performance.now();
    play.setPointerCapture(e.pointerId);
    active = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    origin = direction;
    blow();
  };
  play.onpointermove = (e) => {
    if (active !== e.pointerId) return;
    if (tapCandidate && Math.hypot(startX - e.clientX, startY - e.clientY) > 9) {
      tapCandidate = null;
      blow();
    }
    target = clamp(origin + (startY - e.clientY + 0.72 * (startX - e.clientX)) / (s * 0.31), -1, 1);
  };
  play.onpointerup = (e) => {
    unlock();
    if (active !== e.pointerId) return;
    active = null;
    if (tapCandidate) {
      pop(tapCandidate);
      tapCandidate = null;
    } else release();
  };
  play.onpointercancel = play.onlostpointercapture = (e) => {
    if (active === e.pointerId) cancelInput();
  };
  window.addEventListener('keydown', (e) => {
    if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape' && !e.repeat) {
      e.preventDefault();
      if (zen) reset(false);
      else openDialog();
      return;
    }
    if (e.key.startsWith('Arrow')) keys.add(e.key);
    if (e.code !== 'Space' || e.repeat || active !== null || e.target.closest('button')) return;
    e.preventDefault();
    unlock();
    active = 'keyboard';
    blow();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key);
    if (active === 'keyboard' && e.code === 'Space') {
      active = null;
      release();
    }
  });
  window.addEventListener('blur', cancelInput);
  document.addEventListener('visibilitychange', () => {
    previous = performance.now();
    if (document.hidden) {
      cancelInput();
      if (timed && started && !dialog.open) openDialog();
    }
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    cancelInput();
    microphone.stop();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    renderer = createRenderer(canvas);
    resize();
  });
  window.addEventListener('resize', resize);
  function frame(now) {
    requestAnimationFrame(frame);
    const seconds = Math.max(0, (now - previous) / 1000);
    previous = now;
    if (dialog.open || document.hidden || ended || !w || !h) return;
    if (tapCandidate && now - pressTime >= 185) {
      tapCandidate = null;
      blow();
    }
    if (timed && started) {
      timeLeft = Math.max(0, timeLeft - seconds);
      clock.textContent = Math.ceil(timeLeft) + ' s';
      clock.classList.toggle('urgent', timeLeft <= 10);
      if (timeLeft === 0) {
        // Credit a release made before the buzzer, even mid-animation.
        if (state === 'release') detach(shape[0], 0.45 + shape[0]);
        endRound();
        return;
      }
    }
    const dt = Math.min(seconds, 0.12);
    updateBreath(dt);
    const drift = zen ? dt * 0.55 : dt;
    elapsed += drift;
    animateBubbles(drift);
    wand(dt);
    renderer.start();
    for (const b of bubbles) if (b.decor) drawBubble(b);
    renderer.draw(true, wx, wy, unit, angle, elapsed * 1.23, tint, 1, shape);
    for (const b of bubbles) if (!b.decor) drawBubble(b);
    paintEffects(dt);
  }
  resize();
  reset(false);
  requestAnimationFrame(frame);
})();

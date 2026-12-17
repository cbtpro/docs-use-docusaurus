// The input graph terminates at the analyser. No playback, recording or upload.
function createBreathInput(button, onChange, notify) {
  let session = null,
    paused = false;
  function pause(value) {
    paused = value;
    session?.stream?.getAudioTracks().forEach((track) => {
      track.enabled = !value;
    });
  }

  function display(state, label) {
    button.dataset.state = state;
    button.setAttribute('aria-pressed', state === 'on' || state === 'calibrating');
    button.title = label;
    button.setAttribute('aria-label', label);
    onChange(state);
  }

  function stop() {
    if (!session) return;
    const old = session;
    session = null;
    old.stream?.getTracks().forEach((track) => track.stop());
    old.context?.close().catch(() => {});
    button.style.removeProperty('--signal');
    display('off', '开启麦克风吹泡');
  }

  button.onclick = async () => {
    if (session) return stop();
    if (!window.isSecureContext) return notify('请用 HTTPS 打开游戏后开启麦克风');
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext)
      return notify('浏览器不支持麦克风，请长按吹泡');

    const current = {};
    session = current;
    display('waiting', '取消开启麦克风');
    try {
      // Start audio in the button gesture, including on mobile Safari.
      const context = (current.context = new AudioContext());
      const resumed = context.resume().catch(() => {});
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false },
        video: false,
      });
      // Permission can resolve after the page was hidden or the player cancelled.
      if (session !== current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      current.stream = stream;
      const track = stream.getAudioTracks()[0];
      track.enabled = !paused;
      track.onended = () => {
        if (session !== current) return;
        stop();
        notify('麦克风已断开，可继续长按吹泡');
      };
      await resumed;
      if (session !== current) return;
      if (context.state !== 'running') throw new Error('Audio input unavailable');
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0;
      current.source = context.createMediaStreamSource(stream);
      current.source.connect(analyser);
      current.read = breathDetector(analyser, () => display('on', '关闭麦克风吹泡'));
      display('calibrating', '关闭麦克风吹泡');
      notify('请安静一秒，正在检测环境音');
    } catch (error) {
      if (session !== current) return;
      stop();
      notify(
        error.name === 'NotAllowedError' ? '未获麦克风权限，可长按吹泡' : '麦克风不可用，可长按吹泡',
      );
    }
  };

  function read(dt) {
    if (!session?.read || dt <= 0) return 0;
    const level = session.read(dt);
    button.style.setProperty('--signal', (Math.max(0, level) * 10).toFixed(1) + 'px');
    return level;
  }
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  return { read, stop, pause };
}

function breathDetector(analyser, ready) {
  const wave = new Float32Array(analyser.fftSize);
  const bins = new Float32Array(analyser.frequencyBinCount);
  const limit = Math.min(bins.length, Math.ceil((6500 * wave.length) / analyser.context.sampleRate));
  let floor = 0,
    calibration = 0,
    attack = 0,
    quiet = 0,
    blowing = false;

  // A blow spreads energy over many frequencies. Reject isolated tones such
  // as the game's chimes, even if they exceed the amplitude threshold.
  function noisy() {
    analyser.getFloatFrequencyData(bins);
    let total = 0,
      peak = 0;
    for (let i = 1; i < limit; i++) {
      const energy = 10 ** (bins[i] / 10);
      total += energy;
      peak = Math.max(peak, energy);
    }
    return total > 0 && peak < total * 0.43;
  }

  return (dt) => {
    analyser.getFloatTimeDomainData(wave);
    let energy = 0;
    for (let i = 0; i < wave.length; i++) energy += wave[i] * wave[i];
    const rms = Math.sqrt(energy / wave.length);
    if (calibration < 0.85) {
      calibration += dt;
      floor += ((Math.min(rms, 0.035) - floor) * dt) / calibration;
      if (calibration >= 0.85) ready();
      return 0;
    }
    const threshold = Math.max(0.009, floor * 2.8);
    if (rms > threshold * (blowing ? 0.62 : 1) && noisy()) {
      attack += dt;
      quiet = 0;
      if (attack >= 0.11) blowing = true;
    } else {
      attack = 0;
      quiet += dt;
      if (quiet >= 0.16) blowing = false;
      if (!blowing) floor += (Math.min(rms, 0.035) - floor) * dt * 0.75;
    }
    // Negative values hold the current size during brief gaps in a breath.
    if (!blowing) return 0;
    return quiet ? -1 : Math.min(1, 0.25 + (rms / threshold) * 0.13);
  };
}

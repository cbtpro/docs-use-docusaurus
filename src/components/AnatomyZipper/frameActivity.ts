type SetTimer = (callback: () => void, delay: number) => () => void;

/** Keep brief scroll/visibility changes from repeatedly reloading an original demo. */
export function createFrameActivity(onChange: (active: boolean) => void, setTimer: SetTimer, delay = 1200) {
  let near = false, visible = true, active = false, disposed = false;
  let cancelRelease: (() => void) | undefined;
  const release = () => { cancelRelease?.(); cancelRelease = undefined; };
  const update = () => {
    if (disposed) return;
    if (near && visible) {
      release();
      if (!active) { active = true; onChange(true); }
    } else if (active && !cancelRelease) {
      cancelRelease = setTimer(() => {
        cancelRelease = undefined;
        if (!disposed && !(near && visible)) { active = false; onChange(false); }
      }, delay);
    }
  };
  return {
    setNear(value: boolean) { near = value; update(); },
    setVisible(value: boolean) { visible = value; update(); },
    dispose() { disposed = true; release(); },
  };
}

// Adapted from interview-question: pointer capture, anchored zoom and bounded panning.
const MAX_SCALE = 5
const TAP_SLOP = 8
const SWIPE_DISTANCE = 48
const SWIPE_AXIS_RATIO = 1.4

type Point = { x: number; y: number }
type Pose = { scale: number; x: number; y: number }

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function createImageGestures(
  stage: () => HTMLElement | null,
  image: () => HTMLImageElement | null,
  onTap: () => void,
  onSwipe: (delta: number) => void,
) {
  let pose: Pose = { scale: 1, x: 0, y: 0 }
  let frame: number | undefined
  let geometry: ReturnType<typeof measureGeometry>
  const pointers = new Map<number, Point>()
  let origin: Point = { x: 0, y: 0 }
  let initialPose = pose
  let initialDistance = 0
  let moved = false
  let multiple = false
  let pendingTap = false

  function measureGeometry() {
    const target = stage()
    const picture = image()
    if (!target || !picture?.naturalWidth || !picture.naturalHeight) return
    const bounds = target.getBoundingClientRect()
    const ratio = Math.min(1, bounds.width / picture.naturalWidth, bounds.height / picture.naturalHeight)
    return {
      width: bounds.width,
      height: bounds.height,
      centerX: bounds.left + bounds.width / 2,
      centerY: bounds.top + bounds.height / 2,
      imageWidth: picture.naturalWidth * ratio,
      imageHeight: picture.naturalHeight * ratio,
    }
  }

  function reset() {
    const target = stage()
    for (const id of pointers.keys()) {
      if (target?.hasPointerCapture(id)) target.releasePointerCapture(id)
    }
    pointers.clear()
    pendingTap = false
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
    geometry = undefined
    pose = { scale: 1, x: 0, y: 0 }
    image()?.style.removeProperty('transform')
  }

  function place(scale: number, x: number, y: number) {
    const bounds = geometry ??= measureGeometry()
    if (!bounds) return
    const limitX = Math.max(0, (bounds.imageWidth * scale - bounds.width) / 2)
    const limitY = Math.max(0, (bounds.imageHeight * scale - bounds.height) / 2)
    pose = { scale, x: clamp(x, -limitX, limitX), y: clamp(y, -limitY, limitY) }
    frame ??= requestAnimationFrame(() => {
      frame = undefined
      if (image()) image().style.transform = `translate3d(${pose.x}px, ${pose.y}px, 0) scale(${pose.scale})`
    })
  }

  function zoom(initial: Pose, anchor: Point, current: Point, scale: number) {
    const bounds = geometry ??= measureGeometry()
    if (!bounds) return
    const { centerX, centerY } = bounds
    const ratio = scale / initial.scale
    // Keep the same image coordinate under the moving midpoint until an edge is reached.
    place(scale,
      current.x - centerX - (anchor.x - centerX - initial.x) * ratio,
      current.y - centerY - (anchor.y - centerY - initial.y) * ratio,
    )
  }

  function rebase() {
    const [a, b] = pointers.values()
    if (!a) return
    origin = b ? midpoint(a, b) : a
    initialDistance = b ? distance(a, b) : 0
    initialPose = pose
  }

  function pointerDown(event: PointerEvent) {
    if (event.button !== 0 || pointers.has(event.pointerId)) return
    pendingTap = false
    if (!pointers.size) {
      geometry = measureGeometry()
      moved = false
      multiple = false
    } else {
      multiple = true
    }
    stage()?.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    rebase()
  }

  function pointerMove(event: PointerEvent) {
    if (!pointers.has(event.pointerId)) return
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const [a, b] = pointers.values()
    if (b) {
      // Two fingers that began at exactly the same point need a nonzero baseline.
      if (initialDistance < 1) {
        rebase()
        return
      }
      const scale = clamp(initialPose.scale * distance(a, b) / initialDistance, 1, MAX_SCALE)
      zoom(initialPose, origin, midpoint(a, b), scale)
    } else {
      moved ||= distance(a, origin) > TAP_SLOP
      if (initialPose.scale > 1) place(initialPose.scale, initialPose.x + a.x - origin.x, initialPose.y + a.y - origin.y)
    }
  }

  function pointerUp(event: PointerEvent) {
    if (!pointers.has(event.pointerId)) return
    pointerMove(event)
    pointers.delete(event.pointerId)
    if (pointers.size) {
      rebase()
      return
    }
    if (multiple) return
    // Wait for the browser's own click before closing the modal.
    pendingTap = !moved
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    if (initialPose.scale === 1 && Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) >= Math.abs(dy) * SWIPE_AXIS_RATIO) {
      onSwipe(dx < 0 ? 1 : -1)
    }
  }

  function pointerCancel(event: PointerEvent) {
    if (!pointers.delete(event.pointerId)) return
    multiple = true
    pendingTap = false
    rebase()
  }

  function pointerClick() {
    if (!pendingTap) return
    pendingTap = false
    onTap()
  }

  function wheel(event: WheelEvent) {
    const target = stage()
    if (!target || !image() || pointers.size || !event.deltaY) return
    event.preventDefault()
    if (frame === undefined) geometry = measureGeometry()
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? geometry?.height ?? 1 : 1
    const scale = clamp(pose.scale * Math.exp(-event.deltaY * unit / 300), 1, MAX_SCALE)
    const anchor = { x: event.clientX, y: event.clientY }
    zoom(pose, anchor, anchor, scale)
  }

  return { reset, pointerDown, pointerMove, pointerUp, pointerCancel, pointerClick, wheel }
}

// Phone-style glide for mouse-wheel scrolling.
//
// A phone scrolls smoothly because the finger moves the page continuously and
// it coasts to a stop. A mouse wheel moves the page in fixed jumps instead.
// This turns each wheel notch into a target and eases the page towards it, so
// a desktop gets the same continuous glide.
//
// - Touch screens and trackpads are left alone: the browser already scrolls
//   them on the compositor, which is the smoothest path there is.
// - The easing is based on elapsed time, not on frame count, so it looks the
//   same at 60, 120 and 144 Hz and simply draws more steps on faster screens.
// - Anything that scrolls on its own (a sheet, a list with its own scrollbar)
//   keeps its normal wheel behaviour.

// The page follows the wheel on a critically damped spring: it picks up speed
// gently, never overshoots and settles softly. The spring maths follows the
// frame animator in oil-motion by oil-oil (MIT licence).
const SMOOTH_TIME = 0.13 // seconds; how quickly the page catches up with the wheel

function scrollsItself(node) {
  for (let el = node; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1) continue
    const oy = getComputedStyle(el).overflowY
    if (oy === 'auto' || oy === 'scroll') return true
  }
  return false
}

export function startSmoothWheel() {
  if (typeof window === 'undefined') return () => {}
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {}

  const root = document.documentElement
  let target = window.scrollY
  let current = window.scrollY
  let raf = 0
  let last = 0
  let velocity = 0 // px per second
  let own = false // true while we are the one moving the page

  const limit = () => Math.max(0, root.scrollHeight - window.innerHeight)

  const step = (now) => {
    // dt is capped so a stalled frame cannot throw the page forward
    const dt = Math.min(1 / 30, Math.max(0.001, (now - last) / 1000))
    last = now
    const omega = 2 / SMOOTH_TIME
    const x = omega * dt
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
    const change = current - target
    const temp = (velocity + omega * change) * dt
    velocity = (velocity - omega * temp) * decay
    let next = target + (change + temp) * decay
    // never swing past the target
    if ((target - current > 0) === (next > target)) { next = target; velocity = 0 }
    current = next
    if (Math.abs(target - current) < 0.4 && Math.abs(velocity) < 4) { current = target; velocity = 0 }
    own = true
    window.scrollTo({ top: current, left: window.scrollX, behavior: 'instant' })
    raf = current === target ? 0 : requestAnimationFrame(step)
  }

  const onWheel = (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    // A wheel notch is a large, whole step. Trackpads send many small ones and
    // already glide, so they keep the browser's own scrolling.
    const px = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY
    const isWheel = e.deltaMode !== 0 || (Math.abs(px) >= 50 && Number.isInteger(e.deltaY))
    if (!isWheel || scrollsItself(e.target)) return
    e.preventDefault()
    if (!raf) { current = window.scrollY; target = current; velocity = 0 }
    target = Math.min(limit(), Math.max(0, target + px))
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step) }
  }

  // The page moved for another reason (keyboard, scrollbar, a jump to a
  // verse): follow it instead of fighting it.
  const onScroll = () => {
    if (own) { own = false; return }
    if (raf) { cancelAnimationFrame(raf); raf = 0 }
    current = target = window.scrollY
    velocity = 0
  }

  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('scroll', onScroll, { passive: true })
  return () => {
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('scroll', onScroll)
    if (raf) cancelAnimationFrame(raf)
  }
}

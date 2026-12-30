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

const TAU = 110 // ms; how quickly the page catches up with the wheel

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
  let own = false // true while we are the one moving the page

  const limit = () => Math.max(0, root.scrollHeight - window.innerHeight)

  const step = (now) => {
    const dt = Math.min(64, now - last)
    last = now
    current += (target - current) * (1 - Math.exp(-dt / TAU))
    if (Math.abs(target - current) < 0.4) current = target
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
    if (!raf) { current = window.scrollY; target = current }
    target = Math.min(limit(), Math.max(0, target + px))
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step) }
  }

  // The page moved for another reason (keyboard, scrollbar, a jump to a
  // verse): follow it instead of fighting it.
  const onScroll = () => {
    if (own) { own = false; return }
    if (raf) { cancelAnimationFrame(raf); raf = 0 }
    current = target = window.scrollY
  }

  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('scroll', onScroll, { passive: true })
  return () => {
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('scroll', onScroll)
    if (raf) cancelAnimationFrame(raf)
  }
}

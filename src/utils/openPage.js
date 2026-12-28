import { flushSync } from 'react-dom'

// True while a page is being opened with the reveal below. App.jsx reads it
// once per navigation so the page's own entrance motion does not play on top
// of the reveal (two motions at once look like a stutter).
let viaTransition = false
export function takeViaTransition() {
  const v = viaTransition
  viaTransition = false
  return v
}

// Opens a page with a reveal that grows out of the box that was pressed.
// Uses the View Transitions API where the browser has it; otherwise (or when
// the user prefers reduced motion) it simply navigates.
export function openPage(navigate, to, event) {
  const canAnimate =
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!canAnimate) {
    navigate(to)
    return
  }

  const root = document.documentElement
  const box = event?.currentTarget?.getBoundingClientRect?.()
  const x = box ? box.left + box.width / 2 : window.innerWidth / 2
  const y = box ? box.top + box.height / 2 : window.innerHeight / 2
  root.style.setProperty('--vx', `${x}px`)
  root.style.setProperty('--vy', `${y}px`)
  root.classList.add('vt-open')

  const done = () => root.classList.remove('vt-open')
  let transition
  try {
    transition = document.startViewTransition(
      () =>
        new Promise((resolve) => {
          viaTransition = true
          flushSync(() => navigate(to))
          // Give a lazy-loaded page a moment to mount so the reveal shows the
          // page itself, but never hold the screen for long. This must use
          // timers: the browser pauses rendering (and with it
          // requestAnimationFrame) while this update is pending, so a frame
          // callback here would never run and the screen would stay frozen.
          const started = Date.now()
          const wait = () => {
            const ready = document.querySelector('.app > :not([style*="pageLoaderFadeIn"])')
            if (ready) resolve()
            else if (Date.now() - started > 160) {
              // The page is still downloading: let it play its own entrance
              // when it arrives instead of popping in.
              root.dataset.via = 'plain'
              resolve()
            } else setTimeout(wait, 16)
          }
          setTimeout(wait, 0)
        })
    )
  } catch {
    viaTransition = false
    done()
    navigate(to)
    return
  }
  transition.ready.catch(() => {})
  transition.finished.then(done, done)
}

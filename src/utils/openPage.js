import { flushSync } from 'react-dom'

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
          flushSync(() => navigate(to))
          // Give a lazy-loaded page a moment to mount so the reveal shows the
          // page itself, but never hold the screen for long. This must use
          // timers: the browser pauses rendering (and with it
          // requestAnimationFrame) while this update is pending, so a frame
          // callback here would never run and the screen would stay frozen.
          const started = Date.now()
          const wait = () => {
            const ready = document.querySelector('.app > :not([style*="pageLoaderFadeIn"])')
            if (ready || Date.now() - started > 80) resolve()
            else setTimeout(wait, 16)
          }
          setTimeout(wait, 0)
        })
    )
  } catch {
    done()
    navigate(to)
    return
  }
  transition.ready.catch(() => {})
  transition.finished.then(done, done)
}

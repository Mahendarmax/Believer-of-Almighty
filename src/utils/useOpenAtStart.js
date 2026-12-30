import { useRef, useCallback, useLayoutEffect } from 'react'

// For pages that are a list of sets where one set is open at a time (Adhkar,
// Ruqyah). Opening a set closes the one that was open, which moves everything
// below it. First hold the tapped set where it was on screen, so nothing
// jumps, then glide its heading to just under the sticky page header: the
// reader always lands at the start of the set they tapped.
//
// `expanded` is the open set's index (or null). Returns:
//   cardRef(idx)  ref callback for each set's card
//   headerRef     ref for the sticky page header
//   markTapped(idx)  call in the tap handler, before changing `expanded`
export function useOpenAtStart(expanded) {
  const cardRefs = useRef({})
  const headerRef = useRef(null)
  const tappedTop = useRef(null)

  const cardRef = useCallback((idx) => (el) => { cardRefs.current[idx] = el }, [])

  const markTapped = useCallback((idx) => {
    tappedTop.current = cardRefs.current[idx]?.getBoundingClientRect().top ?? null
  }, [])

  useLayoutEffect(() => {
    const el = expanded === null ? null : cardRefs.current[expanded]
    if (!el) return
    if (tappedTop.current !== null) {
      const shift = el.getBoundingClientRect().top - tappedTop.current
      if (Math.abs(shift) > 1) window.scrollTo({ top: window.scrollY + shift, behavior: 'instant' })
      tappedTop.current = null
    }
    // Started a frame later: a smooth scroll begun while the page is still
    // changing height gets dropped by the browser.
    const frame = requestAnimationFrame(() => {
      // Leave room for the page header only when it is really pinned over
      // the content; where it scrolls away with the page, that room would
      // just show the tail of the set above.
      const header = headerRef.current
      const pinned = !!header && window.scrollY > header.offsetHeight && header.getBoundingClientRect().bottom > 0
      const gap = (pinned ? header.offsetHeight : 0) + 10
      const top = el.getBoundingClientRect().top + window.scrollY - gap
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    })
    return () => cancelAnimationFrame(frame)
  }, [expanded])

  return { cardRef, headerRef, markTapped }
}

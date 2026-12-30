import React, { useState, useCallback, useEffect, useRef } from 'react'
import { motion, useSpring, useReducedMotion, AnimatePresence } from 'motion/react'
import './Glass.css'

// Glass cards over the Kaaba photo, shared by every section that is a list
// of things to open (duas, namaz surahs, adhkar, ...).
//
//   const deck = useGlassDeck()
//   <div className="... vt-on">
//     <GlassBackdrop />
//     <div className="vt-grid" ref={deck.listRef}>
//       <GlassCard deck={deck} id={i} order={i}>...card heading...</GlassCard>
//     </div>
//     <GlassFront deck={deck} label="..." head={...heading...}>...contents...</GlassFront>
//   </div>
//
// Tapping a card brings it forward to the middle of the screen while the page
// behind blurs and dims; closing sends it back into its place.

const TILT = 7 // degrees at the edge of a pane
const EASE = [0.16, 1, 0.3, 1]

// Tilt and glare are for a mouse; a finger has no hover
function useFinePointer() {
  const [fine, setFine] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    setFine(mq.matches)
    const on = () => setFine(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return fine
}

const box = (el) => {
  const r = el.getBoundingClientRect()
  return { top: r.top, left: r.left, width: r.width, height: r.height }
}

// `sheet` is the card that is out in front; `away` is the card whose place is
// empty (it stays empty until the sheet has travelled all the way back);
// `from` is that card's rectangle on screen: where the sheet starts and ends.
export function useGlassDeck() {
  const [sheet, setSheet] = useState(null)
  const [away, setAway] = useState(null)
  const [from, setFrom] = useState(null)
  const listRef = useRef(null)
  const fine = useFinePointer()
  const reduce = useReducedMotion() ?? false

  const open = useCallback((id, el) => {
    if (!el) return
    setFrom(box(el))
    setAway(id)
    setSheet(id)
  }, [])
  const close = useCallback(() => {
    // fly back to where the card is now (the window may have been resized)
    const el = listRef.current?.querySelector('.vt-card.is-away')
    if (el) setFrom(box(el))
    setSheet(null)
  }, [])
  const settle = useCallback(() => setAway(null), [])

  // The page behind does not scroll while a card is in front
  useEffect(() => {
    if (sheet === null) return
    const root = document.documentElement
    const prev = root.style.overflow
    root.style.overflow = 'hidden'
    return () => { root.style.overflow = prev }
  }, [sheet])

  return { sheet, away, from, open, close, settle, listRef, fine, reduce }
}

export function GlassBackdrop() {
  return (
    <>
      <div className="vt-photo" aria-hidden="true" />
      <div className="vt-shade" aria-hidden="true" />
    </>
  )
}

function Head({ onClick, chip, children }) {
  return (
    <button className="vt-head" aria-haspopup="dialog" onClick={onClick}>
      <div className="vt-head-main">{children}</div>
      {chip && (
        <span className="vt-chip" aria-hidden="true">
          <svg className="vt-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
            <path d="M7 17L17 7M9 7h8v8"/>
          </svg>
        </span>
      )}
    </button>
  )
}

// One card in the grid. Springs carry the tilt and the glare, so the pane
// leans toward the cursor and settles back with a little weight.
export function GlassCard({ deck, id, order = 0, className = '', chip = true, children }) {
  const rx = useSpring(0, { stiffness: 120, damping: 20 })
  const ry = useSpring(0, { stiffness: 120, damping: 20 })
  const gx = useSpring(0, { stiffness: 260, damping: 30 })
  const gy = useSpring(0, { stiffness: 260, damping: 30 })
  const [glare, setGlare] = useState(false)
  const canTilt = deck.fine && !deck.reduce

  const move = (e) => {
    if (!canTilt) return
    const r = e.currentTarget.getBoundingClientRect()
    ry.set(((e.clientX - r.left) / r.width - 0.5) * TILT)
    rx.set((0.5 - (e.clientY - r.top) / r.height) * TILT * 0.82)
    gx.set(e.clientX - r.left)
    gy.set(e.clientY - r.top)
    if (!glare) setGlare(true)
  }
  const leave = () => { rx.set(0); ry.set(0); setGlare(false) }

  return (
    <div
      className={`vt-card ${deck.away === id ? 'is-away' : ''} ${className}`}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      <div className="vt-lift" style={{ '--vt-d': `${Math.min(order, 11) * 0.07}s` }}>
        <motion.div className={`vt-pane${glare ? ' is-hover' : ''}`} style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100 }}>
          <div className="vt-rim" aria-hidden="true"><i /></div>
          <div className="vt-sheen" aria-hidden="true" />
          <motion.div
            className="vt-glare"
            aria-hidden="true"
            style={{ x: gx, y: gy }}
            animate={{ opacity: glare ? 1 : 0 }}
            transition={{ duration: glare ? 0.45 : 0.7, ease: EASE }}
          />
          <Head chip={chip} onClick={(e) => { leave(); deck.open(id, e.currentTarget.closest('.vt-card')) }}>
            {children}
          </Head>
        </motion.div>
      </div>
    </div>
  )
}

// A plain, light card for long grids (the 99 names): the same glass look
// without the live blur, tilt or glare, which would be too heavy 99 times.
export function GlassTile({ deck, id, className = '', children }) {
  return (
    <div className={`vt-card vt-tile ${deck.away === id ? 'is-away' : ''} ${className}`}>
      <div className="vt-pane vt-lite">
        <Head chip={false} onClick={(e) => deck.open(id, e.currentTarget.closest('.vt-card'))}>
          {children}
        </Head>
      </div>
    </div>
  )
}

// The opened card. It starts exactly over its card in the grid and comes
// forward to the middle of the screen while everything behind it blurs and
// dims. Closing sends it back into its card and the page clears again.
function GlassSheet({ from, onClose, label, head, maxWidth, reduce, children }) {
  const closeRef = useRef(null)
  const vw = window.innerWidth
  const vh = window.innerHeight
  const width = Math.min(maxWidth, vw - 28)
  const top = Math.max(16, Math.round(vh * 0.08))
  const to = { top, left: Math.round((vw - width) / 2), width, height: 'auto' }
  // No bounce: the pane grows straight to its final size and stops there
  const spring = { type: 'spring', duration: 0.5, bounce: 0 }
  // The contents are laid out at the final width from the first frame (the
  // growing pane just uncovers them). Otherwise the text would start wrapped
  // to the small card, measure far too tall, and the pane would swell past
  // its final size before settling.
  const inner = { width: width - 2, minWidth: width - 2 }

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    const key = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  return (
    <>
      <motion.div
        className="vt-scrim"
        onClick={onClose}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
      />
      <motion.div
        className="vt-pane vt-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        style={{ maxHeight: vh - top * 2 }}
        variants={{ from: (r) => ({ ...r, borderRadius: 26 }), open: { ...to, borderRadius: 30 } }}
        custom={from}
        initial={reduce ? false : 'from'}
        animate="open"
        exit={reduce ? { opacity: 0 } : 'from'}
        transition={spring}
      >
        <div className="vt-rim" aria-hidden="true"><i /></div>
        <div className="vt-sheen" aria-hidden="true" />
        <div className="vt-head vt-sheet-head" style={inner}>
          <div className="vt-head-main">{head}</div>
          <button ref={closeRef} type="button" className="vt-chip vt-close" onClick={onClose} aria-label="Close">
            <svg className="vt-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <motion.div
          className="vt-sheet-scroll"
          style={inner}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.3, delay: 0.12 } }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
        >
          <div className="vt-body">{children}</div>
        </motion.div>
      </motion.div>
    </>
  )
}

// Where the opened card lives. Give it the heading and contents of the card
// that is in front (deck.sheet); it keeps showing them while it travels back.
export function GlassFront({ deck, label, head, maxWidth = 820, children }) {
  return (
    <AnimatePresence custom={deck.from} onExitComplete={deck.settle}>
      {deck.sheet !== null && (
        <GlassSheet
          key={String(deck.sheet)}
          from={deck.from}
          onClose={deck.close}
          label={label}
          head={head}
          maxWidth={maxWidth}
          reduce={deck.reduce}
        >
          {children}
        </GlassSheet>
      )}
    </AnimatePresence>
  )
}

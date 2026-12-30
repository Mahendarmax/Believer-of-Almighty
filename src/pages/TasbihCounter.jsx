import React, { useState, useCallback, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { useSettings } from '../context/SettingsContext'
import './TasbihCounter.css'

const PRESETS = Object.freeze([
  { label: 'سُبْحَانَ اللَّهِ', roman: 'SubhanAllah', telugu: 'సుబ్హానల్లాహ్', target: 33 },
  { label: 'ٱلْحَمْدُ لِلَّهِ', roman: 'Alhamdulillah', telugu: 'అల్హందులిల్లాహ్', target: 33 },
  { label: 'ٱللَّهُ أَكْبَرُ', roman: 'Allahu Akbar', telugu: 'అల్లాహు అక్బర్', target: 34 },
  { label: 'لَا إِلَٰهَ إِلَّا ٱللَّهُ', roman: 'La ilaha illallah', telugu: 'లా ఇలాహ ఇల్లల్లాహ్', target: 100 },
  { label: 'أَسْتَغْفِرُ ٱللَّهَ', roman: 'Astaghfirullah', telugu: 'అస్తఘ్ఫిరుల్లాహ్', target: 100 },
])
const TARGETS = [33, 100, 1000]
const RING = 2 * Math.PI * 122
const BEAD_GAP = 30 // distance between beads on the strand, px
const SPARKS = Array.from({ length: 16 }, (_, i) => i)
const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const today = () => new Date().toDateString()

function loadCustomZikrs() {
  try {
    const val = JSON.parse(localStorage.getItem('tasbih_custom_zikrs'))
    return Array.isArray(val) ? val : []
  } catch { return [] }
}
function saveCustomZikrs(zikrs) {
  try { localStorage.setItem('tasbih_custom_zikrs', JSON.stringify(zikrs)) } catch { /* storage full */ }
}

// The count stays on the device, so it is still there after closing the app
function loadState() {
  const start = { preset: 0, count: 0, rounds: 0, day: today(), dayTotal: 0 }
  try {
    const s = JSON.parse(localStorage.getItem('tasbih_state'))
    if (!s || typeof s !== 'object') return start
    const n = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0)
    const sameDay = s.day === today()
    return { preset: n(s.preset), count: n(s.count), rounds: n(s.rounds), day: today(), dayTotal: sameDay ? n(s.dayTotal) : 0 }
  } catch { return start }
}

function buzz(pattern) {
  try { navigator.vibrate?.(pattern) } catch { /* not supported */ }
}

function TasbihCounter() {
  const navigate = useNavigate()
  const { transliteration } = useSettings()
  const te = transliteration === 'telugu'
  const [customZikrs, setCustomZikrs] = useState(loadCustomZikrs)
  const [showAddForm, setShowAddForm] = useState(false)
  const [customText, setCustomText] = useState('')
  const [customTarget, setCustomTarget] = useState(33)
  const [state, setState] = useState(loadState)
  const [taps, setTaps] = useState(0) // restarts the ripple on every tap
  const [done, setDone] = useState(false) // a round was just completed
  const doneTimer = useRef(null)
  const orbRef = useRef(null)
  const bounceAnim = useRef(null)
  const lastShown = useRef(null) // the number shown before this one, for the roll

  // The button dips and springs back on every tap, even when tapped quickly
  const bounce = useCallback((big) => {
    if (calm() || !orbRef.current?.animate) return
    bounceAnim.current?.cancel() // a quick second tap starts the spring again
    bounceAnim.current = orbRef.current.animate(
      big
        ? [{ transform: 'scale(1)' }, { transform: 'scale(0.9)', offset: 0.2 }, { transform: 'scale(1.08)', offset: 0.55 }, { transform: 'scale(0.985)', offset: 0.8 }, { transform: 'scale(1)' }]
        : [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(5px) scale(0.94)', offset: 0.28 }, { transform: 'translateY(-1px) scale(1.025)', offset: 0.68 }, { transform: 'translateY(0) scale(1)' }],
      { duration: big ? 720 : 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    )
  }, [])

  const allPresets = [...PRESETS, ...customZikrs]
  const active = state.preset < allPresets.length ? state.preset : 0
  const preset = allPresets[active]
  const count = Math.min(state.count, preset.target - 1)
  const total = state.rounds * preset.target + count

  useEffect(() => {
    try { localStorage.setItem('tasbih_state', JSON.stringify(state)) } catch { /* storage full */ }
  }, [state])
  useEffect(() => () => clearTimeout(doneTimer.current), [])

  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])

  const handleCount = useCallback(() => {
    const finishes = count + 1 >= preset.target
    setState(s => {
      const dayTotal = (s.day === today() ? s.dayTotal : 0) + 1
      return finishes
        ? { ...s, preset: active, count: 0, rounds: s.rounds + 1, day: today(), dayTotal }
        : { ...s, preset: active, count: count + 1, day: today(), dayTotal }
    })
    setTaps(t => t + 1)
    bounce(finishes)
    if (finishes) {
      buzz([90, 60, 160])
      setDone(true)
      clearTimeout(doneTimer.current)
      doneTimer.current = setTimeout(() => setDone(false), 1800)
    } else {
      buzz(18)
    }
  }, [active, count, preset.target, bounce])

  const handleUndo = useCallback(() => {
    setState(s => (count > 0 ? { ...s, count: count - 1, dayTotal: Math.max(0, s.dayTotal - 1) } : s))
  }, [count])

  const handleReset = useCallback(() => {
    setState(s => ({ ...s, count: 0, rounds: 0 }))
    setDone(false)
  }, [])

  const handlePreset = useCallback((idx) => {
    setState(s => ({ ...s, preset: idx, count: 0, rounds: 0 }))
    setDone(false)
  }, [])

  const handleAddCustom = useCallback(() => {
    const text = customText.trim()
    if (!text) return
    const target = Math.min(Math.max(parseInt(customTarget, 10) || 33, 1), 10000)
    const updated = [...customZikrs, { label: text, roman: text, telugu: '', target, isCustom: true }]
    setCustomZikrs(updated)
    saveCustomZikrs(updated)
    setCustomText('')
    setCustomTarget(33)
    setShowAddForm(false)
    handlePreset(PRESETS.length + updated.length - 1)
  }, [customText, customTarget, customZikrs, handlePreset])

  const handleRemoveCustom = useCallback((customIdx) => {
    const updated = customZikrs.filter((_, i) => i !== customIdx)
    setCustomZikrs(updated)
    saveCustomZikrs(updated)
    const removed = PRESETS.length + customIdx
    if (active === removed) handlePreset(0)
    else if (active > removed) setState(s => ({ ...s, preset: active - 1 }))
  }, [customZikrs, active, handlePreset])

  // Space or Enter counts, as a tap does
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return
      if (e.target.closest?.('input, button, a')) return
      e.preventDefault()
      handleCount()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleCount])

  const shown = done ? preset.target : count
  const progress = shown / preset.target
  const left = preset.target - count
  // Roll the number up when counting, down when taking one back
  const before = lastShown.current
  const rollDown = before !== null && shown === before - 1
  useEffect(() => { lastShown.current = shown }, [shown])
  // The strand of beads: a few either side of the gap, one passing on each tap
  const beads = []
  for (let i = shown - 6; i < shown + 6; i++) {
    if (i < 0 || i >= preset.target) continue
    const passed = i < shown
    const slot = passed ? i - shown : i - shown + 1 // -1, -2 ... to the left; 1, 2 ... to the right
    beads.push({ i, passed, x: slot * BEAD_GAP + (passed ? -10 : 10), far: Math.abs(slot) > 4 })
  }

  return (
    <div className="tasbih-page">
      <header className="tasbih-page-header">
        <button className="tasbih-page-back" onClick={handleBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="tasbih-page-title-group">
          <h1 className="tasbih-page-title">{te ? 'తస్బీహ్ కౌంటర్' : 'Tasbih Counter'}</h1>
          <span className="tasbih-page-subtitle">{te ? 'ధిక్ర్ ఎంచుకోండి, వృత్తాన్ని నొక్కండి' : 'Choose a dhikr, then tap the circle'}</span>
        </div>
      </header>

      {/* Choose the dhikr */}
      <div className="tb-chips" role="tablist" aria-label={te ? 'ధిక్ర్ ఎంచుకోండి' : 'Choose a dhikr'}>
        {allPresets.map((p, i) => (
          <span key={i} className={`tb-chip ${active === i ? 'is-active' : ''}`}>
            <button className="tb-chip-main" role="tab" aria-selected={active === i} onClick={() => handlePreset(i)}>
              <span className="tb-chip-name">{te && p.telugu ? p.telugu : p.roman}</span>
              <span className="tb-chip-target">{p.target}</span>
            </button>
            {p.isCustom && (
              <button
                className="tb-chip-remove"
                onClick={() => handleRemoveCustom(i - PRESETS.length)}
                aria-label={te ? `${p.roman} తొలగించండి` : `Remove ${p.roman}`}
              >×</button>
            )}
          </span>
        ))}
        <span className={`tb-chip tb-chip-add ${showAddForm ? 'is-active' : ''}`}>
          <button className="tb-chip-main" onClick={() => setShowAddForm(v => !v)} aria-expanded={showAddForm}>
            <span className="tb-chip-name">{showAddForm ? (te ? 'మూసివేయండి' : 'Close') : (te ? '+ మీ సొంత ధిక్ర్' : '+ Your own dhikr')}</span>
          </button>
        </span>
      </div>

      {showAddForm && (
        <form className="tb-form tb-glass" onSubmit={(e) => { e.preventDefault(); handleAddCustom() }}>
          <label className="tb-form-label" htmlFor="tb-text">{te ? 'ధిక్ర్ లేదా దుఆ' : 'Dhikr or dua'}</label>
          <input
            id="tb-text"
            type="text"
            className="tb-input"
            placeholder={te ? 'ఉదా: సుబ్హానల్లాహి వ బిహమ్దిహి' : 'e.g. SubhanAllahi wa bihamdihi'}
            value={customText}
            onChange={e => setCustomText(e.target.value)}
            maxLength={100}
            autoFocus
          />
          <span className="tb-form-label">{te ? 'ఎన్ని సార్లు' : 'How many times'}</span>
          <div className="tb-form-row">
            {TARGETS.map(t => (
              <button type="button" key={t} className={`tb-pill ${Number(customTarget) === t ? 'is-active' : ''}`} onClick={() => setCustomTarget(t)}>{t}</button>
            ))}
            <input
              type="number"
              className="tb-input tb-input-num"
              aria-label={te ? 'ఎన్ని సార్లు' : 'How many times'}
              value={customTarget}
              onChange={e => setCustomTarget(e.target.value)}
              min={1}
              max={10000}
            />
          </div>
          <button type="submit" className="tb-save" disabled={!customText.trim()}>{te ? 'చేర్చండి' : 'Add'}</button>
        </form>
      )}

      <div className="tb-stage">
        <div className="tb-glow tb-glow-a" aria-hidden="true" />
        <div className="tb-glow tb-glow-b" aria-hidden="true" />

        {/* What is being recited */}
        <div className="tb-dhikr" key={active}>
          <p className="tb-arabic" dir="rtl" lang="ar">{preset.label}</p>
          {!preset.isCustom && <p className="tb-name">{te ? preset.telugu : preset.roman}</p>}
        </div>

        {/* The counter: one big glass button */}
        <div className={`tb-orb-wrap ${done ? 'is-done' : ''}`}>
          <svg className="tb-ring" viewBox="0 0 260 260" aria-hidden="true">
            <defs>
              <linearGradient id="tb-ring-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="var(--accent-light)" />
                <stop offset="1" stopColor="var(--accent)" />
              </linearGradient>
            </defs>
            <circle className="tb-ring-track" cx="130" cy="130" r="122" />
            <g className="tb-ring-head" style={{ transform: `rotate(${progress * 360}deg)`, opacity: progress > 0 ? 1 : 0 }}>
              <circle cx="252" cy="130" r="7" />
            </g>
            <circle
              className="tb-ring-fill"
              cx="130" cy="130" r="122"
              stroke="url(#tb-ring-grad)"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - progress)}
            />
          </svg>
          {taps > 0 && (
            <span className="tb-ripples" key={taps} aria-hidden="true">
              <span className="tb-ripple" />
              <span className="tb-ripple tb-ripple-late" />
            </span>
          )}
          {done && (
            <span className="tb-sparks" aria-hidden="true">
              {SPARKS.map(i => <span key={i} className="tb-spark" style={{ '--a': `${i * 22.5}deg`, '--d': `${(i % 4) * 40}ms`, '--r': i % 2 ? '1' : '0.72' }} />)}
            </span>
          )}
          <button
            ref={orbRef}
            className="tb-orb"
            onClick={handleCount}
            aria-label={te ? `లెక్కించండి. ${count} / ${preset.target}` : `Count. ${count} of ${preset.target}`}
          >
            <span className="tb-orb-shine" aria-hidden="true" />
            {taps > 0 && <span className="tb-sheen" key={taps} aria-hidden="true" />}
            <span className={`tb-roll ${rollDown ? 'is-down' : ''}`}>
              {before !== null && before !== shown && <span className="tb-count tb-count-out" key={`out-${shown}`} aria-hidden="true">{before}</span>}
              <span className="tb-count tb-count-in" key={shown}>{shown}</span>
            </span>
            <span className="tb-of">/ {preset.target}</span>
          </button>
        </div>

        {/* Beads on a strand, as on a real tasbih: one slides across on each tap */}
        <div className="tb-strand" aria-hidden="true">
          {beads.map(b => (
            <span
              key={b.i}
              className={`tb-bead ${b.passed ? 'is-passed' : ''}`}
              style={{ transform: `translateX(${b.x}px)`, opacity: b.far ? 0 : 1 }}
            />
          ))}
        </div>

        <p className="tb-status" aria-live="polite">
          {done
            ? (te ? `${preset.target} పూర్తయింది · మాషా అల్లాహ్` : `${preset.target} completed · Masha Allah`)
            : count === 0
              ? (te ? 'లెక్కించడానికి వృత్తాన్ని నొక్కండి' : 'Tap the circle to count')
              : (te ? `ఇంకా ${left}` : `${left} to go`)}
        </p>

        <div className="tb-actions">
          <button className="tb-action tb-glass" onClick={handleUndo} disabled={count === 0}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18" aria-hidden="true">
              <path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>
            </svg>
            {te ? 'ఒకటి తగ్గించు' : 'Undo one'}
          </button>
          <button className="tb-action tb-glass" onClick={handleReset} disabled={total === 0}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>
            </svg>
            {te ? 'మళ్ళీ మొదలు' : 'Start over'}
          </button>
        </div>

        <div className="tb-stats">
          <div className="tb-stat tb-glass">
            <span className="tb-stat-num">{state.rounds}</span>
            <span className="tb-stat-label">{te ? 'పూర్తయిన రౌండ్లు' : 'Rounds done'}</span>
          </div>
          <div className="tb-stat tb-glass">
            <span className="tb-stat-num">{total}</span>
            <span className="tb-stat-label">{te ? 'ఈ ధిక్ర్ మొత్తం' : 'This dhikr'}</span>
          </div>
          <div className="tb-stat tb-glass">
            <span className="tb-stat-num">{state.dayTotal}</span>
            <span className="tb-stat-label">{te ? 'ఈ రోజు మొత్తం' : 'Today'}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TasbihCounter

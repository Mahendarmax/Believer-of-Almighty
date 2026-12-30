import React, { useState, useEffect, useRef, useCallback, useMemo, memo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useSettings } from '../context/SettingsContext'
import { RECITERS, surahs, getSurahVerses, getVerseAudioUrl } from '../data/quranData'
import { romanToTelugu, romanToTeluguRecited } from '../utils/teluguTransliteration'
import { romanToRecited } from '../utils/recitation'
import AudioPlayer from '../components/AudioPlayer'
import { openPage } from '../utils/openPage'
import { hadithOfTheDay } from '../data/hadith'
import { getLog, summarize } from '../utils/readingLog'
import './Home.css'

/* ------------------------------------------------------------------
   Home — a glass console over the courtyard of the Kaaba.
   One search bar, one floating menu (a rail that opens into the full
   menu on desktop, a dock and a sheet on phones), and a quiet index of
   the app on the stage below. This file is interface only: it reads the
   same data and settings as before and changes none of them.
   ------------------------------------------------------------------ */

// Timings mirrored in Home.css
const SHEET_CLOSE_MS = 220
const MENU_OUT_MS = 120
const MENU_MORPH_MS = 440

// Static counts — avoid importing large data modules on the home page
const COUNTS = { namaz: 8, duas: 30, dosdonts: 92, asma: 99, adhkar: 55, hadith: 969, ruqyah: 21, isa: 60, seerah: 48 }

// One icon set: 24px grid, one stroke weight, no fills
const ICONS = {
  read: <><path d="M12 6.5c-1.8-1.3-4.2-2-7-2v13c2.8 0 5.2.7 7 2 1.8-1.3 4.2-2 7-2v-13c-2.8 0-5.2.7-7 2z"/><path d="M12 6.5v13"/></>,
  namaz: <><path d="M3.5 20.5h17"/><path d="M6 20.5V13c0-3.2 2.6-4.8 6-8 3.4 3.2 6 4.8 6 8v7.5"/><path d="M12 2.5V5"/><path d="M10 20.5V17a2 2 0 0 1 4 0v3.5"/></>,
  duas: <path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z"/>,
  dosdonts: <><path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.2 1.2L7 4.9"/><path d="M4 10.8l2.4 2.4M6.4 10.8L4 13.2"/><path d="M3.5 18l1.2 1.2L7 16.9"/></>,
  asma: <><rect x="6" y="6" width="12" height="12" rx="0.5"/><rect x="6" y="6" width="12" height="12" rx="0.5" transform="rotate(45 12 12)"/></>,
  tasbih: <><circle cx="12" cy="10.5" r="6.5" strokeDasharray="0.01 3.4" strokeWidth="2.6"/><path d="M12 17v4.5M10.5 21.5h3"/></>,
  adhkar: <><circle cx="12" cy="12" r="3.8"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/></>,
  ruqyah: <><path d="M12 3l7 2.6v5.6c0 4.3-2.9 7.9-7 9.3-4.1-1.4-7-5-7-9.3V5.6z"/><path d="M9 12l2.2 2.2L15.2 10"/></>,
  hadith: <><path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3v-3H5A1.5 1.5 0 0 1 3.5 16V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M8 10h8M8 13.5h5"/></>,
  tracker: <><path d="M4 20.5h16"/><path d="M7 20.5v-6M12 20.5v-11M17 20.5V5"/></>,
  live: <><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/></>,
  isa: <><path d="M7 3.5h10.5a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H7A2 2 0 0 1 5 18.5v-13a2 2 0 0 1 2-2z"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/></>,
  seerah: <><circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2"/></>,
  fav: <path d="M12 20s-7.2-4.5-7.2-10.2A4.1 4.1 0 0 1 12 7.2a4.1 4.1 0 0 1 7.2 2.6C19.2 15.5 12 20 12 20z"/>,
  search: <><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></>,
  gear: <><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></>,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></>,
  support: <path d="M20 15a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z"/>,
  reciter: <><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
  chevron: <path d="M9 6l6 6-6 6"/>,
  back: <path d="M15 6l-6 6 6 6"/>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6"/>,
  close: <path d="M18 6L6 18M6 6l12 12"/>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5"/>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/></>,
}

const Icon = ({ name, size = 20 }) => (
  <svg className="hm-icon" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICONS[name]}
  </svg>
)

// Every destination in the app, grouped the way the menu shows them
function useDestinations(te, favCount) {
  return useMemo(() => [
    {
      id: 'read', label: te ? 'చదవండి' : 'Read',
      items: [
        { id: 'surahs', to: '/surahs', icon: 'read', label: te ? 'ఖురాన్ చదవండి' : 'Read the Quran', alt: te ? null : 'ఖురాన్ చదవండి', meta: te ? '114 సూరాలు' : '114 surahs' },
        { id: 'tracker', to: '/reading-goal', icon: 'tracker', label: te ? 'పఠన లక్ష్యం & ఖత్మ్' : 'Reading goal and Khatm', alt: te ? null : 'పఠన లక్ష్యం & ఖత్మ్', meta: te ? 'రోజువారీ ఆయతుల లక్ష్యం' : 'Daily verse goal' },
        { id: 'fav', to: '/favorites', icon: 'fav', label: te ? 'ఇష్టమైనవి' : 'Favorites', alt: te ? null : 'ఇష్టమైనవి', meta: `${favCount} ${te ? 'సేవ్ చేసినవి' : 'saved'}` },
      ],
    },
    {
      id: 'worship', label: te ? 'ఆరాధన' : 'Worship',
      items: [
        { id: 'namaz', to: '/namaz', icon: 'namaz', label: te ? 'నమాజ్ సూరాలు' : 'Namaz surahs', alt: te ? null : 'నమాజ్ సూరాలు', meta: `${COUNTS.namaz} ${te ? 'సూరాలు' : 'surahs'}` },
        { id: 'duas', to: '/duas', icon: 'duas', label: te ? 'దుఆలు' : 'Duas', alt: te ? null : 'దుఆలు', meta: `${COUNTS.duas} ${te ? 'దుఆలు' : 'duas'}` },
        { id: 'adhkar', to: '/adhkar', icon: 'adhkar', label: te ? 'రోజువారీ అధ్కార్' : 'Daily adhkar', alt: te ? null : 'రోజువారీ అధ్కార్', meta: `${COUNTS.adhkar} ${te ? 'అధ్కార్' : 'adhkar'}` },
        { id: 'asma', to: '/names-of-allah', icon: 'asma', label: te ? 'అల్లాహ్ 99 నామాలు' : '99 Names of Allah', alt: te ? null : 'అల్లాహ్ 99 నామాలు', meta: `${COUNTS.asma} ${te ? 'నామాలు' : 'names'}` },
        { id: 'tasbih', to: '/tasbih', icon: 'tasbih', label: te ? 'తస్బీహ్ కౌంటర్' : 'Tasbih counter', alt: te ? null : 'తస్బీహ్ కౌంటర్', meta: te ? 'డిజిటల్ ధిక్ర్' : 'Digital dhikr' },
      ],
    },
    {
      id: 'learn', label: te ? 'నేర్చుకోండి' : 'Learn',
      items: [
        { id: 'hadith', to: '/hadith', icon: 'hadith', label: te ? 'సహీహ్ హదీసులు' : 'Sahih hadith', alt: te ? null : 'సహీహ్ హదీసులు', meta: `${COUNTS.hadith} ${te ? 'హదీసులు' : 'hadith'}` },
        { id: 'ruqyah', to: '/ruqyah', icon: 'ruqyah', label: te ? 'రుఖ్యా' : 'Ruqyah', alt: te ? null : 'రుఖ్యా', meta: `${COUNTS.ruqyah} ${te ? 'ఆయతులు' : 'passages'}` },
        { id: 'dosdonts', to: '/dos-and-donts', icon: 'dosdonts', label: te ? 'ఆదేశాలు & నిషేధాలు' : "Dos and don'ts in Islam", alt: te ? null : 'ఆదేశాలు & నిషేధాలు', meta: `${COUNTS.dosdonts} ${te ? 'అంశాలు' : 'items'}` },
        { id: 'isa', to: '/prophet-isa', icon: 'isa', label: te ? 'ప్రవక్త ఈసా (అ)' : 'Prophet Isa (Jesus)', alt: te ? null : 'ప్రవక్త ఈసా (అ)', meta: `${COUNTS.isa} ${te ? 'వచనాలు' : 'verses'}` },
        { id: 'seerah', to: '/prophet-muhammad', icon: 'seerah', label: te ? 'ప్రవక్త ﷺ జీవిత చరిత్ర' : 'Seerah of the Prophet ﷺ', alt: te ? null : 'ప్రవక్త ﷺ జీవిత చరిత్ర', meta: `${COUNTS.seerah} ${te ? 'సంఘటనలు' : 'events'}` },
      ],
    },
  ], [te, favCount])
}

/* ------------------------------------------------------------------
   Sheet — one dialog for the verse, the phone menu and support.
   Rises out of a blur, leaves faster than it arrives, closes on Escape
   or a tap outside, and holds the page still behind it.
   ------------------------------------------------------------------ */
function Sheet({ open, onClose, label, variant = 'center', children }) {
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  const panelRef = useRef(null)

  useEffect(() => {
    if (open) {
      setMounted(true)
      setClosing(false)
      return
    }
    if (!mounted) return
    setClosing(true)
    const t = setTimeout(() => { setMounted(false); setClosing(false) }, SHEET_CLOSE_MS)
    return () => clearTimeout(t)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const previous = document.activeElement
    panelRef.current?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      previous?.focus?.({ preventScroll: true })
    }
  }, [open, onClose])

  if (!mounted) return null
  return createPortal(
    <div className={`hm-scrim${closing ? ' is-closing' : ''}`} data-variant={variant} onClick={onClose}>
      <div
        ref={panelRef}
        className="hm-sheet glass"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  )
}

/* ------------------------------------------------------------------
   Menu body — shared by the desktop sidebar and the phone sheet.
   Three views that drill into each other: menu, settings, reciter.
   ------------------------------------------------------------------ */
const MenuBody = memo(function MenuBody({ favCount, te, onGo, onSupport, view, setView }) {
  const { transliteration, setTransliteration, reciter, setReciter, theme, setTheme } = useSettings()
  const [leaving, setLeaving] = useState(false)
  const [filter, setFilter] = useState('')
  const pillRef = useRef(null)

  const reciterName = useMemo(() => RECITERS.find(r => r.id === reciter)?.name || '', [reciter])
  const reciters = useMemo(() => {
    if (!filter) return RECITERS
    const q = filter.toLowerCase()
    return RECITERS.filter(r => r.name.toLowerCase().includes(q) || r.nameAr.includes(filter))
  }, [filter])

  // Drill in or back: the current view blurs out, then the next one rises in
  const swap = useCallback((next) => {
    setLeaving(true)
    setTimeout(() => { setView(next); setFilter(''); setLeaving(false) }, MENU_OUT_MS)
  }, [setView])

  // One pill slides between rows instead of each row lighting up
  const movePill = useCallback((e) => {
    if (e.type === 'pointerenter' && e.pointerType !== 'mouse') return
    if (e.type === 'focus' && !e.currentTarget.matches(':focus-visible')) return
    const row = e.currentTarget
    const pill = pillRef.current
    if (!pill) return
    pill.style.transform = `translateY(${row.offsetTop}px)`
    pill.style.height = `${row.offsetHeight}px`
    pill.style.opacity = '1'
  }, [])
  const hidePill = useCallback(() => {
    if (pillRef.current) pillRef.current.style.opacity = '0'
  }, [])
  const rowProps = { onPointerEnter: movePill, onFocus: movePill }

  let i = 0
  const next = () => ({ '--i': i++ })

  return (
    <div className={`hm-menu${leaving ? ' is-leaving' : ''}`} data-view={view}>
      {view === 'menu' && (
        <div className="hm-menu-view" onPointerLeave={hidePill} onBlur={hidePill}>
          <span className="hm-pill" ref={pillRef} aria-hidden="true" />
          <button type="button" className="hm-row rise" style={next()} onClick={(e) => onGo('/favorites', e)} {...rowProps}>
            <Icon name="fav" />
            <span className="hm-row-text">{te ? 'ఇష్టమైనవి' : 'Favorites'}</span>
            <span className="hm-row-meta">{favCount}</span>
          </button>
          <button type="button" className="hm-row rise" style={next()} onClick={(e) => onGo('/makkah-live', e)} {...rowProps}>
            <Icon name="live" />
            <span className="hm-row-text">{te ? 'మక్కా లైవ్' : 'Makkah Live'}</span>
            <span className="hm-row-chev"><Icon name="chevron" size={16} /></span>
          </button>
          <button type="button" className="hm-row rise" style={next()} onClick={() => swap('settings')} {...rowProps}>
            <Icon name="settings" />
            <span className="hm-row-text">{te ? 'సెట్టింగ్‌లు' : 'Settings'}</span>
            <span className="hm-row-chev"><Icon name="chevron" size={16} /></span>
          </button>
          <button type="button" className="hm-row rise" style={next()} onClick={onSupport} {...rowProps}>
            <Icon name="support" />
            <span className="hm-row-text">{te ? 'సపోర్ట్' : 'Support'}</span>
          </button>
        </div>
      )}

      {view === 'settings' && (
        <div className="hm-menu-view">
          <div className="hm-sub-head rise" style={next()}>
            <button type="button" className="hm-icon-btn" onClick={() => swap('menu')} aria-label={te ? 'వెనుకకు' : 'Back'}><Icon name="back" size={18} /></button>
            <h2 className="hm-sub-title">{te ? 'సెట్టింగ్‌లు' : 'Settings'}</h2>
          </div>

          <p className="hm-menu-label rise" style={next()}>{te ? 'లిప్యంతరీకరణ శైలి' : 'Transliteration'}</p>
          <div className="hm-seg rise" style={next()} role="radiogroup" aria-label={te ? 'లిప్యంతరీకరణ శైలి' : 'Transliteration'} data-value={transliteration}>
            <span className="hm-seg-thumb" aria-hidden="true" />
            {[
              ['english', 'English'],
              ['telugu', 'తెలుగు'],
              ['both', te ? 'రెండూ' : 'Both'],
            ].map(([value, text]) => (
              <button key={value} type="button" role="radio" aria-checked={transliteration === value} className="hm-seg-btn" onClick={() => setTransliteration(value)}>{text}</button>
            ))}
          </div>
          <p className="hm-help rise" style={next()}>
            {transliteration === 'english' && 'Bismillaahir Rahmaanir Raheem'}
            {transliteration === 'telugu' && 'బిస్మిల్లాహిర్ రహ్మానిర్ రహీమ్'}
            {transliteration === 'both' && (te ? 'ఇంగ్లీష్ + తెలుగు పక్కపక్కన' : 'English and Telugu side by side')}
          </p>

          <p className="hm-menu-label rise" style={next()}>{te ? 'ఖురాన్ రీసైటర్' : 'Reciter'}</p>
          <button type="button" className="hm-row hm-row-plain rise" style={next()} onClick={() => swap('reciter')}>
            <Icon name="reciter" />
            <span className="hm-row-text">{reciterName}</span>
            <span className="hm-row-chev"><Icon name="chevron" size={16} /></span>
          </button>

          <p className="hm-menu-label rise" style={next()}>{te ? 'రూపం' : 'Appearance'}</p>
          <button
            type="button"
            className="hm-row hm-row-plain rise"
            style={next()}
            role="switch"
            aria-checked={theme === 'dark'}
            onClick={() => setTheme(theme === 'dark' ? 'normal' : 'dark')}
          >
            <Icon name="duas" />
            <span className="hm-row-text">{te ? 'డార్క్ మోడ్' : 'Dark mode'}</span>
            <span className="hm-switch" aria-hidden="true"><span className="hm-switch-knob" /></span>
          </button>
        </div>
      )}

      {view === 'reciter' && (
        <div className="hm-menu-view">
          <div className="hm-sub-head rise" style={next()}>
            <button type="button" className="hm-icon-btn" onClick={() => swap('settings')} aria-label={te ? 'వెనుకకు' : 'Back'}><Icon name="back" size={18} /></button>
            <h2 className="hm-sub-title">{te ? 'ఖురాన్ రీసైటర్' : 'Reciter'}</h2>
          </div>
          <label className="hm-field rise" style={next()}>
            <Icon name="search" size={16} />
            <input
              type="text"
              value={filter}
              onChange={e => setFilter(e.target.value)}
              placeholder={te ? 'రీసైటర్ వెతకండి' : 'Search reciters'}
              aria-label={te ? 'రీసైటర్ వెతకండి' : 'Search reciters'}
            />
          </label>
          <div className="hm-reciters rise" style={next()} role="listbox" aria-label={te ? 'రీసైటర్లు' : 'Reciters'}>
            {reciters.length === 0 && <p className="hm-help">{te ? 'రీసైటర్లు కనుగొనలేదు' : 'No reciters found'}</p>}
            {reciters.map(r => (
              <button key={r.id} type="button" role="option" aria-selected={reciter === r.id} className="hm-reciter" onClick={() => setReciter(r.id)}>
                <span className="hm-reciter-name">{r.name}</span>
                <span className="hm-reciter-ar" dir="rtl" lang="ar">{r.nameAr}</span>
                <span className="hm-reciter-check">{reciter === r.id && <Icon name="check" size={16} />}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
})

/* ------------------------------------------------------------------
   Search — one bar for the whole Quran.
   "yasin" lists surahs; "2:255" or "kahf 10" opens that verse.
   ------------------------------------------------------------------ */
function parseQuery(raw) {
  const q = raw.trim()
  if (!q) return { text: '', verse: null, surahNum: null }
  const ref = q.match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/)
  if (ref) return { text: '', surahNum: parseInt(ref[1]), verse: parseInt(ref[2]) }
  const named = q.match(/^(.*\D)\s+(\d{1,3})$/)
  if (named) return { text: named[1].trim(), verse: parseInt(named[2]), surahNum: null }
  if (/^\d{1,3}$/.test(q)) return { text: '', surahNum: parseInt(q), verse: null }
  return { text: q, verse: null, surahNum: null }
}

const TOUCH_MEDIA = '(hover: none) and (pointer: coarse)'
const loose = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, '')

const HomeSearch = memo(function HomeSearch({ te, onOpenSurah, onOpenVerse, busy }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [picked, setPicked] = useState(null) // the surah whose verses are shown
  const wrapRef = useRef(null)
  // Touch screens: the first tap only shows the surah list. The keyboard comes
  // up when the reader then taps the search field itself.
  const [touch, setTouch] = useState(() => window.matchMedia(TOUCH_MEDIA).matches)
  useEffect(() => {
    const mq = window.matchMedia(TOUCH_MEDIA)
    const on = () => setTouch(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  const parsed = useMemo(() => parseQuery(query), [query])
  const results = useMemo(() => {
    let list
    if (parsed.surahNum) {
      list = surahs.filter(s => s.number === parsed.surahNum)
    } else {
      const q = parsed.text.toLowerCase()
      const lq = loose(parsed.text)
      list = surahs.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.nameEnglish.toLowerCase().includes(q) ||
        (s.nameTelugu && s.nameTelugu.includes(parsed.text)) ||
        (lq.length > 1 && loose(s.name).includes(lq))
      )
    }
    return list.map(s => {
      const verse = parsed.verse
      const valid = verse ? verse >= 1 && verse <= s.ayahs : true
      return { surah: s, verse, valid }
    })
  }, [query, parsed])

  useEffect(() => { setActive(0); setPicked(null) }, [query])

  // Keep the highlighted row in view when moving with the arrow keys
  const reveal = () => requestAnimationFrame(() => {
    wrapRef.current?.querySelector('.hm-result.is-active')?.scrollIntoView({ block: 'nearest' })
  })

  useEffect(() => {
    if (!open) return
    const outside = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  // Step 1: pick a surah (or open "2:255" straight away). Step 2: pick a verse.
  const choose = useCallback((r) => {
    if (!r || !r.valid) return
    if (r.verse) { setOpen(false); onOpenVerse(r.surah, r.verse) }
    else setPicked(r.surah)
  }, [onOpenVerse])

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(a + 1, Math.max(results.length - 1, 0))); reveal() }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); reveal() }
    else if (e.key === 'Enter') { e.preventDefault(); choose(results[active]) }
    else if (e.key === 'Escape') { setOpen(false) }
  }

  const showList = open
  const sName = (s) => (te ? (s.nameTelugu || s.name) : s.name)

  return (
    <div className="hm-search" ref={wrapRef}>
      <div className="hm-search-bar glass">
        <Icon name="search" />
        {touch && !open ? (
          <button
            type="button"
            className={`hm-search-input hm-search-face${query ? '' : ' is-empty'}`}
            aria-haspopup="listbox"
            aria-expanded="false"
            aria-label={te ? 'సూరాల జాబితా తెరవండి' : 'Show the surah list'}
            onClick={() => setOpen(true)}
          >
            {query || (te ? 'సూరా పేరు లేదా 2:255' : 'Surah name or 2:255')}
          </button>
        ) : (
        <input
          className="hm-search-input"
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls="hm-search-results"
          aria-autocomplete="list"
          aria-label={te ? 'సూరా లేదా ఆయత్ వెతకండి' : 'Search a surah or a verse'}
          placeholder={te ? 'సూరా పేరు లేదా 2:255' : 'Surah name or 2:255'}
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          spellCheck="false"
          enterKeyHint="search"
        />
        )}
        {busy && <span className="hm-spinner" aria-hidden="true" />}
        {query && !busy && (
          <button type="button" className="hm-icon-btn" onClick={() => { setQuery(''); setOpen(false) }} aria-label={te ? 'తొలగించు' : 'Clear search'}>
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      {showList && (
        <div className="hm-results glass">
          {picked ? (
            <div className="hm-pick">
              <div className="hm-pick-head">
                <button type="button" className="hm-icon-btn" onClick={() => setPicked(null)} aria-label={te ? 'సూరాల జాబితాకు వెనుకకు' : 'Back to surahs'}>
                  <Icon name="back" size={18} />
                </button>
                <div className="hm-pick-title">
                  <span className="hm-result-name">{picked.number}. {sName(picked)}</span>
                  <span className="hm-result-sub">{te ? `${picked.ayahs} ఆయతులు · ఆయత్ ఎంచుకోండి` : `${picked.ayahs} verses · choose a verse`}</span>
                </div>
                <button type="button" className="hm-pick-open" onClick={(e) => { setOpen(false); onOpenSurah(picked, e) }}>
                  {te ? 'పూర్తి సూరా' : 'Full surah'}
                  <Icon name="arrow" size={16} />
                </button>
              </div>
              <div className="hm-verse-grid" role="group" aria-label={te ? 'ఆయతులు' : 'Verses'}>
                {Array.from({ length: picked.ayahs }, (_, n) => (
                  <button
                    key={n}
                    type="button"
                    className="hm-verse-num"
                    aria-label={`${te ? 'ఆయత్' : 'Verse'} ${n + 1}`}
                    onClick={() => { setOpen(false); onOpenVerse(picked, n + 1) }}
                  >
                    {n + 1}
                  </button>
                ))}
              </div>
            </div>
          ) : (
          <div className="hm-results-list" id="hm-search-results" role="listbox" aria-label={te ? 'సూరాలు' : 'Surahs'}>
          {results.length === 0 && (
            <p className="hm-results-empty">{te ? `"${query.trim()}" కి సూరా కనుగొనబడలేదు` : `No surah matches "${query.trim()}"`}</p>
          )}
          {results.map((r, idx) => (
            <button
              key={r.surah.number}
              type="button"
              role="option"
              aria-selected={idx === active}
              aria-disabled={!r.valid}
              className={`hm-result${idx === active ? ' is-active' : ''}`}
              style={{ '--i': idx }}
              onPointerEnter={() => setActive(idx)}
              onClick={() => choose(r)}
            >
              <span className="hm-result-num">{r.surah.number}</span>
              <span className="hm-result-text">
                <span className="hm-result-name">{sName(r.surah)}</span>
                <span className="hm-result-sub">
                  {r.verse
                    ? (r.valid
                        ? `${te ? 'ఆయత్' : 'Verse'} ${r.verse}`
                        : (te ? `ఈ సూరాలో ${r.surah.ayahs} ఆయతులు మాత్రమే ఉన్నాయి` : `This surah has only ${r.surah.ayahs} verses`))
                    : `${te ? r.surah.name : r.surah.nameEnglish} · ${r.surah.ayahs} ${te ? 'ఆయతులు' : 'verses'}`}
                </span>
              </span>
              {r.valid && <span className="hm-result-go"><Icon name="arrow" size={16} /></span>}
            </button>
          ))}
          </div>
          )}
        </div>
      )}
    </div>
  )
})

// Short, self-contained verses for the hero; one per day, in order.
const DAILY_VERSES = [
  [94, 5], [13, 28], [2, 152], [2, 153], [3, 139], [93, 5], [94, 6], [55, 13],
  [40, 60], [2, 45], [29, 69], [14, 7], [16, 128], [33, 41], [87, 14], [91, 9],
  [93, 3], [96, 1], [112, 1], [108, 1], [64, 11], [3, 200],
]
const dayIndex = () => {
  const d = new Date()
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000)
}
// The sky over the courtyard follows the visitor's clock.
const skyNow = () => {
  const h = new Date().getHours() + new Date().getMinutes() / 60
  if (h >= 4.5 && h < 6.5) return 'dawn'
  if (h >= 6.5 && h < 16.5) return 'day'
  if (h >= 16.5 && h < 19) return 'dusk'
  return 'night'
}

const HERO_PHOTO = `${import.meta.env.BASE_URL}hero-kaaba.jpg`
// Upright version sized for phones, so the browser never stretches a small file
const HERO_PHOTO_PHONE = `${import.meta.env.BASE_URL}hero-kaaba-phone.jpg`
// Several widths, so the browser picks the file closest to the screen's own
// pixels and does not have to shrink a detailed picture (which shimmers)
const HERO_SET = `${import.meta.env.BASE_URL}hero-kaaba-1280.jpg 1280w, ${import.meta.env.BASE_URL}hero-kaaba-1440.jpg 1440w, ${HERO_PHOTO} 1920w, ${import.meta.env.BASE_URL}hero-kaaba-2268.jpg 2268w`
const PHONE_MEDIA = '(max-width: 899px)'
const HERO_PHONE_MEDIA ='(max-width: 720px), (orientation: portrait)'

const Home = React.memo(function Home() {
  const navigate = useNavigate()
  const { lastRead, favorites, transliteration, reciter, showArabic } = useSettings()
  const te = transliteration === 'telugu'
  const groups = useDestinations(te, favorites.length)

  // Gear menu: a glass button that opens into a small panel
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPhase, setMenuPhase] = useState('idle') // idle | out | in
  const [menuView, setMenuView] = useState('menu')
  const sideRef = useRef(null)
  const timers = useRef([])

  // Support sheet and verse sheet
  const [supportOpen, setSupportOpen] = useState(false)
  const [verse, setVerse] = useState(null)
  const [verseOpen, setVerseOpen] = useState(false)
  const [verseBusy, setVerseBusy] = useState(false)
  const [verseError, setVerseError] = useState('')
  const [playing, setPlaying] = useState(null)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // Phones and tablets: the menu is part of the page, after the last section
  const [isPhone, setIsPhone] = useState(() => window.matchMedia(PHONE_MEDIA).matches)
  useEffect(() => {
    const mq = window.matchMedia(PHONE_MEDIA)
    const onChange = () => setIsPhone(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Rail <-> menu: content blurs out, the panel morphs, new content rises in
  const toggleMenu = useCallback((next) => {
    timers.current.forEach(clearTimeout)
    setMenuPhase('out')
    timers.current = [
      setTimeout(() => {
        setMenuOpen(prev => (typeof next === 'boolean' ? next : !prev))
        setMenuView('menu')
        setMenuPhase('in')
      }, MENU_OUT_MS),
      setTimeout(() => setMenuPhase('idle'), MENU_OUT_MS + MENU_MORPH_MS + 400),
    ]
  }, [])

  // The open menu floats over the page: Escape or a click outside closes it
  useEffect(() => {
    if (!menuOpen) return
    const outside = (e) => { if (sideRef.current && !sideRef.current.contains(e.target)) toggleMenu(false) }
    const onKey = (e) => { if (e.key === 'Escape') toggleMenu(false) }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen, toggleMenu])

  // The lens only renders behind an element in Chromium
  useEffect(() => {
    if (!window.chrome || !CSS.supports('backdrop-filter', 'blur(1px)')) return
    document.documentElement.classList.add('hm-lens')
    return () => document.documentElement.classList.remove('hm-lens')
  }, [])

  const go = useCallback((to, e) => {
    openPage(navigate, to, e)
  }, [navigate])

  const openSurah = useCallback((s, e) => openPage(navigate, `/surah/${s.number}`, e), [navigate])

  const openVerse = useCallback(async (s, verseNumber) => {
    setVerseError('')
    setVerseBusy(true)
    try {
      const verses = await getSurahVerses(s.number)
      const found = verses.find(v => v.number === verseNumber)
      if (found) {
        setVerse({ verse: found, surah: s })
        setVerseOpen(true)
      } else {
        setVerseError(te ? 'ఆయత్ కనుగొనబడలేదు' : 'Verse not found')
      }
    } catch {
      setVerseError(te ? 'ఆయత్ లోడ్ కాలేదు. మళ్ళీ ప్రయత్నించండి.' : 'The verse could not be loaded. Try again.')
    } finally {
      setVerseBusy(false)
    }
  }, [te])

  // Hero picture: a still photo. If the file cannot load, the hero keeps its
  // plain dark background instead of showing a broken image.
  const [photoMissing, setPhotoMissing] = useState(false)

  // Time-of-day sky, re-checked every few minutes
  const [sky, setSky] = useState(skyNow)
  useEffect(() => {
    const id = setInterval(() => setSky(skyNow()), 5 * 60 * 1000)
    return () => clearInterval(id)
  }, [])

  // Verse of the day: loaded from the same local data the reader uses
  const [daily, setDaily] = useState(null)
  useEffect(() => {
    let alive = true
    const [sn, vn] = DAILY_VERSES[dayIndex() % DAILY_VERSES.length]
    const s = surahs.find(x => x.number === sn)
    if (!s) return
    getSurahVerses(sn).then(vs => {
      const v = vs.find(x => x.number === vn)
      if (alive && v && (v.telugu || v.translation)) setDaily({ surah: s, verse: v })
    }).catch(() => {})
    return () => { alive = false }
  }, [])
  const dailyText = daily ? ((te ? daily.verse.telugu : daily.verse.translation) || daily.verse.telugu || daily.verse.translation) : ''

  const closeVerse = useCallback(() => { setVerseOpen(false); setPlaying(null) }, [])
  const closeSupport = useCallback(() => setSupportOpen(false), [])
  const openSupport = useCallback(() => setSupportOpen(true), [])
  const setSideView = useCallback((v) => setMenuView(v), [])

  const handleContinue = useCallback((e) => {
    if (lastRead) openPage(navigate, `/surah/${lastRead.surahNumber}?verse=${lastRead.verseNumber || 1}&t=${Date.now()}`, e)
  }, [navigate, lastRead])

  const worship = groups[1]
  const todayHadith = useMemo(() => hadithOfTheDay(), [])
  const goalToday = useMemo(() => summarize(getLog()), [])
  const learn = groups[2]
  const closeLabel = te ? 'మూసివేయి' : 'Close'

  // The gear menu: one element, placed beside the page on wide screens and
  // after the last section on phones
  const menuLane = (
    <div className="hm-lane" data-place={isPhone ? 'page' : 'side'}>
      <aside
        ref={sideRef}
        className="hm-side glass"
        data-state={menuOpen ? 'open' : 'closed'}
        data-phase={menuPhase}
        aria-label={te ? 'మెనూ' : 'Menu'}
      >
        <div className="hm-side-top">
          <button
            type="button"
            className="hm-handle"
            onClick={() => toggleMenu()}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? (te ? 'మెనూ మూసివేయి' : 'Close menu') : (te ? 'మెనూ తెరువు' : 'Open menu')}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
          </button>
          {(menuOpen || isPhone) && <span className="hm-brand">{te ? 'మెనూ' : 'Menu'}</span>}
        </div>
        {menuOpen && (
          <div className="hm-side-body">
            <MenuBody favCount={favorites.length} te={te} onGo={go} onSupport={openSupport} view={menuView} setView={setSideView} />
          </div>
        )}
      </aside>
    </div>
  )

  return (
    <div className="home">
      {/* Water lens: bends what is behind the small floating panes (Chromium only) */}
      <svg className="hm-defs" aria-hidden="true" focusable="false">
        <filter id="hm-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="1" seed="4" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="3" result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="34" xChannelSelector="R" yChannelSelector="G" result="bent" />
          <feGaussianBlur in="bent" stdDeviation="5" />
        </filter>
      </svg>


      {/* Hero: the courtyard at night, the title in the sky */}
      <header className="hm-hero" data-sky={sky} data-hero="photo">
        {!photoMissing && (
          <picture>
            <source media={HERO_PHONE_MEDIA} srcSet={HERO_PHOTO_PHONE} />
            <img
              className="hm-hero-photo"
              src={HERO_PHOTO}
              srcSet={HERO_SET}
              sizes="100vw"
              alt={te ? 'మస్జిద్ అల్-హరామ్‌లో కాబా' : 'The Kaaba in Masjid al-Haram'}
              decoding="sync"
              fetchpriority="high"
              draggable={false}
              onError={() => setPhotoMissing(true)}
            />
          </picture>
        )}
        <div className="hm-hero-title">
          <p className="hm-bismillah" lang="ar" dir="rtl">﷽</p>
          <h1 className={`hm-title${te ? ' is-te' : ''}`}>{te ? 'పవిత్ర ఖురాన్' : 'The Holy Quran'}</h1>
          <p className="hm-title-sub">
            <span lang="ar" dir="rtl" className="hm-title-ar">القرآن الكريم</span>
            <span className="hm-title-te">{te ? 'The Holy Quran' : 'పవిత్ర ఖురాన్'}</span>
          </p>
        </div>
        <div className="hm-hero-foot">
          {daily && dailyText ? (
            <button type="button" className="hm-daily" onClick={() => openVerse(daily.surah, daily.verse.number)}>
              <span className="hm-daily-label">{te ? 'నేటి ఆయత్' : 'Verse of the day'}</span>
              <span className="hm-daily-text">{dailyText}</span>
              <span className="hm-daily-ref">
                {te ? (daily.surah.nameTelugu || daily.surah.name) : daily.surah.name} {daily.surah.number}:{daily.verse.number}
                <Icon name="arrow" size={14} />
              </span>
            </button>
          ) : (
            <p className="hm-tagline">
              {te ? 'అల్లాహ్ మాటలను చదవండి, వినండి, అర్థం చేసుకోండి' : 'Read, listen to and understand the words of Allah'}
            </p>
          )}
        </div>
      </header>

      <div className="hm-body">
        {/* The gear menu sits beside the page on wide screens */}
        {!isPhone && menuLane}

      <main className="hm-main">
        {/* Search sits on the hero's lower edge */}
        <HomeSearch te={te} onOpenSurah={openSurah} onOpenVerse={openVerse} busy={verseBusy} />
        {verseError && <p className="hm-error" role="alert">{verseError}</p>}

        {/* Read: the one primary action on this screen */}
        <section className="hm-read glass" aria-labelledby="hm-read-title">
          {/* Tapping the title opens the surah list too; the button is the
              control for keyboards and screen readers */}
          <div className="hm-read-text hm-read-open" onClick={(e) => go('/surahs', e)}>
            <h2 className="hm-h2" id="hm-read-title">{te ? 'ఖురాన్ చదవండి' : 'Read the Quran'}</h2>
            <p className="hm-facts">
              <span>{te ? '114 సూరాలు' : '114 surahs'}</span>
              <span>{te ? '6,236 ఆయతులు' : '6,236 verses'}</span>
              <span>{te ? '30 పారాలు' : '30 parahs'}</span>
            </p>
          </div>
          <div className="hm-read-actions">
            <button type="button" className="hm-btn hm-btn-primary" onClick={(e) => go('/surahs', e)}>
              <Icon name="read" size={18} />
              {te ? 'చదవడం ప్రారంభించండి' : 'Start reading'}
            </button>
            <button type="button" className="hm-btn hm-btn-ghost" onClick={(e) => go('/reading-goal', e)}>
              <Icon name="tracker" size={18} />
              {te ? 'నేటి లక్ష్యం' : "Today's goal"} · {goalToday.todayCount}/{goalToday.goal}
            </button>
          </div>
          {lastRead && (
            <button type="button" className="hm-continue" onClick={handleContinue}>
              <span className="hm-continue-dot" aria-hidden="true" />
              <span className="hm-continue-text">
                <span className="hm-continue-label">{te ? 'చదవడం కొనసాగించు' : 'Continue reading'}</span>
                <span className="hm-continue-where">{lastRead.surahName} · {te ? 'ఆయత్' : 'Verse'} {lastRead.verseNumber || 1}</span>
              </span>
              <Icon name="arrow" size={18} />
            </button>
          )}
        </section>

        {/* Today's hadith: opens the hadith page */}
        <button type="button" className="hm-read glass hm-hadith" onClick={(e) => go('/hadith', e)}>
          <span className="hm-hadith-label">{te ? 'నేటి హదీసు' : 'Hadith of the day'}</span>
          <span className="hm-hadith-text">{te ? todayHadith.telugu : todayHadith.english}</span>
          <span className="hm-hadith-ref">{todayHadith.reference} <Icon name="arrow" size={14} /></span>
        </button>

        {/* The rest of the app, as two quiet lists on the stage */}
        <div className="hm-index">
          {[worship, learn].map(group => (
            <section key={group.id} className="hm-ledger glass" aria-labelledby={`hm-${group.id}`}>
              <h2 className="hm-ledger-title" id={`hm-${group.id}`}>{group.label}</h2>
              <div className="hm-cards">
                {group.items.map(it => (
                  <button key={it.id} type="button" className="hm-line glass" onClick={(e) => go(it.to, e)}>
                    <span className="hm-line-icon"><Icon name={it.icon} size={26} /></span>
                    <span className="hm-line-text">
                      <span className="hm-line-name">{it.label}</span>
                      <span className="hm-line-sub">{it.meta}</span>
                    </span>
                    <span className="hm-line-go"><Icon name="arrow" size={14} /></span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>

        {isPhone && menuLane}

        <footer className="hm-footer">
          <blockquote className="hm-quote">
            {te
              ? 'మరియు నిశ్చయంగా మేము ఖురాన్‌ను స్మరణ కొరకు సులభం చేశాము, కావున స్మరించేవారు ఎవరైనా ఉన్నారా?'
              : 'And We have certainly made the Quran easy for remembrance, so is there any who will remember?'}
          </blockquote>
          <cite className="hm-quote-ref">{te ? 'సూరహ్ అల్-ఖమర్ 54:17' : 'Surah Al-Qamar 54:17'}</cite>
        </footer>
      </main>
      </div>

      {/* Verse sheet */}
      <Sheet open={verseOpen} onClose={closeVerse} label={verse ? `${verse.surah.name} ${verse.verse.number}` : ''}>
        {verse && (
          <>
            <div className="hm-sheet-head">
              <div className="hm-verse-title">
                <h2 className="hm-sheet-title">{te ? (verse.surah.nameTelugu || verse.surah.name) : verse.surah.name}</h2>
                <p className="hm-sheet-sub">{te ? 'ఆయత్' : 'Verse'} {verse.verse.number} · {verse.surah.number}:{verse.verse.number}</p>
              </div>
              <div className="hm-verse-audio">
                <AudioPlayer
                  audioUrl={getVerseAudioUrl(verse.surah.number, verse.verse.number, reciter)}
                  verseNumber={verse.verse.number}
                  isGlobalPlaying={playing}
                  onPlay={setPlaying}
                />
              </div>
              <button type="button" className="hm-icon-btn hm-sheet-close" onClick={closeVerse} aria-label={closeLabel}><Icon name="close" size={18} /></button>
            </div>
            <div className="hm-sheet-scroll">
              {showArabic && verse.verse.arabic && (
                <p className="hm-verse-arabic" dir="rtl" lang="ar">{verse.verse.arabic}</p>
              )}
              {(transliteration === 'english' || transliteration === 'both') && verse.verse.roman && (
                <div className="hm-verse-block">
                  <span className="hm-verse-label">Transliteration</span>
                  <p>{romanToRecited(verse.verse.roman)}</p>
                </div>
              )}
              {(transliteration === 'telugu' || transliteration === 'both') && verse.verse.roman && (
                <div className="hm-verse-block">
                  <span className="hm-verse-label">{transliteration === 'both' ? 'తెలుగు లిప్యంతరీకరణ' : 'తెలుగు'}</span>
                  <p>{romanToTeluguRecited(verse.verse.roman)}</p>
                </div>
              )}
              {(transliteration === 'telugu' || transliteration === 'both') && verse.verse.telugu && (
                <div className="hm-verse-block">
                  <span className="hm-verse-label">అర్థం</span>
                  <p>{verse.verse.telugu}</p>
                </div>
              )}
              {(transliteration === 'english' || transliteration === 'both') && verse.verse.translation && (
                <div className="hm-verse-block">
                  <span className="hm-verse-label">Translation</span>
                  <p>{verse.verse.translation}</p>
                </div>
              )}
            </div>
            <div className="hm-sheet-foot">
              <button
                type="button"
                className="hm-btn hm-btn-primary"
                onClick={() => { closeVerse(); navigate(`/surah/${verse.surah.number}?verse=${verse.verse.number}&t=${Date.now()}`) }}
              >
                {te ? 'సూరాలో తెరువు' : 'Open in the surah'}
                <Icon name="arrow" size={16} />
              </button>
            </div>
          </>
        )}
      </Sheet>

      {/* Support sheet */}
      <Sheet open={supportOpen} onClose={closeSupport} label={te ? 'సపోర్ట్' : 'Support'}>
        <div className="hm-sheet-head">
          <h2 className="hm-sheet-title">{te ? 'సపోర్ట్' : 'Support'}</h2>
          <button type="button" className="hm-icon-btn hm-sheet-close" onClick={closeSupport} aria-label={closeLabel}><Icon name="close" size={18} /></button>
        </div>
        <div className="hm-sheet-scroll hm-support">
          <p className="hm-salam" dir="rtl" lang="ar">السلام عليكم ورحمة الله وبركاته</p>
          {(transliteration === 'english' || transliteration === 'both') && (
            <p className="hm-salam-sub">Assalaamu alaikum wa rahmatullaahi wa barakaatuhu</p>
          )}
          {(transliteration === 'telugu' || transliteration === 'both') && (
            <p className="hm-salam-sub">{romanToTelugu('Assalaamu alaikum wa rahmatullaahi wa barakaatuhu')}</p>
          )}
          <p className="hm-support-text">
            {te
              ? 'యాప్‌లో ఏవైనా టెక్స్ట్ లోపాలు లేదా తప్పులు కనిపించినా, లేదా ఈ వెబ్‌సైట్‌లో మీకు ఏదైనా ఇస్లామిక్ కంటెంట్ కావాలనుకుంటే, దయచేసి ఈ ఇమెయిల్ ద్వారా మమ్మల్ని సంప్రదించండి:'
              : 'If you notice any text errors or mistakes in the app, or if you would like any Islamic content added to this website, please contact us via this email:'}
          </p>
          <a href="mailto:quranintelugu.support@gmail.com" className="hm-btn hm-btn-ghost hm-mail">
            <Icon name="mail" size={18} />
            <span>quranintelugu.support@gmail.com</span>
          </a>
          <p className="hm-jazak">{te ? 'జజాకల్లాహు ఖైరన్' : 'JazakAllahu Khairan'}</p>
        </div>
      </Sheet>
    </div>
  )
})
Home.displayName = 'Home'

export default Home

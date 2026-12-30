import React, { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { HashRouter, Routes, Route, Navigate, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { SettingsProvider } from './context/SettingsContext'
import ErrorBoundary from './components/ErrorBoundary'
import { startSmoothWheel } from './utils/smoothWheel'
import './App.css'

// Lazy-load route components for code splitting
const Home = lazy(() => import('./pages/Home'))
const SurahList = lazy(() => import('./pages/SurahList'))
const VerseView = lazy(() => import('./pages/VerseView'))
const Favorites = lazy(() => import('./pages/Favorites'))
const NamazSurahs = lazy(() => import('./pages/NamazSurahs'))
const Duas = lazy(() => import('./pages/Duas'))
const DosAndDonts = lazy(() => import('./pages/DosAndDonts'))
const AsmaUlHusna = lazy(() => import('./pages/AsmaUlHusna'))
const TasbihCounter = lazy(() => import('./pages/TasbihCounter'))
const Adhkar = lazy(() => import('./pages/Adhkar'))
const Ruqyah = lazy(() => import('./pages/Ruqyah'))
const MakkahLive = lazy(() => import('./pages/MakkahLive'))
const Hadith = lazy(() => import('./pages/HadithLibrary'))
const ProphetIsa = lazy(() => import('./pages/ProphetIsa'))
const ProphetMuhammad = lazy(() => import('./pages/ProphetMuhammad'))

// Suspense fallback: matches app background to avoid any color-flash between
// lazy-loaded route transitions. Spinner fades in only after 200ms so cached
// chunks (which mount instantly) don't briefly show the loader.
const PageLoader = () => (
  <div data-loading="" style={{
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', minHeight: '60vh', gap: '12px',
    animation: 'pageLoaderFadeIn 0.2s ease-out 0.2s both'
  }}>
    <div style={{
      width: 36, height: 36, border: '2px solid rgba(var(--accent-rgb), 0.2)',
      borderTopColor: 'var(--accent-light)', borderRadius: '50%',
      animation: 'spin 0.7s linear infinite'
    }} />
  </div>
)

// View transitions: the browser takes a picture of the page being left and
// moves it on the GPU together with the page being opened, so the two overlap
// and the screen is never empty in between. Marked once on <html> so the
// styles know which path is in use.
const CAN_VT = typeof document !== 'undefined' && typeof document.startViewTransition === 'function'
if (CAN_VT) document.documentElement.dataset.vt = '1'

// Where the last tap landed, and the spot each open page grew from
const lastTap = { x: 0, y: 0, t: 0 }
const origins = new Map()
// A surah's verses start loading the moment a finger or the mouse touches
// its card, so they are ready by the time the tap completes and the page
// can open without waiting. (getSurahVerses caches and de-duplicates.)
let warmed = 0
function warm(e) {
  const el = e.target instanceof Element ? e.target.closest('[data-surah]') : null
  const n = el ? parseInt(el.dataset.surah) : 0
  if (!n || n === warmed) return
  warmed = n
  import('./data/quranData').then((m) => m.getSurahVerses(n)).catch(() => {})
}
if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointerdown',
    (e) => { lastTap.x = e.clientX; lastTap.y = e.clientY; lastTap.t = Date.now(); warm(e) },
    { capture: true, passive: true }
  )
  window.addEventListener('pointerover', warm, { capture: true, passive: true })
}

// One motion for every navigation. `shown` is the address whose page is on
// screen; it follows the real address through a view transition. `data-nav`
// tells the styles whether a page is being opened (PUSH) or closed (POP).
function usePageMotion() {
  const location = useLocation()
  const navType = useNavigationType()
  const [shown, setShown] = useState(location)

  useEffect(() => {
    // (the key alone is not enough: an address typed or restored by the
    // browser arrives with the same default key)
    const same = (x, y) => x.key === y.key && x.pathname === y.pathname && x.search === y.search
    if (same(location, shown)) return
    const root = document.documentElement
    // Closing: the browser's back, or a step up to a parent page (a page's
    // own back button often navigates forward to Home or the surah list)
    const closing =
      navType === 'POP' ||
      (location.pathname === '/' && shown.pathname !== '/') ||
      (location.pathname === '/surahs' && shown.pathname.startsWith('/surah/'))
    root.dataset.nav = closing ? 'POP' : 'PUSH'
    // The page grows out of the thing that was tapped and, on closing,
    // shrinks back into it
    const fresh = Date.now() - lastTap.t < 1500
    let from
    if (closing) from = origins.get(shown.pathname)
    else {
      from = fresh ? { x: lastTap.x, y: lastTap.y } : null
      if (from) origins.set(location.pathname, from)
      else origins.delete(location.pathname)
    }
    root.style.setProperty('--vt-x', from ? `${from.x}px` : '50%')
    root.style.setProperty('--vt-y', from ? `${from.y}px` : '42%')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!CAN_VT || still || location.pathname === shown.pathname) {
      setShown(location)
      return
    }
    try {
      const vt = document.startViewTransition(
        () =>
          new Promise((resolve) => {
            flushSync(() => setShown(location))
            // Hold the picture of the old page only while the new page's
            // code is still arriving, and never for long. A page that is
            // waiting for its data opens straight away and fills in as the
            // data lands: a frozen screen after a tap reads as lag.
            // Timers, not frames: the browser pauses frames while this is pending.
            const started = Date.now()
            const wait = () => {
              const loading = document.querySelector('.app > [data-loading]')
              if (!loading || Date.now() - started > 80) resolve()
              else setTimeout(wait, 12)
            }
            setTimeout(wait, 0)
          })
      )
      // A newer navigation may cut this one short; that is not an error
      vt.ready.catch(() => {})
      vt.finished.catch(() => {})
    } catch {
      setShown(location)
    }
  }, [location, navType, shown])

  // Runs before paint, so the new page is never seen at the old scroll position
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [shown.pathname])

  return shown
}

// Mobile back button: navigate within app instead of closing
function BackButtonHandler() {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    // Track that user has navigated within the app
    const entryKey = '__appEntry'
    if (!sessionStorage.getItem(entryKey)) {
      sessionStorage.setItem(entryKey, location.pathname)
      // Push an extra history entry so back doesn't exit immediately
      window.history.pushState({ app: true }, '')
    }
  }, [])

  useEffect(() => {
    const isHome = location.pathname === '/' || location.pathname === ''

    const handlePopState = (e) => {
      if (isHome) {
        // On home page, prevent exit — push state again
        window.history.pushState({ app: true }, '')
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [location.pathname, navigate])

  return null
}

// Fetch the other pages' code quietly once the first screen is idle, so a
// page opens at once (and its opening motion is not cut short by a download).
function PreloadPages() {
  useEffect(() => {
    const run = () => {
      import('./pages/SurahList'); import('./pages/VerseView')
      import('./pages/Favorites'); import('./pages/NamazSurahs')
      import('./pages/Duas'); import('./pages/DosAndDonts'); import('./pages/AsmaUlHusna')
      import('./pages/TasbihCounter'); import('./pages/Adhkar'); import('./pages/ProphetIsa')
      import('./pages/ProphetMuhammad'); import('./pages/Home'); import('./pages/Ruqyah')
      import('./pages/MakkahLive')
    }
    const idle = window.requestIdleCallback
    const id = idle ? idle(run, { timeout: 4000 }) : setTimeout(run, 1500)
    return () => (idle ? window.cancelIdleCallback(id) : clearTimeout(id))
  }, [])
  return null
}

function Pages() {
  const shown = usePageMotion()
  useEffect(() => startSmoothWheel(), [])
  return (
    <>
          <BackButtonHandler />
          <PreloadPages />
          <div className="app">
            <Suspense fallback={<PageLoader />}>
              <Routes location={shown}>
                <Route path="/" element={<Home />} />
                <Route path="/surahs" element={<SurahList />} />
                <Route path="/surah/:number" element={<VerseView />} />
                <Route path="/favorites" element={<Favorites />} />
                <Route path="/namaz" element={<NamazSurahs />} />
                <Route path="/duas" element={<Duas />} />
                <Route path="/dos-and-donts" element={<DosAndDonts />} />
                <Route path="/names-of-allah" element={<AsmaUlHusna />} />
                <Route path="/tasbih" element={<TasbihCounter />} />
                <Route path="/adhkar" element={<Adhkar />} />
                <Route path="/ruqyah" element={<Ruqyah />} />
                <Route path="/salah-guide" element={<Navigate to="/" replace />} />
                <Route path="/rewards" element={<Navigate to="/" replace />} />
                <Route path="/hadith" element={<Hadith />} />
                <Route path="/calendar" element={<Navigate to="/" replace />} />
                <Route path="/reading-goal" element={<Navigate to="/" replace />} />
                <Route path="/makkah-live" element={<MakkahLive />} />
                <Route path="/prophet-isa" element={<ProphetIsa />} />
                <Route path="/prophet-muhammad" element={<ProphetMuhammad />} />
                {/* Old parah links open the surah list */}
                <Route path="/parah/*" element={<Navigate to="/surahs" replace />} />
                {/* Unknown address: go home instead of showing a blank page */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </div>
    </>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <SettingsProvider>
        <HashRouter>
          <Pages />
        </HashRouter>
      </SettingsProvider>
    </ErrorBoundary>
  )
}

export default App

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { useSettings } from '../context/SettingsContext'
// Header and back button look the same as the adhkar and ruqyah pages.
import './Adhkar.css'
import './MakkahLive.css'

// Saudi Quran TV (قناة القرآن الكريم), the Saudi Broadcasting Authority's
// official channel, which broadcasts Masjid al-Haram around the clock.
const CHANNEL_ID = 'UCos52azQNBgW63_9uDJoPDA'
// The channel's permanent "Makkah Live" broadcast. YouTube's embed-by-channel
// address answers "This video is unavailable" for this channel, so the video
// itself is embedded. If the channel ever starts a new broadcast, this id is
// the one thing to update (it is the v= of WATCH_URL below once it is open).
const LIVE_VIDEO_ID = 'IsJTAdC3-Jw'
const PLAYER_ORIGIN = 'https://www.youtube.com'
const PLAYER_PARAMS = 'enablejsapi=1&playsinline=1&rel=0'
// Tried in order: the broadcast first, then whatever the channel has live.
const EMBED_URLS = [
  `${PLAYER_ORIGIN}/embed/${LIVE_VIDEO_ID}?${PLAYER_PARAMS}`,
  `${PLAYER_ORIGIN}/embed/live_stream?channel=${CHANNEL_ID}&${PLAYER_PARAMS}`,
]
const WATCH_URL = `${PLAYER_ORIGIN}/channel/${CHANNEL_ID}/live`

// How long to wait for the player to answer before calling it blocked
const READY_TIMEOUT_MS = 15000

function MakkahLive() {
  const navigate = useNavigate()
  const { transliteration } = useSettings()
  const te = transliteration === 'telugu'

  // 'loading' → 'playing', 'unsure' (loaded but silent), or 'error' with a reason
  const [status, setStatus] = useState(() => (navigator.onLine ? 'loading' : 'error'))
  const [reason, setReason] = useState(() => (navigator.onLine ? null : 'offline'))
  // Changing the key throws the player away and loads a new one
  const [attempt, setAttempt] = useState(0)
  // Which of EMBED_URLS is in the player
  const [source, setSource] = useState(0)
  const frameRef = useRef(null)

  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])

  const fail = useCallback((why) => {
    setReason(why)
    setStatus('error')
  }, [])

  const retry = useCallback(() => {
    if (!navigator.onLine) return fail('offline')
    setReason(null)
    setStatus('loading')
    setSource(0)
    setAttempt(n => n + 1)
  }, [fail])

  // The player is on another origin, so the page cannot look inside it. It
  // does answer messages, though: a reply means it loaded, an error event
  // means the broadcast cannot be shown, and silence means it was blocked.
  useEffect(() => {
    if (status === 'error') return
    let answered = false

    // True while the frame has not left its empty starting page, which
    // only this page can read; once the player is in it, reading throws.
    const frameEmpty = () => {
      try { return !!frameRef.current?.contentWindow?.location.href } catch { return false }
    }
    const post = (msg) => {
      // Nothing to talk to yet, and the browser would log a warning
      if (frameEmpty()) return
      try {
        frameRef.current?.contentWindow?.postMessage(JSON.stringify(msg), PLAYER_ORIGIN)
      } catch { /* the next try will reach it */ }
    }
    const knock = () => {
      post({ event: 'listening', id: 'makkah-live', channel: 'widget' })
      post({ event: 'command', func: 'addEventListener', args: ['onError'], id: 'makkah-live', channel: 'widget' })
    }

    const onMessage = (e) => {
      if (e.origin !== PLAYER_ORIGIN || e.source !== frameRef.current?.contentWindow) return
      let data
      try { data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data } catch { return }
      if (!data || typeof data !== 'object') return
      if (data.event === 'onError') {
        // This address cannot play: move on to the next one, if there is one
        if (source + 1 < EMBED_URLS.length) {
          setStatus('loading')
          setSource(source + 1)
        } else fail('unavailable')
        return
      }
      if (!answered) {
        answered = true
        clearInterval(knocking)
        clearTimeout(giveUp)
        // Ask once more now that it is listening, so errors are reported
        knock()
        setStatus('playing')
      }
    }

    window.addEventListener('message', onMessage)
    const knocking = setInterval(knock, 500)
    const giveUp = setTimeout(() => {
      if (answered) return
      clearInterval(knocking)
      // Nothing ever loaded: say so in place of the player. If something did
      // load but stayed silent, leave it on screen (it may well be playing)
      // and put the help underneath instead.
      if (frameEmpty()) fail('blocked')
      else setStatus('unsure')
    }, READY_TIMEOUT_MS)
    const onOffline = () => fail('offline')
    window.addEventListener('offline', onOffline)

    return () => {
      window.removeEventListener('message', onMessage)
      window.removeEventListener('offline', onOffline)
      clearInterval(knocking)
      clearTimeout(giveUp)
    }
    // status is left out on purpose: going from loading to playing must not
    // start the wait again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, source, status === 'error', fail])

  const MESSAGES = {
    offline: te
      ? ['ఇంటర్నెట్ కనెక్షన్ లేదు', 'మీ కనెక్షన్‌ను సరిచూసి మళ్లీ ప్రయత్నించండి.']
      : ['You are offline', 'Check your internet connection and try again.'],
    blocked: te
      ? ['ప్రసారం లోడ్ కాలేదు', 'ఈ నెట్‌వర్క్‌లో YouTube నిరోధించబడి ఉండవచ్చు. మళ్లీ ప్రయత్నించండి లేదా YouTube‌లో తెరవండి.']
      : ['The stream could not load', 'YouTube may be blocked on this network. Try again, or open it on YouTube.'],
    unavailable: te
      ? ['ప్రసారం ప్రస్తుతం అందుబాటులో లేదు', 'ప్రత్యక్ష ప్రసారం ఆగిపోయి ఉండవచ్చు. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.']
      : ['The broadcast is not available right now', 'The live stream may be down for a moment. Try again shortly.'],
  }
  const [msgTitle, msgBody] = MESSAGES[reason] || MESSAGES.blocked

  return (
    <div className="adhkar-page makkah-live-page">
      <header className="adhkar-page-header">
        <button className="adhkar-page-back" onClick={handleBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="adhkar-page-title-group">
          <h1 className="adhkar-page-title">{te ? 'మక్కా లైవ్' : 'Makkah Live'}</h1>
          <span className="adhkar-page-subtitle">مكة المكرمة مباشر {!te && '— Live from Masjid al-Haram'}</span>
        </div>
      </header>

      <div className="makkah-live-player">
        {status === 'error' ? (
          <div className="makkah-live-message" role="alert">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" width="34" height="34" aria-hidden="true">
              <rect x="3" y="5" width="18" height="13" rx="2"/><path d="M8 21h8M4 4l16 16"/>
            </svg>
            <strong>{msgTitle}</strong>
            <p>{msgBody}</p>
            <div className="makkah-live-actions">
              <button className="makkah-live-retry" onClick={retry}>{te ? 'మళ్లీ ప్రయత్నించండి' : 'Try again'}</button>
              <a className="makkah-live-link" href={WATCH_URL} target="_blank" rel="noopener noreferrer">
                {te ? 'YouTube‌లో తెరవండి' : 'Open on YouTube'}
              </a>
            </div>
          </div>
        ) : (
          <>
            {status === 'loading' && (
              <div className="makkah-live-loading" aria-live="polite">
                <span className="makkah-live-spinner" />
                {te ? 'ప్రసారం లోడ్ అవుతోంది…' : 'Loading the live stream…'}
              </div>
            )}
            <iframe
              key={`${attempt}-${source}`}
              ref={frameRef}
              className="makkah-live-frame"
              src={EMBED_URLS[source]}
              title={te ? 'మక్కా ప్రత్యక్ష ప్రసారం' : 'Makkah live broadcast'}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </>
        )}
      </div>

      {status === 'unsure' && (
        <div className="makkah-live-help" role="status">
          <span>{te ? 'ప్రసారం కనిపించడం లేదా?' : 'Stream not showing?'}</span>
          <button className="makkah-live-help-btn" onClick={retry}>{te ? 'మళ్లీ ప్రయత్నించండి' : 'Try again'}</button>
          <a className="makkah-live-help-btn" href={WATCH_URL} target="_blank" rel="noopener noreferrer">
            {te ? 'YouTube‌లో తెరవండి' : 'Open on YouTube'}
          </a>
        </div>
      )}

      <p className="makkah-live-note">
        {te
          ? 'మస్జిద్ అల్-హరామ్ నుండి 24 గంటల ప్రత్యక్ష ప్రసారం — సౌదీ ఖురాన్ టీవీ అధికారిక YouTube ఛానెల్.'
          : 'Broadcast around the clock from Masjid al-Haram by Saudi Quran TV, on its official YouTube channel.'}
      </p>
    </div>
  )
}

export default MakkahLive

import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { useSettings } from '../context/SettingsContext'
import { surahs } from '../data/quranData'
import { GOALS, TOTAL_VERSES, getLog, subscribe, summarize, setGoal, setSurahRead, startNewKhatm } from '../utils/readingLog'
import './Adhkar.css'
import './Guide.css'

const num = (n) => n.toLocaleString('en-IN')

// Daily goal and Khatm. Verses are counted by the reader as they are read
// (utils/readingLog.js); this page only shows the result.
function ReadingTracker() {
  const navigate = useNavigate()
  const { transliteration, lastRead } = useSettings()
  const te = transliteration === 'telugu'
  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])

  const [log, setLog] = useState(getLog)
  useEffect(() => subscribe(() => setLog(getLog())), [])
  const info = useMemo(() => summarize(log), [log])

  const percentToday = Math.min(100, Math.round((info.todayCount / info.goal) * 100))
  const weekdays = te ? ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  // Carry on from where the reader last was; else the bookmark; else the list
  const resume = info.last
    ? `/surah/${info.last.surah}?verse=${info.last.verse}&t=${Date.now()}`
    : lastRead ? `/surah/${lastRead.surahNumber}?verse=${lastRead.verseNumber || 1}&t=${Date.now()}` : '/surahs'

  return (
    <div className="adhkar-page guide-page tracker-page">
      <header className="adhkar-page-header">
        <button className="adhkar-page-back" onClick={handleBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="adhkar-page-title-group">
          <h1 className="adhkar-page-title">{te ? 'పఠన లక్ష్యం & ఖత్మ్' : 'Reading Goal & Khatm'}</h1>
          <span className="adhkar-page-subtitle">ختم القرآن</span>
        </div>
      </header>

      {/* Today */}
      <section className="tool-panel" aria-live="polite">
        <h2 className="tool-h2">{te ? 'ఈ రోజు' : 'Today'}</h2>
        <p className="tool-big">
          {info.todayCount} <span className="tool-of">/ {info.goal} {te ? 'ఆయతులు' : 'verses'}</span>
        </p>
        <div className="tool-bar" role="progressbar" aria-valuemin={0} aria-valuemax={info.goal} aria-valuenow={Math.min(info.todayCount, info.goal)}>
          <span style={{ width: `${percentToday}%` }} />
        </div>
        <p className="tool-muted">
          {info.metToday
            ? (te ? 'ఈ రోజు లక్ష్యం పూర్తయింది. అల్‌హమ్‌దులిల్లాహ్!' : "Today's goal is complete. Alhamdulillah!")
            : (te ? `ఇంకా ${info.left} ఆయతులు చదవాలి.` : `${info.left} more ${info.left === 1 ? 'verse' : 'verses'} to go.`)}
        </p>
        <div className="tool-actions">
          <button type="button" className="tool-btn tool-btn-primary" onClick={() => navigate(resume)}>
            {info.last || lastRead ? (te ? 'చదవడం కొనసాగించు' : 'Continue reading') : (te ? 'చదవడం ప్రారంభించండి' : 'Start reading')}
          </button>
        </div>
        <p className="tool-muted" style={{ marginTop: '0.7rem' }}>
          {te
            ? 'మీరు ఖురాన్ చదువుతున్నప్పుడు ఆయతులు వాటంతట అవే లెక్కించబడతాయి. ఏదీ నొక్కవలసిన అవసరం లేదు.'
            : 'Verses are counted by themselves as you read the Quran. There is nothing to tick.'}
        </p>
      </section>

      {/* Goal */}
      <section className="tool-panel">
        <h2 className="tool-h2">{te ? 'రోజువారీ లక్ష్యం' : 'Daily goal'}</h2>
        <div className="tool-actions" style={{ marginTop: 0 }} role="group" aria-label={te ? 'రోజువారీ లక్ష్యం' : 'Daily goal'}>
          {GOALS.map(g => (
            <button key={g} type="button" className={`tool-btn ${info.goal === g ? 'is-on' : ''}`} aria-pressed={info.goal === g} onClick={() => setGoal(g)}>
              {g} {te ? 'ఆయతులు' : 'verses'}
            </button>
          ))}
        </div>
      </section>

      {/* Streak and the week */}
      <section className="tool-panel">
        <h2 className="tool-h2">{te ? 'ఈ వారం' : 'This week'}</h2>
        <div className="week-row">
          {info.week.map((d, i) => (
            <div key={i} className={`week-day ${d.met ? 'is-met' : ''} ${d.today ? 'is-today' : ''}`}>
              <span className="week-dot" aria-hidden="true">
                {d.met
                  ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" width="14" height="14"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
                  : d.n || ''}
              </span>
              <span className="week-name">{weekdays[d.date.getDay()]}</span>
            </div>
          ))}
        </div>
        <p className="tool-muted" style={{ marginTop: '0.7rem' }}>
          {te
            ? `వరుసగా ${info.streak} ${info.streak === 1 ? 'రోజు' : 'రోజులు'} లక్ష్యం పూర్తి చేశారు.`
            : `Goal reached ${info.streak} ${info.streak === 1 ? 'day' : 'days'} in a row.`}
        </p>
      </section>

      {/* Khatm */}
      <section className="tool-panel">
        <h2 className="tool-h2">{te ? 'ఖత్మ్ పురోగతి' : 'Khatm progress'}</h2>
        <p className="tool-big">{info.percent}%</p>
        <div className="tool-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={info.percent}>
          <span style={{ width: `${info.percent}%` }} />
        </div>
        <p className="tool-muted">
          {te
            ? `${num(TOTAL_VERSES)} ఆయతులలో ${num(info.versesRead)} · 114 సూరాలలో ${info.surahsDone}`
            : `${num(info.versesRead)} of ${num(TOTAL_VERSES)} verses · ${info.surahsDone} of 114 surahs`}
          {info.khatms > 0 && (te ? ` · పూర్తయిన ఖత్మ్‌లు: ${info.khatms}` : ` · Khatms completed: ${info.khatms}`)}
        </p>
        {info.surahsDone === surahs.length && (
          <div className="tool-actions">
            <button type="button" className="tool-btn tool-btn-primary" onClick={startNewKhatm}>
              {te ? 'ఖత్మ్ పూర్తయింది — కొత్తది ప్రారంభించండి' : 'Khatm complete — start a new one'}
            </button>
          </div>
        )}
        <p className="tool-muted" style={{ marginTop: '0.7rem' }}>
          {te
            ? 'ఇది కూడా దానంతట అదే నిండుతుంది. ముస్‌హఫ్‌లో చదివిన సూరాను నొక్కి గుర్తు పెట్టవచ్చు.'
            : 'This fills in by itself too. Tap a surah to mark one you read from a printed mushaf.'}
        </p>
        <div className="khatm-grid">
          {surahs.map(s => {
            const read = Math.min((log.read[s.number] || []).length, s.ayahs)
            const done = read >= s.ayahs
            return (
              <button key={s.number} type="button" className={`khatm-item ${done ? 'is-done' : ''}`} aria-pressed={done} onClick={() => setSurahRead(s.number, !done)}>
                <span className="khatm-box" aria-hidden="true">
                  {done && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" width="12" height="12"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>}
                </span>
                <span className="khatm-text">
                  <span className="khatm-name">{s.number}. {te ? (s.nameTelugu || s.name) : s.name}</span>
                  <span className="khatm-count">{read}/{s.ayahs}</span>
                </span>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default ReadingTracker

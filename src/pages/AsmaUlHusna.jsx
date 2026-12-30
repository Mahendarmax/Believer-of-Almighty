import React, { useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { asmaUlHusna } from '../data/asmaUlHusna'
import { useSettings } from '../context/SettingsContext'
import { romanToTelugu } from '../utils/teluguTransliteration'
import './AsmaUlHusna.css'
import { useGlassDeck, GlassBackdrop, GlassTile, GlassFront } from '../components/GlassDeck'

function NameHead({ name, transliteration }) {
  return (
    <>
      <p className="asma-card-arabic" dir="rtl">{name.arabic}</p>
      {(transliteration === 'english' || transliteration === 'both') && (
        <p className="asma-card-roman">{name.roman}</p>
      )}
      {(transliteration === 'english' || transliteration === 'both') && (
        <p className="asma-card-english">{name.english}</p>
      )}
      {(transliteration === 'telugu' || transliteration === 'both') && (
        <p className="asma-card-roman">{romanToTelugu(name.roman)}</p>
      )}
      {(transliteration === 'telugu' || transliteration === 'both') && (
        <p className="asma-card-telugu">{name.telugu}</p>
      )}
    </>
  )
}

function AsmaUlHusna() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const { transliteration } = useSettings()

  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])

  const deck = useGlassDeck()
  const front = deck.sheet !== null ? asmaUlHusna.find(n => n.num === deck.sheet) : null

  const filtered = useMemo(() => {
    if (!search) return asmaUlHusna
    const q = search.trim().toLowerCase()
    // Loose match for Roman spellings: ignore hyphens, apostrophes and spaces,
    // and treat doubled letters as one, so "rahman" finds "Ar-Rahmaan".
    const loose = (t) => t.toLowerCase().replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1')
    const lq = loose(q)
    return asmaUlHusna.filter(n =>
      n.roman.toLowerCase().includes(q) ||
      (lq.length > 0 && loose(n.roman).includes(lq)) ||
      n.english.toLowerCase().includes(q) ||
      n.telugu.includes(search) ||
      n.arabic.includes(search)
    )
  }, [search])

  return (
    <div className="asma-page vt-on">
      <GlassBackdrop />
      <header className="asma-page-header">
        <button className="asma-page-back" onClick={handleBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="asma-page-title-group">
          <h1 className="asma-page-title">{transliteration === 'telugu' ? 'అల్లాహ్ 99 నామాలు' : '99 Names of Allah'}</h1>
          <span className="asma-page-subtitle">أسماء الله الحسنى {transliteration !== 'telugu' && '— Asma ul Husna'}</span>
        </div>
      </header>

      <div className="asma-search-wrap">
        <input
          type="text"
          className="asma-search"
          placeholder={transliteration === 'telugu' ? 'పేరు లేదా అర్థం ద్వారా వెతకండి...' : 'Search by name or meaning...'}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="asma-grid" ref={deck.listRef}>
        {filtered.map(name => (
          <GlassTile key={name.num} deck={deck} id={name.num}><NameHead name={name} transliteration={transliteration} /></GlassTile>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="asma-no-results">{transliteration === 'telugu' ? `"${search}" కి పేర్లు కనుగొనబడలేదు` : `No names found for "${search}"`}</p>
      )}

      <div className="asma-footer vt-panel">
        <p className="asma-hadith">
          {transliteration === 'telugu'
            ? 'ప్రవక్త ﷺ చెప్పారు: "అల్లాహ్కు 99 పేర్లు ఉన్నాయి. వాటిని కంఠస్థం చేసిన వారు స్వర్గంలో ప్రవేశిస్తారు."'
            : 'Prophet ﷺ said: "Allah has 99 names. Whoever memorizes them will enter Paradise."'
          }
        </p>
        <cite className="asma-hadith-ref">— Sahih Al-Bukhari 2736</cite>
      </div>

      <GlassFront
        deck={deck}
        maxWidth={560}
        label={front?.roman}
        head={front && (
          <div className="asma-front-head">
            <p className="asma-detail-arabic" dir="rtl">{front.arabic}</p>
            {(transliteration === 'english' || transliteration === 'both') && (
              <p className="asma-detail-roman">{front.roman}</p>
            )}
            {(transliteration === 'telugu' || transliteration === 'both') && (
              <p className="asma-detail-roman">{romanToTelugu(front.roman)}</p>
            )}
          </div>
        )}
      >
        {front && (
          <>
            {(transliteration === 'english' || transliteration === 'both') && (
              <p className="asma-detail-english">{front.english}</p>
            )}
            {(transliteration === 'telugu' || transliteration === 'both') && (
              <p className="asma-detail-telugu-name">{front.telugu}</p>
            )}
            <div className="asma-detail-reason-section">
              <p className="asma-detail-reason">{front.reason}</p>
            </div>
          </>
        )}
      </GlassFront>
    </div>
  )
}

export default AsmaUlHusna

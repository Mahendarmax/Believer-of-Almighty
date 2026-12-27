import React, { useState, useCallback, useMemo, memo, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { asmaUlHusna } from '../data/asmaUlHusna'
import { useSettings } from '../context/SettingsContext'
import { romanToTelugu } from '../utils/teluguTransliteration'
import './AsmaUlHusna.css'

const NameCard = memo(({ name, onClick, transliteration }) => (
  <div className="asma-card" onClick={() => onClick(name)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onClick(name)}>
    <div className="asma-card-num">{name.num}</div>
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
  </div>
))
NameCard.displayName = 'NameCard'

function AsmaUlHusna() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [selectedName, setSelectedName] = useState(null)
  const [closing, setClosing] = useState(false)
  const { transliteration } = useSettings()

  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])

  const openDetail = useCallback((name) => {
    setSelectedName(name)
    setClosing(false)
  }, [])

  const closeDetail = useCallback(() => {
    setClosing(true)
    setTimeout(() => {
      setSelectedName(null)
      setClosing(false)
    }, 300)
  }, [])

  useEffect(() => {
    if (!selectedName) return
    const handleEsc = (e) => { if (e.key === 'Escape') closeDetail() }
    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [selectedName, closeDetail])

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
      n.arabic.includes(search) ||
      String(n.num) === search
    )
  }, [search])

  return (
    <div className="asma-page">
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
          placeholder={transliteration === 'telugu' ? 'పేరు, నంబర్, లేదా అర్థం ద్వారా వెతకండి...' : 'Search by name, number, or meaning...'}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="asma-grid">
        {filtered.map(name => (
          <NameCard key={name.num} name={name} onClick={openDetail} transliteration={transliteration} />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="asma-no-results">{transliteration === 'telugu' ? `"${search}" కి పేర్లు కనుగొనబడలేదు` : `No names found for "${search}"`}</p>
      )}

      <div className="asma-footer">
        <p className="asma-hadith">
          {transliteration === 'telugu'
            ? 'ప్రవక్త ﷺ చెప్పారు: "అల్లాహ్కు 99 పేర్లు ఉన్నాయి. వాటిని కంఠస్థం చేసిన వారు స్వర్గంలో ప్రవేశిస్తారు."'
            : 'Prophet ﷺ said: "Allah has 99 names. Whoever memorizes them will enter Paradise."'
          }
        </p>
        <cite className="asma-hadith-ref">— Sahih Al-Bukhari 2736</cite>
      </div>

      {selectedName && createPortal(
        <div className={`asma-detail-overlay${closing ? ' closing' : ''}`} onClick={closeDetail}>
          <div className={`asma-detail-panel${closing ? ' closing' : ''}`} onClick={e => e.stopPropagation()}>
            <button className="asma-detail-close" onClick={closeDetail} aria-label="Close">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="20" height="20">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            </button>
            <div className="asma-detail-num"><span>{selectedName.num}</span></div>
            <p className="asma-detail-arabic" dir="rtl">{selectedName.arabic}</p>
            {(transliteration === 'english' || transliteration === 'both') && (
              <p className="asma-detail-roman">{selectedName.roman}</p>
            )}
            {(transliteration === 'english' || transliteration === 'both') && (
              <p className="asma-detail-english">{selectedName.english}</p>
            )}
            {(transliteration === 'telugu' || transliteration === 'both') && (
              <p className="asma-detail-roman">{romanToTelugu(selectedName.roman)}</p>
            )}
            {(transliteration === 'telugu' || transliteration === 'both') && (
              <p className="asma-detail-telugu-name">{selectedName.telugu}</p>
            )}
            <div className="asma-detail-reason-section">
              <p className="asma-detail-reason">{selectedName.reason}</p>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

export default AsmaUlHusna

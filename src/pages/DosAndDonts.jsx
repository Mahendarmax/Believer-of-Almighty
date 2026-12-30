import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { islamicDosAndDonts } from '../data/namazAndDuas'
import { useSettings } from '../context/SettingsContext'
import './DosAndDonts.css'
import { useGlassDeck, GlassBackdrop, GlassCard, GlassFront } from '../components/GlassDeck'

function DosAndDonts() {
  const navigate = useNavigate()
  const { transliteration } = useSettings()

  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])

  const deck = useGlassDeck()
  const front = deck.sheet !== null ? islamicDosAndDonts[deck.sheet] : null
  const head = (cat) => (
    <>
      <div className="dd-card-info">
        <span className="dd-card-icon">{cat.icon}</span>
        <div>
          {(transliteration === 'english' || transliteration === 'both') && (
            <span className="dd-card-category">{cat.category}</span>
          )}
          {(transliteration === 'telugu' || transliteration === 'both') && (
            <span className="dd-card-category-telugu">{cat.categoryTelugu}</span>
          )}
        </div>
      </div>
      <div className="dd-card-right">
        <span className="dd-card-count">{cat.items.length} {transliteration === 'telugu' ? 'అంశాలు' : 'items'}</span>
      </div>
    </>
  )

  return (
    <div className="dosdonts-page vt-on">
      <GlassBackdrop />
      <header className="dosdonts-page-header">
        <button className="dosdonts-page-back" onClick={handleBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="dosdonts-page-title-group">
          <h1 className="dosdonts-page-title">{transliteration === 'telugu' ? 'ఇస్లాంలో ఆదేశాలు & నిషేధాలు' : "Dos and Don'ts in Islam"}</h1>
          <span className="dosdonts-page-subtitle">{transliteration === 'telugu' ? 'అల్లాహ్ అనుమతించినవి మరియు నిషేధించినవి — ఖుర్ఆన్ & హదీస్ ఆధారంగా' : 'What Allah has allowed and forbidden — based on Quran & Hadith'}</span>
        </div>
      </header>

      <div className="dosdonts-page-list vt-grid" ref={deck.listRef}>
        {islamicDosAndDonts.map((cat, idx) => (
          <GlassCard key={idx} deck={deck} id={idx} order={idx}>{head(cat)}</GlassCard>
        ))}
      </div>

      <GlassFront deck={deck} label={front?.category} head={front && head(front)}>
        {front && (() => { const cat = front; const idx = deck.sheet; return (<>
        {cat.items.map((item, i) => (
          <div key={i} className="dd-item">
            <div className="dd-item-num">{i + 1}</div>
            <div className="dd-item-content">
              {(transliteration === 'english' || transliteration === 'both') && (
                <p className="dd-item-english">{item.text}</p>
              )}
              {(transliteration === 'telugu' || transliteration === 'both') && (
                <p className="dd-item-telugu">{item.telugu}</p>
              )}
              <span className="dd-item-ref">{item.reference}</span>
            </div>
          </div>
        ))}
        </>) })()}
      </GlassFront>
    </div>
  )
}

export default DosAndDonts

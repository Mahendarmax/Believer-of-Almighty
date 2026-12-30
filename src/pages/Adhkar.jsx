import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { adhkarData } from '../data/adhkar'
import { romanToTelugu } from '../utils/teluguTransliteration'
import { useSettings } from '../context/SettingsContext'
import './Adhkar.css'
import { useGlassDeck, GlassBackdrop, GlassCard, GlassFront } from '../components/GlassDeck'

function Adhkar() {
  const navigate = useNavigate()
  const { transliteration } = useSettings()

  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])

  const deck = useGlassDeck()
  const front = deck.sheet !== null ? adhkarData[deck.sheet] : null
  const head = (cat) => (
    <>
      <div className="adhkar-card-info">
        <span className="adhkar-card-icon">{cat.icon}</span>
        <div>
          {(transliteration === 'english' || transliteration === 'both') && (
            <span className="adhkar-card-category">{cat.category}</span>
          )}
          {(transliteration === 'telugu' || transliteration === 'both') && (
            <span className="adhkar-card-category-telugu">{cat.categoryTelugu}</span>
          )}
          <span className="adhkar-card-note">{cat.note}</span>
        </div>
      </div>
      <div className="adhkar-card-right">
        <span className="adhkar-card-count">{cat.items.length} {transliteration === 'telugu' ? 'అధ్కార్' : 'adhkar'}</span>
      </div>
    </>
  )

  return (
    <div className="adhkar-page vt-on">
      <GlassBackdrop />
      <header className="adhkar-page-header">
        <button className="adhkar-page-back" onClick={handleBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="adhkar-page-title-group">
          <h1 className="adhkar-page-title">{transliteration === 'telugu' ? 'రోజువారీ అధ్కార్' : 'Daily Adhkar'}</h1>
          <span className="adhkar-page-subtitle">الأذكار اليومية {transliteration !== 'telugu' && '— Daily Remembrance'}</span>
        </div>
      </header>

      <div className="adhkar-page-list vt-grid" ref={deck.listRef}>
        {adhkarData.map((cat, idx) => (
          <GlassCard key={idx} deck={deck} id={idx} order={idx}>{head(cat)}</GlassCard>
        ))}
      </div>

      <GlassFront deck={deck} label={front?.category} head={front && head(front)}>
        {front && (() => { const cat = front; const idx = deck.sheet; return (<>
        {cat.items.map((item, i) => (
          <div key={i} className="adhkar-item">
            <div className="adhkar-item-header">
              <span className="adhkar-item-num">{i + 1}</span>
              <span className="adhkar-item-repeat">{item.repeat}</span>
            </div>
            <p className="adhkar-item-arabic" dir="rtl">{item.arabic}</p>
            {(transliteration === 'english' || transliteration === 'both') && (
              <p className="adhkar-item-roman">{item.roman}</p>
            )}
            {(transliteration === 'telugu' || transliteration === 'both') && (
              <p className="adhkar-item-telugu-translit">{romanToTelugu(item.roman)}</p>
            )}
            {(transliteration === 'english' || transliteration === 'both') && (
              <p className="adhkar-item-english">{item.english}</p>
            )}
            {(transliteration === 'telugu' || transliteration === 'both') && (
              <p className="adhkar-item-telugu">{item.telugu}</p>
            )}
            <span className="adhkar-item-ref">{item.reference}</span>
          </div>
        ))}
        </>) })()}
      </GlassFront>
    </div>
  )
}

export default Adhkar

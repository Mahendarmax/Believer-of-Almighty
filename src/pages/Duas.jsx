import React, { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { prophetDuas } from '../data/namazAndDuas'
import { romanToTelugu } from '../utils/teluguTransliteration'
import { useSettings } from '../context/SettingsContext'
import './RecitationCards.css'
import './Duas.css'
import { useGlassDeck, GlassBackdrop, GlassCard, GlassFront } from '../components/GlassDeck'

function DuaHead({ d, transliteration }) {
  return (
    <div className="dua-card-info">
      <span className={`dua-card-category ${d.category === 'Evil Eye' ? 'cat-evil-eye' : ''}`}>{d.category}</span>
      <div>
        {(transliteration === 'english' || transliteration === 'both') && (
          <span className="dua-card-title">{d.title}</span>
        )}
        {(transliteration === 'telugu' || transliteration === 'both') && (
          <span className="dua-card-title-telugu">{d.titleTelugu}</span>
        )}
      </div>
    </div>
  )
}

function DuaBody({ d, transliteration }) {
  return (
    <>
    <p className="dua-arabic" dir="rtl">{d.arabic}</p>
    {(transliteration === 'english' || transliteration === 'both') && (
      <div className="dua-text-block">
        <span className="dua-label">Transliteration</span>
        <p className="dua-roman">{d.roman}</p>
      </div>
    )}
    {(transliteration === 'telugu' || transliteration === 'both') && (
      <div className="dua-text-block">
        <span className="dua-label">తెలుగు లిప్యంతరీకరణ</span>
        <p className="dua-telugu-translit">{romanToTelugu(d.roman)}</p>
      </div>
    )}
    {(transliteration === 'english' || transliteration === 'both') && (
      <div className="dua-text-block">
        <span className="dua-label">English</span>
        <p className="dua-english">{d.english}</p>
      </div>
    )}
    {(transliteration === 'telugu' || transliteration === 'both') && (
      <div className="dua-text-block">
        <span className="dua-label">తెలుగు</span>
        <p className="dua-telugu">{d.telugu}</p>
      </div>
    )}
    <span className="dua-reference">{d.reference}</span>
  
    </>
  )
}

function Duas() {
  const navigate = useNavigate()
  const { transliteration } = useSettings()
  const deck = useGlassDeck()
  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])
  const front = deck.sheet !== null ? prophetDuas[deck.sheet] : null

  return (
    <div className="duas-page vt-on">
      <GlassBackdrop />
      <header className="duas-page-header">
        <button className="duas-page-back" onClick={handleBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="duas-page-title-group">
          <h1 className="duas-page-title">{transliteration === 'telugu' ? 'సిఫారసు చేయబడిన దుఆలు' : 'Recommended Duas'}</h1>
          <span className="duas-page-subtitle">{transliteration === 'telugu' ? 'ప్రవక్త ముహమ్మద్ ﷺ సిఫారసు చేసిన ప్రార్థనలు' : 'Most recommended supplications by Prophet Muhammad ﷺ'}</span>
        </div>
      </header>

      <div className="duas-page-list vt-grid" ref={deck.listRef}>
        {prophetDuas.map((d, idx) => (
          <GlassCard key={idx} deck={deck} id={idx} order={idx} className={d.category === 'Evil Eye' ? 'dua-evil-eye' : ''}>
            <DuaHead d={d} transliteration={transliteration} />
          </GlassCard>
        ))}
      </div>

      <GlassFront deck={deck} label={front?.title} head={front && <DuaHead d={front} transliteration={transliteration} />}>
        {front && <DuaBody d={front} transliteration={transliteration} />}
      </GlassFront>
    </div>
  )
}

export default Duas

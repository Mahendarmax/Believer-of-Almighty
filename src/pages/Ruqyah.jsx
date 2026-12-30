import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { useOpenAtStart } from '../utils/useOpenAtStart'
import { ruqyahData } from '../data/ruqyah'
import { useSettings } from '../context/SettingsContext'
// Same layout and look as the adhkar page, so it shares that page's styles.
import './Adhkar.css'

function Ruqyah() {
  const navigate = useNavigate()
  // Every set starts closed; a set opens when the reader taps it
  const [expanded, setExpanded] = useState(null)
  const { transliteration } = useSettings()
  const te = transliteration === 'telugu'
  const showEnglish = transliteration === 'english' || transliteration === 'both'
  const showTelugu = transliteration === 'telugu' || transliteration === 'both'

  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])

  const { cardRef, headerRef, markTapped } = useOpenAtStart(expanded)

  const handleToggle = useCallback((idx) => {
    markTapped(idx)
    setExpanded(prev => (prev === idx ? null : idx))
  }, [markTapped])

  return (
    <div className="adhkar-page ruqyah-page">
      <header className="adhkar-page-header" ref={headerRef}>
        <button className="adhkar-page-back" onClick={handleBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="adhkar-page-title-group">
          <h1 className="adhkar-page-title">{te ? 'రుఖ్యా' : 'Ruqyah'}</h1>
          <span className="adhkar-page-subtitle">الرقية {!te && '— Verses for protection'}</span>
        </div>
      </header>

      <div className="adhkar-page-list">
        {ruqyahData.map((set, idx) => (
          <div
            key={idx}
            ref={cardRef(idx)}
            className={`adhkar-card ${expanded === idx ? 'expanded' : ''}`}
          >
            <button
              className="adhkar-card-header"
              aria-expanded={expanded === idx}
              onClick={() => handleToggle(idx)}
            >
              <div className="adhkar-card-info">
                <div>
                  {showEnglish && <span className="adhkar-card-category">{set.title} – {set.note}</span>}
                  {showTelugu && <span className="adhkar-card-category-telugu">{set.titleTelugu} – {set.noteTelugu}</span>}
                </div>
              </div>
              <div className="adhkar-card-right">
                <span className="adhkar-card-count">{set.items.length} {te ? 'ఆయతులు' : 'passages'}</span>
                <svg
                  className={`adhkar-chevron ${expanded === idx ? 'open' : ''}`}
                  viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"
                >
                  <path d="M6 9l6 6 6-6"/>
                </svg>
              </div>
            </button>

            {expanded === idx && (
              <div className="adhkar-card-body">
                {set.items.map((item, i) => (
                  <div key={i} className="adhkar-item">
                    <div className="adhkar-item-header">
                      <span className="ruqyah-item-id">
                        <span className="adhkar-item-num">{i + 1}</span>
                        <span className="ruqyah-item-ref">{te ? item.referenceTelugu : item.reference}</span>
                      </span>
                      {(item.repeat || set.repeat) && (
                        <span className="adhkar-item-repeat">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14" aria-hidden="true">
                            <circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2"/>
                          </svg>
                          {te ? (item.repeatTelugu || set.repeatTelugu) : (item.repeat || set.repeat)}</span>
                      )}
                    </div>
                    <span className="ruqyah-label">{te ? 'అరబిక్' : 'Arabic'}</span>
                    <p className="adhkar-item-arabic" dir="rtl" lang="ar">{item.arabic}</p>
                    <span className="ruqyah-label">{te ? 'రోమన్ ఇంగ్లీష్' : 'Roman English'}</span>
                    <p className="adhkar-item-roman">{item.roman}</p>
                    {showTelugu && (
                      <>
                        <span className="ruqyah-label">{te ? 'తెలుగు ఉచ్చారణ' : 'Telugu pronunciation'}</span>
                        <p className="adhkar-item-telugu-translit ruqyah-lines">{item.teluguLines.join('\n')}</p>
                      </>
                    )}
                    {showEnglish && (
                      <>
                        <span className="ruqyah-label">Meaning (English)</span>
                        <p className="adhkar-item-english">{item.english}</p>
                      </>
                    )}
                    {showTelugu && (
                      <>
                        <span className="ruqyah-label">{te ? 'భావం' : 'Meaning (Telugu)'}</span>
                        <p className="adhkar-item-telugu">{item.telugu}</p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default Ruqyah

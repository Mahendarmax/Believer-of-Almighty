import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { useOpenAtStart } from '../utils/useOpenAtStart'
import { romanToTelugu } from '../utils/teluguTransliteration'
import { useSettings } from '../context/SettingsContext'
import './Adhkar.css'
import './Guide.css'

// One page for every "read and learn" section that is a list of sets, each
// holding short entries (rewards of surahs, hadith, ...).
// It reuses the Adhkar page's look; the content comes in as `guide`:
//   { pageClass, title, titleTelugu, subtitle, sets: [{ title, titleTelugu,
//     note, noteTelugu, unit, unitTelugu, items: [{ title, titleTelugu, arabic,
//     roman, english, telugu, repeat, reference, link: { to, label, labelTelugu } }] }] }
function Guide({ guide, openFirst = false }) {
  const navigate = useNavigate()
  const { transliteration } = useSettings()
  const te = transliteration === 'telugu'
  const showEnglish = transliteration === 'english' || transliteration === 'both'
  const showTelugu = transliteration === 'telugu' || transliteration === 'both'
  const [expanded, setExpanded] = useState(openFirst || guide.sets.length === 1 ? 0 : null)

  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])
  const { cardRef, headerRef, markTapped } = useOpenAtStart(expanded)
  const handleToggle = useCallback((idx) => {
    markTapped(idx)
    setExpanded(prev => (prev === idx ? null : idx))
  }, [markTapped])

  return (
    <div className={`adhkar-page guide-page ${guide.pageClass || ''}`}>
      <header className="adhkar-page-header" ref={headerRef}>
        <button className="adhkar-page-back" onClick={handleBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="adhkar-page-title-group">
          <h1 className="adhkar-page-title">{te ? guide.titleTelugu : guide.title}</h1>
          {guide.subtitle && <span className="adhkar-page-subtitle">{guide.subtitle}</span>}
        </div>
      </header>

      <div className="adhkar-page-list">
        {guide.sets.map((set, idx) => (
          <div key={idx} ref={cardRef(idx)} className={`adhkar-card ${expanded === idx ? 'expanded' : ''}`}>
            <button className="adhkar-card-header" aria-expanded={expanded === idx} onClick={() => handleToggle(idx)}>
              <div className="adhkar-card-info">
                <div>
                  {showEnglish && <span className="adhkar-card-category">{set.title}</span>}
                  {showTelugu && <span className="adhkar-card-category-telugu">{set.titleTelugu}</span>}
                  {(set.note || set.noteTelugu) && (
                    <span className="adhkar-card-note">{te ? (set.noteTelugu || set.note) : set.note}</span>
                  )}
                </div>
              </div>
              <div className="adhkar-card-right">
                <span className="adhkar-card-count">
                  {set.items.length} {te ? (set.unitTelugu || 'అంశాలు') : (set.unit || 'items')}
                </span>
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
                      <span className="guide-item-id">
                        <span className="adhkar-item-num">{i + 1}</span>
                        {(item.title || item.titleTelugu) && (
                          <span className="guide-item-title">{te ? (item.titleTelugu || item.title) : item.title}</span>
                        )}
                      </span>
                      {item.repeat && <span className="adhkar-item-repeat">{item.repeat}</span>}
                    </div>
                    {item.arabic && <p className="adhkar-item-arabic" dir="rtl" lang="ar">{item.arabic}</p>}
                    {item.roman && showEnglish && <p className="adhkar-item-roman">{item.roman}</p>}
                    {item.roman && showTelugu && <p className="adhkar-item-telugu-translit">{romanToTelugu(item.roman)}</p>}
                    {showEnglish && item.english && <p className="adhkar-item-english">{item.english}</p>}
                    {showTelugu && item.telugu && <p className="adhkar-item-telugu">{item.telugu}</p>}
                    <div className="guide-item-foot">
                      {item.reference && <span className="adhkar-item-ref">{item.reference}</span>}
                      {item.link && (
                        <button type="button" className="guide-link" onClick={() => navigate(item.link.to)}>
                          {te ? (item.link.labelTelugu || item.link.label) : item.link.label}
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14" aria-hidden="true">
                            <path d="M5 12h14M13 6l6 6-6 6"/>
                          </svg>
                        </button>
                      )}
                    </div>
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

export default Guide

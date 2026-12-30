import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { goBack } from '../utils/goBack'
import { useSettings } from '../context/SettingsContext'
import { hadithOfTheDay } from '../data/hadith'
import './Adhkar.css'
import './Guide.css'
import { GlassBackdrop } from '../components/GlassDeck'

// 1,000 hadith from Sahih al-Bukhari and Sahih Muslim. The data
// (data/hadithSahih.json) is loaded only when this page opens:
//   { topics: [[english, telugu]], items: [[reference, topic index, english, telugu]] }
// English: Muhsin Khan (Bukhari) and Abdul Hamid Siddiqui (Muslim), from the
// public-domain hadith-api data set. Telugu: translated from that English.
const PAGE = 20

function HadithLibrary() {
  const navigate = useNavigate()
  const { transliteration } = useSettings()
  const te = transliteration === 'telugu'
  const showEnglish = transliteration === 'english' || transliteration === 'both'
  const showTelugu = transliteration === 'telugu' || transliteration === 'both'
  const handleBack = useCallback(() => goBack(navigate, '/'), [navigate])

  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [book, setBook] = useState('all') // all | bukhari | muslim
  const [topic, setTopic] = useState(-1)
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)

  useEffect(() => {
    let alive = true
    import('../data/hadithSahih.json')
      .then((m) => { if (alive) setData(m.default) })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [])

  const today = useMemo(() => hadithOfTheDay(), [])

  const matches = useMemo(() => {
    if (!data) return []
    const q = query.trim().toLowerCase()
    return data.items
      .map((item, i) => ({ item, n: i + 1 }))
      .filter(({ item }) => {
        const [ref, t, en, tel] = item
        if (book === 'bukhari' && !ref.includes('Bukhari')) return false
        if (book === 'muslim' && !ref.includes('Muslim')) return false
        if (topic >= 0 && t !== topic) return false
        if (!q) return true
        return en.toLowerCase().includes(q) || tel.includes(q) || ref.toLowerCase().includes(q)
      })
  }, [data, book, topic, query])

  // Any change to what is listed starts again from the first page
  useEffect(() => { setShown(PAGE) }, [book, topic, query])

  const books = [
    ['all', te ? 'అన్నీ' : 'All'],
    ['bukhari', te ? 'సహీహ్ బుఖారీ' : 'Sahih Al-Bukhari'],
    ['muslim', te ? 'సహీహ్ ముస్లిం' : 'Sahih Muslim'],
  ]

  return (
    <div className="adhkar-page guide-page hadith-page vt-on">
      <GlassBackdrop />
      <header className="adhkar-page-header">
        <button className="adhkar-page-back" onClick={handleBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="adhkar-page-title-group">
          <h1 className="adhkar-page-title">{te ? 'హదీసులు' : 'Hadith'}</h1>
          <span className="adhkar-page-subtitle">{te ? 'సహీహ్ బుఖారీ · సహీహ్ ముస్లిం' : 'Sahih Al-Bukhari · Sahih Muslim'}</span>
        </div>
      </header>

      <section className="tool-panel vt-panel">
        <h2 className="tool-h2">{te ? 'నేటి హదీసు' : 'Hadith of the day'}</h2>
        <p className="adhkar-item-arabic" dir="rtl" lang="ar">{today.arabic}</p>
        {showEnglish && <p className="adhkar-item-english">{today.english}</p>}
        {showTelugu && <p className="adhkar-item-telugu">{today.telugu}</p>}
        <span className="adhkar-item-ref">{today.reference}</span>
      </section>

      <section className="tool-panel vt-panel">
        <h2 className="tool-h2">
          {data ? `${data.items.length.toLocaleString('en-IN')} ` : ''}{te ? 'సహీహ్ హదీసులు' : 'Sahih hadith'}
        </h2>
        <label className="hl-label" htmlFor="hl-search">{te ? 'వెతకండి' : 'Search'}</label>
        <input
          id="hl-search"
          type="search"
          className="hl-input"
          placeholder={te ? 'పదం లేదా హదీసు సంఖ్య' : 'A word or hadith number'}
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        <div className="tool-actions" role="group" aria-label={te ? 'గ్రంథం' : 'Book'}>
          {books.map(([id, label]) => (
            <button key={id} className={`tool-btn ${book === id ? 'is-on' : ''}`} aria-pressed={book === id} onClick={() => setBook(id)}>{label}</button>
          ))}
        </div>
        <label className="hl-label" htmlFor="hl-topic">{te ? 'అంశం' : 'Topic'}</label>
        <select id="hl-topic" className="hl-input" value={topic} onChange={e => setTopic(Number(e.target.value))} disabled={!data}>
          <option value={-1}>{te ? 'అన్ని అంశాలు' : 'All topics'}</option>
          {data && data.topics.map(([en, tel], i) => <option key={i} value={i}>{te ? tel : en}</option>)}
        </select>
        <p className="tool-muted hl-count" aria-live="polite">
          {!data && !failed && (te ? 'హదీసులు తెరుచుకుంటున్నాయి…' : 'Opening the hadith…')}
          {failed && (te ? 'హదీసులను తెరవలేకపోయాము. పేజీని మళ్ళీ తెరవండి.' : 'The hadith could not be opened. Open the page again.')}
          {data && (te ? `${matches.length} హదీసులు` : `${matches.length} hadith`)}
        </p>
      </section>

      {data && matches.length > 0 && (
        <div className="adhkar-page-list">
          <div className="adhkar-card expanded">
            <div className="adhkar-card-body">
              {matches.slice(0, shown).map(({ item, n }) => {
                const [ref, t, en, tel] = item
                return (
                  <div key={n} className="adhkar-item">
                    <div className="adhkar-item-header">
                      <span className="guide-item-id">
                        <span className="adhkar-item-num">{n}</span>
                        <span className="guide-item-title">{te ? data.topics[t][1] : data.topics[t][0]}</span>
                      </span>
                    </div>
                    {showEnglish && <p className="adhkar-item-english">{en}</p>}
                    {showTelugu && <p className="adhkar-item-telugu">{tel}</p>}
                    <div className="guide-item-foot">
                      <span className="adhkar-item-ref">{ref}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          {shown < matches.length && (
            <button className="tool-btn hl-more" onClick={() => setShown(s => s + PAGE)}>
              {te ? `మరిన్ని చూపించు (ఇంకా ${matches.length - shown})` : `Show more (${matches.length - shown} left)`}
            </button>
          )}
        </div>
      )}

      <p className="tool-muted hl-note">
        {te
          ? 'ఆంగ్ల అనువాదం: ముహ్సిన్ ఖాన్ (బుఖారీ), అబ్దుల్ హమీద్ సిద్దీఖీ (ముస్లిం). తెలుగు అనువాదం ఆ ఆంగ్లం నుండి AI సహాయంతో చేయబడింది; దీన్ని పండితులు ఇంకా సరిచూడలేదు. సందేహం ఉంటే పైన ఇచ్చిన హదీసు సంఖ్యతో మూల గ్రంథాన్ని చూడండి.'
          : 'English: Muhsin Khan (Bukhari) and Abdul Hamid Siddiqui (Muslim). The Telugu was translated from that English with AI and has not yet been checked by a scholar; when in doubt, look up the hadith number in the original.'}
      </p>
    </div>
  )
}

export default HadithLibrary

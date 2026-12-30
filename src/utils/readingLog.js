// The reading log behind the daily goal and the Khatm tracker. The reader
// calls markVerseRead() for each verse that stays on screen long enough to be
// read; nothing has to be ticked by hand. Kept in localStorage:
//   goal    verses to read per day
//   today   { date, keys: ['2:255', ...] }  verses counted today (each once)
//   days    { 'YYYY-MM-DD': { n, met } }    count per day, and whether that
//                                           day's goal was reached
//   read    { [surah]: [verse, ...] }       every verse read in this Khatm
//   last    { surah, verse }                where the reader last was
//   khatms  completed Khatms
import { surahs } from '../data/quranData'

const STORE = 'quran_reading_log'
export const GOALS = [5, 10, 20, 50]
export const TOTAL_VERSES = surahs.reduce((sum, s) => sum + s.ayahs, 0)
const AYAHS = Object.fromEntries(surahs.map(s => [s.number, s.ayahs]))

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

let cache = null
const listeners = new Set()

function load() {
  if (cache) return cache
  let v = {}
  try { v = JSON.parse(localStorage.getItem(STORE)) || {} } catch { /* unreadable: start fresh */ }
  cache = {
    goal: GOALS.includes(v.goal) ? v.goal : 10,
    today: v.today && Array.isArray(v.today.keys) ? v.today : { date: dayKey(), keys: [] },
    days: v.days || {},
    read: v.read || {},
    last: v.last || null,
    khatms: v.khatms || 0,
  }
  return cache
}

let saveTimer = null
function commit(next, immediate = false) {
  cache = next
  clearTimeout(saveTimer)
  const write = () => { try { localStorage.setItem(STORE, JSON.stringify(cache)) } catch { /* storage full */ } }
  if (immediate) write()
  else saveTimer = setTimeout(write, 400)
  listeners.forEach(fn => fn())
}

// A new day starts an empty count
function rolled(log) {
  const date = dayKey()
  return log.today.date === date ? log : { ...log, today: { date, keys: [] } }
}

// Do not lose the last few verses when the app is closed
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    if (!cache) return
    clearTimeout(saveTimer)
    try { localStorage.setItem(STORE, JSON.stringify(cache)) } catch { /* storage full */ }
  })
}

export function getLog() {
  const log = load()
  const fresh = rolled(log)
  if (fresh !== log) cache = fresh
  return cache
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function setGoal(goal) {
  const log = getLog()
  const n = log.today.keys.length
  // Today is judged against the new goal; earlier days keep their result
  const days = n > 0 ? { ...log.days, [log.today.date]: { n, met: n >= goal } } : log.days
  commit({ ...log, goal, days }, true)
}

// Called by the reader. Returns true the moment today's goal is reached.
export function markVerseRead(surah, verse) {
  const log = getLog()
  const key = `${surah}:${verse}`
  const seen = log.read[surah] || []
  const newToday = !log.today.keys.includes(key)
  const newEver = !seen.includes(verse)
  const last = { surah, verse }
  if (!newToday && !newEver) {
    if (log.last?.surah !== surah || log.last?.verse !== verse) commit({ ...log, last })
    return false
  }
  const keys = newToday ? [...log.today.keys, key] : log.today.keys
  const before = log.days[log.today.date]
  const met = !!before?.met || keys.length >= log.goal
  // Keep about two years of daily counts
  const days = { ...log.days, [log.today.date]: { n: keys.length, met } }
  const dates = Object.keys(days)
  if (dates.length > 740) dates.sort().slice(0, dates.length - 740).forEach(d => delete days[d])
  commit({
    ...log,
    today: { date: log.today.date, keys },
    days,
    read: newEver ? { ...log.read, [surah]: [...seen, verse] } : log.read,
    last,
  })
  return met && !before?.met
}

// Mark a whole surah as read, or clear it (for reading done outside the app)
export function setSurahRead(surah, isRead) {
  const log = getLog()
  const read = { ...log.read }
  if (isRead) read[surah] = Array.from({ length: AYAHS[surah] }, (_, i) => i + 1)
  else delete read[surah]
  commit({ ...log, read }, true)
}

export function startNewKhatm() {
  const log = getLog()
  commit({ ...log, read: {}, khatms: log.khatms + 1 }, true)
}

// ---- Things worked out from the log ----
export function summarize(log = getLog()) {
  const todayCount = log.today.keys.length
  const versesRead = Object.entries(log.read).reduce((sum, [s, list]) => sum + Math.min(list.length, AYAHS[s] || 0), 0)
  const surahsDone = Object.entries(log.read).filter(([s, list]) => list.length >= AYAHS[s]).length

  // Days in a row that reached the goal, ending today, or yesterday while
  // today is still in progress
  const d = new Date()
  if (!log.days[dayKey(d)]?.met) d.setDate(d.getDate() - 1)
  let streak = 0
  while (log.days[dayKey(d)]?.met) { streak++; d.setDate(d.getDate() - 1) }

  // The last seven days, oldest first
  const week = []
  for (let i = 6; i >= 0; i--) {
    const day = new Date()
    day.setDate(day.getDate() - i)
    const entry = log.days[dayKey(day)]
    week.push({ date: day, n: entry?.n || 0, met: !!entry?.met, today: i === 0 })
  }
  return {
    goal: log.goal,
    todayCount,
    left: Math.max(0, log.goal - todayCount),
    metToday: !!log.days[log.today.date]?.met,
    streak,
    week,
    versesRead,
    surahsDone,
    percent: Math.round((versesRead / TOTAL_VERSES) * 1000) / 10,
    last: log.last,
    khatms: log.khatms,
  }
}

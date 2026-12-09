// Centralized language configuration.
// NOTE: The backend has no language API yet, so this list is the source of truth.
// `code` values are ISO 639-1 (639-2 for Assamese/Oriya variants kept as 2-letter).
export const LANGUAGE_STORAGE_KEY = 'news.language'
export const DEFAULT_LANGUAGE = 'en'

export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'E', font: "'Noto Sans'", bg: '#d6e8ff', blob: '#bcd8fa', ink: '#0645d8', landmark: 'tower' },
  { code: 'hi', name: 'Hindi', native: 'हिंदी', font: "'Noto Sans Devanagari'", bg: '#c9f5e0', blob: '#aeead0', ink: '#1a9a6b', landmark: 'pagoda' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', font: "'Noto Sans Telugu'", bg: '#d9ecff', blob: '#bfdcf8', ink: '#2b6cb0', landmark: 'dome' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', font: "'Noto Sans Bengali'", bg: '#fdf6c8', blob: '#f3ebaa', ink: '#a38a10', landmark: 'hall' },
  { code: 'bn', name: 'Bangla', native: 'বাংলা', font: "'Noto Sans Bengali'", bg: '#e1dcfc', blob: '#cfc8f7', ink: '#5b4bc4', landmark: 'palace' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', font: "'Noto Sans Gujarati'", bg: '#d4f1fb', blob: '#b6e4f5', ink: '#0a86b0', landmark: 'temple' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', font: "'Noto Sans Kannada'", bg: '#fddcef', blob: '#f9c5e2', ink: '#b8409a', landmark: 'temple' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', font: "'Noto Sans Malayalam'", bg: '#dcf3e8', blob: '#c2e8d6', ink: '#2a8a62', landmark: 'hall' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', font: "'Noto Sans Devanagari'", bg: '#d6e8ff', blob: '#bcd8fa', ink: '#0645d8', landmark: 'arch' },
  { code: 'or', name: 'Oriya', native: 'ଓଡ଼ିଆ', font: "'Noto Sans Oriya'", bg: '#c9f5e0', blob: '#aeead0', ink: '#1a9a6b', landmark: 'temple' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', font: "'Noto Sans Gurmukhi'", bg: '#fdf6c8', blob: '#f3ebaa', ink: '#a38a10', landmark: 'palace' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', font: "'Noto Sans Tamil'", bg: '#e1dcfc', blob: '#cfc8f7', ink: '#5b4bc4', landmark: 'gopuram' },
  { code: 'ur', name: 'Urdu', native: 'اردو', font: "'Noto Nastaliq Urdu'", bg: '#fddcef', blob: '#f9c5e2', ink: '#b8409a', landmark: 'arch' },
]

export function getSavedLanguage() {
  try {
    const code = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return LANGUAGES.some((l) => l.code === code) ? code : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

export function saveLanguage(code) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, code)
  } catch {
    /* storage unavailable – selection stays in memory only */
  }
}

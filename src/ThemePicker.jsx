import { useLayoutEffect, useState } from 'react'
import './themes.css'

const themes = [
  ['bloom', 'Pudra ve nane', 'linear-gradient(135deg,#ffc2dd 50%,#a8e8c7 50%)'],
  ['academy', 'Akademik bordo', '#812d43'],
  ['atlas', 'Kampüs atlası', '#105668'],
]
const key = 'kampusbul.theme'

function readTheme() {
  try {
    const saved = localStorage.getItem(key)
    if (themes.some(([id]) => id === saved)) return saved
  } catch { /* Depolama kapalıyken sayfadaki seçim korunur. */ }
  return document.documentElement.dataset.theme || 'bloom'
}

export default function ThemePicker() {
  const [theme, select] = useState(readTheme)
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.bsTheme = 'light'
    try { localStorage.setItem(key, theme) } catch { /* Seçim geçerli sayfada çalışır. */ }
  }, [theme])

  return (
    <div className="themes" role="group" aria-label="Tema seçimi">
      {themes.map(([id, name, color]) => (
        <button key={id} type="button" aria-label={name} title={name}
          aria-pressed={theme === id} onClick={() => select(id)}
          style={{ '--swatch': color }} />
      ))}
    </div>
  )
}

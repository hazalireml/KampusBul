
import { useLayoutEffect, useState } from 'react';
import './themes.css';

// Kullanılabilecek iki tema.
const themes = [
  { id: 'light', label: 'Gündüz modu', icon: '☀' },
  { id: 'dark', label: 'Karanlık mod', icon: '☾' },
];

// Kullanıcının daha önce seçtiği temayı hatırlar.
const readTheme = () => {
  try {
    const savedTheme = localStorage.getItem('kampusbul.theme');

    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }
  } catch {
    // Depolama kullanılamazsa varsayılan tema açılır.
  }

  return 'light';
};

export default function ThemePicker() {
  // Aktif temayı saklar.
  const [theme, setTheme] = useState(readTheme);

  // Tema değiştiğinde sayfanın tamamına uygular.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.bsTheme = theme;

    try {
      localStorage.setItem('kampusbul.theme', theme);
    } catch {
      // Tema seçimi depolama olmadan da çalışır.
    }
  }, [theme]);

  return (
    <div className="theme-picker" role="group" aria-label="Görünüm seçimi">
      {themes.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`theme-option ${theme === item.id ? 'active' : ''}`}
          aria-label={item.label}
          aria-pressed={theme === item.id}
          title={item.label}
          onClick={() => setTheme(item.id)}
        >
          <span aria-hidden="true">{item.icon}</span>
        </button>
      ))}
    </div>
  );
}

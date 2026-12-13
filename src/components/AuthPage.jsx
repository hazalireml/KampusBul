import ThemePicker from '../ThemePicker.jsx';

import { useState } from 'react';

function AuthPage({ onLogin, onRegister, onBack }) {
  const [mode, setMode] = useState('login');

  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [email, setEmail] = useState('');
  const [university, setUniversity] = useState('');
  const [department, setDepartment] = useState('');
  const [password, setPassword] = useState('');
  const [passwordAgain, setPasswordAgain] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (password !== passwordAgain) {
        setError('Şifreler birbiriyle eşleşmiyor.');
        return;
      }

      if (password.length < 8) {
        setError('Şifren en az 8 karakter olmalıdır.');
        return;
      }
    }

    try {
      setLoading(true);

      if (mode === 'login') {
        await onLogin({ email, password });
      } else {
        await onRegister({
          name,
          surname,
          email,
          university,
          department,
          password,
        });
      }
    } catch (err) {
      setError(err.message || 'Bir hata oluştu. Tekrar dene.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container"><ThemePicker />

        <button className="auth-back" onClick={onBack} type="button">
          ← Ana sayfaya dön
        </button>

        <div className="auth-header">
          <h1>KampüsBul</h1>
          <p>
            Kampüsünde kaybolan eşyaların izini birlikte sürelim.
          </p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Giriş Yap
          </button>

          <button
            type="button"
            className={mode === 'register' ? 'active' : ''}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Hesap Oluştur
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">

          {mode === 'register' && (
            <>
              <div className="auth-field">
                <label>Adın</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Adını gir"
                  required
                />
              </div>

              <div className="auth-field">
                <label>Soyadın</label>
                <input
                  type="text"
                  value={surname}
                  onChange={(e) => setSurname(e.target.value)}
                  placeholder="Soyadını gir"
                  required
                />
              </div>

              <div className="auth-field">
                <label>Üniversiten</label>
                <input
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="Üniversitenin adını gir"
                  required
                />
              </div>

              <div className="auth-field">
                <label>Bölümün</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Bölümünü gir"
                  required
                />
              </div>
            </>
          )}

          <div className="auth-field">
            <label>E-posta</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@mail.com"
              required
            />
          </div>

          <div className="auth-field">
            <label>Şifre</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Şifreni gir"
              minLength={8}
              required
            />
          </div>

          {mode === 'register' && (
            <div className="auth-field">
              <label>Şifre Tekrar</label>
              <input
                type="password"
                value={passwordAgain}
                onChange={(e) => setPasswordAgain(e.target.value)}
                placeholder="Şifreni tekrar gir"
                required
              />
            </div>
          )}

          {error && <p className="auth-error">{error}</p>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? 'Lütfen bekle...'
              : mode === 'login'
                ? 'Giriş Yap'
                : 'Hesap Oluştur'}
          </button>

        </form>

      </div>
    </div>
  );
}

export default AuthPage;

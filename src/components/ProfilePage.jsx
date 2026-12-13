import ThemePicker from '../ThemePicker.jsx';

import { useState } from 'react';

function ProfilePage({ user, onBack, onSave, onLogout }) {
  const metadata = user.user_metadata || {};

  const [name, setName] = useState(metadata.name || '');
  const [surname, setSurname] = useState(metadata.surname || '');
  const [university, setUniversity] = useState(metadata.university || '');
  const [department, setDepartment] = useState(metadata.department || '');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      await onSave({ name, surname, university, department });
      setMessage('Profil bilgilerin güncellendi.');
    } catch (err) {
      setError(err.message || 'Profil güncellenemedi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-container"><ThemePicker />
        <button className="profile-back" onClick={onBack}>
          ← Ana sayfaya dön
        </button>

        <div className="profile-heading">
          <div className="profile-avatar">
            {name ? name.charAt(0).toUpperCase() : 'K'}
          </div>
          <div>
            <span className="section-eyebrow">HESABIM</span>
            <h1>Profilim</h1>
            <p>Hesap bilgilerini buradan yönetebilirsin.</p>
          </div>
        </div>

        <form className="profile-form" onSubmit={handleSubmit}>
          <div className="profile-field">
            <label>Ad</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="profile-field">
            <label>Soyad</label>
            <input
              value={surname}
              onChange={(e) => setSurname(e.target.value)}
              required
            />
          </div>

          <div className="profile-field">
            <label>E-posta adresi</label>
            <input value={user.email || ''} disabled />
          </div>

          <div className="profile-field">
            <label>Üniversite</label>
            <input
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              required
            />
          </div>

          <div className="profile-field">
            <label>Bölüm</label>
            <input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              required
            />
          </div>

          {message && <p className="profile-success">{message}</p>}
          {error && <p className="auth-error">{error}</p>}

          <button className="auth-submit" disabled={loading}>
            {loading ? 'Kaydediliyor...' : 'Bilgilerimi Güncelle'}
          </button>
        </form>

        <div className="profile-account">
          <span>Hesap oluşturma tarihi</span>
          <strong>
            {new Date(user.created_at).toLocaleDateString('tr-TR')}
          </strong>
        </div>

        <button className="profile-logout" onClick={onLogout}>
          Güvenli Çıkış Yap
        </button>
      </div>
    </div>
  );
}

export default ProfilePage;

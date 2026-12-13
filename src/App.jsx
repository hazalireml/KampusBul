
import { useEffect, useState } from 'react';
import './App.css';
import ThemePicker from './ThemePicker.jsx';
import campus from './campus.svg';
import { supabase } from './lib/supabase.js';
import ItemForm from './components/ItemForm.jsx';
import ItemList from './components/ItemList.jsx';
import AuthPage from './components/AuthPage.jsx';
import ProfilePage from './components/ProfilePage.jsx';

function App() {
  const [university, setUniversity] = useState('');
  const [selectedUniversity, setSelectedUniversity] = useState('');
  const [items, setItems] = useState([]);
  const [showAuth, setShowAuth] = useState(false);
const [currentUser, setCurrentUser] = useState(null);
const [loading, setLoading] = useState(true);
const [dataError, setDataError] = useState('');
const [showProfile, setShowProfile] = useState(false);
useEffect(() => {
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      console.error('Oturum kontrol hatası:', error);
      return;
    }

    setCurrentUser(data.session?.user ?? null);
  });

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    setCurrentUser(session?.user ?? null);
  });

  return () => {
    subscription.unsubscribe();
  };
}, []);
useEffect(() => {
  const fetchItems = async () => {
    try {
      const response = await fetch('http://localhost:3001/items');

      if (!response.ok) {
        throw new Error('İlanlar yüklenemedi.');
      }

      const data = await response.json();
      setItems(data);
    } catch (error) {
      setDataError('İlanlar yüklenirken bir sorun oluştu.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  fetchItems();
}, []);

  const handleUniversity = () => {
    if (university) {
      setSelectedUniversity(university);
      window.scrollTo(0, 0);
    }
  };
  
  const handleAddItem = async (newItem) => {
  try {
    const itemWithUniversity = {
      ...newItem,
      university: selectedUniversity
    };

    const response = await fetch('http://localhost:3001/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(itemWithUniversity)
    });

    if (!response.ok) {
      throw new Error('İlan kaydedilemedi.');
    }

    const savedItem = await response.json();

    setItems((previousItems) => [
      ...previousItems,
      savedItem
    ]);
  } catch (error) {
    console.error(error);
    alert('İlan kaydedilirken bir sorun oluştu.');
  }
};

  const handleDeleteItem = async (id) => {
  try {
    const response = await fetch(
      `http://localhost:3001/items/${id}`,
      {
        method: 'DELETE'
      }
    );

    if (!response.ok) {
      throw new Error('İlan silinemedi.');
    }

    setItems((previousItems) =>
      previousItems.filter((item) => item.id !== id)
    );
  } catch (error) {
    console.error(error);
    alert('İlan silinirken bir sorun oluştu.');
  }
};
  const handleLogin = async ({ email, password }) => {
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw error;
  }

  setShowAuth(false);
};

const handleRegister = async ({
  name,
  surname,
  email,
  university,
  department,
  password,
}) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name,
        surname,
        university,
        department,
      },
    },
  });

  if (error) {
    throw error;
  }

  if (data.session) {
  setShowAuth(false);
} else {
  alert(
    'Kaydın oluşturuldu! E-posta adresine gönderilen doğrulama bağlantısına tıklayarak hesabını etkinleştir.'
  );

  setShowAuth(false);
}
}
const handleLogout = async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert('Çıkış yapılırken bir sorun oluştu.');
    return;
  }

  setShowAuth(false);
  setSelectedUniversity('');
  setUniversity('');
};

// PROFİL GÜNCELLEME
const handleUpdateProfile = async (profile) => {
  const { data, error } = await supabase.auth.updateUser({
    data: profile,
  });

  if (error) throw error;

  setCurrentUser(data.user);
};
// ÜNİVERSİTEYE AİT İLANLAR
  const universityItems = items.filter(
    (item) => item.university === selectedUniversity
  );
if (showProfile && currentUser) {
  return (
    <ProfilePage
      user={currentUser}
      onBack={() => setShowProfile(false)}
      onSave={handleUpdateProfile}
      onLogout={handleLogout}
    />
  );
}
if (showAuth) {
  return (
    <AuthPage
      onBack={() => setShowAuth(false)}
      onLogin={handleLogin}
      onRegister={handleRegister}
    />
  );
}

  return (
    <div className="kampus-app">
     

      {/* ÜST MENÜ */}
      <nav className="main-navbar">
        <div className="navbar-inner">
          <a href="#" className="brand" onClick={() => setSelectedUniversity("")}>
            <span className="brand-icon"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="white" strokeWidth="3"><circle cx="12" cy="12" r="8"/><path d="m18 18 6 6" strokeLinecap="round"/><path fill="white" stroke="none" d="M12 16C3 10 11 7 12 11C14 7 21 10 12 16"/></svg></span>
            Kampüs<span>Bul</span>
          </a>

          <div className="nav-links" onClick={() => setSelectedUniversity("")}>
            <a href="#anasayfa">Ana Sayfa</a>
            <a href="#kategoriler">Kategoriler</a>
            <a href="#nasil-calisir">Nasıl Çalışır?</a>
          </div>

          <ThemePicker />
          {currentUser ? (
  <div className="navbar-user-actions">
    <button
      className="nav-profile"
      onClick={() => setShowProfile(true)}
    >
      Profilim
    </button>

    <button className="nav-action" onClick={handleLogout}>
      Çıkış Yap
    </button>
  </div>
) : (
  <button
    className="nav-action"
    onClick={() => setShowAuth(true)}
  >
    Giriş Yap / Kayıt Ol
  </button>
)}
        </div>
      </nav>

      {!selectedUniversity ? (
        <>
          {/* KARŞILAMA ALANI */}
          <section className="hero-section" id="anasayfa">
            <div className="hero-content">
              <div className="hero-label">
                <span className="status-dot"></span>
                Kampüsün kayıp eşya platformu
              </div>

              <h1>
                Kaybolan bir eşya,
                <br />
                <span>bulunmayı bekliyor.</span>
              </h1>

              <p className="hero-description">
                Kampüsünde kaybettiğin eşyayı ara, bulduğun eşyayı paylaş. Bir ilanla sahibine ulaşmasına yardımcı ol.
              </p>

              <div className="hero-buttons">
                <a href="#universite-sec" className="primary-action">
                  Kampüsünü Keşfet <span>→</span>
                </a>
                <a href="#nasil-calisir" className="secondary-action">
                  Nasıl çalışır?
                </a>
              </div>

              <div className="hero-note">
                <span>✓</span> Üniversite odaklı
                <span>✓</span> Kolay ilan oluşturma
                <span>✓</span> Ücretsiz kullanım
              </div>
            </div>

            <div className="hero-visual" aria-hidden="true">
              <img src={campus} alt="" />
              <div className="tag lost"><b>?</b>Kayıp eşya</div>
              <div className="tag found"><b>✓</b>Eşya bulundu</div>
            </div>
          </section>

          {/* ÜNİVERSİTE SEÇİMİ */}
          <section className="university-section" id="universite-sec">
            <div className="university-container">
              <div>
                <span className="section-eyebrow">İLK ADIM</span>
                <h2>Kendi kampüsünden başla.</h2>
                <p>
                  İlanları görüntülemek ve eşya paylaşmak için
                  üniversiteni seç.
                </p>
              </div>

              <div className="university-form">
                <label htmlFor="university">
                  Üniversiten
                </label>

                <select
                  id="university"
                  className="form-select"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                >
                  <option value="">Üniversite seçiniz</option>
                  <option value="Bartın Üniversitesi">Bartın Üniversitesi</option>
                  <option value="Ankara Üniversitesi">Ankara Üniversitesi</option>
                  <option value="Hacettepe Üniversitesi">Hacettepe Üniversitesi</option>
                  <option value="İstanbul Üniversitesi">İstanbul Üniversitesi</option>
                </select>

                <button
                  className="primary-action university-button"
                  onClick={handleUniversity}
                  disabled={!university}
                >
                  Kampüse Gir <span>→</span>
                </button>
              </div>
            </div>
          </section>

          {/* KATEGORİLER */}
          <section className="category-section" id="kategoriler">
            <div className="section-heading">
              <div>
                <span className="section-eyebrow">KEŞFET</span>
                <h2>Nasıl yardımcı olabiliriz?</h2>
                <p>İhtiyacına uygun kategoriyi seç.</p>
              </div>
            </div>

            <div className="category-grid">
              <a href="#universite-sec" className="category-card">
                <div className="category-icon lost-icon">⚲</div>
                <h3>Bir şey mi kaybettin?</h3>
                <p>Kaybettiğin eşyayı tarif et ve ilan oluştur.</p>
                <span>İlan oluştur →</span>
              </a>

              <a href="#universite-sec" className="category-card">
                <div className="category-icon found-icon">✓</div>
                <h3>Bir eşya mı buldun?</h3>
                <p>Bulduğun eşyayı paylaş, sahibine ulaşmasına yardımcı ol.</p>
                <span>Eşya paylaş →</span>
              </a>

              <a href="#universite-sec" className="category-card">
                <div className="category-icon search-icon">☷</div>
                <h3>Bir eşyayı mı arıyorsun?</h3>
                <p>Kampüsündeki ilanları inceleyerek aradığını bul.</p>
                <span>İlanları incele →</span>
              </a>
            </div>
          </section>

          {/* NASIL ÇALIŞIR */}
          <section className="how-section" id="nasil-calisir">
            <div className="how-heading">
              <span className="section-eyebrow">ÜÇ BASİT ADIM</span>
              <h2>Bulmak artık daha kolay.</h2>
              <p>KampüsBul ile kayıp eşyalar için uzun uzun aramana gerek yok.</p>
            </div>

            <div className="steps-grid">
              <div className="step-card">
                <span className="step-number">01</span>
                <h3>Üniversiteni seç</h3>
                <p>Kendi üniversitenin ilan alanına giriş yap.</p>
              </div>

              <div className="step-card">
                <span className="step-number">02</span>
                <h3>İlanları incele</h3>
                <p>Aradığın eşyayı bulmak için ilanlara göz at.</p>
              </div>

              <div className="step-card">
                <span className="step-number">03</span>
                <h3>İlan oluştur</h3>
                <p>Kayıp veya bulunan eşyanı fotoğrafıyla paylaş.</p>
              </div>
            </div>
          </section>
        </>
      ) : (
        /* ÜNİVERSİTE İÇİ UYGULAMA */
        <main className="container py-5">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-5">
            <div>
              <span className="section-eyebrow">KAMPÜSÜN</span>
              <h1 className="fw-bold">Hoş geldin!</h1>
              <p className="text-secondary mb-0">
                {selectedUniversity} kayıp ve bulunan eşya platformu.
              </p>
            </div>

            <button
              className="btn btn-outline-primary"
              onClick={() => {
                setSelectedUniversity('');
                setUniversity('');
              }}
            >
              Üniversite Değiştir
            </button>
          </div>

          <div className="row g-4">
            <div className="col-lg-5">
              <ItemForm onAddItem={handleAddItem} />
            </div>

            <div className="col-lg-7">
  {loading ? (
    <p>İlanlar yükleniyor...</p>
  ) : dataError ? (
    <p className="text-danger">{dataError}</p>
  ) : (
    <ItemList
      items={universityItems}
      onDelete={handleDeleteItem}
    />
  )}
</div>
          </div>
        </main>
      )}

      {/* ALT MENÜ */}
      <footer className="site-footer">
        <div className="footer-content">
          <div>
            <a href="#" className="footer-brand">
              KampüsBul
            </a>
            <p>
              Kaybolan eşyaların kampüsteki buluşma noktası.
            </p>
          </div>

          <div className="footer-right">
            Üniversite hayatını biraz daha kolaylaştırmak için.
            <span>© 2026 KampüsBul</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;

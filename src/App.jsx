
import { useEffect, useState } from 'react';
import './App.css';
import ThemePicker from './ThemePicker.jsx';
import { supabase } from './lib/supabase.js';
import ItemForm from './components/ItemForm.jsx';
import ItemList from './components/ItemList.jsx';
import AuthPage from './components/AuthPage.jsx';
import ProfilePage from './components/ProfilePage.jsx';
import CampusMap from './components/CampusMap.jsx';
import Messages from './components/Messages.jsx';
import PublicProfile from './components/PublicProfile.jsx';
import heroImage from "./assets/images/kampusbul-hero.png";

function App() {
  const [university, setUniversity] = useState('');
  const [selectedUniversity, setSelectedUniversity] = useState('');
  const [items, setItems] = useState([]);
  const [showAuth, setShowAuth] = useState(false);
const [currentUser, setCurrentUser] = useState(null);
// Kullanıcının okunmamış mesaj sayısını tutar.
const [unreadMessageCount, setUnreadMessageCount] = useState(0);
const [loading, setLoading] = useState(true);
const [dataError, setDataError] = useState('');
const [showProfile, setShowProfile] = useState(false);
// Düzenlenmekte olan ilanı tutar.
const [editingItem, setEditingItem] = useState(null);
// Mesajlaşma ekranının açık olup olmadığını tutar.
const [showMessages, setShowMessages] = useState(false);
const [viewedProfileId, setViewedProfileId] = useState(null);
// İlan arama ve filtre seçimlerini tutar.
const [searchTerm, setSearchTerm] = useState('');
const [statusFilter, setStatusFilter] = useState('Tümü');
const [showAllListings, setShowAllListings] = useState(false);
const [categoryFilter, setCategoryFilter] = useState('Tümü');

// Hangi ilan ve kullanıcıyla sohbet açılacağını tutar.
const [initialConversation, setInitialConversation] = useState(null);

// Düzenleme formundaki alanların değerlerini tutar.
const [editForm, setEditForm] = useState({});

// Kullanıcının oturumunu kontrol eder ve giriş değişikliklerini takip eder.
useEffect(() => {
  // Daha önce giriş yapılmış bir oturum varsa kullanıcıyı yükler.
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      console.error('Oturum kontrol hatası:', error);
      return;
    }

    setCurrentUser(data.session?.user ?? null);
  });

  // Giriş ve çıkış işlemlerini gerçek zamanlı takip eder.
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    setCurrentUser(session?.user ?? null);
  });

  // Bileşen kapandığında oturum dinleyicisini temizler.
  return () => {
    subscription.unsubscribe();
  };
}, []);



useEffect(() => {
  const fetchItems = async (showLoading = false) => {
    if (showLoading) {
      setLoading(true);
    }

    try {
      const response = await fetch('http://localhost:3001/items');

      if (!response.ok) {
        throw new Error('İlanlar sunucudan alınamadı.');
      }

      const data = await response.json();

      const formattedItems = data.map((item) => ({
        ...item,
        image_url: item.image_url ?? item.image ?? null,
        created_at: item.created_at ?? item.date ?? null,
      }));

      setItems(formattedItems);
      setDataError('');

    } catch (error) {
      console.error('İlanları getirme hatası:', error);
      setDataError('İlanlar yüklenemedi: ' + error.message);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  fetchItems(true);

  const interval = setInterval(() => {
    fetchItems(false);
  }, 5000);

  return () => clearInterval(interval);
}, []);

// Kullanıcının okunmamış mesaj sayısını Supabase'den getirir.
useEffect(() => {
  if (!currentUser) {
    setUnreadMessageCount(0);
    return;
  }

  let active = true;

  // Okunmamış mesaj sayısını hesaplar.
  const fetchUnreadCount = async () => {
    const { count, error } = await supabase
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('receiver_id', currentUser.id)
      .is('read_at', null);

    if (error) {
      console.error('Okunmamış mesaj sayısı alınamadı:', error);
      return;
    }

    if (active) {
      setUnreadMessageCount(count || 0);
    }
  };

  // Sayacı ilk açılışta yükler.
  fetchUnreadCount();

  // Yeni mesaj ve okundu bilgisi değişikliklerini takip eder.
  const channel = supabase
    .channel(`unread-count-${currentUser.id}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'messages',
        filter: `receiver_id=eq.${currentUser.id}`,
      },
      () => {
        fetchUnreadCount();
      }
    )
    .subscribe();

  // Kullanıcı değiştiğinde gerçek zamanlı bağlantıyı kapatır.
  return () => {
    active = false;
    supabase.removeChannel(channel);
  };
}, [currentUser?.id]);
  
  const handleUniversity = () => {
    if (university) {
      setSelectedUniversity(university);
      window.scrollTo(0, 0);
    }
  };
  //İLAN EKLEME VE SİLME FONKSİYONLARI
  

const handleAddItem = async (newItem) => {
  if (!currentUser) {
    setShowAuth(true);
    return;
  }

  try {
    const itemToSave = {
      type: newItem.type,
      name: newItem.name,
      category: newItem.category,
      color: newItem.color,
      location: newItem.location,
      description: newItem.description,
      university: selectedUniversity,
      image_url: newItem.image_url || null,
      user_id: currentUser.id,
      latitude: newItem.latitude ?? null,
      longitude: newItem.longitude ?? null,
      date: new Date().toISOString(),
      status: 'aktif',
    };

    const response = await fetch('http://localhost:3001/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(itemToSave),
    });

    if (!response.ok) {
      throw new Error('İlan JSON Server kayıt işlemi başarısız.');
    }

    const savedItem = await response.json();

    setItems((previousItems) => [
      savedItem,
      ...previousItems,
    ]);

    alert('İlan başarıyla yayınlandı!');

  } catch (error) {
    console.error('İlan ekleme hatası:', error);
    alert('İlan kaydedilemedi: ' + error.message);
    throw error;
  }
};


// İLAN SİLME FONKSİYONU
  

// Kullanıcının yalnızca kendi ilanını silmesini sağlıyoruz.
const handleDeleteItem = async (itemOrId) => {
  if (!currentUser) {
    setShowAuth(true);
    return;
  }

  const itemId =
    typeof itemOrId === 'object' ? itemOrId.id : itemOrId;

  if (!itemId) return;

  const confirmed = window.confirm(
    'Bu ilanı silmek istediğine emin misin?'
  );

  if (!confirmed) return;

  try {
    // İlanı sunucudan getir.
    const checkResponse = await fetch(
      `http://localhost:3001/items/${itemId}`
    );

    if (!checkResponse.ok) {
      throw new Error('İlan bulunamadı.');
    }

    const existingItem = await checkResponse.json();

    // İlanın sahibini kontrol et.
    if (String(existingItem.user_id) !== String(currentUser.id)) {
      throw new Error('Bu ilanı silme yetkiniz yok.');
    }

    // İlanı sil.
    const response = await fetch(
      `http://localhost:3001/items/${itemId}`,
      {
        method: 'DELETE',
      }
    );

    if (!response.ok) {
      throw new Error('İlan silinemedi.');
    }

    setItems((previousItems) =>
      previousItems.filter(
        (item) => String(item.id) !== String(itemId)
      )
    );

    alert('İlan silindi.');
  } catch (error) {
    console.error('İlan silme hatası:', error);
    alert('İlan silinemedi: ' + error.message);
  }
};
// Düzenlenecek ilanı seçer ve mevcut konumunu da haritaya aktarır.
const handleEditItem = (item) => {
  setEditingItem(item);

  setEditForm({
    type: item.type || 'Kayıp',
    name: item.name || '',
    category: item.category || '',
    color: item.color || '',
    location: item.location || '',
    description: item.description || '',

    // İlanın kayıtlı koordinatlarını düzenleme formuna alıyoruz.
    latitude: item.latitude ?? null,
    longitude: item.longitude ?? null,
  });

  if (item.university) {
    setUniversity(item.university);
    setSelectedUniversity(item.university);
  }

  setShowProfile(false);

  window.scrollTo({ top: 0, behavior: 'smooth' });
};
// İlan sahibine ait sohbeti açar.
const handleOpenMessage = (item) => {
  if (!currentUser) {
    setShowAuth(true);
    return;
  }

  // Kullanıcı kendi ilanına mesaj gönderemez.
  if (item.user_id === currentUser.id) {
    return;
  }

  setInitialConversation({
    key: `${item.id}_${item.user_id}`,
    itemId: item.id,
    otherUser: item.user_id,
    itemName: item.name,
  });

  setShowProfile(false);
  setShowMessages(true);
};
// Düzenleme formundaki değişiklikleri Supabase'e kaydeder.
const handleUpdateItem = async (event) => {
  event.preventDefault();

  if (!editingItem || !currentUser) return;

  try {
    // Önce ilanın sahibini kontrol et.
    const checkResponse = await fetch(
      `http://localhost:3001/items/${editingItem.id}`
    );

    if (!checkResponse.ok) {
      throw new Error('İlan bulunamadı.');
    }

    const existingItem = await checkResponse.json();

    if (String(existingItem.user_id) !== String(currentUser.id)) {
      throw new Error('Bu ilanı düzenleme yetkiniz yok.');
    }

    // İlan bilgilerini güncelle.
    const response = await fetch(
      `http://localhost:3001/items/${editingItem.id}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: editForm.type,
          name: editForm.name.trim(),
          category: editForm.category.trim(),
          color: editForm.color.trim(),
          location: editForm.location.trim(),
          description: editForm.description.trim(),
          latitude: editForm.latitude ?? null,
          longitude: editForm.longitude ?? null,
        }),
      }
    );

    if (!response.ok) {
      throw new Error('İlan güncellenemedi.');
    }

    const updatedItem = await response.json();

    setItems((previousItems) =>
      previousItems.map((item) =>
        String(item.id) === String(updatedItem.id)
          ? updatedItem
          : item
      )
    );

    setEditingItem(null);
    setEditForm({});

    alert('İlan başarıyla güncellendi!');
  } catch (error) {
    console.error('İlan güncelleme hatası:', error);
    alert('İlan güncellenemedi: ' + error.message);
  }
};
// Kullanıcının e-posta ve şifresiyle giriş yapmasını sağlıyoruz.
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
  // Yalnızca seçilen üniversitenin konum bilgisi olan ilanları.
const mapItems = universityItems.filter(
  (item) =>
    item.latitude != null &&
    item.longitude != null &&
    Number.isFinite(Number(item.latitude)) &&
    Number.isFinite(Number(item.longitude))
);

// Haritayı bu üniversitedeki ilk konumlu ilana odakla.
const mapCenter = mapItems.length > 0
  ? [
      Number(mapItems[0].latitude),
      Number(mapItems[0].longitude),
    ]
  : null;
  // Seçilen üniversitedeki ilanları arama ve filtrelere göre süzer.
const filteredUniversityItems = universityItems.filter((item) => {
  const searchText = `${item.name || ''} ${item.description || ''} ${item.location || ''}`
    .toLocaleLowerCase('tr-TR');

  const matchesSearch = searchText.includes(
    searchTerm.toLocaleLowerCase('tr-TR')
  );

  const matchesStatus =
    statusFilter === 'Tümü' ||
    (statusFilter === 'Kayıp' && item.type === 'Kayıp') ||
    (statusFilter === 'Bulundu' && item.type === 'Bulundu') ||
    (statusFilter === 'Teslim Edildi' && item.status === 'teslim_edildi');

  const matchesCategory =
    categoryFilter === 'Tümü' || item.category === categoryFilter;

  return matchesSearch && matchesStatus && matchesCategory;
});

// İlanlarda bulunan kategorileri otomatik olarak listeler.
const itemCategories = [
  ...new Set(universityItems.map(item => item.category).filter(Boolean))
];
  // Başka bir kullanıcının herkese açık profilini gösterir.
if (viewedProfileId) {
  return (
    <PublicProfile
      userId={viewedProfileId}
      currentUser={currentUser}
      onBack={() => setViewedProfileId(null)}
      onMessage={handleOpenMessage}
    />
  );
}
// Mesajlaşma ekranı açıksa ana sayfa yerine sohbetleri gösterir.
if (showMessages && currentUser) {
  return (
    <Messages
      currentUser={currentUser}
      initialConversation={initialConversation}
      onOpenProfile={(userId) => setViewedProfileId(userId)}
      onBack={() => {
        setShowMessages(false);
        setInitialConversation(null);
      }}
    />
  );
}
// Kullanıcı profil sayfasını açtığında ilanlarını ve işlemlerini aktarıyoruz.
if (showProfile && currentUser) {
  return (
    <ProfilePage
      user={currentUser}
      items={items}
      onBack={() => setShowProfile(false)}
      onSave={handleUpdateProfile}
      onLogout={handleLogout}
      onDelete={handleDeleteItem}
      onEdit={handleEditItem}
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
  <a href="#anasayfa" className="brand" onClick={() => setSelectedUniversity("")}>
    <span className="brand-icon">
      <i className="bi bi-search-heart"></i>
    </span>
        <span className="brand-name"><span style={{color: "#ffffff"}}>Kampüs</span><span style={{color: "#9B8CFF"}}>Bul</span></span>
  </a>

  <div className="nav-links" onClick={() => setSelectedUniversity("")}>
    <a href="#anasayfa">Ana Sayfa</a>
    <a href="#universite-sec">İlanlar</a>
    <a href="#iletisim">İletişim</a>
  </div>

  <div className="navbar-right">
    <ThemePicker />

    <button
      className="nav-notification"
      aria-label="Bildirimler ve mesajlar"
      onClick={() => {
        if (currentUser) {
          setInitialConversation(null);
          setShowMessages(true);
        } else {
          setShowAuth(true);
        }
      }}
    >
      <i className="bi bi-bell"></i>
      {unreadMessageCount > 0 && (
        <span className="notification-count">
          {unreadMessageCount > 99 ? "99+" : unreadMessageCount}
        </span>
      )}
    </button>

    <button
      className="nav-profile"
      onClick={() => currentUser ? setShowProfile(true) : setShowAuth(true)}
    >
      <i className="bi bi-person"></i>
      Profilim
    </button>
  </div>
</div>
      </nav>
{showAllListings ? (
  <main className="container py-5">
    <div className="d-flex justify-content-between align-items-center mb-4">
      <div>
        <span className="section-eyebrow">KAMPÜSBUL</span>
        <h1 className="fw-bold">Tüm İlanlar</h1>
        <p className="text-secondary">Üniversitelerde paylaşılan bütün ilanlar.</p>
      </div>
      <button className="btn btn-outline-primary" onClick={() => setShowAllListings(false)}>
        Ana Sayfaya Dön
      </button>
    </div>

    {loading ? (
      <p>İlanlar yükleniyor...</p>
    ) : dataError ? (
      <p className="text-danger">{dataError}</p>
    ) : (
      <ItemList
        items={items.filter(item => (categoryFilter === 'Tümü' || item.category === categoryFilter) && (statusFilter === 'Tümü' || item.type === statusFilter))}
        onDelete={handleDeleteItem}
        onEdit={handleEditItem}
        onMessage={handleOpenMessage}
        currentUser={currentUser}
      />
    )}
  </main>
) : !selectedUniversity ? (
      
        <>
          {/* KARŞILAMA ALANI */}
          <section className="hero-section" id="anasayfa">
            <div className="hero-content">
              
<div className="hero-label">
  <span className="status-dot"></span>
  KAMPÜSÜNDE KAYBOLAN EŞYALAR İÇİN
</div>

<h1>
  Kaybolan eşya,
  <br />
  <span>doğru kişiyle buluşsun.</span>
</h1>

<p className="hero-description">
  Bir eşya mı kaybettin, yoksa bulduğun eşyanın sahibini mi arıyorsun?
  Kampüsündeki kayıp ve bulunan ilanlarını incele, eşyanın yeniden
  sahibine ulaşmasına yardımcı ol.
</p>

<div className="hero-buttons">
  <a href="#universite-sec" className="primary-action">
    İlanları Görüntüle <span>→</span>
  </a>
  <a href="#ozellikler" className="secondary-action">
    Özellikleri keşfet
  </a>
</div>

<div className="hero-note">
  <span>✓</span> Üniversitene özel
  <span>✓</span> Kolay ilan ve arama
  <span>✓</span> Ücretsiz kullanım
</div>
</div>

            {/* Görsel dosyası kullanılmadan oluşturulan karşılama alanı */}
<div className="hero-visual" aria-hidden="true">
  <img src={heroImage} alt="KampüsBul illüstrasyonu" />
  
</div>
          </section>

          

{/* Üniversite ve eşya arama alanı */}
<section className="search-section" id="universite-sec">
  <div className="search-panel">
    <div className="search-field university-search-field">
      <i className="bi bi-mortarboard"></i>
      <div>
        <label htmlFor="university">Üniversiten</label>
        <select
          id="university"
          value={university}
          onChange={(e) => setUniversity(e.target.value)}
        >
          <option value="">Üniversite seç</option>
          <option value="Bartın Üniversitesi">Bartın Üniversitesi</option>
          <option value="Ankara Üniversitesi">Ankara Üniversitesi</option>
          <option value="Hacettepe Üniversitesi">Hacettepe Üniversitesi</option>
          <option value="İstanbul Üniversitesi">İstanbul Üniversitesi</option>
        </select>
      </div>
    </div>

    <div className="search-divider"></div>

    <div className="search-field item-search-field">
      <i className="bi bi-search"></i>
      <div>
        <label htmlFor="home-item-search">Hangi eşyayı arıyorsun?</label>
        <input
          id="home-item-search"
          type="text"
          placeholder="Örn. öğrenci kartı, kulaklık, cüzdan..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
    </div>

    <button
      type="button"
      className="search-submit-button"
      onClick={handleUniversity}
      disabled={!university}
    >
      <i className="bi bi-search"></i>
      İlanları Ara
    </button>
  </div>
</section>



          
{/* İlan kategorileri */}
<section className="category-section" id="kategoriler">
  <div className="category-toolbar">
    <div>
      <span className="section-eyebrow">KATEGORİLER</span>
      <h2>İlanlara göz at</h2>
    </div>

  
  </div>

  <div className="category-pills">
    {[
      'Tümü',
      'Teknoloji',
      'Kimlik & Kart',
      'Kırtasiye',
      'Giyim & Aksesuar',
      'Kişisel Eşya',
      'Diğer',
    ].map((category) => (
      <button
        key={category}
        type="button"
        className={`category-pill ${
          categoryFilter === category ? 'active' : ''
        }`}
        onClick={() => setCategoryFilter(category)}
      >
        {category}
      </button>
    ))}
  </div>
</section>



{/* ANA SAYFA İLANLARI */}
<section className="home-listings-section" id="son-ilanlar">
  <div className="home-listings-heading">
    <div></div>
    <button
      type="button"
      className="category-reset"
      onClick={() => {
        setCategoryFilter('Tümü');
        setShowAllListings(true);
      }
    }
    >

      Tüm ilanları gör <i className="bi bi-arrow-right"></i>
    </button>
  </div>

  {loading ? (
    <p className="text-secondary">İlanlar yükleniyor...</p>
  ) : dataError ? (
    <p className="text-danger">{dataError}</p>
  ) : (
    (() => {
      const filteredItems = categoryFilter === 'Tümü'
        ? items
        : items.filter(item => item.category === categoryFilter);

      return filteredItems.length === 0 ? (
        <div className="home-listings-empty">
          <i className="bi bi-inbox"></i>
          <h3>Bu kategoride henüz ilan yok.</h3>
          <p>Başka bir kategori seçebilirsin.</p>
        </div>
      ) : (
        <div className="home-listings-grid">
          {filteredItems.slice(0, 8).map((item) => (
            <article className="home-listing-card" key={item.id}>
              <div className="home-listing-image">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.name} />
                ) : (
                  <div className="home-listing-placeholder">
                    <i className="bi bi-box-seam"></i>
                    <span>Görsel eklenmemiş</span>
                  </div>
                )}
                <span className={`home-listing-status ${item.type === 'Kayıp' ? 'lost' : 'found'}`}>
                  {item.type}
                </span>
              </div>

              <div className="home-listing-content">
                <span className="home-listing-category">{item.category || 'Diğer'}</span>
                <h3>{item.name}</h3>
                <p className="home-listing-location">
                  <i className="bi bi-geo-alt"></i>
                  {item.university || 'Üniversite belirtilmemiş'}
                </p>
                <button
                  type="button"
                  className="home-listing-link"
                  onClick={() => {
                    if (!item.university) return;
                    setUniversity(item.university);
                    setSelectedUniversity(item.university);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  disabled={!item.university}
                >
                  Kampüs ilanlarına git <i className="bi bi-arrow-right"></i>
                </button>
              </div>
            </article>
          ))}
        </div>
      );
    })()
  )}
</section>

{/* KAMPÜSBUL ÖZELLİKLERİ */}
<section className="features-section" id="ozellikler">
  <div className="features-heading">
    <span className="section-eyebrow">KAMPÜSBUL İLE</span>
    <h2>Kampüs hayatını kolaylaştır.</h2>
    <p>Kayıp eşyaların sahibine ulaşması artık çok daha kolay.</p>
  </div>

  <div className="features-grid">
    <div className="feature-tile">
      <div className="feature-icon">
        <i className="bi bi-search"></i>
      </div>
      <h3>Kayıp Eşya Bildir</h3>
      <p>Kaybettiğin eşyayı ilan olarak paylaş, kampüsündeki kişilerin sana ulaşmasını sağla.</p>
      <button
  onClick={() => {
    if (!university) {
      document.getElementById('universite-sec')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      handleUniversity();
    }
  }}
  className="feature-link"
>
  İlanlara git <i className="bi bi-arrow-right"></i>
</button>
    </div>

    <div className="feature-tile">
      <div className="feature-icon">
        <i className="bi bi-box-seam"></i>
      </div>
      <h3>Bulunan Eşya Paylaş</h3>
      <p>Bulduğun eşyanın ilanını oluştur ve gerçek sahibine ulaşmasına yardımcı ol.</p>
      <button onClick={handleUniversity} className="feature-link">
        İlanlara git <i className="bi bi-arrow-right"></i>
      </button>
    </div>

    <div className="feature-tile">
      <div className="feature-icon">
        <i className="bi bi-geo-alt"></i>
      </div>
      <h3>Kampüs Haritası</h3>
      <p>Eşyaların kampüs içerisindeki konum bilgilerini harita üzerinden takip et.</p>
      <button
        onClick={() => {
          if (!university) {
            document.getElementById('universite-sec')?.scrollIntoView({ behavior: 'smooth' });
          } else {
            handleUniversity();
          }
        }}
        className="feature-link"
      >
        Kampüsünü seç <i className="bi bi-arrow-right"></i>
      </button>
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

{/* Kullanıcı bir ilanı düzenlemeyi seçtiğinde form gösterilir. */}
{editingItem && (
  <div className="card border-0 shadow-sm rounded-4 mb-4">
    <div className="card-body p-4">
      <h4 className="fw-bold mb-3">İlanı Düzenle</h4>

      <form onSubmit={handleUpdateItem}>
        <div className="mb-3">
          <label className="form-label">İlan türü</label>
          <select
            className="form-select"
            value={editForm.type}
            onChange={(e) =>
              setEditForm({ ...editForm, type: e.target.value })
            }
            required
          >
            <option value="Kayıp">Kayıp</option>
            <option value="Bulundu">Bulundu</option>
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label">Eşya adı</label>
          <input
            className="form-control"
            value={editForm.name}
            onChange={(e) =>
              setEditForm({ ...editForm, name: e.target.value })
            }
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Kategori</label>
          <input
            className="form-control"
            value={editForm.category}
            onChange={(e) =>
              setEditForm({ ...editForm, category: e.target.value })
            }
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Renk</label>
          <input
            className="form-control"
            value={editForm.color}
            onChange={(e) =>
              setEditForm({ ...editForm, color: e.target.value })
            }
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Konum</label>
          <input
            className="form-control"
            value={editForm.location}
            onChange={(e) =>
              setEditForm({ ...editForm, location: e.target.value })
            }
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Açıklama</label>
          <textarea
            className="form-control"
            rows="3"
            value={editForm.description}
            onChange={(e) =>
              setEditForm({ ...editForm, description: e.target.value })
            }
          />
        </div>
{/* İlanın mevcut konumunu gösteren ve değiştirmeye izin veren harita */}
<div className="mb-4">
  <label className="form-label fw-semibold">
    Kampüsteki Konum
  </label>

  <CampusMap
    selectable={true}
    selectedLocation={
      editForm.latitude != null && editForm.longitude != null
        ? {
            latitude: Number(editForm.latitude),
            longitude: Number(editForm.longitude),
          }
        : null
    }
    onLocationSelect={(location) =>
      setEditForm((previous) => ({
        ...previous,
        latitude: location.latitude,
        longitude: location.longitude,
      }))
    }
  />

  <small className="text-muted">
    Konumu değiştirmek için haritada yeni bir noktaya tıkla.
  </small>
</div>
        <div className="d-flex gap-2">
          <button type="submit" className="btn btn-primary">
            Değişiklikleri Kaydet
          </button>

          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setEditingItem(null);
              setEditForm({});
            }}
          >
            Vazgeç
          </button>
        </div>
      </form>
    </div>
  </div>
)}

          <div className="row g-4">
            <div className="col-lg-5">
              <ItemForm onAddItem={handleAddItem} user={currentUser} />
            </div>

            <div className="col-lg-7">
  {loading ? (
    <p>İlanlar yükleniyor...</p>
  ) : dataError ? (
    <p className="text-danger">{dataError}</p>
  ) : (
    <ItemList
  items={filteredUniversityItems}
  onDelete={handleDeleteItem}
  onEdit={handleEditItem}
  onMessage={handleOpenMessage}
  currentUser={currentUser}
/>
  )}
</div>
<section className="university-map-section">
  <div className="university-map-heading">
    <div>
      <span className="section-eyebrow">KONUM BİLGİLERİ</span>
      <h2>Kampüs İlan Haritası</h2>
      <p>Kayıp ve bulunan eşyaların konumlarını incele.</p>
    </div>
    <span className="map-count">{mapItems.length} konum</span>
  </div>

  {mapItems.length > 0 && mapCenter ? (
    <CampusMap items={mapItems} center={mapCenter} />
  ) : (
    <div className="map-empty-state">
      <i className="bi bi-geo-alt"></i>
      <p>Henüz haritada gösterilebilecek konumlu ilan yok.</p>
    </div>
  )}
</section>
          </div>
        </main>
      )}

    
{/* SAYFA ALT BÖLÜMÜ */}
<footer className="site-footer" id="iletisim">
  <div className="footer-content">

    <div className="footer-brand-area">
      <a href="#anasayfa" className="footer-brand">
        Kampüs<span>Bul</span>
      </a>
      
      <p>
        Kaybolan eşyaların kampüsteki buluşma noktası.
        Kampüs hayatını birlikte kolaylaştıralım.
      </p>

    
    </div>

    <div className="footer-column">
      <h4>Keşfet</h4>
      <a href="#anasayfa">Ana Sayfa</a>
      <a href="#universite-sec">İlanları İncele</a>
      <a href="#kategoriler">Kategoriler</a>
      <a href="#ozellikler">Özellikler</a>
    </div>

    <div className="footer-column">
      <h4>KampüsBul</h4>
      <a href="#universite-sec">Üniversiteni Seç</a>
      <a href="#ozellikler">Kayıp Eşya Bildir</a>
      <a href="#ozellikler">Bulunan Eşya Paylaş</a>
      <a href="#iletisim">İletişim</a>
    </div>

    
<div className="footer-column footer-contact">
  <h4>Bizimle İletişime Geç</h4>
  <p>Ekibimize ulaşmak için iletişim kanallarımız:</p>

  <div className="footer-member">
    <strong>İrem Hazal Savaş</strong>
    <a href="mailto:iremhazal134@gmail.com"><i className="bi bi-envelope"></i> E-posta</a>
    <a href="https://www.instagram.com/hazalireml0/" target="_blank" rel="noreferrer"><i className="bi bi-instagram"></i> Instagram</a>
    <a href="https://www.linkedin.com/in/irem-hazal-sava%C5%9F-9226a9364" target="_blank" rel="noreferrer"><i className="bi bi-linkedin"></i> LinkedIn</a>
  </div>

  <div className="footer-member">
    <strong>Sonnur Dalkılıç</strong>
    <a href="mailto:sonnur2103@icloud.com"><i className="bi bi-envelope"></i> E-posta</a>
    <a href="https://www.instagram.com/sonnurr.dlkc/" target="_blank" rel="noreferrer"><i className="bi bi-instagram"></i> Instagram</a>
    <a href="https://www.linkedin.com/in/sonnur-dalk%C4%B1l%C4%B1%C3%A7-0a882b297/" target="_blank" rel="noreferrer"><i className="bi bi-linkedin"></i> LinkedIn</a>
  </div>

  <div className="footer-member">
    <strong>Dilara Barutcu</strong>
    <a href="mailto:barutcudilara5@gmail.com"><i className="bi bi-envelope"></i> E-posta</a>
    <a href="https://www.instagram.com/dilarabrtcu/" target="_blank" rel="noreferrer"><i className="bi bi-instagram"></i> Instagram</a>
  </div>
</div>


  </div>

  <div className="footer-bottom">
    <span>© 2026 KampüsBul. Tüm hakları saklıdır.</span>
    <span>Üniversite hayatına küçük bir kolaylık.</span>
  </div>
</footer>

    </div>
  );
}
export default App;
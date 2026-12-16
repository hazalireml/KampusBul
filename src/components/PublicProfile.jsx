
// React içerisinde gerekli hook'ları içe aktarıyoruz.
import { useEffect, useState } from 'react';

// Supabase bağlantımızı içe aktarıyoruz.
import { supabase } from '../lib/supabase.js';

// Kampüs haritası bileşenini içe aktarıyoruz.
import CampusMap from './CampusMap.jsx';

// Başka kullanıcıların profillerini ve ilanlarını gösteren bileşen.
function PublicProfile({ userId, onBack, onMessage, currentUser }) {

  // Profil bilgilerinin tutulduğu state.
  const [profile, setProfile] = useState(null);

  // Kullanıcının ilanlarının tutulduğu state.
  const [items, setItems] = useState([]);

  // Detayı görüntülenen ilanı tutuyoruz.
  const [selectedItem, setSelectedItem] = useState(null);

  // Profil yüklenirken bekleme durumunu kontrol ediyoruz.
  const [loading, setLoading] = useState(true);

  // Oluşabilecek hataları saklıyoruz.
  const [error, setError] = useState('');

  // Kullanıcı değiştiğinde profil ve ilan bilgilerini yeniden getiriyoruz.
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError('');

      try {
        // Profil ve ilan bilgilerini aynı anda Supabase'den alıyoruz.
        const [profileResult, itemsResult] = await Promise.all([
          supabase
            .from('profiles')
            .select('id, full_name, university, department, avatar_url')
            .eq('id', userId)
            .maybeSingle(),

          supabase
            .from('items')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false }),
        ]);

        // Supabase sorgularında hata varsa yakalıyoruz.
        if (profileResult.error) throw profileResult.error;
        if (itemsResult.error) throw itemsResult.error;

        // Gelen profil ve ilan bilgilerini state'e aktarıyoruz.
        setProfile(profileResult.data);
        setItems(itemsResult.data || []);

      } catch (err) {
        setError(err.message || 'Profil yüklenemedi.');

      } finally {
        setLoading(false);
      }
    };

    // Kullanıcı ID'si varsa profil bilgilerini getiriyoruz.
    if (userId) {
      fetchProfile();
    }
  }, [userId]);

  // Profil bilgileri yüklenirken bekleme mesajı gösteriyoruz.
  if (loading) {
    return (
      <div className="container py-5">
        Profil yükleniyor...
      </div>
    );
  }

  // Profil bulunamazsa hata mesajı gösteriyoruz.
  if (error || !profile) {
    return (
      <div className="container py-5">
        <p className="text-danger">
          {error || 'Kullanıcı bulunamadı.'}
        </p>

        <button
          className="btn btn-outline-secondary"
          onClick={onBack}
        >
          Geri dön
        </button>
      </div>
    );
  }

  // Görüntülenen profilin giriş yapan kullanıcıya ait olup olmadığını kontrol ediyoruz.
  const isOwnProfile = currentUser?.id === userId;

  // Profil fotoğrafı bulunmuyorsa isim baş harflerini kullanıyoruz.
  const initials = (profile.full_name || 'K')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // İlanın yayınlanma tarihini Türkçe biçimde gösteriyoruz.
  const formatDate = (date) => {
    if (!date) return 'Tarih belirtilmedi';

    return new Date(date).toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  // İlanın durumuna göre uygun rozet oluşturuyoruz.
  const getStatus = (item) => {

    // Teslim edilen ilanları ayrı gösteriyoruz.
    if (item.status === 'teslim_edildi') {
      return (
        <span className="badge bg-secondary">
          Teslim Edildi
        </span>
      );
    }

    // Kayıp ilanlarına kırmızı rozet veriyoruz.
    if (item.type === 'Kayıp') {
      return (
        <span className="badge bg-danger-subtle text-danger">
          Kayıp
        </span>
      );
    }

    // Bulunan ilanlarına yeşil rozet veriyoruz.
    return (
      <span className="badge bg-success-subtle text-success">
        Bulundu
      </span>
    );
  };

  // --------------------------------------------------
  // İLAN DETAY SAYFASI
  // --------------------------------------------------

  // Kullanıcı bir ilanı seçtiyse profil yerine ilan detayını gösteriyoruz.
  if (selectedItem) {
    return (
      <div className="container py-5">

        {/* İlan listesindeki görünüme geri dönüyoruz. */}
        <button
          className="btn btn-outline-secondary mb-4"
          onClick={() => setSelectedItem(null)}
        >
          ← İlanlara geri dön
        </button>

        <div className="card border-0 shadow-sm rounded-4 overflow-hidden">

          {/* İlanın fotoğrafı varsa gösteriyoruz. */}
          {selectedItem.image_url ? (
            <img
              src={selectedItem.image_url}
              alt={selectedItem.name}
              className="w-100"
              style={{
                maxHeight: 450,
                objectFit: 'contain',
                backgroundColor: '#f5f5f5',
              }}
            />
          ) : (

            // Fotoğraf yoksa varsayılan görsel gösteriyoruz.
            <div
              className="d-flex align-items-center justify-content-center bg-light"
              style={{ height: 220, fontSize: 60 }}
            >
              📦
            </div>
          )}

          <div className="card-body p-4 p-md-5">

            {/* İlanın adını, kategorisini ve durumunu gösteriyoruz. */}
            <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
              <div>
                <span className="text-secondary small">
                  {selectedItem.category || 'Kategori belirtilmemiş'}
                </span>

                <h2 className="fw-bold mt-1 mb-0">
                  {selectedItem.name}
                </h2>
              </div>

              {getStatus(selectedItem)}
            </div>

            <hr />

            {/* İlan açıklamasını gösteriyoruz. */}
            <h5 className="fw-bold mb-3">
              İlan Açıklaması
            </h5>

            <p
              className="text-secondary"
              style={{ whiteSpace: 'pre-wrap' }}
            >
              {selectedItem.description || 'Açıklama eklenmemiş.'}
            </p>

            <hr />

            {/* İlanın temel bilgilerini gösteriyoruz. */}
            <h5 className="fw-bold mb-3">
              İlan Bilgileri
            </h5>

            <div className="row g-3">

              <div className="col-12 col-md-6">
                <div className="p-3 bg-light rounded-3 h-100">
                  <small className="text-secondary">İlan türü</small>
                  <p className="fw-semibold mb-0">
                    {selectedItem.type || 'Belirtilmemiş'}
                  </p>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="p-3 bg-light rounded-3 h-100">
                  <small className="text-secondary">Kategori</small>
                  <p className="fw-semibold mb-0">
                    {selectedItem.category || 'Belirtilmemiş'}
                  </p>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="p-3 bg-light rounded-3 h-100">
                  <small className="text-secondary">Renk</small>
                  <p className="fw-semibold mb-0">
                    {selectedItem.color || 'Belirtilmemiş'}
                  </p>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="p-3 bg-light rounded-3 h-100">
                  <small className="text-secondary">Konum</small>
                  <p className="fw-semibold mb-0">
                    {selectedItem.location || 'Belirtilmemiş'}
                  </p>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="p-3 bg-light rounded-3 h-100">
                  <small className="text-secondary">Üniversite</small>
                  <p className="fw-semibold mb-0">
                    {selectedItem.university ||
                      profile.university ||
                      'Belirtilmemiş'}
                  </p>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="p-3 bg-light rounded-3 h-100">
                  <small className="text-secondary">Yayınlanma tarihi</small>
                  <p className="fw-semibold mb-0">
                    {formatDate(selectedItem.created_at)}
                  </p>
                </div>
              </div>

            </div>

            <hr className="my-4" />

            {/* İLANIN HARİTADAKİ KONUMU */}

            <h5 className="fw-bold mb-3">
              📍 İlanın Haritadaki Konumu
            </h5>

            {/* İlanın koordinatları varsa haritayı gösteriyoruz. */}
            {selectedItem.latitude != null &&
             selectedItem.longitude != null &&
             Number.isFinite(Number(selectedItem.latitude)) &&
             Number.isFinite(Number(selectedItem.longitude)) ? (

              <CampusMap
                // İlan detayında konum değiştirilmesine izin vermiyoruz.
                selectable={false}

                // Haritaya seçilen ilanın koordinatlarını gönderiyoruz.
                selectedLocation={{
                  latitude: Number(selectedItem.latitude),
                  longitude: Number(selectedItem.longitude),
                }}
              />

            ) : (

              // Eski ilanlarda koordinat yoksa bilgilendirme gösteriyoruz.
              <div className="alert alert-light border rounded-3">
                Bu ilan için harita konumu eklenmemiş.
              </div>
            )}

            <hr className="my-4" />

            {/* İlan sahibinin profil bilgilerini gösteriyoruz. */}
            <h5 className="fw-bold mb-3">
              İlan Sahibi
            </h5>

            <div className="d-flex align-items-center gap-3">

              {/* Profil fotoğrafı varsa gösteriyoruz. */}
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name}
                  className="rounded-circle"
                  style={{
                    width: 55,
                    height: 55,
                    objectFit: 'cover',
                  }}
                />
              ) : (

                // Fotoğraf yoksa baş harflerden avatar oluşturuyoruz.
                <div
                  className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold"
                  style={{ width: 55, height: 55 }}
                >
                  {initials}
                </div>
              )}

              <div>
                <strong>{profile.full_name}</strong>

                <p className="text-secondary small mb-0">
                  {profile.university || 'Üniversite belirtilmemiş'}
                </p>
              </div>
            </div>

            {/* Başka bir kullanıcının ilanıysa mesaj gönderme butonu gösteriyoruz. */}
            {!isOwnProfile && currentUser && (
              <button
                className="btn btn-primary mt-4 px-4"
                onClick={() => onMessage?.(selectedItem)}
              >
                Mesaj Gönder
              </button>
            )}

            {/* Giriş yapmamış kullanıcıya bilgilendirme gösteriyoruz. */}
            {!currentUser && (
              <p className="text-secondary small mt-3 mb-0">
                Mesaj göndermek için giriş yapmalısın.
              </p>
            )}

          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // KULLANICI PROFİL SAYFASI
  // --------------------------------------------------

  return (
    <div className="container py-5">

      {/* Önceki sayfaya geri dönüyoruz. */}
      <button
        className="btn btn-outline-secondary mb-4"
        onClick={onBack}
      >
        ← Geri dön
      </button>

      {/* Kullanıcının profil kartını gösteriyoruz. */}
      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body p-4 d-flex align-items-center gap-3 flex-wrap">

          {/* Profil fotoğrafı varsa gösteriyoruz. */}
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.full_name}
              style={{
                width: 100,
                height: 100,
                borderRadius: '50%',
                objectFit: 'cover',
              }}
            />
          ) : (

            // Profil fotoğrafı yoksa baş harfleri gösteriyoruz.
            <div
              className="rounded-circle d-flex align-items-center justify-content-center bg-primary text-white fw-bold"
              style={{ width: 100, height: 100, fontSize: 30 }}
            >
              {initials}
            </div>
          )}

          <div>
            <h2 className="fw-bold mb-1">
              {profile.full_name}
            </h2>

            <p className="text-secondary mb-1">
              {profile.university || 'Üniversite belirtilmemiş'}
            </p>

            <p className="text-secondary mb-0">
              {profile.department || 'Bölüm belirtilmemiş'}
            </p>
          </div>
        </div>
      </div>

      {/* Kullanıcının oluşturduğu ilanları listeliyoruz. */}
      <section>
        <h3 className="fw-bold mb-3">
          İlanları
        </h3>

        {/* Kullanıcının henüz ilanı yoksa bilgilendirme gösteriyoruz. */}
        {items.length === 0 ? (
          <p className="text-secondary">
            Bu kullanıcının henüz ilanı yok.
          </p>
        ) : (

          // İlanları kartlar halinde gösteriyoruz.
          <div className="row g-3">
            {items.map((item) => (
              <div
                className="col-12 col-md-6 col-lg-4"
                key={item.id}
              >
                <div className="card border-0 shadow-sm rounded-4 h-100">

                  {/* İlan fotoğrafını gösteriyoruz. */}
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="card-img-top"
                      style={{
                        height: 170,
                        objectFit: 'cover',
                      }}
                    />
                  )}

                  <div className="card-body d-flex flex-column">

                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <h5 className="fw-bold">
                        {item.name}
                      </h5>

                      {getStatus(item)}
                    </div>

                    {/* İlan türü ve kategorisini gösteriyoruz. */}
                    <p className="text-secondary mb-1">
                      {item.type} · {item.category}
                    </p>

                    {/* İlanın metinsel konumunu gösteriyoruz. */}
                    <p className="text-secondary small mb-3">
                      {item.location || 'Konum belirtilmemiş'}
                    </p>

                    {/* İlanın detay sayfasını açıyoruz. */}
                    <button
                      className="btn btn-outline-primary mt-auto"
                      onClick={() => setSelectedItem(item)}
                    >
                      İlan Detayını Gör →
                    </button>

                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// PublicProfile bileşenini diğer dosyalarda kullanılabilir hale getiriyoruz.
export default PublicProfile;

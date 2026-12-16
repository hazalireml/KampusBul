
// React hook'larını içe aktarıyoruz.
import { useMemo, useState } from 'react';
import ThemePicker from '../ThemePicker.jsx';
import { supabase } from '../lib/supabase.js';

// Kullanıcının profilini, ilanlarını ve istatistiklerini gösterir.
function ProfilePage({
  user,
  items = [],
  onBack,
  onSave,
  onLogout,
  onDelete,
  onEdit,
}) {
  // Kullanıcının kayıtlı profil bilgilerini alıyoruz.
  const metadata = user.user_metadata || {};

  // Profil formunun alanları.
  const [name, setName] = useState(metadata.name || '');
  const [surname, setSurname] = useState(metadata.surname || '');
  const [university, setUniversity] = useState(metadata.university || '');
  const [department, setDepartment] = useState(metadata.department || '');
const [avatarUrl, setAvatarUrl] = useState('');
const [avatarLoading, setAvatarLoading] = useState(false);

const handleAvatarUpload = async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    setError('Yalnızca JPG, PNG veya WEBP yükleyebilirsin.');
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    setError('Fotoğraf en fazla 2 MB olabilir.');
    return;
  }

  setAvatarLoading(true);
  setError('');
  setMessage('');

  try {
    const filePath = `${user.id}/${Date.now()}-${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    const publicUrl = data.publicUrl;

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: publicUrl })
      .eq('id', user.id);

    if (updateError) throw updateError;

    setAvatarUrl(publicUrl);
    setMessage('Profil fotoğrafın güncellendi.');
  } catch (err) {
    setError(err.message || 'Fotoğraf yüklenemedi.');
  } finally {
    setAvatarLoading(false);
    event.target.value = '';
  }
};
  // Form ve ilan filtrelerinin durumları.
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('Tümü');

  // Yalnızca giriş yapan kullanıcının ilanlarını alıyoruz.
  const myItems = useMemo(
    () => items.filter((item) => item.user_id === user.id),
    [items, user.id]
  );

  // İstatistikleri ilanlardan otomatik hesaplıyoruz.
  const totalItems = myItems.length;
  const lostItems = myItems.filter((item) => item.type === 'Kayıp').length;
  const foundItems = myItems.filter(
    (item) => item.type === 'Bulundu'
  ).length;
  const deliveredItems = myItems.filter(
    (item) => item.status === 'teslim_edildi'
  ).length;

  // Seçilen filtreye göre ilanları gösteriyoruz.
  const filteredItems = myItems.filter((item) => {
    if (activeFilter === 'Kayıp') return item.type === 'Kayıp';
    if (activeFilter === 'Bulunan') return item.type === 'Bulundu';
    if (activeFilter === 'Teslim Edildi') {
      return item.status === 'teslim_edildi';
    }
    return true;
  });

  // Profil bilgilerini Supabase üzerinden güncelliyoruz.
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

  // Tarihleri Türkçe biçimde gösteriyoruz.
  const formatDate = (date) => {
    if (!date) return 'Tarih belirtilmedi';

    return new Date(date).toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  // İlan durumuna göre rozet görünümü belirliyoruz.
  const getStatus = (item) => {
    if (item.status === 'teslim_edildi') {
      return <span className="badge bg-secondary">Teslim Edildi</span>;
    }

    if (item.type === 'Kayıp') {
      return <span className="badge bg-danger-subtle text-danger">Kayıp</span>;
    }

    return <span className="badge bg-success-subtle text-success">Bulundu</span>;
  };

  return (
    <div className="profile-page">
      <div className="profile-container">

        {/* Tema seçimi ve ana sayfaya dönüş */}
        <ThemePicker />

        <button className="profile-back" onClick={onBack}>
          ← Ana sayfaya dön
        </button>

        {/* Profil başlığı */}
        
<div className="profile-heading">
  <div className="profile-avatar-group">
    <div className="profile-avatar">
      <img
        src={avatarUrl || metadata.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'Kullanıcı')}&background=6C63FF&color=fff`}
        alt="Profil fotoğrafı"
      />
    </div>

    <label className="profile-photo-button">
      <i className="bi bi-camera"></i>
      {avatarLoading ? 'Yükleniyor...' : 'Fotoğrafı değiştir'}
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={handleAvatarUpload}
        disabled={avatarLoading}
      />
    </label>
  </div>

  <div className="profile-heading-info">
    <span className="section-eyebrow">HESAP YÖNETİMİ</span>
    <h1>Profilim</h1>
    <p>Kişisel bilgilerini ve kampüs ilanlarını buradan yönetebilirsin.</p>
  </div>
</div>


        {/* Kullanıcının ilan istatistikleri */}
        <section className="mb-5">
          <h3 className="fw-bold mb-3">İstatistiklerim</h3>

          <div className="row g-3">
            <div className="col-6 col-lg-3">
              <div className="card border-0 shadow-sm rounded-4 h-100">
                <div className="card-body">
                  <span className="text-secondary small">Toplam ilanım</span>
                  <h2 className="fw-bold mb-0 mt-2">{totalItems}</h2>
                  <div className="profile-stat-icon purple">
  <i className="bi bi-clipboard-data"></i>
</div>
                </div>
              </div>
            </div>

            <div className="col-6 col-lg-3">
              <div className="card border-0 shadow-sm rounded-4 h-100">
                <div className="card-body">
                  <span className="text-secondary small">Kayıp ilanlarım</span>
                  <h2 className="fw-bold text-danger mb-0 mt-2">{lostItems}</h2>
                  <div className="profile-stat-icon red">
  <i className="bi bi-search"></i>
</div>
                </div>
              </div>
            </div>

            <div className="col-6 col-lg-3">
              <div className="card border-0 shadow-sm rounded-4 h-100">
                <div className="card-body">
                  <span className="text-secondary small">Bulunan ilanlarım</span>
                  <h2 className="fw-bold text-success mb-0 mt-2">{foundItems}</h2>
                  <div className="profile-stat-icon green">
  <i className="bi bi-box-seam"></i>
</div>
                </div>
              </div>
            </div>

            <div className="col-6 col-lg-3">
              <div className="card border-0 shadow-sm rounded-4 h-100">
                <div className="card-body">
                  <span className="text-secondary small">Teslim edilenler</span>
                  <h2 className="fw-bold mb-0 mt-2">{deliveredItems}</h2>
                  <div className="profile-stat-icon blue">
  <i className="bi bi-check2-circle"></i>
</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Kullanıcının kendi ilanları */}
        <section className="mb-5">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div>
              <h3 className="fw-bold mb-1">İlanlarım</h3>
              <p className="text-secondary mb-0">
                Oluşturduğun ilanları buradan takip edebilirsin.
              </p>
            </div>

            <span className="badge bg-primary-subtle text-primary px-3 py-2">
              {totalItems} ilan
            </span>
          </div>

          {/* İlan filtreleri */}
          <div className="d-flex flex-wrap gap-2 mb-4">
            {['Tümü', 'Kayıp', 'Bulunan', 'Teslim Edildi'].map((filter) => (
              <button
                key={filter}
                type="button"
                className={`btn btn-sm ${
                  activeFilter === filter
                    ? 'btn-primary'
                    : 'btn-outline-secondary'
                }`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          {/* Filtrelenmiş ilan kartları */}
          {filteredItems.length === 0 ? (
            <div className="text-center py-5 border rounded-4">
              <div style={{ fontSize: '38px' }}>📭</div>
              <h5 className="fw-semibold mt-2">Burada henüz ilan yok</h5>
              <p className="text-secondary mb-0">
                Farklı bir filtre seçebilir veya yeni ilan oluşturabilirsin.
              </p>
            </div>
          ) : (
            <div className="row g-3">
              {filteredItems.map((item) => (
                <div className="col-12 col-md-6 col-lg-4" key={item.id}>
                  <div className="card border-0 shadow-sm rounded-4 h-100">
                    <div className="card-body p-3">

                      {/* İlan fotoğrafı */}
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="img-fluid rounded-3 mb-3"
                          style={{
                            width: '100%',
                            height: '160px',
                            objectFit: 'cover',
                          }}
                        />
                      )}

                      {/* İlan adı ve durumu */}
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <h5 className="fw-bold mb-0">{item.name}</h5>
                        {getStatus(item)}
                      </div>

                      <p className="text-secondary small mb-1">
                        Kategori: {item.category}
                      </p>

                      <p className="text-secondary small mb-1">
                        Konum: {item.location}
                      </p>

                      <p className="text-secondary small">
                        {formatDate(item.created_at)}
                      </p>

                      {/* İlan düzenleme ve silme işlemleri */}
                      <div className="d-flex gap-2 mt-3">
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => onEdit(item)}
                        >
                          <i className="bi bi-pencil"></i> Düzenle
                        </button>

                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => onDelete(item)}
                        >
                          <i className="bi bi-trash"></i> Sil
                        </button>
                      </div>

                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Profil bilgilerini düzenleme alanı */}
        <section>
          <h3 className="fw-bold mb-3">Hesap Bilgilerim</h3>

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
        </section>

        {/* Hesap oluşturma tarihi */}
        <div className="profile-account mt-4">
          <span>Hesap oluşturma tarihi</span>
          <strong>{formatDate(user.created_at)}</strong>
        </div>

        {/* Güvenli çıkış */}
        <button className="profile-logout mt-3" onClick={onLogout}>
          Güvenli Çıkış Yap
        </button>

      </div>
    </div>
  );
}

// Bileşeni dışa aktarıyoruz.
export default ProfilePage;

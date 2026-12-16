
// React state yönetimini içe aktarıyoruz.
import { useState } from 'react';

// Kampüs haritasını ilan formunda kullanıyoruz.
import CampusMap from './CampusMap.jsx';

// Supabase bağlantısını içe aktarıyoruz.
import { supabase } from '../lib/supabase.js';

// İlan oluşturma formu.
function ItemForm({ onAddItem, user }) {

  // İlan formundaki alanların durumları.
  const [type, setType] = useState('Kayıp');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  // Haritadan seçilen enlem ve boylam bilgileri.
  const [selectedLocation, setSelectedLocation] = useState(null);

  // Fotoğraf dosyası ve ön izleme.
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  // Yükleme ve hata durumları.
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // İzin verilen fotoğraf formatları.
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

  // Fotoğraf seçildiğinde çalışır.
  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    setError('');

    // Dosya türünü kontrol ediyoruz.
    if (!allowedTypes.includes(file.type)) {
      setError('Sadece JPG, PNG ve WEBP formatları kabul edilir.');
      e.target.value = '';
      return;
    }

    // Dosya boyutunu kontrol ediyoruz.
    if (file.size > 2 * 1024 * 1024) {
      setError('Fotoğraf boyutu en fazla 2 MB olabilir.');
      e.target.value = '';
      return;
    }

    // Önceki ön izleme adresini temizliyoruz.
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Fotoğrafı formdan kaldırıyoruz.
  const handleRemoveImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(null);
    setImagePreview('');

    const fileInput = document.getElementById('item-image');

    if (fileInput) {
      fileInput.value = '';
    }
  };

  // Fotoğrafı Supabase Storage'a yüklüyoruz.
  const uploadImage = async () => {
    if (!imageFile || !user) {
      throw new Error('Fotoğraf veya kullanıcı bilgisi bulunamadı.');
    }

    // Dosya uzantısını belirliyoruz.
    const extension = imageFile.type === 'image/jpeg'
      ? 'jpg'
      : imageFile.type.split('/')[1];

    // Her kullanıcı için ayrı dosya yolu oluşturuyoruz.
    const filePath = `${user.id}/${crypto.randomUUID()}.${extension}`;

    // Fotoğrafı Storage'a yüklüyoruz.
    const { error: uploadError } = await supabase.storage
      .from('item-images')
      .upload(filePath, imageFile, {
        cacheControl: '3600',
        upsert: false,
        contentType: imageFile.type
      });

    if (uploadError) {
      throw uploadError;
    }

    // Fotoğrafın herkese açık URL adresini alıyoruz.
    const { data } = supabase.storage
      .from('item-images')
      .getPublicUrl(filePath);

    return data.publicUrl;
  };

  // Form gönderildiğinde çalışır.
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Kullanıcı girişini kontrol ediyoruz.
    if (!user) {
      setError('İlan oluşturmak için önce giriş yapmalısın.');
      return;
    }

    // Fotoğraf zorunluluğunu kontrol ediyoruz.
    if (!imageFile) {
      setError('Lütfen eşyanın fotoğrafını yükle.');
      return;
    }

    // Konum seçimini zorunlu tutmuyoruz.
    try {
      setLoading(true);

      // Önce fotoğrafı Storage'a yüklüyoruz.
      const imageUrl = await uploadImage();

      // İlan bilgilerini ve seçilen koordinatları hazırlıyoruz.
      const newItem = {
        type,
        name,
        category,
        color,
        location,
        description,
        image_url: imageUrl,

        // Haritadan seçilen konum bilgileri.
        latitude: selectedLocation?.latitude ?? null,
        longitude: selectedLocation?.longitude ?? null,
      };

      // İlanı App.jsx üzerinden Supabase'e kaydediyoruz.
      await onAddItem(newItem);

      // Form alanlarını sıfırlıyoruz.
      setType('Kayıp');
      setName('');
      setCategory('');
      setColor('');
      setLocation('');
      setDescription('');
      setSelectedLocation(null);

      // Fotoğraf ön izlemesini temizliyoruz.
      handleRemoveImage();

      // Form alanlarını sıfırlıyoruz.
      e.target.reset();

    } catch (err) {
      console.error('İlan oluşturma hatası:', err);
      setError(err.message || 'İlan oluşturulamadı.');
    } finally {
      setLoading(false);
    }
  };

  
  return (
    /* Yeni ilan oluşturma arayüzü */
    <section className="create-listing-panel">

      {/* Form başlığı */}
      <div className="create-listing-header">
        <div>
          <span className="section-eyebrow">KAMPÜSÜNE KATKI SAĞLA</span>
          <h2>Yeni ilan oluştur</h2>
          <p>Kaybettiğin veya bulduğun eşyayı kampüsünle paylaş.</p>
        </div>

        <div className="create-listing-icon">
          <i className="bi bi-plus-lg"></i>
        </div>
      </div>

      {!user && (
        <div className="alert alert-warning">
          İlan oluşturmak için giriş yapmalısın.
        </div>
      )}

      <form onSubmit={handleSubmit}>

        {/* İlan türü seçimi */}
        <div className="form-section">
          <label className="custom-form-label">Ne yapmak istiyorsun?</label>

          <div className="listing-type-options">
            <button
              type="button"
              className={`listing-type-option ${type === 'Kayıp' ? 'active lost-option' : ''}`}
              onClick={() => setType('Kayıp')}
            >
              <i className="bi bi-search"></i>
              <span>Eşyamı kaybettim</span>
            </button>

            <button
              type="button"
              className={`listing-type-option ${type === 'Bulundu' ? 'active found-option' : ''}`}
              onClick={() => setType('Bulundu')}
            >
              <i className="bi bi-check-circle"></i>
              <span>Eşya buldum</span>
            </button>
          </div>
        </div>

        {/* Eşya bilgileri */}
        <div className="form-section">
          <h3 className="form-section-title">Eşya bilgileri</h3>

          <div className="form-field">
            <label htmlFor="item-name" className="custom-form-label">
              Eşya adı
            </label>
            <input
              id="item-name"
              type="text"
              className="form-control custom-form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: Siyah kablosuz kulaklık"
              maxLength={100}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="item-category" className="custom-form-label">
              Kategori
            </label>
            <select
              id="item-category"
              className="form-select custom-form-control"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              <option value="">Kategori seçiniz</option>
<option value="Teknoloji">Teknoloji</option>
<option value="Kimlik & Kart">Kimlik & Kart</option>
<option value="Kırtasiye">Kırtasiye</option>
<option value="Giyim & Aksesuar">Giyim & Aksesuar</option>
<option value="Kişisel Eşya">Kişisel Eşya</option>
<option value="Diğer">Diğer</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="item-color" className="custom-form-label">
              Renk
            </label>
            <input
              id="item-color"
              type="text"
              className="form-control custom-form-control"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Örn: Siyah"
              maxLength={50}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="item-location" className="custom-form-label">
              Konum
            </label>
            <input
              id="item-location"
              type="text"
              className="form-control custom-form-control"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Örn: Merkez kütüphane"
              maxLength={150}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="item-description" className="custom-form-label">
              Açıklama
            </label>
            <textarea
              id="item-description"
              className="form-control custom-form-control"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Eşyanın özelliklerini ve diğer detayları yaz..."
              rows="4"
              maxLength={1000}
            />
          </div>
        </div>

        {/* Haritadan konum seçimi */}
        <div className="form-section">
          <h3 className="form-section-title">
            <i className="bi bi-geo-alt"></i>
            Kampüs konumu
          </h3>

          <p className="form-section-description">
            Eşyanın kaybolduğu veya bulunduğu noktayı haritada işaretle.
          </p>

          <div className="create-map-wrapper">
            <CampusMap
              selectable={true}
              selectedLocation={selectedLocation}
              onLocationSelect={setSelectedLocation}
            />
          </div>
        </div>

        {/* Fotoğraf yükleme alanı */}
        <div className="form-section">
          <h3 className="form-section-title">
            <i className="bi bi-camera"></i>
            Eşya fotoğrafı
          </h3>

          <label htmlFor="item-image" className="image-upload-area">
            <i className="bi bi-cloud-arrow-up"></i>
            <strong>Fotoğrafını seç</strong>
            <span>JPG, PNG veya WEBP · En fazla 2 MB</span>
            <input
              id="item-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
            />
          </label>

          {/* Seçilen fotoğrafın ön izlemesi */}
          {imagePreview && (
            <div className="image-preview-container">
              <img
                src={imagePreview}
                alt="Eşya ön izlemesi"
              />

              <button
                type="button"
                className="image-remove-button"
                onClick={handleRemoveImage}
              >
                <i className="bi bi-trash"></i>
                Fotoğrafı kaldır
              </button>
            </div>
          )}
        </div>

        {/* Hata mesajlarını gösterir */}
        {error && (
          <div className="alert alert-danger mt-3">
            {error}
          </div>
        )}

        {/* İlanı yayınlar */}
        <button
          type="submit"
          className="publish-listing-button"
          disabled={loading || !user}
        >
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm"></span>
              İlan yükleniyor...
            </>
          ) : (
            <>
              İlanı yayınla
              <i className="bi bi-arrow-right"></i>
            </>
          )}
        </button>

        <p className="form-bottom-note">
          İlanın üniversitenin ilan listesinde görüntülenecektir.
        </p>

      </form>
    </section>
  );
}

// Form bileşenini dışa aktarıyoruz.
export default ItemForm;


import React from 'react';

// İlan tarihini Türkçe ve okunabilir biçimde gösterir.
const formatDate = (date) => {
  if (!date) return 'Tarih belirtilmedi';

  return new Date(date).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

// Tek bir ilanı modern kart tasarımıyla gösterir.
function ItemCard({
  item,
  onDelete,
  onEdit,
  onViewDetails,
  currentUser,
}) {
  // İlanın giriş yapan kullanıcıya ait olup olmadığını kontrol eder.
  const isOwner = currentUser?.id === item.user_id;

  // İlan türüne göre kart etiketini belirler.
  const isLost = item.type === 'Kayıp';

  return (
    <article className="kampus-item-card">

      {/* İlan fotoğrafı veya fotoğraf yoksa görsel alanı */}
      <div className="item-card-image">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.name || 'İlan fotoğrafı'}
            loading="lazy"
          />
        ) : (
          <div className="item-image-placeholder">
            <i className="bi bi-image"></i>
            <span>Fotoğraf eklenmemiş</span>
          </div>
        )}

        {/* Kayıp veya bulundu etiketini gösterir */}
        <span className={`item-type-badge ${isLost ? 'lost' : 'found'}`}>
          <i className={`bi ${isLost ? 'bi-search' : 'bi-check-circle'}`}></i>
          {item.type}
        </span>

        {/* Teslim edilen ilanları ayrıca işaretler */}
        {item.status === 'teslim_edildi' && (
          <span className="item-delivered-badge">
            Teslim edildi
          </span>
        )}
      </div>

      {/* İlanın metin ve işlem alanı */}
      <div className="item-card-content">

        {/* Tarih ve kategori bilgileri */}
        <div className="item-card-meta">
          <span>{item.category || 'Diğer'}</span>
          <time>{formatDate(item.created_at)}</time>
        </div>

        {/* Eşya adı */}
        <h3 className="item-card-title">
          {item.name || 'İsimsiz ilan'}
        </h3>

        {/* İlan açıklaması */}
        <p className="item-card-description">
          {item.description || 'Bu ilan için açıklama eklenmemiş.'}
        </p>

        {/* Eşyanın bulunduğu veya kaybedildiği konum */}
        <div className="item-card-location">
          <i className="bi bi-geo-alt"></i>
          <span>{item.location || 'Konum belirtilmedi'}</span>
        </div>

        {/* İlan ayrıntılarını açar */}
        <button
          type="button"
          className="item-details-button"
          onClick={() => onViewDetails?.(item)}
        >
          İlan detaylarını incele
          <i className="bi bi-arrow-right"></i>
        </button>

        {/* İlan sahibi için düzenleme ve silme işlemleri */}
        {isOwner && (
          <div className="item-owner-actions">

            <button
              type="button"
              className="item-edit-button"
              onClick={() => onEdit?.(item)}
            >
              <i className="bi bi-pencil"></i>
              Düzenle
            </button>

            <button
              type="button"
              className="item-delete-button"
              onClick={() => onDelete?.(item)}
            >
              <i className="bi bi-trash"></i>
              Sil
            </button>

          </div>
        )}

      </div>
    </article>
  );
}

// Kart bileşenini diğer dosyalarda kullanılabilmesi için dışa aktarır.
export default ItemCard;

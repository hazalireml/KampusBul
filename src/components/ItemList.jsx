
import React, { useState } from 'react';
import ItemCard from './ItemCard';
import CampusMap from './CampusMap';

// Tarihi Türkçe ve okunabilir biçimde gösterir.
const formatDate = (date) => {
  if (!date) return 'Tarih belirtilmedi';

  return new Date(date).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

// İlanları listeler ve seçilen ilanın detayını gösterir.
function ItemList({
  items = [],
  onDelete,
  onEdit,
  onMessage,
  currentUser,
}) {
  // Detayları açılan ilanı saklar.
  const [selectedItem, setSelectedItem] = useState(null);

  // İlanları en yeniden eskiye doğru sıralar.
  const sortedItems = [...items].sort((a, b) => {
    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
  });

  // Seçilen ilanın koordinatlarının geçerli olup olmadığını kontrol eder.
  const hasCoordinates =
    selectedItem?.latitude != null &&
    selectedItem?.longitude != null &&
    Number.isFinite(Number(selectedItem.latitude)) &&
    Number.isFinite(Number(selectedItem.longitude));

  // İlan detay penceresini kapatır.
  const closeDetails = () => {
    setSelectedItem(null);
  };

  return (
    <>
      {/* İlan listesinin ana alanı */}
      <section className="kampus-list-section">

        {/* Liste başlığı ve ilan sayısı */}
        <div className="listing-section-header">
          <div>
            <span className="section-eyebrow">KAMPÜS İLANLARI</span>
            <h2>Güncel ilanlar</h2>
            <p>Üniversitendeki kayıp ve bulunan eşyaları incele.</p>
          </div>

          <div className="listing-count">
            <strong>{sortedItems.length}</strong>
            <span>ilan</span>
          </div>
        </div>

        {/* İlan bulunamadığında bilgilendirme gösterir. */}
        {sortedItems.length === 0 ? (
          <div className="listing-empty-state">
            <div className="empty-state-icon">
              <i className="bi bi-search"></i>
            </div>

            <h3>Aradığın ilan bulunamadı.</h3>

            <p>
              Filtrelerini değiştirebilir veya yeni bir ilan oluşturabilirsin.
            </p>
          </div>
        ) : (
          /* İlan kartlarını düzenli bir ızgarada listeler. */
          <div className="listing-card-grid">
            {sortedItems.map((item) => (
              <div className="listing-card-column" key={item.id}>
                <ItemCard
                  item={item}
                  onDelete={onDelete}
                  onEdit={onEdit}
                  currentUser={currentUser}
                  onViewDetails={setSelectedItem}
                />

                {/* Başka kullanıcıların ilanları için mesaj gönderme butonu */}
                {currentUser && item.user_id !== currentUser.id && (
                  <button
                    type="button"
                    className="item-message-button"
                    onClick={() => onMessage?.(item)}
                  >
                    <i className="bi bi-chat-dots"></i>
                    İlan sahibine mesaj gönder
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Seçilen ilan için detay penceresi */}
      {selectedItem && (
        <div
          className="item-detail-overlay"
          onClick={closeDetails}
        >
          {/* Detay penceresinin içeriği */}
          <div
            className="item-detail-modal"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Başlık ve kapatma butonu */}
            <div className="item-detail-header">
              <div>
                <span className="section-eyebrow">İLAN BİLGİLERİ</span>
                <h2>İlan detayları</h2>
              </div>

              <button
                type="button"
                className="item-detail-close"
                aria-label="Kapat"
                onClick={closeDetails}
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            {/* İlan türü */}
            <span
              className={`item-type-badge-modal ${
                selectedItem.type === 'Kayıp' ? 'lost' : 'found'
              }`}
            >
              {selectedItem.type}
            </span>

            {/* İlan fotoğrafı */}
            {selectedItem.image_url && (
              <img
                src={selectedItem.image_url}
                alt={selectedItem.name || 'İlan fotoğrafı'}
                className="item-detail-image"
              />
            )}

            {/* İlan adı */}
            <h3 className="item-detail-title">
              {selectedItem.name}
            </h3>

            {/* İlan açıklaması */}
            <div className="item-detail-description">
              <h4>Açıklama</h4>
              <p>
                {selectedItem.description || 'Açıklama eklenmemiş.'}
              </p>
            </div>

            {/* İlanın diğer bilgileri */}
            <div className="item-detail-info-grid">
              <div className="item-detail-info">
                <span>Kategori</span>
                <strong>{selectedItem.category || 'Belirtilmedi'}</strong>
              </div>

              <div className="item-detail-info">
                <span>Renk</span>
                <strong>{selectedItem.color || 'Belirtilmedi'}</strong>
              </div>

              <div className="item-detail-info">
                <span>Konum</span>
                <strong>{selectedItem.location || 'Belirtilmedi'}</strong>
              </div>

              <div className="item-detail-info">
                <span>İlan tarihi</span>
                <strong>{formatDate(selectedItem.created_at)}</strong>
              </div>
            </div>

            {/* İlanın kampüs üzerindeki konumunu gösterir. */}
            <div className="item-detail-map">
              <h4>
                <i className="bi bi-geo-alt"></i>
                İlanın haritadaki konumu
              </h4>

              {hasCoordinates ? (
                <CampusMap
                  items={[]}
                  selectable={false}
                  selectedLocation={{
                    latitude: Number(selectedItem.latitude),
                    longitude: Number(selectedItem.longitude),
                  }}
                />
              ) : (
                <p className="item-no-map">
                  Bu ilan için harita konumu eklenmemiş.
                </p>
              )}
            </div>

            {/* Başka kullanıcının ilanına mesaj gönderir. */}
            {currentUser && selectedItem.user_id !== currentUser.id && (
              <button
                type="button"
                className="item-detail-message"
                onClick={() => {
                  onMessage?.(selectedItem);
                  closeDetails();
                }}
              >
                <i className="bi bi-chat-dots"></i>
                İlan sahibine mesaj gönder
              </button>
            )}

            {/* Detay penceresini kapatır. */}
            <button
              type="button"
              className="item-detail-footer-button"
              onClick={closeDetails}
            >
              Kapat
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// Bileşeni dışa aktarır.
export default ItemList;

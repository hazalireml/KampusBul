
// React ve Leaflet harita bileşenlerini içe aktarıyoruz.
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
} from 'react-leaflet';

// Leaflet haritasının görünümü için gerekli CSS dosyası.
import 'leaflet/dist/leaflet.css';

// Harita işaretçilerinin görünümünü düzenlemek için Leaflet'i içe aktarıyoruz.
import L from 'leaflet';

// Varsayılan harita işaretçisinin görsel ayarları.
const defaultIcon = new L.Icon({
  iconUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Kayıp ilanlarını kırmızı işaretçiyle gösteriyoruz.
const lostIcon = new L.Icon({
  ...defaultIcon.options,
  iconUrl:
    'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
});

// Bulunan ilanları yeşil işaretçiyle gösteriyoruz.
const foundIcon = new L.Icon({
  ...defaultIcon.options,
  iconUrl:
    'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
});

// Bartın Üniversitesi Kutlubey Yerleşkesi başlangıç koordinatı.
// Henüz belirli bir ilan konumu yoksa harita burayı merkez alır.
const CAMPUS_CENTER = [41.625, 32.335];

// Haritaya tıklanınca seçilen noktanın koordinatlarını alıyoruz.
function LocationSelector({ onLocationSelect }) {
  useMapEvents({
    click(event) {
      // Seçilen noktanın enlem ve boylamını üst bileşene gönderiyoruz.
      if (onLocationSelect) {
        onLocationSelect({
          latitude: event.latlng.lat,
          longitude: event.latlng.lng,
        });
      }
    },
  });

  return null;
}

// KampüsBul uygulamasında kullanılan ortak harita bileşeni.
function CampusMap({
  items = [],
  selectable = false,
  selectedLocation = null,
  onLocationSelect,
  center = CAMPUS_CENTER,
}) {
  // Seçilen koordinatların geçerli olup olmadığını kontrol ediyoruz.
  const hasSelectedLocation =
    selectedLocation &&
    selectedLocation.latitude != null &&
    selectedLocation.longitude != null &&
    Number.isFinite(Number(selectedLocation.latitude)) &&
    Number.isFinite(Number(selectedLocation.longitude));

  // Bir ilan konumu seçilmişse haritayı o koordinata odaklıyoruz.
  // Konum yoksa Bartın Üniversitesi merkezini kullanıyoruz.
  const mapCenter = hasSelectedLocation
  ? [Number(selectedLocation.latitude), Number(selectedLocation.longitude)]
  : center;

  return (
    <div className="campus-map-wrapper">

      {/* Haritanın başlığını ve açıklamasını gösteriyoruz. */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h5 className="fw-bold mb-1">Kampüs Haritası</h5>

          <p className="text-secondary small mb-0">
            {selectable
              ? 'Eşyanın konumunu haritadan seç.'
              : 'İlanın haritadaki konumunu incele.'}
          </p>
        </div>

        {/* Kayıp ve bulunan ilanların renklerini açıklıyoruz. */}
        <div className="d-flex gap-3 small">
          <span className="text-danger">● Kayıp</span>
          <span className="text-success">● Bulundu</span>
        </div>
      </div>

      {/* Haritanın ekranda görüneceği alan. */}
      <div
        className="rounded-4 overflow-hidden border"
        style={{ height: '450px', width: '100%' }}
      >
        <MapContainer
          // Koordinat değiştiğinde haritanın yeni konuma odaklanmasını sağlıyoruz.
          key={`${mapCenter[0]}-${mapCenter[1]}`}

          // Haritanın başlangıç merkezini belirliyoruz.
          center={mapCenter}

          // İlan detayında daha yakından görünüm sağlıyoruz.
          zoom={hasSelectedLocation ? 18 : 16}

          // Kullanıcının fare tekerleğiyle yakınlaştırmasına izin veriyoruz.
          scrollWheelZoom={true}

          // Haritanın kapsayıcı alanı tamamen doldurmasını sağlıyoruz.
          style={{ height: '100%', width: '100%' }}
        >

          {/* OpenStreetMap harita görsellerini yüklüyoruz. */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* İlan ekleme veya düzenleme ekranında konum seçimini etkinleştiriyoruz. */}
          {selectable && (
            <LocationSelector
              onLocationSelect={onLocationSelect}
            />
          )}

          {/* Seçilen veya görüntülenen ilan konumuna işaretçi koyuyoruz. */}
          {hasSelectedLocation && (
            <Marker
              position={mapCenter}
              icon={defaultIcon}
            >
              <Popup>
                <strong>İlanın konumu</strong>
                <br />
                {selectable
                  ? 'Seçtiğin konum'
                  : 'Eşyanın bulunduğu veya kaybolduğu nokta'}
              </Popup>
            </Marker>
          )}

          {/* Haritaya birden fazla ilan gönderilmişse hepsini gösteriyoruz. */}
          {items
            .filter(
              (item) =>
                item.latitude != null &&
                item.longitude != null &&
                Number.isFinite(Number(item.latitude)) &&
                Number.isFinite(Number(item.longitude))
            )
            .map((item) => (
              <Marker
                key={item.id}
                position={[
                  Number(item.latitude),
                  Number(item.longitude),
                ]}
                icon={item.type === 'Kayıp' ? lostIcon : foundIcon}
              >
                <Popup>
                  <div style={{ minWidth: '150px' }}>
                    <strong>{item.name}</strong>

                    <p className="mb-1">{item.type}</p>

                    <p className="small mb-2">
                      {item.location}
                    </p>

                    {/* Kullanıcının seçilen konuma yol tarifi almasını sağlıyoruz. */}
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Google Haritalar'da yol tarifi al
                    </a>
                  </div>
                </Popup>
              </Marker>
            ))}
        </MapContainer>
      </div>

      {/* Konum seçme ekranında kullanıcıya açıklama gösteriyoruz. */}
      {selectable && (
        <p className="text-secondary small mt-2">
          Haritada eşyanın kaybolduğu veya bulunduğu noktaya tıkla.
        </p>
      )}

      {/* Seçilen koordinatları kullanıcıya gösteriyoruz. */}
      {selectable && hasSelectedLocation && (
        <div className="alert alert-success mt-2">
          Konum seçildi.

          Enlem: {Number(selectedLocation.latitude).toFixed(5)},

          Boylam: {Number(selectedLocation.longitude).toFixed(5)}
        </div>
      )}

      {/* Konum bilgisi olmayan ilanlarda bilgilendirme gösteriyoruz. */}
      {!selectable && !hasSelectedLocation && (
        <p className="text-secondary small mt-2">
          Bu ilan için harita konumu eklenmemiş.
        </p>
      )}
    </div>
  );
}

// Harita bileşenini diğer dosyalarda kullanılabilir hale getiriyoruz.
export default CampusMap;

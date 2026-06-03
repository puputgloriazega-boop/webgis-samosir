// Inisialisasi peta - Fokus ke Kabupaten Samosir
var map = L.map("map", {
  center: [2.576000202975127, 98.81313799667457], 
  zoom: 11, 
});

// === Basemap ===
var esriSat = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
    attribution: "Tiles © Esri",
  }).addTo(map);

var osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "© OpenStreetMap",
});

var baseMaps = {
  "Esri World Imagery": esriSat,
  "Open Street Map": osm
};
L.control.layers(baseMaps, null, { position: 'topright' }).addTo(map);
// === Custom Icon Logo Marker Cagar Budaya ===
var logoCagarBudaya = L.icon({
  iconUrl: 'aset/cagarbudaya_marker.jpeg', // Sesuaikan dengan nama & folder file gambarmu (misal: .png / .jpeg)
  iconSize: [32, 32],      // Ukuran dimensi logo marker (lebar, tinggi)
  iconAnchor: [16, 32],    // Titik tumpu bawah marker agar pas menunjuk koordinat
  popupAnchor: [0, -32]    // Posisi pop-up agar muncul tepat di atas logo
});

// === 1. LOAD DATA CAGAR BUDAYA (TITIK.GEOJSON) ===
fetch('titik.geojson')
  .then(function(res) {
    if(!res.ok) throw new Error("File titik.geojson tidak ditemukan!");
    return res.json();
  })
  .then(function(data) {
    L.geoJSON(data, {
      pointToLayer: function (feature, latlng) {
        const props = feature.properties;
        const namaCagarBudaya = props.nama_cagarbudaya || "Cagar Budaya Tanpa Nama";

        // DESAIN POPUP: Persis 100% dengan screenshot contoh target yang kamu kirim
        const popupContent = `
          <div style="font-family: 'Segoe UI', sans-serif; font-size: 13px; color: #333; line-height: 1.4;">
            <strong style="font-size: 15px; display: block; margin-bottom: 4px;">${namaCagarBudaya}</strong>
            <strong>Jenis Situs:</strong> ${props.situs || '-'}<br/>
            <strong>Desa:</strong> ${props.desa || '-'}<br/>
            <strong>Status:</strong> ${props.status_cagarbudaya || '-'}<br/>
            <strong>Latitude:</strong> ${props.x || latlng.lat}<br/>
            <strong>Longitude:</strong> ${props.y || latlng.lng}<br/>
            <strong>Google Maps:</strong> <a href="${props.link_gmaps || '#'}" target="_blank" style="color: #0088cc; text-decoration: underline; font-weight: bold;">Lihat di Google Maps</a>
          </div>
        `;

        // SOLUSI MARKER RUSAK: Menggunakan marker bawaan Leaflet yang aman dan stabil
        var markerUtama = L.marker(latlng);
        markerUtama.bindPopup(popupContent);

        // Membuat text label melayang di bawah marker secara permanen
        markerUtama.bindTooltip(namaCagarBudaya, {
          permanent: true,
          direction: "bottom",
          className: "label-cagarbudaya-aman",
          offset: [0, 10] // Menurunkan posisi teks sedikit ke bawah agar pas di bawah pin penanda
        });

        return markerUtama;
      }
    }).addTo(map);
  })
  .catch(function(err) { console.error(err); });
  
// ===================================================
// 2. LOAD BATAS KECAMATAN (TIAP KECAMATAN BEDA WARNA SOLID)
// ===================================================
function getColorByKecamatan(name) {
  if (!name) return '#999999';
  
  // Mengubah teks menjadi huruf kapital dan menghapus spasi agar pencocokan warna akurat
  const namaBersih = name.toUpperCase().replace(/\s+/g, ''); 
  
  // Daftar warna khusus untuk masing-masing kecamatan di Kabupaten Samosir
  const colors = {
    'PANGURURAN': '#3498db',     // Biru murni
    'SIMANINDO': '#e67e22',      // Oranye
    'PALIPI': '#2ecc71',         // Hijau terang
    'ONANRUNGGU': '#9b59b6',     // Ungu
    'NAINGGOLAN': '#f1c40f',     // Kuning
    'SIANJURMULAMULA': '#1abc9c', // Toska / Cyan
    'HARIAN': '#e74c3c',         // Merah tegas
    'SITIOTIO': '#e84393',       // Merah muda / Pink
    'RONGGURNIHUTA': '#2c3e50',   // Abu-abu gelap / Navy
    
    // Cadangan warna jika ada nama kecamatan tetangga yang terbaca di file GeoJSON kamu
    'DOLOKPARDAMEAN': '#7762d2', 
    'MEREK': '#cf48bd',
    'PEMATANGSIDAMANIK': '#badc58', 
    'PORSEA': '#ff7675',
    'SILAHISABUNGAN': '#10ac84'
  };
  
  return colors[namaBersih] || '#999999'; // Jika nama kecamatan tidak terdaftar, otomatis diberi warna abu-abu
}

fetch('batas_kabupaten.geojson')
  .then(function(res) { 
    if(!res.ok) throw new Error("File batas_kabupaten.geojson tidak ditemukan!");
    return res.json(); 
  })
  .then(function(data) {
    L.geoJSON(data, { 
      style: function(feature) {
        return {
          fillColor: getColorByKecamatan(feature.properties.NAMOBJ), // Memanggil fungsi beda warna di atas
          fillOpacity: 0.8,   // WARNA SOLID: 80% pekat agar persis seperti contoh gambar targetmu
          color: '#2c3e50',   // Garis pembatas antar kecamatan menggunakan warna abu-abu gelap tegas
          weight: 2,          // Ketebalan garis pembatas dipertebal sedikit
          dashArray: ''       // REVISI: Garis lurus tegas tanpa putus-putus
        };
      },
      onEachFeature: function (feature, layer) {
        const namaKecamatan = feature.properties.NAMOBJ || "Kecamatan";
        
        // Memunculkan pop-up nama kecamatan saat wilayahnya diklik
        layer.bindPopup(`<strong>Kecamatan ${namaKecamatan}</strong>`);
        
        // Efek interaktif: warna sedikit menajam saat kursor mouse menyentuh area kecamatan
        layer.on({
          mouseover: function (e) { e.target.setStyle({ fillOpacity: 0.95 }); },
          mouseout: function (e) { e.target.setStyle({ fillOpacity: 0.8 }); }
        });
      }
    }).addTo(map);
  })
  .catch(function(err) { console.error(err); });
// === 3. LOAD DATA JALAN (JALAN.GEOJSON) ===
function styleJalan(feature) {
  const klasifikasi = feature.properties.REMARK;
  switch (klasifikasi) {
    case 'Jalan Kolektor':
      return { color: '#827777', weight: 2 }; 
    case 'Jalan Lokal':
      return { color: '#84807d', weight: 1.2 }; 
    default:
      return { color: '#0b0707', weight: 0.7 }; 
  }
}

fetch('jalan.geojson')
  .then(function(res) { return res.json(); })
  .then(function(data) {
    L.geoJSON(data, { style: styleJalan, interactive: false }).addTo(map);
  })
  .catch(function(err) { console.error(err); });

// === 4. LOAD DATA DANAU (DANAU.GEOJSON) ===
fetch('danau.geojson')
  .then(function(res) { return res.json(); })
  .then(function(data) {
    L.geoJSON(data, { 
      style: { color: '#4ba3e3', weight: 0.5, fillColor: '#5dade2', fillOpacity: 0.4 },
      interactive: false
    }).addTo(map);
  })
  .catch(function(err) { console.error(err); });

// Scale Bar
L.control.scale({ position: "bottomleft", imperial: false }).addTo(map);

// ===================================================
// 5. MENAMPILKAN LEGENDA PETA
// ===================================================
var legend = L.control({ position: "bottomright" }); // Mengatur posisi legenda di pojok kanan bawah

legend.onAdd = function (map) {
  var div = L.DomUtil.create("div", "legend");
  
  // Judul Legenda
  div.innerHTML = '<strong style="font-size: 13px; display:block; margin-bottom: 8px; border-bottom: 1px solid #ccc; padding-bottom: 4px;">Legenda Peta</strong>';
  
  // 1. Bagian Simbol Cagar Budaya
  div.innerHTML += `
    <div style="margin-bottom: 10px; display: flex; align-items: center; gap: 8px;">
      <span style="display: inline-block; width: 12px; height: 12px; background-color: #3388ff; border: 2px solid white; border-radius: 50%; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></span>
      <span>Cagar Budaya / Museum</span>
    </div>
    <strong style="font-size: 11px; display:block; margin-bottom: 5px; color: #555;">Wilayah Kecamatan:</strong>
  `;

  // 2. Daftar Warna Kecamatan (Disamakan persis dengan fungsi getColorByKecamatan)
  var kecamatanList = [
    { nama: "Pangururan", warna: "#3498db" },
    { nama: "Simanindo", warna: "#e67e22" },
    { nama: "Palipi", warna: "#2ecc71" },
    { nama: "Onanrunggu", warna: "#9b59b6" },
    { nama: "Nainggolan", warna: "#f1c40f" },
    { nama: "Sianjur Mula-Mula", warna: "#1abc9c" },
    { nama: "Harian", warna: "#e74c3c" },
    { nama: "Sitiotio", warna: "#e84393" },
    { nama: "Ronggur Nihuta", warna: "#2c3e50" }
  ];

  // Looping untuk memunculkan kotak warna dan nama kecamatan di legenda
  kecamatanList.forEach(function (item) {
    div.innerHTML += `
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
        <span style="background: ${item.warna}; width: 18px; height: 12px; display: inline-block; border: 1px solid #999; border-radius: 2px;"></span>
        <span>${item.nama}</span>
      </div>
    `;
  });

  return div;
};

// Masukkan legenda ke dalam peta
legend.addTo(map);
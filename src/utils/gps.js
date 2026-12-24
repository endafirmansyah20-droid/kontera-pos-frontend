import { isIOS, isStandalonePWA } from './device';

const CUKUP_TEPAT = 15;       // meter; setepat ini tidak perlu menunggu lagi
const TUNGGU_LEBIH_TEPAT = 8000; // dihitung sejak bacaan pertama, jadi waktu menjawab izin tidak ikut
const BATAS_TOTAL = 20000;

// Bacaan GPS pertama sering meleset puluhan meter lalu membaik. Karena itu beberapa
// bacaan diikuti sebentar dan yang paling tepat dipakai.
// BATAS_TOTAL perlu karena di iOS PWA callback kadang tidak pernah dipanggil sama sekali.
export function getGPS() {
  const iosPwa = isIOS() && isStandalonePWA();
  const iosDeniedMsg =
    'Izin lokasi ditolak. Buka Settings iPhone → Privacy & Security → Location Services, aktifkan untuk aplikasi ini.';
  const iosTimeoutMsg =
    'Timeout mengambil lokasi. Buka Settings iPhone → Privacy & Security → Location Services, pastikan aktif untuk aplikasi ini, lalu coba lagi.';

  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Browser tidak mendukung GPS'));

    let terbaik = null, selesai = false, pantau, jeda;
    const tutup = (galat) => {
      if (selesai) return;
      selesai = true;
      clearTimeout(jeda); clearTimeout(batas);
      if (pantau !== undefined) navigator.geolocation.clearWatch(pantau);
      if (terbaik) resolve(terbaik); else reject(new Error(galat));
    };
    const batas = setTimeout(() => tutup(iosPwa ? iosTimeoutMsg : 'Timeout mengambil lokasi. Coba lagi atau cek izin lokasi.'), BATAS_TOTAL);

    pantau = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (selesai) return;
        if (!terbaik) jeda = setTimeout(tutup, TUNGGU_LEBIH_TEPAT);
        if (!terbaik || coords.accuracy < terbaik.akurasi) {
          terbaik = { lat: coords.latitude, lng: coords.longitude, akurasi: coords.accuracy };
        }
        if (terbaik.akurasi <= CUKUP_TEPAT) tutup();
      },
      (err) => {
        if (terbaik) return; // sudah ada bacaan, gangguan sesaat diabaikan
        tutup({
          1: iosPwa ? iosDeniedMsg : 'Izin lokasi ditolak. Aktifkan di pengaturan browser.',
          2: 'Lokasi tidak tersedia. Cek koneksi GPS.',
          3: iosPwa ? iosTimeoutMsg : 'Timeout mengambil lokasi. Coba lagi.',
        }[err.code] || 'Gagal mengambil lokasi');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
    if (selesai) navigator.geolocation.clearWatch(pantau); // jawaban datang sebelum nomor pantau diketahui
  });
}

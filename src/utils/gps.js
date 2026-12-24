import { isIOS, isStandalonePWA } from './device';

// Bungkus getCurrentPosition jadi promise dengan hard timeout 20s.
// Why: di iOS PWA standalone (Home Screen), WebKit punya bug di mana permission
// dialog gagal muncul dan callback tidak pernah dipanggil — opsi `timeout` di
// options ikut diabaikan → promise hang selamanya, UI stuck di "Memproses".
// Guard manual pakai setTimeout memastikan flow selalu resolve/reject.
export function getGPS() {
  const iosPwa = isIOS() && isStandalonePWA();
  const iosDeniedMsg =
    'Izin lokasi ditolak. Buka Settings iPhone → Privacy & Security → Location Services, aktifkan untuk aplikasi ini.';
  const iosTimeoutMsg =
    'Timeout mengambil lokasi. Buka Settings iPhone → Privacy & Security → Location Services, pastikan aktif untuk aplikasi ini, lalu coba lagi.';

  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Browser tidak mendukung GPS'));

    let settled = false;
    const HARD_TIMEOUT_MS = 20000;
    const hardTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(iosPwa ? iosTimeoutMsg : 'Timeout mengambil lokasi. Coba lagi atau cek izin lokasi.'));
    }, HARD_TIMEOUT_MS);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (settled) return;
        settled = true;
        clearTimeout(hardTimer);
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          akurasi: pos.coords.accuracy,
        });
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(hardTimer);
        const map = {
          1: iosPwa ? iosDeniedMsg : 'Izin lokasi ditolak. Aktifkan di pengaturan browser.',
          2: 'Lokasi tidak tersedia. Cek koneksi GPS.',
          3: iosPwa ? iosTimeoutMsg : 'Timeout mengambil lokasi. Coba lagi.',
        };
        reject(new Error(map[err.code] || 'Gagal mengambil lokasi'));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });
}

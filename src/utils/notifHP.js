import { Capacitor, registerPlugin } from '@capacitor/core';
import { notificationAPI } from '../services/api';

// Notifikasi di jendela HP (hanya APK). Dipanggil lewat registerPlugin supaya build web
// tidak bergantung pada paket @capacitor/push-notifications.
export const Push = registerPlugin('PushNotifications');
const NotifikasiSiap = registerPlugin('NotifikasiSiap');

const KUNCI_TOKEN = 'notifHpToken';
const KUNCI_MATI  = 'notifHpMati';

export const adaDiHP        = () => Capacitor.isNativePlatform();
export const notifDimatikan = () => localStorage.getItem(KUNCI_MATI) === '1';

async function ambilTokenHP() {
  const pasang = [];
  let batas;
  try {
    return await new Promise((resolve, reject) => {
      batas = setTimeout(() => reject(new Error('Tidak ada jawaban dari layanan notifikasi')), 20000);
      pasang.push(Push.addListener('registration', ({ value }) => resolve(value)));
      pasang.push(Push.addListener('registrationError', ({ error }) => reject(new Error(error))));
      Promise.all(pasang).then(() => Push.register()).catch(reject);
    });
  } finally {
    clearTimeout(batas);
    pasang.forEach(p => p.then(l => l.remove()).catch(() => {}));
  }
}

// → 'aktif' | 'ditolak' (izin HP tidak diberikan) | 'belum-siap' (APK dibuat tanpa Firebase).
// Melempar error kalau gagal tersambung.
export async function aktifkanNotif() {
  // Tanpa google-services.json, Push.register() membuat aplikasi tertutup sendiri.
  const { siap } = await NotifikasiSiap.cek();
  if (!siap) return 'belum-siap';

  let izin = await Push.checkPermissions();
  if (izin.receive !== 'granted') izin = await Push.requestPermissions();
  if (izin.receive !== 'granted') return 'ditolak';

  await Push.createChannel({
    id: 'stok-habis', name: 'Stok habis', description: 'Pemberitahuan saat stok barang habis',
    importance: 4, visibility: 1, vibration: true,
  });
  await Push.createChannel({
    id: 'pengumuman', name: 'Pengumuman', description: 'Pengumuman dari Owner dan KonterA',
    importance: 4, visibility: 1, vibration: true,
  });
  const token = await ambilTokenHP();
  await notificationAPI.daftarPerangkat(token);
  localStorage.setItem(KUNCI_TOKEN, token);
  localStorage.removeItem(KUNCI_MATI);
  return 'aktif';
}

// HP ini berhenti menerima notifikasi. Dipakai saat logout, saat akun lain masuk, dan tombol di Pengaturan.
export async function lepasNotif(tokenLogin = localStorage.getItem('token')) {
  const token = localStorage.getItem(KUNCI_TOKEN);
  if (!token) return;
  try {
    await notificationAPI.hapusPerangkat(token, tokenLogin);
  } catch {
    // Server tidak terjangkau: batalkan token di HP, nanti server membuangnya sendiri.
    await Push.unregister();
  }
  localStorage.removeItem(KUNCI_TOKEN);
}

export async function matikanNotif() {
  await lepasNotif();
  localStorage.setItem(KUNCI_MATI, '1');
}

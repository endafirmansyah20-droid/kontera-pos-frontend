import { useEffect, useState } from 'react';
import { API_ORIGIN } from '../services/api';

// Harga langganan di halaman publik, diambil dari server (diatur superadmin di Pengaturan).
// Angka di bawah hanya cadangan kalau server belum menjawab. Samakan dengan backend utils/promo.js.
const PROMO_BAWAAN = { nama: 'Promo peluncuran', persen: 50, mulai: '2026-12-29', sampai: '2027-03-31' };
const NORMAL = { normalPertama: 70000, normalTambahan: 20000 };

const cadangan = () => (Date.now() <= Date.parse(`${PROMO_BAWAAN.sampai}T23:59:59+07:00`)
  ? { ...NORMAL, hargaPertama: 35000, hargaTambahan: 10000, promo: PROMO_BAWAAN }
  : { ...NORMAL, hargaPertama: NORMAL.normalPertama, hargaTambahan: NORMAL.normalTambahan, promo: null });

let tersimpan = null;
export function useHarga() {
  const [harga, setHarga] = useState(() => tersimpan || cadangan());
  useEffect(() => {
    let hidup = true;
    fetch(`${API_ORIGIN}/api/harga`).then(r => (r.ok ? r.json() : null)).then(b => {
      if (!b?.data?.hargaPertama) return;
      tersimpan = b.data;
      if (hidup) setHarga(b.data);
    }).catch(() => {});
    return () => { hidup = false; };
  }, []);
  return harga;
}

export const rpHarga = (x) => `Rp${Number(x).toLocaleString('id-ID')}`;
export const tglPromo = (t) => new Date(`${t}T12:00:00+07:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

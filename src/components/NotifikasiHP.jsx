import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellRing } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { CARD_BG } from '../utils/ownerTheme';
import { bukaPengumuman } from './Pengumuman';
import { bukaTransaksiMinus } from '../utils/helpers';
import { Push, adaDiHP, notifDimatikan, aktifkanNotif, matikanNotif } from '../utils/notifHP';

// Berjalan diam-diam di APK: mendaftarkan HP yang sedang masuk akun, dan membuka
// halaman yang sesuai saat notifikasi diketuk.
export default function NotifikasiHP() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const userId = user?._id || user?.id;
  const role = user?.role;

  useEffect(() => {
    if (!adaDiHP() || !userId) return undefined;
    if (!notifDimatikan()) aktifkanNotif().catch(() => {});

    const pasang = Push.addListener('pushNotificationActionPerformed', ({ notification }) => {
      const cabang = notification?.data?.cabang;
      if (role === 'superadmin') {
        if (['backup_gagal', 'database_penuh'].includes(notification?.data?.jenis)) navigate('/database');
        if (notification?.data?.jenis === 'langganan') navigate('/subscriptions');
      } else if (role === 'owner' && notification?.data?.transaksi && cabang) {
        bukaTransaksiMinus(navigate, cabang, notification.data.transaksi);
      } else if (notification?.data?.jenis === 'pengumuman') {
        if (role === 'owner') navigate('/owner/notifikasi');
        else bukaPengumuman();
      } else if (role === 'owner' && notification?.data?.jenis === 'langganan') {
        navigate('/owner/cabang/bayar');
      } else if (role === 'owner' && notification?.data?.jenis === 'stok_habis' && cabang) {
        navigate(`/owner/stok?cabang=${encodeURIComponent(cabang)}`);
      } else if (role === 'owner' && notification?.data?.jenis === 'transfer_kurang') {
        navigate('/owner/transfer');
      } else if (notification?.data?.jenis === 'lupa_absen') {
        navigate('/absensi');
      } else if (notification?.data?.jenis === 'barang_datang') {
        window.dispatchEvent(new Event('barang-datang')); // pitanya tampil di atas halaman mana pun
      } else if (role === 'owner' && notification?.data?.jenis === 'kartu_sim') {
        navigate('/owner/cabang');
      }
    });
    return () => { pasang.then(l => l.remove()).catch(() => {}); };
  }, [userId, role, navigate]);

  return null;
}

const PESAN = {
  ditolak: 'Izin notifikasi belum diberikan. Buka Setelan HP > Aplikasi > KonterA POS > Notifikasi, lalu izinkan.',
  'belum-siap': 'Notifikasi belum tersedia di versi aplikasi ini.',
};

// Kartu di Pengaturan Owner.
export function KartuNotifikasiHP() {
  const diHP = adaDiHP();
  const [nyala, setNyala] = useState(() => diHP && !notifDimatikan() && !!localStorage.getItem('notifHpToken'));
  const [proses, setProses] = useState(false);

  const ubah = async () => {
    setProses(true);
    try {
      if (nyala) {
        await matikanNotif();
        setNyala(false);
        toast.success('Notifikasi di HP ini dimatikan');
      } else {
        const hasil = await aktifkanNotif();
        if (hasil === 'aktif') { setNyala(true); toast.success('Notifikasi di HP ini aktif'); }
        else toast.error(PESAN[hasil]);
      }
    } catch { toast.error('Gagal mengubah notifikasi. Periksa internet lalu coba lagi.'); }
    finally { setProses(false); }
  };

  return (
    <div style={{ background: CARD_BG, border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center flex-shrink-0">
          <BellRing size={18} className="text-amber-700" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 id="judul-notif-hp" className="text-sm font-bold text-slate-800">Notifikasi di HP</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {diHP
              ? 'HP ini diberi tahu saat ada barang habis, transaksi minus, atau pengumuman dari KonterA, walaupun aplikasi tidak dibuka.'
              : 'Hanya tersedia di aplikasi Android KonterA. Nyalakan dari Pengaturan di aplikasi itu.'}
          </p>
        </div>
        {diHP && (
          <button type="button" role="switch" aria-checked={nyala} aria-labelledby="judul-notif-hp"
            onClick={ubah} disabled={proses}
            className={`relative w-12 h-7 rounded-full transition-colors flex-shrink-0 disabled:opacity-50 ${nyala ? 'bg-green-600' : 'bg-slate-400'}`}>
            <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${nyala ? 'translate-x-5' : ''}`} />
          </button>
        )}
      </div>
    </div>
  );
}

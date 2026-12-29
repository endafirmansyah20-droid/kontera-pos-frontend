import React, { useEffect, useState } from 'react';
import { registerPlugin } from '@capacitor/core';
import { LogOut } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { tutupTeratas } from '../hooks/useKembali';
import { Modal } from './UI';

const KeluarAplikasi = registerPlugin('KeluarAplikasi');

const berandaUntuk = (user) => {
  if (!user) return '/login';
  if (user.role === 'owner') return '/owner';
  return user.role === 'karyawan' ? '/transaksi' : '/dashboard';
};

// Hanya di APK: MainActivity mengirim "tombolKembali" saat tombol kembali HP ditekan.
// Urutannya: tutup formulir yang terbuka, lalu pulang ke halaman awal, lalu tanya mau keluar.
// Peringatan keluar juga sebuah Modal, jadi tombol kembali di sana sama dengan "Batal".
export default function KonfirmasiKeluar() {
  const [buka, setBuka] = useState(false);
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const beranda = berandaUntuk(user);

  useEffect(() => {
    const tekan = () => {
      if (tutupTeratas()) return;
      if (pathname === beranda) setBuka(true);
      else navigate(beranda);
    };
    window.addEventListener('tombolKembali', tekan);
    return () => window.removeEventListener('tombolKembali', tekan);
  }, [pathname, beranda, navigate]);

  const keluar = () => {
    setBuka(false);
    KeluarAplikasi.keluar().catch(() => {});
  };

  return (
    <Modal open={buka} onClose={() => setBuka(false)} title="Keluar dari aplikasi?" size="sm">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-red-100 to-rose-100 flex items-center justify-center flex-shrink-0">
          <LogOut size={20} className="text-red-600" />
        </div>
        <p className="text-sm text-slate-600">
          Keranjang dan isian yang belum disimpan akan hilang.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn btn-outline justify-center" onClick={() => setBuka(false)}>Batal</button>
        <button type="button" className="btn btn-danger justify-center" onClick={keluar}>Oke</button>
      </div>
    </Modal>
  );
}

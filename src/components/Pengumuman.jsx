import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Bell, Download, X } from 'lucide-react';
import { pengumumanAPI } from '../services/api';
import { PeringatanKartuSim, perluDiingatkan } from './KartuSim';
import { Modal } from './UI';
import { formatDateTime } from '../utils/helpers';
import { CARD_BG } from '../utils/ownerTheme';

const InfoAplikasi = registerPlugin('InfoAplikasi');
const URL_APK = 'https://kontera.id/downloads/konterapos.apk';
const JEDA_MS = 2 * 60 * 1000;
const KUNCI_BUKA  = 'bukaPengumuman';
const KUNCI_TUTUP = 'pitaPerbaruiDitutup';

// Dipanggil saat notifikasi HP diketuk. Disimpan juga di sessionStorage karena
// halaman bisa belum siap ketika aplikasi baru saja dibuka.
export function bukaPengumuman() {
  sessionStorage.setItem(KUNCI_BUKA, '1');
  window.dispatchEvent(new Event('buka-pengumuman'));
}

// "1.10" lebih baru dari "1.9", jadi dibandingkan per angka.
export function versiLebihLama(terpasang, terbaru) {
  const a = terpasang.split('.').map(Number);
  const b = terbaru.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0);
  }
  return false;
}

export function usePengumuman(aktif) {
  const [daftar, setDaftar] = useState([]);
  const muat = useCallback(async () => {
    try { setDaftar((await pengumumanAPI.untukSaya()).data.data || []); } catch { /* dicoba lagi nanti */ }
  }, []);

  useEffect(() => {
    if (!aktif) return undefined;
    const saatTampil = () => { if (!document.hidden) muat(); };
    muat();
    const jeda = setInterval(saatTampil, JEDA_MS);
    document.addEventListener('visibilitychange', saatTampil);
    window.addEventListener('buka-pengumuman', muat);
    return () => {
      clearInterval(jeda);
      document.removeEventListener('visibilitychange', saatTampil);
      window.removeEventListener('buka-pengumuman', muat);
    };
  }, [aktif, muat]);

  const baca = useCallback((id) => {
    setDaftar(d => d.map(p => (p._id === id ? { ...p, dibaca: true } : p)));
    return pengumumanAPI.baca(id).catch(() => {});
  }, []);

  return { daftar, baca };
}

export function TombolLonceng({ jumlah, onClick, terang = false }) {
  return (
    <button type="button" onClick={onClick} aria-label={jumlah ? `Pemberitahuan, ${jumlah} perlu dilihat` : 'Pemberitahuan'}
      className={`relative w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center ${terang ? 'text-white hover:bg-white/15' : 'text-slate-700'}`}>
      <Bell size={22} strokeWidth={1.8} />
      {jumlah > 0 && (
        <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center">
          {jumlah > 9 ? '9+' : jumlah}
        </span>
      )}
    </button>
  );
}

// Daftar untuk admin & karyawan. Berupa jendela di atas halaman, bukan halaman sendiri,
// supaya keranjang transaksi yang sedang diisi tidak hilang.
export function JendelaPengumuman({ open, onClose, daftar, baca, kartuSim }) {
  const [buka, setBuka] = useState('');
  const pilih = (p) => {
    setBuka(b => (b === p._id ? '' : p._id));
    if (!p.dibaca) baca(p._id);
  };
  return (
    <Modal open={open} onClose={onClose} title="Pemberitahuan">
      <PeringatanKartuSim kartu={kartuSim} className="mb-3" />
      {daftar.length === 0 ? !perluDiingatkan(kartuSim).length && (
        <p className="text-sm text-slate-600 text-center py-10">Belum ada pengumuman</p>
      ) : (
        <div className="space-y-2.5">
          {daftar.map(p => (
            <button key={p._id} type="button" onClick={() => pilih(p)} aria-expanded={buka === p._id}
              className="block w-full text-left rounded-xl border border-slate-200 p-3.5"
              style={{ background: CARD_BG, ...(!p.dibaca && { borderLeft: '4px solid #8b1a6b' }) }}>
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-bold text-slate-800 break-words min-w-0">{p.judul}</span>
                {!p.dibaca && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Baru</span>}
              </span>
              <span className="block text-xs text-slate-600 mt-0.5">
                Dari {p.dari === 'owner' ? 'Owner' : 'KonterA'} · {formatDateTime(p.createdAt)}
              </span>
              {buka === p._id && <span className="block text-sm text-slate-800 mt-2 whitespace-pre-wrap break-words">{p.isi}</span>}
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

// Pita ajakan memperbarui aplikasi.
// Di APK: tampil selama versi terpasang masih lama, tombolnya mengunduh APK terbaru.
// Di browser: tampil sampai ditekan, tombolnya memuat ulang halaman.
export function PitaPerbarui({ daftar, baca }) {
  const diHP = Capacitor.isNativePlatform();
  const [versi, setVersi] = useState('');
  const [ditutup, setDitutup] = useState(() => localStorage.getItem(KUNCI_TUTUP));
  useEffect(() => {
    if (diHP) InfoAplikasi.versi().then(r => setVersi(r.versi)).catch(() => {});
  }, [diHP]);

  const p = daftar.find(x => x.versiApk);
  if (!p) return null;
  const perlu = diHP ? versi && versiLebihLama(versi, p.versiApk) : !p.dibaca;
  const tandaTutup = `${p._id}|${new Date().toDateString()}`; // muncul lagi besok
  if (!perlu || ditutup === tandaTutup) return null;

  const perbarui = async () => {
    await baca(p._id);
    if (diHP) window.location.href = `${URL_APK}?v=${encodeURIComponent(p.versiApk)}`; // dibuka browser HP
    else window.location.reload();
  };
  const tutup = () => { localStorage.setItem(KUNCI_TUTUP, tandaTutup); setDitutup(tandaTutup); };

  return (
    <div className="flex items-center gap-2 pl-4 pr-2 py-2.5 text-white" style={{ background: '#8b1a6b' }} role="status">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold break-words">{p.judul}</p>
        <p className="text-sm break-words">{p.isi}</p>
      </div>
      <button type="button" onClick={perbarui} className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2.5 text-sm font-bold flex-shrink-0" style={{ color: '#8b1a6b' }}>
        <Download size={16} aria-hidden="true" /> Perbarui
      </button>
      <button type="button" onClick={tutup} aria-label="Tutup sampai besok" className="w-10 h-10 flex items-center justify-center flex-shrink-0 rounded-lg hover:bg-white/15">
        <X size={18} />
      </button>
    </div>
  );
}

// Lonceng admin & karyawan: dibuka dari ketukan atau dari notifikasi HP.
export function useJendelaPengumuman(aktif) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!aktif) return undefined;
    const cek = () => {
      if (!sessionStorage.getItem(KUNCI_BUKA)) return;
      sessionStorage.removeItem(KUNCI_BUKA);
      setOpen(true);
    };
    cek();
    window.addEventListener('buka-pengumuman', cek);
    return () => window.removeEventListener('buka-pengumuman', cek);
  }, [aktif]);
  return [open, setOpen];
}

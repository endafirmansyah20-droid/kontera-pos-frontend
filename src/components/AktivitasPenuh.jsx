import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeftRight, Banknote, Coins, Cpu, CreditCard, Gamepad2, Package, ShoppingCart, Smartphone, Wallet, Wifi, Wrench, X, Zap } from 'lucide-react';
import api from '../services/api';
import useKembali from '../hooks/useKembali';
import { formatRupiah } from '../utils/helpers';
import { HERO_STYLE } from '../utils/ownerTheme';

// ── Recent Activity (Aktivitas Terbaru) ──────────────────────────
function formatRelativeTime(dateStr) {
  if (!dateStr) return '—';
  const then = new Date(dateStr);
  if (isNaN(then.getTime())) return '—';
  const diffMs = Date.now() - then.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.floor(diffMs / 3600000);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffMs / 86400000);
  if (diffDay === 1) return 'Kemarin';
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return `${then.getDate()}/${then.getMonth() + 1}`;
}

const UNGU = { bg: '#ede9fe', color: '#7c3aed' }, BIRU = { bg: '#dbeafe', color: '#1d4ed8' }, HIJAU = { bg: '#d1fae5', color: '#047857' };
const KUNING = { bg: '#fef3c7', color: '#b45309' }, LANGIT = { bg: '#cffafe', color: '#0e7490' }, MERAH = { bg: '#ffe4e6', color: '#be123c' };

// Ikon menurut kategori barang pertama. Nama kategori bisa dibuat sendiri oleh toko, jadi dicocokkan dari katanya.
const IKON = [
  [/^servis/i, Wrench, KUNING],
  [/^tarik_tunai|tarik tunai/i, Banknote, HIJAU],
  [/^(jasa_)?transfer/i, ArrowLeftRight, BIRU],
  [/pulsa/i, Smartphone, UNGU],
  [/kuota|(paket|voucher)[ _]data|internet/i, Wifi, LANGIT],
  [/wallet/i, Wallet, HIJAU],
  [/listrik|token|pln/i, Zap, KUNING],
  [/game/i, Gamepad2, MERAH],
  [/tagihan/i, CreditCard, LANGIT],
  [/perdana|kartu sim|sim card/i, Cpu, UNGU],
  [/jasa/i, Coins, KUNING],
];
const getActivityMeta = ({ type, kategori = '', jenisItem }) => {
  if (type === 'pembelian') return { icon: Package, ...KUNING };
  const cocok = IKON.find(([kata]) => kata.test(kategori));
  if (cocok) return { icon: cocok[1], ...cocok[2] };
  if (type === 'tarik_tunai') return { icon: Banknote, ...HIJAU };
  if (jenisItem === 'jasa') return { icon: Coins, ...KUNING };
  return { icon: ShoppingCart, ...UNGU };
};

// Dua baris: isi transaksi dan total, lalu kasir, cabang, nomor invoice, dan waktu. besar: untuk layar penuh.
export function ActivityRow({ item, besar }) {
  const meta = getActivityMeta(item);
  const Icon = meta.icon;
  // Empat angka terakhir invoice; mulai lagi dari 0001 tiap hari di tiap cabang.
  const nomor = item.judul && item.invoiceNumber?.split('-').pop();
  const kecil = besar ? 'text-xs lg:text-base' : 'text-xs';
  return (
    <div className={`flex items-center gap-2.5 lg:gap-3 px-3 ${besar ? 'lg:px-5 py-3 lg:py-4' : 'lg:px-5 py-2.5'}`} style={{ background: '#fdf2f8' }}>
      <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-full flex items-center justify-center shrink-0"
        style={{ background: meta.bg, color: meta.color }}>
        <Icon size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2" style={{ color: '#1e293b' }}>
          <p className={`font-semibold min-w-0 ${besar ? 'break-words text-sm lg:text-xl' : 'line-clamp-2 break-words text-sm'}`}>
            {item.judul || item.invoiceNumber || item.cabang?.nama || '—'}
          </p>
          <p className={`font-bold shrink-0 ${besar ? 'text-base lg:text-2xl' : 'text-sm'} ${item.isVoid ? 'line-through text-slate-500' : ''}`}>
            {formatRupiah(item.total || 0)}
          </p>
        </div>
        <div className={`mt-0.5 flex items-center justify-between gap-2 ${kecil}`} style={{ color: '#475569' }}>
          <p className="flex items-baseline gap-1.5 min-w-0">
            <span className="truncate">{item.cashierName || '—'}, {item.cabang?.nama || '—'}</span>
            {nomor && <span className={`shrink-0 ${besar ? 'text-[11px] lg:text-sm' : 'text-[11px]'}`} title={item.invoiceNumber}>#{nomor}</span>}
          </p>
          <p className="shrink-0 flex items-center gap-1.5">
            {item.isVoid && <span className="badge badge-red text-[10px] px-1.5 py-0">VOID</span>}
            {formatRelativeTime(item.transactionDate)}
          </p>
        </div>
      </div>
    </div>
  );
}

// Harus dipanggil langsung dari ketukan tombol. Di HP yang tidak mendukung,
// tampilan tetap memenuhi aplikasi.
export const mintaLayarPenuh = () => { document.documentElement.requestFullscreen?.().catch(() => {}); };

const JEDA_LIVE = 15 * 1000;

export default function AktivitasPenuh({ awal, onTutup }) {
  const [daftar, setDaftar] = useState(awal || []);
  const [putus, setPutus] = useState(false);
  const [diperbarui, setDiperbarui] = useState(null);

  const tutup = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    onTutup();
  }, [onTutup]);
  useKembali(true, tutup);
  const kini = useRef(tutup);
  kini.current = tutup;

  useEffect(() => {
    let hidup = true, sibuk = false;
    const muat = async () => {
      if (document.hidden || sibuk) return;
      sibuk = true;
      try {
        const list = (await api.get('/owner/recent-activity?limit=30')).data?.data || [];
        if (!hidup) return;
        setDaftar(list); setPutus(false); setDiperbarui(new Date());
      } catch { if (hidup) setPutus(true); } finally { sibuk = false; }
    };
    muat();
    const id = setInterval(muat, JEDA_LIVE);
    document.addEventListener('visibilitychange', muat);
    return () => { hidup = false; clearInterval(id); document.removeEventListener('visibilitychange', muat); };
  }, []);

  // Keluar dari layar penuh lewat Esc ikut menutup tampilan ini.
  useEffect(() => {
    const berubah = () => { if (!document.fullscreenElement) kini.current(); };
    const tombol = (e) => { if (e.key === 'Escape') kini.current(); };
    document.addEventListener('fullscreenchange', berubah);
    document.addEventListener('keydown', tombol);
    return () => { document.removeEventListener('fullscreenchange', berubah); document.removeEventListener('keydown', tombol); };
  }, []);

  // Penggeser halaman di belakang ikut hilang selama layar penuh terbuka.
  useEffect(() => {
    const gaya = document.documentElement.style, lama = gaya.overflow;
    gaya.overflow = 'hidden';
    return () => { gaya.overflow = lama; };
  }, []);

  // Layar tidak mati sendiri selama dipantau, bila perangkat mendukung.
  useEffect(() => {
    let kunci = null, hidup = true;
    const nyala = async () => {
      if (document.hidden) return;
      try { const k = await navigator.wakeLock?.request('screen'); if (hidup) kunci = k; else k?.release(); } catch { /* tidak didukung */ }
    };
    nyala();
    document.addEventListener('visibilitychange', nyala);
    return () => { hidup = false; document.removeEventListener('visibilitychange', nyala); kunci?.release().catch(() => {}); };
  }, []);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Aktivitas terbaru layar penuh" className="fixed inset-0 flex flex-col bg-white" style={{ zIndex: 9000 }}>
      <header className="flex items-center gap-3 px-4 pb-1 text-white" style={{ ...HERO_STYLE, boxShadow: 'none', paddingTop: 'calc(0.25rem + env(safe-area-inset-top))' }}>
        <h2 className="text-sm lg:text-base font-extrabold whitespace-nowrap">Aktivitas Terbaru</h2>
        <p className="flex-1 min-w-0 flex items-center gap-1.5 text-sm lg:text-base font-semibold whitespace-nowrap" role="status">
          <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${putus ? 'bg-amber-300' : 'bg-emerald-400 animate-pulse'}`} />
          {putus ? 'Koneksi terputus' : `Live${diperbarui ? ` ${diperbarui.toLocaleTimeString('id-ID')}` : ''}`}
        </p>
        <button type="button" onClick={tutup} aria-label="Tutup layar penuh" className="w-10 h-10 -mr-2 rounded-lg flex items-center justify-center hover:bg-white/20"><X size={20} /></button>
      </header>
      <div className="filter-scroll flex-1 overflow-y-auto overscroll-contain" tabIndex={0} aria-label="Daftar aktivitas" style={{ scrollbarWidth: 'none', outline: 'none', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {daftar.length === 0 ? <p className="p-10 text-center text-slate-600">Belum ada aktivitas. Transaksi baru akan muncul di sini.</p> : (
          <div className="max-w-5xl mx-auto divide-y divide-pink-200">
            {daftar.map(t => <ActivityRow key={t._id} item={t} besar />)}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Activity, Banknote, Package, ShoppingCart, X } from 'lucide-react';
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

const ACTIVITY_TYPE_META = {
  penjualan:   { icon: ShoppingCart, bg: '#ede9fe', color: '#7c3aed' },
  pembelian:   { icon: Package,      bg: '#fef3c7', color: '#b45309' },
  tarik_tunai: { icon: Banknote,     bg: '#d1fae5', color: '#047857' },
};
const getActivityMeta = (type) =>
  ACTIVITY_TYPE_META[type] || { icon: Activity, bg: '#f1f5f9', color: '#475569' };

// besar: untuk layar penuh. warna: warna cabangnya, dipakai tipis sebagai latar.
export function ActivityRow({ item, besar, warna }) {
  const meta = getActivityMeta(item.type);
  const Icon = meta.icon;
  return (
    <div className={`flex items-center gap-3 px-5 ${besar ? 'py-4 lg:py-5' : 'py-3.5'}`} style={{ background: warna && `${warna}1f` }}>
      <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
        style={{ background: meta.bg, color: meta.color }}>
        <Icon size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`font-semibold ${besar ? 'break-words text-sm lg:text-xl' : 'truncate text-sm'}`} style={{ color: '#1e293b' }}>
          {item.invoiceNumber || item.cabang?.nama || '—'}
        </p>
        <p className={`mt-0.5 ${besar ? 'break-words text-xs lg:text-base' : 'truncate text-xs'}`} style={{ color: '#475569' }}>
          {item.cashierName || '—'} · {item.cabang?.nama || '—'}
        </p>
      </div>
      <div className="text-right shrink-0 ml-2">
        <div className="flex items-center gap-1.5 justify-end">
          <p className={`font-bold ${besar ? 'text-base lg:text-2xl' : 'text-sm'}`} style={{
            color: item.isVoid ? '#64748b' : '#1e293b',
            textDecoration: item.isVoid ? 'line-through' : 'none',
          }}>
            {formatRupiah(item.total || 0)}
          </p>
          {item.isVoid && (
            <span className="badge badge-red text-[10px] px-1.5 py-0.5">VOID</span>
          )}
        </div>
        <p className={`mt-0.5 ${besar ? 'text-xs lg:text-base' : 'text-xs'}`} style={{ color: '#475569' }}>
          {formatRelativeTime(item.transactionDate)}
        </p>
      </div>
    </div>
  );
}

// Harus dipanggil langsung dari ketukan tombol. Di HP yang tidak mendukung,
// tampilan tetap memenuhi aplikasi.
export const mintaLayarPenuh = () => { document.documentElement.requestFullscreen?.().catch(() => {}); };

const JEDA_LIVE = 15 * 1000;

export default function AktivitasPenuh({ awal, warnaUntuk, onTutup }) {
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
      <div className="flex-1 overflow-y-auto overscroll-contain" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {daftar.length === 0 ? <p className="p-10 text-center text-slate-600">Belum ada aktivitas. Transaksi baru akan muncul di sini.</p> : (
          <div className="max-w-5xl mx-auto divide-y divide-white">
            {daftar.map(t => <ActivityRow key={t._id} item={t} warna={warnaUntuk(t.cabang?._id)} besar />)}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

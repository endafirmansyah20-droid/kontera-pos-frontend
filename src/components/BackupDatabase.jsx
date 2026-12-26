import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Check, Download, Loader2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import toast from 'react-hot-toast';
import { backupAPI } from '../services/api';

const HARI_MS = 86400000;
const BATAS_SALINAN_HARI = 7;
const namaHari = (tanggal) => new Date(`${tanggal}T12:00:00+07:00`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });
const jam = (iso) => new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const ukuran = (n) => n < 1048576 ? `${Math.ceil(n / 1024)} KB` : `${(n / 1048576).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;

// 'aman' | 'gagal' | 'telat' (server tidak membuat backup lebih dari sehari) | 'belum' (belum pernah)
function keadaan(s) {
  const akhir = s.hari[0];
  if (!akhir) return 'belum';
  if (akhir.status === 'gagal') return 'gagal';
  return Date.now() - new Date(akhir.pada).getTime() > 1.5 * HARI_MS ? 'telat' : 'aman';
}

export const backupBermasalah = (s) => !!s?.aktif && ['gagal', 'telat'].includes(keadaan(s));

function useBackup() {
  const [data, setData] = useState(null);
  const [galat, setGalat] = useState(false);
  const muat = useCallback(async () => {
    try { const r = await backupAPI.status(); setData(r.data.data); setGalat(false); }
    catch { setGalat(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);
  const jalan = data?.sedangJalan;
  const masalahKini = backupBermasalah(data);
  useEffect(() => { window.dispatchEvent(new Event('backup-berubah')); }, [masalahKini]); // tanda di sidebar ikut berubah
  useEffect(() => {
    if (!jalan) return undefined;
    const t = setInterval(muat, 3000);
    return () => clearInterval(t);
  }, [jalan, muat]);
  return { data, galat, muat };
}

// Pita di Dashboard superadmin, hanya muncul kalau ada masalah.
export function PitaBackup() {
  const { data } = useBackup();
  if (!backupBermasalah(data)) return null;
  return (
    <Link to="/database" className="flex items-center gap-3 rounded-2xl p-4 mb-4 text-white" style={{ background: '#b91c1c' }}>
      <AlertTriangle size={20} className="flex-shrink-0" />
      <span className="flex-1 text-sm font-bold">{keadaan(data) === 'gagal' ? 'Backup database terakhir gagal' : 'Backup database sudah lebih dari sehari tidak berjalan'}</span>
      <span className="text-sm font-bold underline">Lihat</span>
    </Link>
  );
}

export default function BackupDatabase() {
  const { data, galat, muat } = useBackup();
  const [unduh, setUnduh] = useState(null); // { tanggal, persen }
  const [memulai, setMemulai] = useState(false);
  const diHP = Capacitor.isNativePlatform();

  const ambil = async (h) => {
    setUnduh({ tanggal: h.tanggal, persen: 0 });
    try {
      const r = await backupAPI.unduh(h.tanggal, e => setUnduh({ tanggal: h.tanggal, persen: Math.min(100, Math.round((e.loaded / h.ukuran) * 100)) }));
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url; a.download = `kontera-${h.tanggal}.archive.gz`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast.success('Backup diunduh. Simpan di tempat aman.');
      muat();
    } catch { toast.error('Backup gagal diunduh. Periksa internet lalu coba lagi.'); }
    setUnduh(null);
  };

  const cobaLagi = async () => {
    setMemulai(true);
    try { await backupAPI.cobaLagi(); }
    catch (err) { toast.error(err.response?.data?.message || 'Backup tidak bisa dimulai'); }
    await muat();
    setMemulai(false);
  };

  if (!data) return (
    <div className="card mb-6 text-sm text-slate-600 dark:text-slate-300">
      {galat ? <>Status backup tidak bisa dibaca. <button type="button" className="font-bold text-blue-700 dark:text-blue-400 underline" onClick={muat}>Coba lagi</button></> : 'Memuat status backup...'}
    </div>
  );
  if (!data.aktif) return (
    <div className="card mb-6">
      <h3 className="font-bold text-slate-800 dark:text-slate-100">Backup otomatis belum aktif</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">Server ini belum disiapkan untuk membuat backup tiap malam.</p>
    </div>
  );

  const k = keadaan(data);
  const akhir = data.hari[0];
  const bisa = data.hari.filter(h => h.bisaUnduh);
  const umurSalinan = data.unduhTerakhir ? Math.floor((Date.now() - new Date(data.unduhTerakhir)) / HARI_MS) : null;
  const perluSalinan = bisa.length > 0 && (umurSalinan === null || umurSalinan >= BATAS_SALINAN_HARI);
  const jalan = data.sedangJalan || memulai;
  const masalah = k === 'gagal' || k === 'telat';
  const judul = jalan ? 'Backup sedang dibuat' : {
    aman: 'Data semua toko sudah dicadangkan', gagal: 'Backup terakhir gagal', telat: 'Backup tidak berjalan', belum: 'Menunggu backup pertama',
  }[k];
  const terakhirBaik = bisa[0] ? `Backup terakhir yang bisa dipakai: ${namaHari(bisa[0].tanggal)}, ${jam(bisa[0].pada)}.` : 'Belum ada backup yang bisa dipakai.';
  const rincian = jalan ? 'Biasanya selesai dalam beberapa menit. Aplikasi toko tetap bisa dipakai.' : {
    aman: `Terakhir ${namaHari(akhir?.tanggal || '2026-01-01')}, ${jam(akhir?.pada || 0)}. Dibuat otomatis tiap malam jam 00.30.`,
    gagal: `${akhir?.pesan}. ${data.cobaLagiPada ? `Dicoba lagi otomatis sekitar jam ${jam(data.cobaLagiPada)}. ` : ''}${terakhirBaik}`,
    telat: `Server tidak membuat backup lebih dari sehari. ${terakhirBaik}`,
    belum: 'Backup dibuat otomatis tiap malam jam 00.30.',
  }[k];

  const tombolUnduh = (h, teks, kelas) => (
    <button type="button" className={`btn justify-center ${kelas}`} disabled={!!unduh} onClick={() => ambil(h)} aria-label={`${teks} ${namaHari(h.tanggal)}`}>
      {unduh?.tanggal === h.tanggal ? <><Loader2 size={15} className="animate-spin" /> {unduh.persen}%</> : <><Download size={15} /> {teks}</>}
    </button>
  );

  return (
    <section aria-label="Backup Database" className="mb-6 space-y-3">
      <div role="status" className="rounded-2xl p-5 text-white flex flex-col sm:flex-row sm:items-center gap-4"
        style={{ background: jalan || k === 'belum' ? '#1d4ed8' : masalah ? 'linear-gradient(120deg,#991b1b,#c62828)' : 'linear-gradient(120deg,#065f46,#047857)' }}>
        <div className="flex-1 min-w-0">
          <h3 className="text-xl sm:text-2xl font-extrabold leading-tight">{judul}</h3>
          <p className="text-sm mt-1.5 leading-relaxed">{rincian}</p>
        </div>
        {k === 'gagal' && !jalan && (
          <button type="button" className="btn justify-center bg-white text-slate-800 hover:bg-slate-100" onClick={cobaLagi}>Coba lagi sekarang</button>
        )}
        {jalan && <Loader2 size={26} className="animate-spin flex-shrink-0" />}
      </div>

      {perluSalinan && (
        <div className="rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3" style={{ background: '#fffbeb', border: '1px solid #fde68a' }}>
          <div className="flex-1">
            <p className="text-sm font-bold" style={{ color: '#92400e' }}>{umurSalinan === null ? 'Belum ada salinan di luar server' : `Salinan di luar server sudah ${umurSalinan} hari`}</p>
            <p className="text-sm mt-0.5" style={{ color: '#475569' }}>Unduh ke komputer seminggu sekali, supaya data tetap ada kalau server rusak. File berisi data semua toko, simpan di tempat aman.</p>
          </div>
          {!diHP && tombolUnduh(bisa[0], 'Unduh yang terbaru', 'btn-primary')}
        </div>
      )}

      {data.hari.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-1">7 malam terakhir</h3>
          {diHP && <p className="text-sm text-slate-600 dark:text-slate-300 mb-1">Untuk mengunduh, buka kontera.id di komputer.</p>}
          <ul className="divide-y divide-slate-100 dark:divide-slate-700">
            {data.hari.map(h => {
              const baik = h.status === 'berhasil';
              return (
                <li key={h.tanggal} className="flex items-center gap-3 py-3">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${baik ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
                    {baik ? <Check size={16} /> : <AlertTriangle size={15} />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{namaHari(h.tanggal)}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {baik ? `${jam(h.pada)} · ${ukuran(h.ukuran)} · ${h.toko} toko, ${h.transaksi.toLocaleString('id-ID')} transaksi` : `Gagal: ${h.pesan}`}
                    </p>
                  </div>
                  {h.bisaUnduh && !diHP && tombolUnduh(h, 'Unduh', 'btn-outline')}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

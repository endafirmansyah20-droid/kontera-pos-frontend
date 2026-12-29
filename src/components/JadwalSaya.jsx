import React, { useCallback, useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { jadwalAPI } from '../services/api';
import { WARNA_LIBUR, jamShift, mulaiShift, namaHari, tanggalPendek, warnaShift } from '../utils/jadwal';

const JEDA_MS = 3 * 60 * 1000;

function useJadwalSaya() {
  const [data, setData] = useState(null);
  const muat = useCallback(async () => {
    try { setData((await jadwalAPI.saya()).data.data); } catch { /* dicoba lagi nanti */ }
  }, []);
  useEffect(() => {
    const saatTampil = () => { if (!document.hidden) muat(); };
    muat();
    const jeda = setInterval(saatTampil, JEDA_MS);
    document.addEventListener('visibilitychange', saatTampil);
    window.addEventListener('absen-berubah', muat);
    window.addEventListener('jadwal-berubah', muat);
    return () => {
      clearInterval(jeda);
      document.removeEventListener('visibilitychange', saatTampil);
      window.removeEventListener('absen-berubah', muat);
      window.removeEventListener('jadwal-berubah', muat);
    };
  }, [muat]);
  return data;
}

// Pita di atas layar karyawan: 15 menit setelah shift mulai belum absen. Hilang setelah absen atau shift selesai.
export function PitaLupaAbsen() {
  const ingat = useJadwalSaya()?.ingat;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (!ingat) return null;
  return (
    <div className="flex items-center gap-3 px-4 py-2.5" style={{ background: '#fef3c7', color: '#78350f' }} role="status">
      <Bell size={20} className="flex-shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold">Anda belum absen</p>
        <p className="text-sm break-words">Shift {ingat.nama} mulai {mulaiShift(ingat)}.{pathname === '/absensi' && ' Absen lewat tombol Check-In.'}</p>
      </div>
      {pathname !== '/absensi' && <button type="button" onClick={() => navigate('/absensi')} className="rounded-lg px-3.5 py-2.5 text-sm font-bold text-white flex-shrink-0" style={{ background: '#78350f' }}>Absen sekarang</button>}
    </div>
  );
}

// Tidak tampil selama jadwalnya belum pernah diatur.
export function JadwalSaya() {
  const data = useJadwalSaya();
  if (!data?.ada) return null;
  return (
    <section className="card p-4">
      <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-1">Jadwal saya</h3>
      <ul>
        {data.hari.map((h, i) => (
          <li key={h.tanggal} className={`flex items-center justify-between gap-3 py-2 text-sm ${i ? 'border-t border-slate-100 dark:border-slate-700' : 'font-bold'}`}>
            <span className="text-slate-700 dark:text-slate-200">{i === 0 && 'Hari ini, '}{namaHari(h.tanggal)} {tanggalPendek(h.tanggal)}</span>
            {h.libur ? <span className="rounded-lg px-2.5 py-1 font-semibold" style={WARNA_LIBUR}>Libur</span>
              : h.shift ? <span className="rounded-lg px-2.5 py-1 font-semibold text-right" style={warnaShift(h.shift.urutan)}>{h.shift.nama} {jamShift(h.shift)}</span>
                : <span className="text-slate-500 dark:text-slate-400 font-normal">Belum diatur</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

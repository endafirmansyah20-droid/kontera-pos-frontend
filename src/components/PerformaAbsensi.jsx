import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { ownerAPI } from '../services/api';
import { HARI, namaHari, tanggalPendek } from '../utils/jadwal';

const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const bulanWIB = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7);
const geser = (b, n) => new Date(Date.UTC(Number(b.slice(0, 4)), Number(b.slice(5)) - 1 + n, 1)).toISOString().slice(0, 7);
const jamWIB = (iso) => new Date(+new Date(iso) + 7 * 3600000).toISOString().slice(11, 16).replace(':', '.');

// [latar, tulisan, keterangan, teks di kotak]
const JENIS = {
  tepat:     ['#d1fae5', '#065f46', 'Tepat waktu'],
  telat:     ['#fef3c7', '#78350f', 'Telat sampai 1 jam'],
  telatLama: ['#fed7aa', '#7c2d12', 'Telat lebih dari 1 jam'],
  alpa:      ['#ffe4e6', '#9f1239', 'Tidak masuk', 'Alpa'],
  izin:      ['#dbeafe', '#1e3a8a', 'Izin', 'Izin'],
  sakit:     ['#ede9fe', '#4c1d95', 'Sakit', 'Sakit'],
  cuti:      ['#cffafe', '#164e63', 'Cuti', 'Cuti'],
  libur:     ['#eef2f7', '#475569', 'Libur', 'Libur'],
  luar:      ['#ffffff', '#334155', 'Masuk tanpa jadwal'],
};
// Warna lingkaran dan label per penilaian: [awal, akhir, latar label, tulisan label]
const NILAI = {
  'Sangat baik': ['#34d399', '#22d3ee', '#d1fae5', '#065f46'],
  'Baik':        ['#6ee7b7', '#38bdf8', '#d1fae5', '#065f46'],
  'Cukup baik':  ['#fde68a', '#fbbf24', '#fef3c7', '#78350f'],
  'Kurang baik': ['#fed7aa', '#fb923c', '#ffedd5', '#7c2d12'],
  'Buruk':       ['#fecdd3', '#fb7185', '#ffe4e6', '#9f1239'],
};
const KELILING = 2 * Math.PI * 46;

function Lingkaran({ nilai, label }) {
  const [a, b] = NILAI[label] || [];
  return (
    <svg viewBox="0 0 112 112" className="w-32 h-32 sm:w-36 sm:h-36 flex-shrink-0" role="img" aria-label={nilai === null ? 'Belum ada nilai' : `Nilai ${nilai} dari 100`}>
      <defs><linearGradient id="nilaiAbsensi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <circle cx="56" cy="56" r="46" fill="none" stroke="#e9eef5" strokeWidth="12" />
      {nilai > 0 && <circle cx="56" cy="56" r="46" fill="none" stroke="url(#nilaiAbsensi)" strokeWidth="12" strokeLinecap="round" transform="rotate(-90 56 56)"
        strokeDasharray={`${(KELILING * nilai) / 100} ${KELILING}`} style={{ transition: 'stroke-dasharray 0.6s ease' }} />}
      <text x="56" y="63" textAnchor="middle" fontSize="30" fontWeight="700" fill="#1e293b">{nilai ?? '–'}</text>
      <text x="56" y="79" textAnchor="middle" fontSize="11" fill="#475569">{nilai === null ? 'belum ada' : 'dari 100'}</text>
    </svg>
  );
}

const teksKotak = (h) => (h.jam ? jamWIB(h.jam) : JENIS[h.jenis]?.[3] || '');
const keterangan = (h) => {
  const telat = h.telat > 15 ? `, telat ${h.telat} menit` : '';
  return `${namaHari(h.tanggal)} ${tanggalPendek(h.tanggal)}: ${JENIS[h.jenis]?.[2] || (h.jenis === 'nanti' ? 'Belum waktunya' : 'Tidak ada jadwal')}${h.menunggu ? ' (menunggu persetujuan)' : ''}${h.jam ? `, absen ${jamWIB(h.jam)}` : ''}${telat}${h.shift ? `, shift ${h.shift.nama} mulai ${h.shift.mulai.replace(':', '.')}` : ''}`;
};

// onDetail menerima catatan absensi lengkap (foto, lokasi) dari tanggal yang diketuk.
export default function PerformaAbsensi({ userId, onDetail }) {
  const [bulan, setBulan] = useState(bulanWIB);
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [buka, setBuka] = useState('');

  const muat = useCallback(async () => {
    setMemuat(true); setGagal('');
    try { setData((await ownerAPI.performaAbsensi(userId, bulan)).data.data); }
    catch (err) { setGagal(err.response?.data?.message || 'Performa absensi gagal dimuat'); }
    setMemuat(false);
  }, [userId, bulan]);
  useEffect(() => {
    muat();
  }, [muat]);

  const lihat = async (h) => {
    setBuka(h.tanggal);
    try { onDetail((await ownerAPI.getAbsensiDetail(h.absensi)).data.data); }
    catch (err) { toast.error(err.response?.data?.message || 'Rincian gagal dimuat'); }
    setBuka('');
  };

  const warna = data && NILAI[data.label];
  const hitung = data?.hitung || {};
  const kosongDepan = data ? HARI.indexOf(namaHari(data.hari[0].tanggal)) : 0;
  const panah = 'w-10 h-10 flex items-center justify-center rounded-full text-slate-700 hover:bg-white disabled:opacity-30';

  return (
    <section className="mt-4 p-3.5 sm:p-5" aria-busy={memuat}
      style={{ background: 'linear-gradient(160deg, #ffffff 0%, #fdf4ff 55%, #eff6ff 100%)', border: '1px solid #fff', borderRadius: 20, boxShadow: '0 10px 28px -14px rgba(139,26,107,0.3)' }}>
      <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
        <h3 className="text-sm font-bold text-slate-800">Performa Absensi</h3>
        <div className="flex items-center rounded-full" style={{ background: '#f1f5f9' }}>
          <button type="button" aria-label="Bulan sebelumnya" className={panah} disabled={memuat} onClick={() => setBulan(b => geser(b, -1))}><ChevronLeft size={18} /></button>
          <span className="text-sm font-bold text-slate-800 text-center whitespace-nowrap" style={{ minWidth: 116 }}>{NAMA_BULAN[Number(bulan.slice(5)) - 1]} {bulan.slice(0, 4)}</span>
          <button type="button" aria-label="Bulan berikutnya" className={panah} disabled={memuat || bulan >= bulanWIB()} onClick={() => setBulan(b => geser(b, 1))}><ChevronRight size={18} /></button>
        </div>
      </div>

      {gagal ? (
        <div className="text-center py-6">
          <p className="text-sm text-slate-600 mb-3">{gagal}</p>
          <button type="button" className="btn btn-outline mx-auto" onClick={muat}><RefreshCw size={14} /> Coba lagi</button>
        </div>
      ) : !data ? <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-slate-500" /></div> : (
        <div className={`lg:flex lg:gap-8 lg:items-start transition-opacity ${memuat ? 'opacity-50' : ''}`}>
          <div className="lg:w-72 flex-shrink-0">
            <div className="flex items-center gap-4">
              <Lingkaran nilai={data.nilai} label={data.label} />
              <div className="min-w-0 text-sm text-slate-600">
                {warna ? (
                  <>
                    <span className="inline-block rounded-full px-3.5 py-1 mb-1.5 text-base font-bold" style={{ background: warna[2], color: warna[3] }}>{data.label}</span>
                    <p>Hadir {data.hadir} dari {data.hariKerja} hari kerja</p>
                    {data.hadir > 0 && <p>Tepat waktu {hitung.tepat || 0} dari {data.hadir} kali absen</p>}
                  </>
                ) : <p>Belum bisa dinilai. Isi jadwalnya di menu Absensi, tab Jadwal.</p>}
              </div>
            </div>
            <details className="mt-3 text-xs text-slate-600">
              <summary className="cursor-pointer font-bold py-1.5" style={{ color: '#1d4ed8' }}>Cara menilai</summary>
              <p className="mt-1">Tiap hari kerja diberi nilai, lalu dirata-rata.</p>
              <ul className="mt-1 space-y-0.5">
                <li>Tepat waktu, paling lambat 15 menit: 100</li><li>Telat sampai 1 jam: 70</li><li>Telat lebih dari 1 jam: 40</li><li>Tidak masuk tanpa kabar: 0</li>
              </ul>
              <p className="mt-1.5">95 ke atas Sangat baik, 85 Baik, 70 Cukup baik, 50 Kurang baik, di bawahnya Buruk.</p>
            </details>
          </div>

          <div className="flex-1 min-w-0 mt-4 lg:mt-0">
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {HARI.map(h => <span key={h} className="text-center text-xs font-semibold text-slate-600 pb-0.5">{h.slice(0, 3)}</span>)}
              {Array.from({ length: kosongDepan }, (_, i) => <span key={i} />)}
              {data.hari.map(h => {
                const w = JENIS[h.jenis];
                const isi = (
                  <>
                    <b className="block text-[13px] leading-tight">{Number(h.tanggal.slice(8))}</b>
                    <span className="block text-[11px] leading-tight h-3.5">{buka === h.tanggal ? '…' : teksKotak(h)}</span>
                  </>
                );
                const gaya = w ? { background: w[0], color: w[1], ...(h.jenis === 'luar' && { boxShadow: 'inset 0 0 0 1px #cbd5e1' }) } : { background: 'rgba(241,245,249,0.5)', color: '#64748b' };
                const kelas = 'rounded-xl py-1.5 text-center min-w-0';
                return h.absensi
                  ? <button key={h.tanggal} type="button" title={keterangan(h)} aria-label={keterangan(h)} disabled={!!buka} onClick={() => lihat(h)} className={`${kelas} hover:brightness-95`} style={gaya}>{isi}</button>
                  : <span key={h.tanggal} title={keterangan(h)} className={kelas} style={gaya}>{isi}</span>;
              })}
            </div>
            <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 mt-3 text-xs text-slate-700">
              {Object.entries(JENIS).filter(([k]) => hitung[k]).map(([k, w]) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <i className="w-3 h-3 rounded" style={{ background: w[0], boxShadow: `inset 0 0 0 1px ${w[1]}40` }} />{w[2]} <b>{hitung[k]}</b>
                </span>
              ))}
            </div>
            <p className="text-xs text-slate-600 mt-2.5">Ketuk tanggal yang ada absennya untuk melihat foto dan lokasi. Libur, izin, sakit, cuti, dan masuk tanpa jadwal tidak dinilai.</p>
          </div>
        </div>
      )}
    </section>
  );
}

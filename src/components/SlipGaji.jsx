import React, { useCallback, useEffect, useState } from 'react';
import { ChevronRight, Download, FileText, Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { gajiAPI } from '../services/api';
import { formatRupiah } from '../utils/helpers';
import { inisialToko, rincianSlip, simpanSlipPDF, terbilang } from '../utils/slipGaji';
import { EmptyState, Loader, Modal } from './UI';

const Data = ({ data }) => data.map(([a, b]) => (
  <div key={a} className="flex justify-between gap-3 py-1"><span className="text-slate-600">{a}</span><b className="text-right break-words min-w-0">{b}</b></div>
));

const Uang = ({ b }) => (
  <div className="flex justify-between gap-3 py-1.5">
    <span className="min-w-0 break-words">{b.nama}{b.ket && <span className="block text-xs text-slate-600">{b.ket}</span>}</span>
    <b className="whitespace-nowrap">{formatRupiah(b.nilai)}</b>
  </div>
);

const Total = ({ nama, nilai }) => (
  <div className="flex justify-between gap-3 px-3.5 py-2 border-t border-slate-300 font-bold"><span>{nama}</span><span className="whitespace-nowrap">{formatRupiah(nilai)}</span></div>
);

// Lembar slip. Dipakai Owner dan karyawan supaya tampilannya persis sama.
export function LembarSlip({ slip }) {
  const { isi } = slip;
  const r = rincianSlip(slip);
  return (
    <div className="p-4 sm:p-6 text-sm" style={{ background: '#fff', color: '#1e293b', borderTop: '6px solid #8b1a6b', boxShadow: '0 1px 10px rgba(0,0,0,0.13)' }}>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pb-3.5" style={{ borderBottom: '2px solid #1e293b' }}>
        <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-lg font-extrabold" style={{ background: '#8b1a6b', color: '#fff' }}>{inisialToko(isi.toko)}</div>
        <div className="flex-1 min-w-0">
          <p className="text-xl font-extrabold uppercase leading-tight break-words">{isi.toko}</p>
          {isi.cabang && <p className="text-xs text-slate-600 break-words">{isi.cabang}</p>}
          {(isi.alamat || isi.telepon) && <p className="text-xs text-slate-600 break-words">{[isi.alamat, isi.telepon].filter(Boolean).join(', ')}</p>}
        </div>
        <div className="w-full sm:w-auto sm:text-right flex-shrink-0">
          <p className="text-lg font-bold leading-tight">SLIP GAJI</p>
          <p className="text-xs text-slate-600">No. {r.nomor}</p>
          <p className="text-xs text-slate-600">Periode {isi.periode}</p>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-x-7 py-3"><div><Data data={r.identitas} /></div><div><Data data={r.kehadiran} /></div></div>
      <div className="grid sm:grid-cols-2 border border-slate-300">
        {[['Pendapatan', r.pendapatan, isi.totalPendapatan], ['Potongan', r.potongan, isi.totalPotongan]].map(([judul, baris, total], i) => (
          <div key={judul} className={`flex flex-col min-w-0 ${i ? 'border-t sm:border-t-0 sm:border-l border-slate-300' : ''}`}>
            <p className="px-3.5 py-2 font-bold bg-slate-100">{judul}</p>
            <div className="px-3.5 py-1 flex-1">
              {baris.map(b => <Uang key={b.kode} b={b} />)}
              {!baris.length && <p className="py-1.5 text-slate-600">Tidak ada potongan</p>}
            </div>
            <Total nama={`Total ${judul.toLowerCase()}`} nilai={total} />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 mt-3.5 px-4 py-3" style={{ background: '#8b1a6b', color: '#fff' }}>
        <span>Gaji diterima</span><b className="text-xl sm:text-2xl whitespace-nowrap">{formatRupiah(isi.bersih)}</b>
      </div>
      <p className="mt-2 text-xs italic text-slate-600">Terbilang: {terbilang(isi.bersih)}</p>
      <div className="grid grid-cols-2 gap-3 text-center text-xs mt-6">
        <div>Penerima<b className="block mt-11 text-sm break-words">{isi.nama}</b></div>
        <div>{r.disetujui}<b className="block mt-11 text-sm break-words">{isi.penyetuju}</b></div>
      </div>
    </div>
  );
}

export function TombolPDF({ slip, className = '' }) {
  const [proses, setProses] = useState(false);
  const simpan = async () => {
    setProses(true);
    try { await simpanSlipPDF(slip); } catch { toast.error('PDF gagal dibuat. Coba lagi.'); } finally { setProses(false); }
  };
  return (
    <button type="button" className={`btn btn-outline justify-center ${className}`} onClick={simpan} disabled={proses}>
      {proses ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Simpan PDF
    </button>
  );
}

// Tab "Slip Gaji" di menu Absensi karyawan dan admin: hanya slip miliknya yang sudah dikirim.
export function SlipGajiSaya() {
  const [daftar, setDaftar] = useState([]);
  const [status, setStatus] = useState('memuat'); // memuat | siap | gagal
  const [pilih, setPilih] = useState(null);

  const muat = useCallback(async () => {
    setStatus('memuat');
    try { const { data } = await gajiAPI.slipSaya(); setDaftar(data.data); setStatus('siap'); } catch { setStatus('gagal'); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  if (status === 'memuat') return <Loader />;
  if (status === 'gagal') return (
    <div className="text-center py-8">
      <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">Slip gaji gagal dimuat.</p>
      <button type="button" className="btn btn-outline mx-auto" onClick={muat}><RefreshCw size={14} /> Coba lagi</button>
    </div>
  );
  if (!daftar.length) return <EmptyState message="Belum ada slip gaji yang dikirim Owner" icon={FileText} />;
  return (
    <>
      <ul className="divide-y divide-slate-100 dark:divide-slate-700">
        {daftar.map(s => (
          <li key={s._id}>
            <button type="button" className="w-full flex items-center gap-3 py-3 text-left" onClick={() => setPilih(s)}>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{s.isi.periode}</span>
                <span className="block text-xs text-slate-600 dark:text-slate-300">{s.isi.hari.masuk} hari masuk, {s.nomor}</span>
              </span>
              <b className="text-sm text-slate-800 dark:text-slate-100 whitespace-nowrap">{formatRupiah(s.isi.bersih)}</b>
              <ChevronRight size={16} className="text-slate-500 flex-shrink-0" />
            </button>
          </li>
        ))}
      </ul>
      <Modal open={!!pilih} onClose={() => setPilih(null)} title={`Slip Gaji ${pilih?.isi.periode || ''}`} size="lg">
        {pilih && <><LembarSlip slip={pilih} /><TombolPDF slip={pilih} className="w-full mt-4" /></>}
      </Modal>
    </>
  );
}

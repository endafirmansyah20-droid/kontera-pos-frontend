import React, { useEffect, useRef, useState } from 'react';
import { Clock, Copy, ImagePlus, Send, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { pembayaranAPI } from '../services/api';
import kecilkanGambar from '../utils/kecilkanGambar';
import { formatDateTime } from '../utils/helpers';
import { rp } from './TagihanOwner';

const KARTU = 'rounded-2xl bg-white shadow-md';
const lama = (b) => (b ? `${b} bulan` : 'Susulan cabang');

// Bukti yang sudah dikirim dan belum diputuskan superadmin.
export function BuktiMenunggu({ b }) {
  return (
    <section className={`${KARTU} p-5 text-center`} role="status">
      <span className="w-[76px] h-[76px] rounded-full grid place-items-center mx-auto mb-3 bg-amber-100 text-amber-700"><Clock size={36} /></span>
      <h2 className="text-lg font-extrabold text-slate-800">Bukti transfer sedang dicek</h2>
      <p className="text-sm text-slate-600 mt-1">Paling lama 1x24 jam. Langganan diperpanjang setelah uangnya kami cocokkan. Tidak perlu transfer lagi.</p>
      <dl className="mt-4 text-sm text-left divide-y divide-slate-100">
        {[['Jumlah', rp(b.jumlah)], ['Untuk', lama(b.bulan)], ['Ke rekening', b.bank], ['Pengirim', b.pengirim], ['Dikirim', formatDateTime(b.createdAt)]].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 py-2"><dt className="text-slate-600 shrink-0">{k}</dt><dd className="font-bold text-slate-800 text-right break-words min-w-0">{v}</dd></div>
        ))}
      </dl>
    </section>
  );
}

// Rekening tujuan dan formulir bukti. t = tagihan sesuai lama bayar yang dipilih.
export function TransferBank({ rekening = [], t, ditolak, onTerkirim }) {
  const [bank, setBank] = useState('');
  const [pengirim, setPengirim] = useState('');
  const [foto, setFoto] = useState(null); // { blob, url }
  const [salah, setSalah] = useState('');
  const [proses, setProses] = useState(false);
  const sedang = useRef(false);
  const berkas = useRef(null);
  const url = foto?.url;
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const salin = (no) => navigator.clipboard.writeText(no).then(() => toast.success('Nomor rekening disalin'), () => toast.error('Gagal menyalin'));
  const pilihFoto = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = ''; // foto yang sama bisa dipilih lagi
    if (!f) return;
    setSalah('');
    try { const blob = await kecilkanGambar(f, 1080, 0.75); setFoto({ blob, url: URL.createObjectURL(blob) }); }
    catch { setSalah('Foto ini tidak bisa dibaca. Pilih foto atau tangkapan layar yang lain.'); }
  };
  const kirim = async (e) => {
    e.preventDefault();
    if (sedang.current) return;
    const kurang = !bank ? 'Pilih bank tujuan transfer.' : pengirim.trim().length < 2 ? 'Isi nama pengirim sesuai rekening.' : !foto ? 'Lampirkan foto bukti transfer.' : '';
    setSalah(kurang);
    if (kurang) return;
    sedang.current = true; setProses(true);
    try {
      const fd = new FormData();
      Object.entries({ bank, pengirim: pengirim.trim(), bulan: t.minBulan, jumlah: t.jumlah }).forEach(([k, v]) => fd.append(k, v));
      fd.append('foto', foto.blob, 'bukti.jpg');
      const r = await pembayaranAPI.kirimTransfer(fd);
      toast.success(r.data.message);
      onTerkirim();
    } catch (err) {
      setSalah(err.response?.data?.message || 'Tidak tersambung. Periksa internet lalu coba lagi.');
      if (err.response?.status === 409) onTerkirim(); // tagihannya berubah atau buktinya sudah ada
    } finally { sedang.current = false; setProses(false); }
  };

  return (
    <section className={`${KARTU} p-5`}>
      <h2 className="font-extrabold text-slate-800">Transfer bank</h2>
      <p className="text-sm text-slate-600 mt-0.5 mb-3">Transfer {rp(t.jumlah)} ke salah satu rekening ini, lalu kirim buktinya di bawah.</p>
      {ditolak && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 mb-3 text-sm text-red-900" role="alert">
          <p className="font-bold">Bukti transfer sebelumnya ditolak</p>
          <p className="break-words">{ditolak.alasan}. Silakan periksa, lalu kirim lagi.</p>
        </div>
      )}
      <div className="space-y-2.5">
        {rekening.map(r => (
          <div key={r.bank} className="flex items-center justify-between gap-3 border border-slate-200 rounded-xl p-3">
            <div className="min-w-0">
              <p className="font-bold text-slate-700 text-sm">{r.bank}</p>
              <p className="text-lg font-mono font-black text-blue-700 break-all">{r.no}</p>
              <p className="text-xs text-slate-600">a.n. {r.nama}</p>
            </div>
            <button type="button" onClick={() => salin(r.no)} aria-label={`Salin nomor ${r.bank}`} className="p-3 bg-slate-100 hover:bg-slate-200 rounded-xl"><Copy size={16} className="text-slate-600" /></button>
          </div>
        ))}
      </div>

      <form onSubmit={kirim} className="mt-5 pt-4 border-t border-slate-200 space-y-3" noValidate>
        <h3 className="font-extrabold text-slate-800">Sudah transfer?</h3>
        <div>
          <label className="label" htmlFor="bukti-bank">Transfer ke</label>
          <select id="bukti-bank" className="input" value={bank} onChange={e => { setBank(e.target.value); setSalah(''); }}>
            <option value="">Pilih bank</option>
            {rekening.map(r => <option key={r.bank} value={r.bank}>{r.bank}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="bukti-pengirim">Nama pengirim di rekening</label>
          <input id="bukti-pengirim" className="input" value={pengirim} maxLength={60} autoComplete="off" onChange={e => { setPengirim(e.target.value); setSalah(''); }} />
        </div>
        <div>
          <span className="label">Foto bukti transfer</span>
          <input ref={berkas} type="file" accept="image/*" className="hidden" onChange={pilihFoto} aria-label="Foto bukti transfer" />
          {foto ? (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5">
              <img src={foto.url} alt="Bukti transfer yang dipilih" className="w-16 h-20 object-cover rounded-lg bg-slate-100" />
              <button type="button" onClick={() => berkas.current.click()} className="btn btn-outline flex-1 justify-center">Ganti foto</button>
              <button type="button" onClick={() => setFoto(null)} aria-label="Hapus foto" className="p-3 rounded-xl text-slate-600 hover:bg-slate-100"><X size={18} /></button>
            </div>
          ) : (
            <button type="button" onClick={() => berkas.current.click()} className="w-full rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 bg-slate-50 py-6 text-sm font-bold text-blue-700 flex flex-col items-center gap-1.5">
              <ImagePlus size={24} /> Pilih foto atau tangkapan layar
            </button>
          )}
        </div>
        {salah && <p className="text-sm font-semibold text-red-700" role="alert">{salah}</p>}
        <button className="btn btn-primary w-full justify-center" disabled={proses}><Send size={16} /> {proses ? 'Mengirim...' : 'Kirim bukti transfer'}</button>
      </form>
    </section>
  );
}

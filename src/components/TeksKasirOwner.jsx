import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { RefreshCw } from 'lucide-react';
import { fiturAPI } from '../services/api';
import TeksBerjalan from './TeksBerjalan';
import { Loader } from './UI';

const KECEPATAN = [[45, 'Pelan'], [28, 'Sedang'], [18, 'Cepat']];
const terdekat = (n) => KECEPATAN.reduce((a, [d]) => (Math.abs(d - n) < Math.abs(a - n) ? d : a), KECEPATAN[0][0]);
const baris = (isi) => isi.split('\n').map(m => m.trim()).filter(Boolean);

// Isi tab "Teks kasir" di Fitur & Izin.
export default function TeksKasirOwner({ kartu }) {
  const [cabang, setCabang] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [pilih, setPilih] = useState('');   // '' = semua cabang
  const [form, setForm] = useState(null);   // { enabled, speed, isi }
  const [simpan, setSimpan] = useState(false);

  const isiForm = (daftar, id) => {
    const t = (daftar.find(c => c._id === id) || daftar[0]).teks;
    setPilih(id);
    setForm({ enabled: t.enabled, speed: t.speed, isi: t.messages.join('\n') });
  };
  const muat = () => {
    setGagal(false);
    fiturAPI.teks().then(r => { const d = r.data.data; setCabang(d); if (d.length) isiForm(d, ''); }).catch(() => setGagal(true));
  };
  useEffect(muat, []);

  if (gagal) return <div className="p-8 text-center" style={kartu}><p className="text-sm text-slate-600 mb-3">Teks kasir gagal dimuat.</p><button type="button" className="btn btn-outline mx-auto" onClick={muat}><RefreshCw size={14} /> Coba lagi</button></div>;
  if (!cabang || !form) return <Loader />;

  const pesan = baris(form.isi);
  const beda = !pilih && new Set(cabang.map(c => JSON.stringify(c.teks))).size > 1;
  const kirim = async () => {
    if (form.enabled && !pesan.length) return toast.error('Isi minimal satu pesan, atau matikan teksnya');
    setSimpan(true);
    try {
      const r = await fiturAPI.simpanTeks({ enabled: form.enabled, speed: form.speed, messages: pesan, ...(pilih && { cabang: pilih }) });
      setCabang(r.data.data);
      isiForm(r.data.data, pilih);
      toast.success(pilih ? 'Teks kasir disimpan' : 'Teks kasir disimpan untuk semua cabang');
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan, coba lagi'); }
    setSimpan(false);
  };

  return (
    <section className="p-4 sm:p-5 space-y-4" style={kartu}>
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" className="w-5 h-5" checked={form.enabled} onChange={e => setForm(f => ({ ...f, enabled: e.target.checked }))} />
        <span><b className="block text-sm text-slate-800">Teks berjalan di kasir</b><span className="block text-xs text-slate-600">Tampil di bagian atas halaman Transaksi</span></span>
      </label>
      {cabang.length > 1 && (
        <label className="block text-sm font-bold text-slate-700">Berlaku untuk
          <select className="input mt-1 font-normal" value={pilih} onChange={e => isiForm(cabang, e.target.value)}>
            <option value="">Semua cabang</option>
            {cabang.map(c => <option key={c._id} value={c._id}>{c.nama}</option>)}
          </select>
        </label>
      )}
      {beda && <p className="rounded-xl p-3 text-sm bg-amber-50 text-amber-900">Teks tiap cabang sekarang berbeda. Yang tampil ini dari {cabang[0].nama}. Menyimpan akan menyamakan semua cabang.</p>}
      {form.enabled && (
        <>
          <label className="block text-sm font-bold text-slate-700">Pesan, satu baris satu pesan
            <textarea className="input mt-1 h-44 resize-y font-normal" value={form.isi} onChange={e => setForm(f => ({ ...f, isi: e.target.value }))} />
          </label>
          <div>
            <p className="text-sm font-bold text-slate-700 mb-1.5">Kecepatan</p>
            <div className="flex gap-2">
              {KECEPATAN.map(([detik, nama]) => {
                const aktif = terdekat(form.speed) === detik;
                return <button key={detik} type="button" aria-pressed={aktif} onClick={() => setForm(f => ({ ...f, speed: detik }))} className={`flex-1 sm:flex-none sm:px-6 py-2.5 rounded-xl text-sm font-bold border ${aktif ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-600'}`}>{nama}</button>;
              })}
            </div>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-700 mb-1.5">Yang dilihat kasir</p>
            {pesan.length ? <TeksBerjalan teks={{ enabled: true, speed: form.speed, messages: pesan }} /> : <p className="text-sm text-slate-600">Belum ada pesan.</p>}
          </div>
        </>
      )}
      <button type="button" className="btn btn-primary w-full sm:w-auto justify-center" disabled={simpan} onClick={kirim}>{simpan ? 'Menyimpan...' : 'Simpan'}</button>
    </section>
  );
}

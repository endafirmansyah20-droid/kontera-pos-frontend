import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { kategoriAPI } from '../services/api';
import { Modal } from './UI';

// Owner membuat, mengganti nama, dan menghapus kategori produk fisik. Berlaku di semua cabangnya.
// `awal`: 'baru' langsung ke isian nama, 'atur' ke daftarnya.
export default function KategoriProduk({ awal, daftar, onClose, onDibuat, onBerubah }) {
  const [layar, setLayar] = useState(awal); // 'baru' | 'atur' | kategori yang sedang diganti namanya
  const [nama, setNama] = useState('');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const ganti = typeof layar === 'object' ? layar : null;
  const buka = (l, n = '') => { setLayar(l); setNama(n); setGalat(''); };

  const jalankan = async (kerja) => {
    setSibuk(true); setGalat('');
    try { await kerja(); }
    catch (err) { setGalat(err.response?.data?.message || 'Koneksi terputus, coba lagi'); }
    finally { setSibuk(false); }
  };
  const simpan = (e) => {
    e.preventDefault();
    if (!nama.trim()) { setGalat('Tulis nama kategorinya'); return; }
    jalankan(async () => {
      if (ganti) {
        const { data } = await kategoriAPI.ubah(ganti._id, nama);
        toast.success('Nama kategori diganti');
        await onBerubah(ganti.nama, data.data.nama);
        buka('atur');
      } else {
        const { data } = await kategoriAPI.tambah(nama);
        toast.success(`Kategori ${data.data.nama} dibuat`);
        await onDibuat(data.data);
      }
    });
  };
  const hapus = (k) => jalankan(async () => {
    await kategoriAPI.hapus(k._id);
    toast.success(`Kategori ${k.nama} dihapus`);
    await onBerubah(k.nama, null);
  });

  const pesan = galat && <p className="text-sm font-semibold text-red-700 mt-2" role="alert">{galat}</p>;
  return (
    <Modal open onClose={() => !sibuk && onClose()} title={ganti ? 'Ganti nama kategori' : layar === 'baru' ? 'Kategori baru' : 'Atur kategori'} size="sm">
      {layar !== 'atur' ? (
        <form onSubmit={simpan}>
          <label className="label" htmlFor="nama-kategori">Nama kategori</label>
          <div className="flex gap-2">
            <input id="nama-kategori" className="input min-w-0" autoFocus maxLength={30} placeholder="Misalnya Casing" value={nama} onChange={e => { setNama(e.target.value); setGalat(''); }} />
            <button type="submit" className="btn btn-primary flex-shrink-0" disabled={sibuk}>{sibuk ? <Loader2 size={16} className="animate-spin" /> : 'Simpan'}</button>
          </div>
          {pesan || <p className="text-xs text-slate-600 mt-2">{ganti ? 'Produk yang memakainya ikut berubah. Penjualan yang sudah lewat tetap memakai nama lama.' : 'Berlaku di semua cabang Anda.'}</p>}
        </form>
      ) : (
        <>
          <p className="text-sm text-slate-600 mb-2">{daftar.length ? 'Kategori buatan Anda. Kategori bawaan KonterA tidak bisa diubah.' : 'Belum ada kategori buatan Anda.'}</p>
          <ul>
            {daftar.map(k => (
              <li key={k._id} className="flex items-center gap-1 py-1.5 border-t border-slate-100">
                <span className="flex-1 min-w-0"><b className="block text-sm text-slate-800 break-words">{k.nama}</b><span className="text-xs text-slate-600">{k.jumlah || 0} produk</span></span>
                <button type="button" className="text-sm font-bold text-blue-700 px-2 py-3" disabled={sibuk} onClick={() => buka(k, k.nama)} aria-label={`Ganti nama ${k.nama}`}>Ganti nama</button>
                <button type="button" className="text-sm font-bold text-red-700 px-2 py-3" disabled={sibuk} onClick={() => hapus(k)} aria-label={`Hapus ${k.nama}`}>Hapus</button>
              </li>
            ))}
          </ul>
          {pesan}
          <button type="button" className="btn btn-primary w-full justify-center mt-3" disabled={sibuk} onClick={() => buka('baru')}>+ Kategori baru</button>
        </>
      )}
    </Modal>
  );
}

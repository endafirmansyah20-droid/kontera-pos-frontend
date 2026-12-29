import React from 'react';
import { Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { formatRupiah } from '../utils/helpers';
import { Lencana, REDUP, TEKS, salahIsi, tgl } from './Superadmin';

const hariIni = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
// Sama dengan hitungan server (backend utils/promo.js): dibulatkan ke Rp100.
const potong = (harga, persen) => Math.round((harga * (100 - persen)) / 10000) * 100;
const persenSah = (p) => Number.isInteger(Number(p)) && Number(p) >= 1 && Number(p) <= 90;

const STATUS = {
  jalan:   ['Berjalan', 'bg-green-100 text-green-800'],
  nanti:   ['Akan datang', 'bg-sky-100 text-sky-800'],
  selesai: ['Selesai', 'bg-slate-200 text-slate-700'],
};
const statusPromo = (p) => { const h = hariIni(); return h < p.mulai ? 'nanti' : h > p.sampai ? 'selesai' : 'jalan'; };

// Sehari setelah promo terakhir, supaya tanggalnya tidak bertabrakan.
const mulaiBerikut = (promo) => {
  const akhir = promo.reduce((a, p) => (p.sampai > a ? p.sampai : a), '');
  return akhir < hariIni() ? hariIni() : new Date(Date.parse(akhir) + 86400000).toISOString().slice(0, 10);
};

// Isi formulir tambah/ubah promo. ke = nomor promo yang diubah, null = promo baru.
export const isianPromo = (harga, ke, simpan) => ({
  judul: ke === null ? 'Tambah promo' : 'Ubah promo',
  awal: ke === null ? { nama: '', persen: '', mulai: mulaiBerikut(harga.promo), sampai: '' } : { ...harga.promo[ke], persen: String(harga.promo[ke].persen) },
  isian: [
    { k: 'nama', label: 'Nama promo', maks: 40, placeholder: 'Contoh: Promo Mei', ket: 'Tampil di halaman depan kontera.id.' },
    { k: 'persen', label: 'Diskon (%)', maks: 2, angka: true, ubah: v => v.replace(/\D/g, ''),
      ket: f => (persenSah(f.persen)
        ? `Cabang pertama ${formatRupiah(harga.normalPertama)} jadi ${formatRupiah(potong(harga.normalPertama, f.persen))}, tambah cabang ${formatRupiah(harga.normalTambahan)} jadi ${formatRupiah(potong(harga.normalTambahan, f.persen))}.`
        : 'Isi 1 sampai 90.') },
    { k: 'mulai', label: 'Mulai tanggal', tipe: 'date' },
    { k: 'sampai', label: 'Sampai tanggal', tipe: 'date', ket: 'Tanggal ini masih termasuk promo. Besoknya harga kembali normal.' },
  ],
  onSimpan: async (f) => {
    if (!f.nama.trim()) throw salahIsi('Isi nama promo');
    if (!persenSah(f.persen)) throw salahIsi('Diskon harus 1 sampai 90 persen');
    if (!f.mulai || !f.sampai) throw salahIsi('Isi tanggal mulai dan tanggal selesai');
    const baru = { nama: f.nama.trim(), persen: Number(f.persen), mulai: f.mulai, sampai: f.sampai };
    await simpan(ke === null ? [...harga.promo, baru] : harga.promo.map((p, i) => (i === ke ? baru : p)));
    return 'Promo disimpan';
  },
});

export default function PromoLangganan({ harga, onTambah, onUbah, onHapus }) {
  return (
    <section className="card mb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-800 flex items-center justify-center flex-shrink-0" aria-hidden="true"><Tag size={18} /></span>
          <div className="min-w-0">
            <h2 className={`font-extrabold ${TEKS}`}>Promo langganan</h2>
            <p className={`text-sm ${REDUP}`}>Yang daftar saat promo tetap memakai harga promonya.</p>
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={onTambah}><Plus size={16} /> Tambah promo</button>
      </div>
      {harga.promo.length === 0 && <p className={`text-sm pt-4 ${REDUP}`}>Belum ada promo. Semua yang daftar memakai harga normal.</p>}
      <ul className="divide-y divide-slate-100 dark:divide-slate-700 mt-3">
        {harga.promo.map((p, i) => {
          const [teks, warna] = STATUS[statusPromo(p)];
          return (
            <li key={p.mulai} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className={`text-2xl font-black w-16 ${TEKS}`}>{p.persen}%</span>
              <div className="flex-1 min-w-[190px]">
                <p className={`font-bold break-words ${TEKS}`}>{p.nama} <Lencana warna={warna}>{teks}</Lencana></p>
                <p className={`text-sm ${REDUP}`}>{tgl(p.mulai)} sampai {tgl(p.sampai)}</p>
                <p className={`text-sm ${REDUP}`}>{formatRupiah(potong(harga.normalPertama, p.persen))}, tambah cabang {formatRupiah(potong(harga.normalTambahan, p.persen))}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn btn-outline" onClick={() => onUbah(i)}><Pencil size={15} /> Ubah</button>
                <button type="button" className="btn btn-outline !text-red-700 dark:!text-red-400" onClick={() => onHapus(i)}><Trash2 size={15} /> Hapus</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

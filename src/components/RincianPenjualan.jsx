import React, { useState } from 'react';
import { Package, Smartphone, Wrench, Banknote, QrCode, Landmark, Clock, Tag } from 'lucide-react';
import { formatRupiah, namaKategori, PAYMENT_LABELS } from '../utils/helpers';
import { CARD_BG } from '../utils/ownerTheme';

const JENIS = {
  fisik:   { label: 'Fisik', icon: Package,    warna: '#2563eb', latar: '#dbeafe' },
  digital: { label: 'Digital', icon: Smartphone, warna: '#7c3aed', latar: '#ede9fe' },
  jasa:    { label: 'Jasa', icon: Wrench, warna: '#b45309', latar: '#fef3c7' },
};
const LAIN = { label: 'Lainnya', icon: Tag, warna: '#475569', latar: '#e2e8f0' };
const KOSONG = { omset: 0, laba: 0, qty: 0, kategori: [], operator: [], layanan: [] };
const BAYAR = {
  cash:     { icon: Banknote, warna: '#16a34a' },
  qris:     { icon: QrCode,   warna: '#2563eb' },
  transfer: { icon: Landmark, warna: '#d97706' },
  hutang:   { icon: Clock,    warna: '#c026d3' },
};

const rp = (v) => formatRupiah(v || 0);
const angka = (v) => (v || 0).toLocaleString('id-ID');
const bagian = (v, semua) => (semua > 0 ? Math.max(0, (v / semua) * 100) : 0);
const persen = (v, semua) => {
  const p = bagian(v, semua);
  return p > 0 && p < 1 ? '<1%' : `${p > 99 && p < 100 ? 99 : Math.round(p)}%`;
};
const merah = (v) => (v < 0 ? 'text-red-600' : 'text-green-700');

function KartuJenis({ kunci, isi, total, aktif, onClick }) {
  const g = JENIS[kunci] || LAIN;
  const jasa = kunci === 'jasa';
  return (
    <button type="button" aria-pressed={aktif} onClick={onClick}
      className="w-full min-w-0 text-left rounded-2xl p-3.5 transition-shadow hover:shadow-md"
      style={{ background: CARD_BG, border: `2px solid ${aktif ? '#2563eb' : '#f5d0e6'}` }}>
      <span className="flex items-center gap-2.5">
        <span className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center" style={{ background: g.latar, color: g.warna }}>
          <g.icon size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-slate-800">{g.label}</span>
          <span className="block text-xs text-slate-600">{persen(isi.omset, total)} · {angka(isi.qty)} {jasa ? 'kali' : 'terjual'}</span>
        </span>
      </span>
      <span className="flex sm:flex-col flex-wrap justify-between gap-x-3 gap-y-1.5 mt-2">
        <span>
          <span className="block text-xs text-slate-600">{jasa ? 'Pendapatan' : 'Omset'}</span>
          <span className="block text-lg font-extrabold text-slate-800 tabular-nums leading-tight">{rp(isi.omset)}</span>
        </span>
        <span>
          <span className="block text-xs text-slate-600">Laba</span>
          <span className={`block text-lg font-extrabold tabular-nums leading-tight ${merah(isi.laba)}`}>{rp(isi.laba)}</span>
        </span>
      </span>
    </button>
  );
}

function Daftar({ judul, baris, total, warna, jasa, nama }) {
  const terbesar = Math.max(...baris.map(b => b.omset), 1);
  return (
    <section className="min-w-0">
      <h5 className="text-sm font-bold text-slate-700 mb-1">{judul}</h5>
      <ul>
        {baris.map(b => (
          <li key={b.nama ?? '-'} className="py-2 border-b border-slate-100 last:border-0">
            <div className="flex justify-between items-baseline gap-3 text-sm">
              <span className="font-semibold text-slate-800 break-words min-w-0">{nama(b.nama)}</span>
              <b className="text-slate-800 tabular-nums whitespace-nowrap">{rp(b.omset)}</b>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden my-1.5">
              <div className="h-full rounded-full" style={{ width: `${bagian(b.omset, terbesar)}%`, background: b.nama === null ? '#94a3b8' : warna }} />
            </div>
            <div className="flex justify-between gap-3 text-xs text-slate-600">
              <span>{angka(b.qty)} {jasa ? 'kali' : 'terjual'} · {persen(b.omset, total)}</span>
              <span className="whitespace-nowrap">Laba <b className={merah(b.laba)}>{rp(b.laba)}</b></span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Penjualan satu bulan: kartu Fisik, Digital, Jasa. Kartu yang ditekan membuka rincian per operator dan kategori.
export function RincianPenjualan({ data, ringkasan }) {
  const peta = Object.fromEntries(data.map(j => [j.jenis, j]));
  const kunci = [...Object.keys(JENIS), ...data.map(j => j.jenis).filter(k => !JENIS[k])];
  const total = data.reduce((t, j) => t + j.omset, 0);
  const [pilih, setPilih] = useState(() => kunci.find(k => peta[k]?.omset) || 'fisik');

  const isi = peta[pilih] || KOSONG;
  const g = JENIS[pilih] || LAIN;
  const jasa = pilih === 'jasa';
  const adaOperator = isi.operator.some(o => o.nama !== null);
  const potongan = Math.round(total - ringkasan.omset);

  return (
    <section>
      <h4 className="font-bold text-slate-800 text-[15px] mb-2">Jenis penjualan</h4>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {kunci.map(k => (
          <KartuJenis key={k} kunci={k} isi={peta[k] || KOSONG} total={total} aktif={k === pilih} onClick={() => setPilih(k)} />
        ))}
      </div>
      {potongan > 0 && (
        <p className="mt-2 text-xs text-slate-600">
          Angka per jenis belum dikurangi potongan harga {rp(potongan)}. Omset dan laba di atas sudah dikurangi.
        </p>
      )}

      <div className="mt-3 rounded-2xl border border-slate-200 p-3.5">
        <h4 className="font-bold text-slate-800 text-[15px] mb-2">Rincian {g.label.toLowerCase()}</h4>
        {!isi.kategori.length ? (
          <p className="py-5 text-center text-sm text-slate-600">Belum ada penjualan {g.label.toLowerCase()} di bulan ini</p>
        ) : (
          <div className={`grid grid-cols-1 gap-x-6 gap-y-4 ${adaOperator ? 'sm:grid-cols-2' : ''}`}>
            {adaOperator && (
              <Daftar judul="Per operator" baris={isi.operator} total={isi.omset} warna={g.warna}
                nama={n => n ?? 'Tanpa operator'} />
            )}
            {jasa
              ? <Daftar judul="Per jenis jasa" baris={isi.layanan} total={isi.omset} warna={g.warna} jasa nama={n => n} />
              : <Daftar judul="Per kategori" baris={isi.kategori} total={isi.omset} warna={g.warna} nama={namaKategori} />}
          </div>
        )}
      </div>
    </section>
  );
}

export function CaraBayar({ data }) {
  const baris = data.filter(p => p.total || p.jumlahTx);
  const total = baris.reduce((t, p) => t + p.total, 0);
  if (!baris.length) return null;
  return (
    <section>
      <h4 className="font-bold text-slate-800 text-[15px] mb-2">Cara bayar</h4>
      <div className="flex gap-0.5 h-3 rounded-full overflow-hidden bg-slate-100 mb-1" aria-hidden="true">
        {baris.map(p => <div key={p._id} style={{ width: `${bagian(p.total, total)}%`, background: BAYAR[p._id]?.warna || '#64748b' }} />)}
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
        {baris.map(p => {
          const { icon: Ikon, warna } = BAYAR[p._id] || { icon: Banknote, warna: '#64748b' };
          return (
            <li key={p._id} className="flex items-center gap-2.5 py-2.5 border-b border-slate-100">
              <Ikon size={18} className="shrink-0" style={{ color: warna }} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-800">{PAYMENT_LABELS[p._id] || p._id}</span>
                <span className="block text-xs text-slate-600">{angka(p.jumlahTx)} transaksi · {persen(p.total, total)}</span>
              </span>
              <b className="text-sm text-slate-800 tabular-nums whitespace-nowrap">{rp(p.total)}</b>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

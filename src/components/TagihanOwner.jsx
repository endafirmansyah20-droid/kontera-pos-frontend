import React from 'react';
import { Copy, Receipt } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from './UI';

// Satu tagihan untuk semua cabang owner. Hitungannya dari server (backend: utils/tagihan.js).
export const rp = (n) => `Rp\u00a0${Number(n || 0).toLocaleString('id-ID')}`;
export const tglPanjang = (d) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

const ditagih = (t) => t.cabang.filter(c => c.harga > 0);
const susulan = (t) => t.minBulan === 0;

function keterangan(t) {
  if (t.keadaan === 'menunggu') {
    const n = t.cabang.filter(c => c.keadaan === 'menunggu').map(c => c.nama).join(', ');
    return `${n} bisa dipakai setelah pembayaran ini dikonfirmasi.${t.coba && t.jatuhTempo ? ` Sisa hari gratis Anda tidak hangus, sebulannya dihitung setelah ${tglPanjang(t.jatuhTempo)}.` : ''}`;
  }
  if (t.keadaan === 'lewat') return `Sudah lewat jatuh tempo sejak ${tglPanjang(t.tanggal)}.`;
  if (t.coba) return `Masih gratis sampai ${tglPanjang(t.tanggal)}. Belum perlu bayar sekarang.`;
  return `Jatuh tempo ${tglPanjang(t.tanggal)}.`;
}

function Rincian({ t }) {
  return (
    <ul className="text-sm text-slate-700 space-y-1.5">
      {ditagih(t).filter(c => !susulan(t) || c.bulanKurang > 0).map(c => {
        const kali = c.bulanKurang + t.minBulan;
        return (
          <li key={c.cabang} className="flex justify-between gap-3">
            <span className="min-w-0 break-words">{c.nama}{kali > 1 && ` (${kali} bulan)`}</span>
            <b className="whitespace-nowrap text-slate-800">{rp(c.harga * kali)}</b>
          </li>
        );
      })}
    </ul>
  );
}

export function KartuTagihan({ tagihan: t, onBayar }) {
  if (!t || !ditagih(t).length) return null;
  const mendesak = ['menunggu', 'lewat', 'hampir'].includes(t.keadaan);
  return (
    <section className="rounded-2xl bg-white shadow-md p-4 sm:p-5 mb-4 grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col items-start">
        <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2"><Receipt size={17} className="text-blue-600" /> {t.keadaan === 'menunggu' ? 'Menunggu pembayaran' : 'Tagihan berikutnya'}</h2>
        <p className="text-3xl font-black text-slate-800 mt-1">{rp(t.jumlah)}</p>
        <p className={`text-sm mt-1 mb-3 ${t.keadaan === 'lewat' ? 'text-red-700 font-semibold' : 'text-slate-600'}`}>{keterangan(t)}</p>
        <button type="button" onClick={onBayar} className={`btn mt-auto ${mendesak ? 'btn-primary' : 'btn-outline bg-white'}`}>{mendesak ? 'Bayar sekarang' : 'Lihat cara bayar'}</button>
      </div>
      <div className="border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-5">
        <p className="text-xs font-semibold text-slate-600 mb-2">{susulan(t) ? 'Susulan cabang' : `Untuk ${t.jumlahCabang} cabang, 1 bulan`}</p>
        <Rincian t={t} />
      </div>
    </section>
  );
}

export function ModalBayarTagihan({ tagihan: t, rekening, onClose }) {
  const salin = (no) => navigator.clipboard.writeText(no).then(() => toast.success('Nomor rekening disalin'), () => toast.error('Gagal menyalin'));
  return (
    <Modal open onClose={onClose} title="Cara bayar">
      <div className="rounded-2xl bg-blue-600 text-white text-center p-4 mb-4">
        <p className="text-3xl font-black">{rp(t.jumlah)}</p>
        <p className="text-sm mt-0.5">{susulan(t) ? 'Susulan sampai tanggal tagihan berikutnya' : `1 bulan untuk ${t.jumlahCabang} cabang`}</p>
      </div>
      <Rincian t={t} />
      <p className="text-sm text-slate-600 my-4">Transfer ke salah satu rekening ini, lalu kirim buktinya lewat WhatsApp. Kami konfirmasi dalam 1x24 jam.</p>
      <div className="space-y-2.5 mb-4">
        {(rekening || []).map(r => (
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
      <button type="button" onClick={onClose} className="btn btn-primary w-full justify-center">Mengerti</button>
    </Modal>
  );
}

// Penjelasan biaya di formulir Tambah Cabang. aturan = { cara, sampai, batasCoba }.
export function BiayaCabangBaru({ aturan, tagihan, harga }) {
  if (!aturan) return null;
  const nanti = (tagihan?.perBulan || 0) + harga;
  const isi = {
    gratis:   ['Gratis', 'Cabang langsung bisa dipakai, tanpa tagihan.'],
    langsung: ['Rp\u00a00 sekarang', `Cabang langsung bisa dipakai. Mulai ${aturan.sampai ? tglPanjang(aturan.sampai) : 'tagihan berikutnya'}, tagihan Anda menjadi ${rp(nanti)} per bulan.`],
    bayar:    [`Bayar ${rp(nanti)} dulu`, tagihan?.coba
      ? `Selama masa gratis hanya bisa ${aturan.batasCoba} cabang. Cabang ini aktif setelah pembayaran dikonfirmasi, dan sisa hari gratis Anda tidak hangus.`
      : 'Cabang ini aktif setelah pembayaran dikonfirmasi.'],
    tolak:    ['Bayar tagihan dulu', 'Tagihan Anda sudah lewat jatuh tempo. Setelah dibayar, cabang bisa ditambah lagi.'],
  }[aturan.cara];
  const hijau = ['gratis', 'langsung'].includes(aturan.cara);
  return (
    <div className={`rounded-xl border p-3.5 ${hijau ? 'bg-green-50 border-green-200 text-green-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
      <p className="font-bold text-sm">{isi[0]}</p>
      <p className="text-sm mt-0.5">{isi[1]}</p>
    </div>
  );
}

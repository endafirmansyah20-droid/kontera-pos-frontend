import React from 'react';
import { Receipt } from 'lucide-react';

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

export const tagihanMendesak = (t) => ['menunggu', 'lewat', 'hampir'].includes(t.keadaan);
export const barisTagihan = (t) => ditagih(t).map(c => ({ c, kali: c.bulanKurang + t.minBulan })).filter(r => r.kali > 0)
  .map(({ c, kali }) => ({ nama: c.nama + (kali > 1 ? ` (${kali} bulan)` : ''), jumlah: c.harga * kali, normal: (c.normal ?? c.harga) * kali }));

function Rincian({ t }) {
  const baris = barisTagihan(t);
  const bayar = baris.reduce((n, r) => n + r.jumlah, 0);
  const potongan = baris.reduce((n, r) => n + r.normal, 0) - bayar;
  return (
    <ul className="text-sm text-slate-700 space-y-1.5">
      {baris.map((r, i) => (
        <li key={i} className="flex justify-between gap-3">
          <span className="min-w-0 break-words">{r.nama}</span>
          <b className="whitespace-nowrap text-slate-800">{rp(r.normal)}</b>
        </li>
      ))}
      {potongan > 0 && (
        <>
          <li className="flex justify-between gap-3 font-bold text-green-700"><span>Potongan harga promo</span><span className="whitespace-nowrap">-{rp(potongan)}</span></li>
          <li className="flex justify-between gap-3 font-extrabold text-slate-800 border-t border-dashed border-slate-300 pt-2"><span>Yang dibayar</span><span className="whitespace-nowrap">{rp(bayar)}</span></li>
          <li className="text-[13px] text-slate-600">Harga promo ini tetap Anda pakai selama rutin membayar. Kalau telat lebih dari 30 hari, tagihan ikut harga saat itu.</li>
        </>
      )}
    </ul>
  );
}

export function KartuTagihan({ tagihan: t, bukti, onBayar }) {
  if (!t || !ditagih(t).length) return null;
  const dicek = bukti?.status === 'menunggu';
  const mendesak = tagihanMendesak(t) && !dicek;
  return (
    <section className="rounded-2xl bg-white shadow-md p-4 sm:p-5 mb-4 grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col items-start">
        <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2"><Receipt size={17} className="text-blue-600" /> {t.keadaan === 'menunggu' ? 'Menunggu pembayaran' : 'Tagihan berikutnya'}</h2>
        <p className="text-3xl font-black text-slate-800 mt-1">{rp(t.jumlah)}</p>
        <p className={`text-sm mt-1 mb-3 ${t.keadaan === 'lewat' ? 'text-red-700 font-semibold' : 'text-slate-600'}`}>{keterangan(t)}</p>
        {bukti && (
          <p className={`rounded-xl border px-3 py-2 mb-3 text-sm break-words ${dicek ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-red-50 border-red-200 text-red-900'}`}>
            {dicek ? 'Bukti transfer Anda sedang dicek, paling lama 1x24 jam.' : `Bukti transfer ditolak: ${bukti.alasan}. Silakan kirim lagi.`}
          </p>
        )}
        <button type="button" onClick={onBayar} className={`btn mt-auto ${mendesak ? 'btn-primary' : 'btn-outline bg-white'}`}>{dicek ? 'Lihat status' : mendesak ? 'Bayar sekarang' : 'Lihat cara bayar'}</button>
      </div>
      <div className="border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-5">
        <p className="text-xs font-semibold text-slate-600 mb-2">{susulan(t) ? 'Susulan cabang' : `Untuk ${t.jumlahCabang} cabang, 1 bulan`}</p>
        <Rincian t={t} />
      </div>
    </section>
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

import React, { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { Loader, Modal } from './UI';

// Bagian bersama halaman superadmin: kotak biru di atas, lalu daftar di kiri dan rincian di kanan.
export const TEKS = 'text-slate-800 dark:text-slate-100';
export const REDUP = 'text-slate-600 dark:text-slate-300';

export const tgl = (d) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }) : '-');
export const pesanGagal = (err, teks = 'Gagal menyimpan') => err.response?.data?.message || teks;

const nomorHari = (d) => Math.floor((new Date(d).getTime() + 7 * 3600000) / 86400000);
export const selisihHari = (d) => nomorHari(d) - nomorHari(Date.now());
export function kapan(d) {
  if (!d) return 'Belum pernah';
  const n = -selisihHari(d);
  return n <= 0 ? 'Hari ini' : n === 1 ? 'Kemarin' : n < 30 ? `${n} hari lalu` : tgl(d);
}

export const KEADAAN = {
  menunggu: ['Menunggu pembayaran', 'bg-red-100 text-red-800'],
  lewat:    ['Masa habis', 'bg-red-100 text-red-800'],
  hampir:   ['Hampir habis', 'bg-amber-100 text-amber-800'],
  aktif:    ['Aktif', 'bg-green-100 text-green-800'],
  gratis:   ['Gratis', 'bg-sky-100 text-sky-800'],
  mati:     ['Nonaktif', 'bg-slate-200 text-slate-700'],
  tanpa:    ['Tanpa langganan', 'bg-slate-200 text-slate-700'],
};
export const Lencana = ({ warna, children }) => <span className={`inline-block rounded-lg px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${warna}`}>{children}</span>;
export function LencanaKeadaan({ keadaan, sampai }) {
  const [teks, warna] = KEADAAN[keadaan] || KEADAAN.tanpa;
  const n = keadaan === 'hampir' && sampai ? selisihHari(sampai) : null;
  return <Lencana warna={warna}>{n === null ? (keadaan === 'gratis' && sampai ? 'Masa gratis' : teks) : n <= 0 ? 'Habis hari ini' : `Habis ${n} hari lagi`}</Lencana>;
}

export function Hero({ label, judul, angka = [], children }) {
  return (
    <div className="sa-hero rounded-2xl p-5 sm:px-6 mb-4 flex flex-wrap items-center gap-x-7 gap-y-4">
      <div className="flex-1 min-w-[200px]">
        <p className="text-sm font-semibold">{label}</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">{judul}</h1>
      </div>
      {angka.length > 0 && (
        <div className="flex flex-wrap gap-x-7 gap-y-2">
          {angka.map(([n, teks]) => <div key={teks}><p className="text-xl font-extrabold leading-tight">{n}</p><p className="text-sm">{teks}</p></div>)}
        </div>
      )}
      {children && <div className="flex flex-wrap gap-2 w-full sm:w-auto">{children}</div>}
    </div>
  );
}

export const TombolHero = ({ children, ...p }) => <button type="button" className="btn justify-center flex-1 sm:flex-none whitespace-nowrap bg-sky-700 text-white hover:bg-sky-800 dark:bg-sky-100 dark:text-sky-900 dark:hover:bg-white" {...p}>{children}</button>;

export const Halaman = ({ children }) => <div className="animate-fade-in-up max-w-6xl pb-24 lg:pb-0">{children}</div>;

export function Muat({ gagal, onUlang }) {
  if (!gagal) return <Loader />;
  return (
    <div className="card text-center py-8">
      <p className={`text-sm mb-3 ${TEKS}`}>Data gagal dimuat. Periksa internet Anda.</p>
      <button type="button" className="btn btn-primary mx-auto" onClick={onUlang}>Coba lagi</button>
    </div>
  );
}

export const Cari = ({ nilai, onUbah, teks }) => (
  <label className="relative block">
    <Search size={16} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${REDUP}`} />
    <input className="input" style={{ paddingLeft: 38 }} value={nilai} onChange={e => onUbah(e.target.value)} placeholder={teks} aria-label={teks} />
  </label>
);

export const Saringan = ({ pilihan, nilai, onUbah }) => (
  <div className="flex gap-1.5 overflow-x-auto filter-scroll pb-1">
    {pilihan.map(([k, teks]) => (
      <button key={k} type="button" aria-pressed={nilai === k} onClick={() => onUbah(k)}
        className={`rounded-lg px-3 py-1.5 text-sm font-bold whitespace-nowrap ${nilai === k ? 'bg-blue-600 text-white' : `${REDUP} bg-slate-100 dark:bg-slate-700`}`}>{teks}</button>
    ))}
  </div>
);

export const Inisial = ({ nama = '' }) => (
  <span className="w-10 h-10 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center font-extrabold text-sm flex-shrink-0" aria-hidden="true">
    {nama.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join('') || '?'}
  </span>
);

// Pilihan disimpan di alamat (?pilih=), supaya tombol kembali di HP kembali ke daftar.
export function usePilihan(rows) {
  const [params, setParams] = useSearchParams();
  const id = params.get('pilih');
  const dipilih = rows.find(r => String(r.id) === id);
  const pilih = (baru) => setParams(p => {
    const n = new URLSearchParams(p);
    if (baru) n.set('pilih', baru); else n.delete('pilih');
    return n;
  }, { replace: !!id });
  return { terpilih: dipilih || rows[0] || null, buka: !!dipilih, pilih };
}

// rows: [{ id, judul, sub, kanan }]. Di HP daftar dan rincian tampil bergantian.
export function DaftarRincian({ rows, pilihan, atas, kosong, children }) {
  const { terpilih, buka, pilih } = pilihan;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(260px,350px)_minmax(0,1fr)] gap-4 items-start">
      <div className={`card !p-2 ${buka ? 'hidden lg:block' : ''}`}>
        {atas && <div className="p-2 space-y-2.5">{atas}</div>}
        <div className="lg:max-h-[620px] overflow-y-auto">
          {rows.length === 0 && <p className={`text-sm text-center py-8 px-4 ${REDUP}`}>{kosong}</p>}
          {rows.map(r => (
            <button key={r.id} type="button" onClick={() => pilih(String(r.id))} aria-current={terpilih?.id === r.id}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left ${terpilih?.id === r.id ? 'lg:bg-sky-100 lg:dark:bg-sky-900/60' : 'hover:bg-sky-50 dark:hover:bg-slate-700'}`}>
              <Inisial nama={r.judul} />
              <span className="flex-1 min-w-0">
                <span className={`block text-sm font-bold break-words ${TEKS}`}>{r.judul}</span>
                <span className={`block text-xs break-words ${REDUP}`}>{r.sub}</span>
              </span>
              {r.kanan}
            </button>
          ))}
        </div>
      </div>
      <div className={buka ? '' : 'hidden lg:block'}>
        {buka && <button type="button" className="btn btn-outline bg-white dark:bg-slate-800 mb-3 lg:hidden" onClick={() => pilih(null)}><ArrowLeft size={16} /> Kembali ke daftar</button>}
        {terpilih && <div className="card">{children}</div>}
      </div>
    </div>
  );
}

export const JudulRincian = ({ judul, sub, kanan }) => (
  <div className="flex flex-wrap items-start justify-between gap-3">
    <div className="min-w-0">
      <h2 className={`text-xl font-extrabold break-words ${TEKS}`}>{judul}</h2>
      {sub && <p className={`text-sm break-words ${REDUP}`}>{sub}</p>}
    </div>
    {kanan}
  </div>
);

export const Angka = ({ data }) => (
  <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 my-4">
    {data.map(([label, nilai]) => (
      <div key={label} className="rounded-xl bg-sky-50 dark:bg-slate-700/60 px-3.5 py-3">
        <dt className={`text-xs ${REDUP}`}>{label}</dt>
        <dd className={`font-extrabold text-[15px] break-words ${TEKS}`}>{nilai}</dd>
      </div>
    ))}
  </dl>
);

export function TombolWA({ telepon, pesan, teks = 'Hubungi lewat WA' }) {
  const angka = String(telepon || '').replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');
  if (angka.length < 10) return <p className={`text-sm self-center ${REDUP}`}>Nomor WA belum diisi</p>;
  return (
    <a className="btn justify-center bg-green-700 text-white hover:bg-green-800" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${angka}?text=${encodeURIComponent(pesan)}`}>
      <MessageCircle size={16} /> {teks}
    </a>
  );
}

// isian: [{ k, label, tipe, pilihan, placeholder, maks, angka, nonaktif, ket, ubah, ikut, bila }]. ket boleh fungsi dari isi formulir.
// ikut: isian lain yang berubah bersama isian ini.
export function ModalIsian({ judul, isian, awal, tombol = 'Simpan', onSimpan, onClose }) {
  const [form, setForm] = useState(awal);
  const [proses, setProses] = useState(false);
  const sedang = useRef(false); // tombol tertekan dua kali tidak boleh menyimpan dua kali
  const kirim = async (e) => {
    e.preventDefault();
    if (sedang.current) return;
    sedang.current = true;
    setProses(true);
    try { const pesan = await onSimpan(form); if (pesan) toast.success(pesan); onClose(); }
    catch (err) { toast.error(err.response ? pesanGagal(err) : err.isian || 'Gagal menyimpan. Periksa internet lalu coba lagi.'); setProses(false); sedang.current = false; }
  };
  return (
    <Modal open onClose={onClose} title={judul} size="sm">
      <form onSubmit={kirim} className="space-y-3">
        {isian.filter(i => !i.bila || i.bila(form)).map(i => {
          const p = { id: `isian-${i.k}`, className: 'input', value: form[i.k] ?? '', disabled: i.nonaktif, onChange: e => setForm(f => ({ ...f, [i.k]: i.ubah ? i.ubah(e.target.value) : e.target.value, ...i.ikut?.(e.target.value) })) };
          return (
            <div key={i.k}>
              <label className="label" htmlFor={p.id}>{i.label}</label>
              {i.pilihan ? <select {...p}>{i.pilihan.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
                : <input {...p} type={i.tipe || 'text'} inputMode={i.angka ? 'numeric' : undefined} maxLength={i.maks} placeholder={i.placeholder} autoComplete={i.tipe === 'password' ? 'new-password' : 'off'} />}
              {i.ket && <p className="text-xs text-slate-600 mt-1">{typeof i.ket === 'function' ? i.ket(form) : i.ket}</p>}
            </div>
          );
        })}
        <button className="btn btn-primary w-full justify-center" disabled={proses}>{proses ? 'Menyimpan...' : tombol}</button>
      </form>
    </Modal>
  );
}
// Dilempar dari onSimpan untuk pesan isian yang salah.
export const salahIsi = (teks) => Object.assign(new Error(teks), { isian: teks });

import React, { useCallback, useEffect, useState } from 'react';
import {
  Calculator, ChevronDown, Combine, PlusCircle, Clock, Fingerprint, Package, Receipt,
  RefreshCw, ShoppingCart, Star, Users, Wallet, Wallet2, Wrench,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { fiturAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import TeksKasirOwner from '../components/TeksKasirOwner';
import { Loader, PageHeader } from '../components/UI';
import { formatRupiah } from '../utils/helpers';
import { CARD_BG, PANEL_STYLE } from '../utils/ownerTheme';

// [ikon, nama, keterangan saat menyala, keterangan saat mati]
const FITUR = {
  produk: [Calculator,  'Closing produk',      'Hitung stok saat tutup toko',              'Closing hanya menghitung kas, stok tidak dihitung'],
  plus:   [PlusCircle,  'Pisahkan uang plus',  'Uang lebih disimpan terpisah dari kas',     'Uang lebih langsung masuk kas tunai'],
  shift:  [Clock,       'Closing per shift',   'Bisa closing beberapa kali sehari',         'Closing sekali sehari, closing ulang hanya oleh Anda'],
  grosir: [Package,     'Mode grosir',         'Harga grosir tampil di kasir',              'Harga dan menu grosir disembunyikan'],
  hutang: [Receipt, 'Hutang piutang',      'Kasir bisa mencatat utang pelanggan',       'Utang baru ditutup, utang lama tetap bisa dilunasi'],
  poin:   [Star,        'Poin member',         'Pelanggan mendapat poin',                   'Poin berhenti, poin pelanggan tetap tersimpan'],
  servis: [Wrench,      'Service HP',          'Terima dan kelola servis',                  'Servis baru ditutup, yang belum selesai tetap bisa dibuka'],
  servisGabung: [Combine, 'Gabungkan uang servis', 'Digabung: masuk Kas Tunai atau akun QRIS/transfer, omset, laba, dan closing retail', 'Terpisah: hanya dicatat tunai di Keuangan Servis'],
  absen:  [Fingerprint, 'Absen karyawan',      'Karyawan absen lewat aplikasi',             'Dianggap masuk penuh, hari tidak masuk Anda isi di slip gaji'],
};
const KELOMPOK = [
  ['Closing', ['produk', 'plus', 'shift']],
  ['Penjualan', ['grosir', 'hutang', 'poin']],
  ['Layanan dan tim', ['servis', 'servisGabung', 'absen']],
];
// [nama, keterangan untuk admin, keterangan untuk karyawan]. null = tidak pernah bisa.
const IZIN = {
  laba:    ['Lihat laba', 'Laba di Dashboard dan Laporan', null],
  modal:   ['Lihat harga modal', 'Saat input belanja, modal tetap tampil', 'Saat input belanja, modal tetap tampil'],
  koreksi: ['Koreksi saldo', 'Mengubah angka saldo akun', null],
  batal:   ['Batalkan transaksi', 'Termasuk transaksi hari sebelumnya', 'Hanya transaksi hari itu'],
  edit:    ['Edit nominal transaksi', 'Termasuk transaksi hari sebelumnya', 'Hanya transaksi hari itu'],
  transfer: ['Transfer antar cabang', 'Mengirim barang dan saldo dari cabangnya sendiri', null],
  jadwal:  ['Atur jadwal karyawan', 'Shift dan hari libur di cabangnya. Jam shift tetap Anda yang mengatur', null],
};
const KARTU = { background: CARD_BG, border: '1px solid #fff', borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' };

// nilai: true | false | 'mixed' (menyala di sebagian cabang)
function Saklar({ nilai, label, ...rest }) {
  const latar = nilai === true ? '#16a34a' : nilai ? '#d97706' : '#94a3b8';
  return (
    <button type="button" role="switch" aria-checked={nilai} aria-label={label} {...rest}
      className="flex items-center justify-center flex-shrink-0 rounded-full disabled:cursor-not-allowed disabled:opacity-60" style={{ width: 52, height: 44 }}>
      <span className="relative block rounded-full transition-colors" style={{ width: 48, height: 28, background: latar }}>
        <span className="absolute rounded-full bg-white transition-all" style={{ width: 22, height: 22, top: 3, left: nilai === true ? 23 : nilai ? 13 : 3 }} />
      </span>
    </button>
  );
}

const Tanda = ({ children }) => <span className="inline-block rounded-lg px-2.5 py-1.5 mr-1.5 mb-1.5 text-xs font-bold" style={{ background: '#dbeafe', color: '#1e40af' }}>{children}</span>;
const Judul = ({ children }) => <h4 className="text-sm font-bold text-slate-800 mt-3.5 mb-2 first:mt-0">{children}</h4>;
const Layar = ({ children }) => <div className="bg-white p-3.5" style={{ border: '6px solid #1e293b', borderRadius: 26 }}>{children}</div>;

function PratinjauKasir({ data, cabang }) {
  const id = cabang._id;
  const f = data.fitur[id];
  const menu = [
    [ShoppingCart, 'Transaksi'], [Package, 'Stok'], (f.servis || data.sisa.servis[id]) && [Wrench, 'Service HP'], [Wallet, 'Saldo'],
    [Calculator, 'Closing'], [Wallet2, 'Keuangan'], [Fingerprint, f.absen ? 'Absensi' : 'Slip Gaji'], [Users, 'Pelanggan'],
  ].filter(Boolean);
  return (
    <>
      <h3 className="text-sm font-bold text-slate-800 mb-2 break-words">Yang dilihat kasir {cabang.nama}</h3>
      <Layar>
        <Judul>Menu</Judul>
        <div className="grid grid-cols-2 gap-x-1">
          {menu.map(([Ikon, nama]) => (
            <span key={nama} className="flex items-center gap-2 py-1.5 text-sm font-semibold text-slate-700 min-w-0"><Ikon size={16} className="flex-shrink-0" style={{ color: '#8b1a6b' }} /><span className="truncate">{nama}</span></span>
          ))}
        </div>
        <Judul>Di kasir</Judul>
        {['Tunai', 'QRIS', 'Transfer', f.hutang && 'Hutang', f.grosir && 'Mode grosir', f.poin && 'Tukar poin'].filter(Boolean).map(t => <Tanda key={t}>{t}</Tanda>)}
        <Judul>Di closing</Judul>
        {['Hitung kas', f.produk && 'Hitung stok', f.shift ? 'Pilih shift' : 'Sekali sehari'].filter(Boolean).map(t => <Tanda key={t}>{t}</Tanda>)}
      </Layar>
    </>
  );
}

function PratinjauIzin({ peran, izin }) {
  const admin = peran === 'admin';
  const tombol = [izin.koreksi && 'Koreksi saldo', izin.batal && 'Batalkan', izin.edit && 'Edit nominal', izin.transfer && 'Transfer cabang', izin.jadwal && 'Atur jadwal'].filter(Boolean);
  return (
    <>
      <h3 className="text-sm font-bold text-slate-800 mb-2">Yang dilihat {peran} <span className="font-medium text-slate-600">(angka contoh)</span></h3>
      <Layar>
        {admin && (
          <>
            <Judul>Dashboard</Judul>
            <div className="grid gap-2" style={{ gridTemplateColumns: '3fr 2fr' }}>
              <span className="rounded-xl p-2.5 bg-slate-100 text-xs text-slate-600">Omset hari ini<b className="block text-sm text-slate-800 whitespace-nowrap">Rp 4.250.000</b></span>
              <span className="rounded-xl p-2.5 bg-slate-100 text-xs text-slate-600">Transaksi<b className="block text-sm text-slate-800">86</b></span>
              {izin.laba && <span className="rounded-xl p-2.5 text-xs col-span-2" style={{ background: '#dcfce7', color: '#14532d' }}>Laba hari ini<b className="block text-sm">Rp 350.000</b></span>}
            </div>
          </>
        )}
        <Judul>Stok</Judul>
        <div className="rounded-xl p-2.5 bg-slate-50 text-xs text-slate-600">
          <b className="block text-sm text-slate-800">Voucher Tri 6 GB</b>Jual Rp 12.000, sisa 24
          {izin.modal && <span className="block">Modal Rp 10.500</span>}
        </div>
        <Judul>Tombol yang tersedia</Judul>
        {tombol.length ? tombol.map(t => <Tanda key={t}>{t}</Tanda>)
          : <p className="text-xs text-slate-600">Tidak ada. {admin ? 'Koreksi, batal, dan edit hanya oleh Anda.' : 'Batal dan edit minta ke admin atau Anda.'}</p>}
      </Layar>
    </>
  );
}

function BarisFitur({ k, data, cabang, terbuka, onBuka, onUbah, sibuk }) {
  const [Ikon, nama, ketNyala, ketMati] = FITUR[k];
  const nyala = cabang.filter(c => data.fitur[c._id][k]).length;
  const nilai = nyala === cabang.length ? true : nyala ? 'mixed' : false;
  const terkunci = (c) => k === 'plus' && data.fitur[c._id].produk;
  const kunciSemua = cabang.every(terkunci);
  const banyak = cabang.length > 1;

  // Pekerjaan lama yang masih harus dituntaskan setelah fiturnya mati
  const jumlah = (isi, mati) => cabang.reduce((s, c) => s + (mati(data.fitur[c._id]) ? isi[c._id] || 0 : 0), 0);
  const servis = k === 'servis' && jumlah(data.sisa.servis, f => !f.servis);
  const hutang = k === 'hutang' && jumlah(data.sisa.hutang, f => !f.hutang);
  const plus = k === 'plus' && jumlah(data.sisa.plus, f => !f.produk);

  return (
    <div className="flex flex-wrap items-center gap-x-3 px-3.5 sm:px-4 py-3" style={{ borderTop: '1px solid #f3dcec' }}>
      <span className="grid place-items-center flex-shrink-0 rounded-xl" style={{ width: 40, height: 40, ...(nilai ? { background: '#f3e8ff', color: '#6d28d9' } : { background: '#e2e8f0', color: '#475569' }) }}><Ikon size={19} /></span>
      <div className="flex-1 min-w-0">
        <b className="block text-sm text-slate-800">{nama}</b>
        <span className="block text-xs text-slate-600">{nilai ? ketNyala : ketMati}</span>
        {k === 'servisGabung' && <span className="block text-xs text-slate-600">Berlaku untuk servis dan catatan sesudah diubah. Yang lama tidak dipindahkan.</span>}
        {servis > 0 && <span className="block text-xs font-semibold text-amber-800">{servis} servis belum selesai, menunya hilang setelah semua beres</span>}
        {hutang > 0 && <span className="block text-xs font-semibold text-amber-800">{hutang} utang lama belum lunas</span>}
        {plus > 0 && <span className="block text-xs font-semibold text-amber-800">Uang plus {formatRupiah(plus)} belum disetor. Setor lewat Closing Cash.</span>}
        {kunciSemua ? <span className="block text-xs font-semibold text-amber-800">Terkunci selama Closing produk menyala</span> : banyak && (
          <button type="button" className="inline-flex items-center gap-1 py-1.5 text-xs font-bold text-blue-700" aria-expanded={terbuka} onClick={onBuka}>
            {nilai === true ? 'Semua cabang' : nilai ? `Menyala di ${nyala} dari ${cabang.length} cabang` : 'Mati di semua cabang'}
            <ChevronDown size={14} className={terbuka ? 'rotate-180' : ''} />
          </button>
        )}
      </div>
      <Saklar nilai={nilai} label={nama} disabled={sibuk || cabang.some(terkunci)} onClick={() => onUbah(k, nilai !== true)} />
      {terbuka && banyak && !kunciSemua && (
        <div className="w-full mt-2 bg-white rounded-xl pl-3.5 pr-1" style={{ border: '1px solid #f1dcea' }}>
          {cabang.map((c, i) => (
            <div key={c._id} className="flex items-center gap-2" style={i ? { borderTop: '1px solid #f6e8f1' } : undefined}>
              <span className="flex-1 min-w-0 text-sm font-semibold text-slate-700 truncate">{c.nama}{terkunci(c) && <span className="font-medium text-amber-800">, terkunci</span>}</span>
              <Saklar nilai={data.fitur[c._id][k]} label={`${nama} ${c.nama}`} disabled={sibuk || terkunci(c)} onClick={() => onUbah(k, !data.fitur[c._id][k], c._id)} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OwnerFiturPage() {
  const { segarkanFitur } = useAuth();
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [tab, setTab] = useState('fitur');
  const [peran, setPeran] = useState('admin');
  const [buka, setBuka] = useState('');
  const [pilihan, setPilihan] = useState(null); // id cabang yang diatur, 'semua', atau null = belum dipilih

  const muat = useCallback(() => {
    setGagal(false);
    fiturAPI.baca().then(r => setData(r.data.data)).catch(() => setGagal(true));
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const kirim = async (janji, pesan) => {
    setSibuk(true);
    try { setData((await janji()).data.data); segarkanFitur(true); if (pesan) toast.success(pesan); }
    catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan, coba lagi'); }
    setSibuk(false);
  };

  const aktif = data?.cabang.filter(c => c.isActive) || [];
  const cabang = aktif.length ? aktif : data?.cabang || [];
  // Saklar hanya mengenai cabang yang dipilih. "Semua cabang" harus dipilih sendiri.
  const semua = cabang.length > 1 && pilihan === 'semua';
  const satu = semua ? null : cabang.find(c => c._id === pilihan) || cabang[0];

  const pilihTab = (nilai, ubah, daftar) => (
    <div className="flex gap-1 p-1 rounded-xl bg-white/70 border border-white w-full sm:w-max mb-4">
      {daftar.map(([k, nama]) => (
        <button key={k} type="button" aria-pressed={nilai === k} onClick={() => ubah(k)}
          className="flex-1 sm:flex-none px-2 sm:px-4 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap"
          style={nilai === k ? { background: '#2563eb', color: '#fff' } : { color: '#475569' }}>{nama}</button>
      ))}
    </div>
  );

  let isi = <Loader />;
  if (gagal) isi = (
    <div className="text-center" style={{ ...PANEL_STYLE, padding: 32 }}>
      <p className="text-sm text-slate-600 mb-3">Pengaturan gagal dimuat.</p>
      <button type="button" className="btn btn-outline mx-auto" onClick={muat}><RefreshCw size={14} /> Coba lagi</button>
    </div>
  );
  else if (data && !cabang.length) isi = <p className="text-sm text-slate-600 text-center" style={{ ...PANEL_STYLE, padding: 32 }}>Tambah cabang dulu di menu Cabang.</p>;
  else if (data) isi = (
    <>
      {pilihTab(tab, setTab, [['fitur', 'Fitur toko'], ['izin', 'Izin karyawan'], ['teks', 'Teks kasir']])}
      {tab === 'fitur' && cabang.length > 1 && (
        <label className="block mb-3.5 px-3.5 sm:px-4 py-3" style={KARTU}>
          <span className="block text-sm font-bold text-slate-800 mb-1.5">Atur untuk cabang</span>
          <select className="input w-full" value={semua ? 'semua' : satu._id} onChange={e => { setPilihan(e.target.value); setBuka(''); }}>
            {cabang.map(c => <option key={c._id} value={c._id}>{c.nama}</option>)}
            <option value="semua">Semua cabang sekaligus</option>
          </select>
          <span className="block text-xs text-slate-600 mt-1.5">{semua ? 'Setiap saklar di bawah berlaku untuk semua cabang.' : `Saklar di bawah hanya mengubah ${satu.nama}. Cabang lain tidak ikut berubah.`}</span>
        </label>
      )}
      {tab === 'teks' ? <TeksKasirOwner kartu={KARTU} /> : (
      <div className={`flex ${tab === 'fitur' ? 'flex-col' : 'flex-col-reverse'} lg:flex-row gap-4 lg:items-start`}>
        <div className="flex-1 min-w-0">
          {tab === 'fitur' ? KELOMPOK.map(([judul, daftar]) => (
            <section key={judul} className="mb-3.5 overflow-hidden" style={KARTU}>
              <h3 className="text-sm font-bold px-3.5 sm:px-4 pt-3 pb-2" style={{ color: '#8b1a6b' }}>{judul}</h3>
              {daftar.map(k => (
                <BarisFitur key={k} k={k} data={data} cabang={semua ? cabang : [satu]} sibuk={sibuk} terbuka={buka === k} onBuka={() => setBuka(b => (b === k ? '' : k))}
                  onUbah={(f, nyala, id) => {
                    const kena = id || satu?._id;
                    kirim(() => fiturAPI.saklar(f, nyala, kena), `${FITUR[f][1]} ${nyala ? 'menyala' : 'mati'} di ${cabang.find(c => c._id === kena)?.nama || 'semua cabang'}`);
                  }} />
              ))}
            </section>
          )) : (
            <>
              {pilihTab(peran, setPeran, [['admin', 'Admin'], ['karyawan', 'Karyawan']])}
              <section className="overflow-hidden" style={KARTU}>
                {Object.entries(IZIN).filter(([, v]) => peran === 'admin' || v[2]).map(([k, v], i) => (
                  <div key={k} className="flex items-center gap-3 px-3.5 sm:px-4 py-3" style={i ? { borderTop: '1px solid #f3dcec' } : undefined}>
                    <span className="flex-1 min-w-0"><b className="block text-sm text-slate-800">{v[0]}</b><span className="block text-xs text-slate-600">{peran === 'admin' ? v[1] : v[2]}</span></span>
                    <Saklar nilai={data.izin[peran][k]} label={`${v[0]} ${peran}`} disabled={sibuk} onClick={() => kirim(() => fiturAPI.izin(peran, k, !data.izin[peran][k]))} />
                  </div>
                ))}
              </section>
              <p className="text-xs text-slate-600 mt-2.5">Berlaku di semua cabang.{peran === 'karyawan' && ' Karyawan tidak pernah bisa melihat laba, mengoreksi saldo, atau mengirim ke cabang lain. Menerima barang kiriman tetap bisa.'}</p>
            </>
          )}
        </div>
        <div className="w-full lg:w-[300px] flex-shrink-0 lg:sticky lg:top-20">
          {tab === 'fitur' ? <PratinjauKasir data={data} cabang={satu || cabang[0]} /> : <PratinjauIzin peran={peran} izin={data.izin[peran]} />}
        </div>
      </div>
      )}
    </>
  );

  return (
    <div className="animate-fade-in-up min-w-0 pb-24 lg:pb-0" style={{ maxWidth: 1100 }}>
      <PageHeader title="Fitur & Izin" subtitle="Mematikan saklar tidak menghapus data. Nyalakan lagi, semuanya kembali." />
      {isi}
    </div>
  );
}

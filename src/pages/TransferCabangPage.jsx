import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeftRight, Minus, Plus, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { transferCabangAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ConfirmDialog, EmptyState, Loader, Modal, PageHeader, Pagination, RupiahInput, SearchInput } from '../components/UI';
import FormTerimaBarang from '../components/FormTerimaBarang';
import { formatDateTime, formatRupiah } from '../utils/helpers';

const KARTU = 'rounded-2xl p-4 sm:p-5 mb-4 min-w-0 border border-white dark:border-slate-700 shadow-sm kartu-transfer';
const PER_HALAMAN = 30;
const pesanGalat = (err, bawaan) => err.response?.data?.message || bawaan;
const kunciBaru = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
const jumlahBarang = (t) => t.items.reduce((s, i) => s + i.jumlah, 0);
const sama = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

const STATUS = {
  dikirim: ['Belum diterima', 'bg-amber-100 text-amber-800'],
  selesai: ['Selesai', 'bg-green-100 text-green-800'],
  batal:   ['Dibatalkan', 'bg-slate-200 text-slate-700'],
};
function lencana(t) {
  if (t.status !== 'kurang') return STATUS[t.status];
  const kurang = jumlahBarang(t) - t.items.reduce((s, i) => s + (i.diterima || 0), 0);
  const akhir = { kembali: ', dikembalikan', hilang: ', dicatat hilang' }[t.putusan] || '';
  return [`Kurang ${kurang}${akhir}`, t.putusan ? 'bg-slate-200 text-slate-700' : 'bg-red-100 text-red-800'];
}

function Kotak({ angka, ket, warna = 'text-slate-800 dark:text-slate-100' }) {
  return (
    <div className="rounded-xl border border-pink-100 dark:border-slate-600 bg-white dark:bg-slate-800 px-1.5 py-2 text-center min-w-0">
      <strong className={`block text-xl font-extrabold leading-tight ${warna}`}>{angka}</strong>
      <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">{ket}</span>
    </div>
  );
}

function BarisBarang({ b, jumlah, onJumlah }) {
  const { stok, tujuan } = b;
  const isiTujuan = tujuan?.stok || 0;
  const ubah = (n) => onJumlah(b._id, Math.max(0, Math.min(stok, n)));
  const tombol = 'w-11 h-11 grid place-items-center text-blue-700 dark:text-blue-300 disabled:text-slate-400 disabled:cursor-not-allowed flex-shrink-0';
  const menipis = (n) => (n <= b.minStok ? 'text-red-700 dark:text-red-400' : undefined);
  return (
    <li className="py-3.5 border-t border-pink-100 dark:border-slate-700">
      <div className="flex justify-between gap-3 mb-2">
        <b className="text-sm text-slate-800 dark:text-slate-100 break-words min-w-0">{b.nama}</b>
        {b.modal !== null && <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap pt-0.5">modal {formatRupiah(b.modal)}</span>}
      </div>
      {tujuan?.bentrok
        ? <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">Kode {b.kode} di cabang tujuan dipakai produk lain, jadi barang ini belum bisa dikirim.</p>
        : (
          <div className="grid items-center gap-2 sm:gap-3.5" style={{ gridTemplateColumns: 'minmax(0,1fr) auto minmax(0,1fr)' }}>
            <Kotak angka={stok - jumlah} ket={jumlah ? `tadinya ${stok}` : 'stok'} warna={menipis(stok - jumlah)} />
            <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 overflow-hidden">
              <button type="button" className={tombol} disabled={jumlah <= 0} onClick={() => ubah(jumlah - 1)} aria-label={`Kurangi ${b.nama}`}><Minus size={16} /></button>
              <input inputMode="numeric" aria-label={`Jumlah ${b.nama}`} value={jumlah} onFocus={e => e.target.select()}
                onChange={e => ubah(Number(e.target.value.replace(/\D/g, '').slice(0, 6)) || 0)}
                className="w-10 h-11 text-center font-extrabold bg-transparent text-slate-800 dark:text-slate-100 outline-none focus:bg-blue-50 dark:focus:bg-slate-700" />
              <button type="button" className={tombol} disabled={jumlah >= stok} onClick={() => ubah(jumlah + 1)} aria-label={`Tambah ${b.nama}`}><Plus size={16} /></button>
            </div>
            <Kotak angka={isiTujuan + jumlah} ket={jumlah ? `tadinya ${isiTujuan}` : tujuan ? 'stok' : 'belum ada'}
              warna={jumlah ? 'text-green-700 dark:text-green-400' : menipis(isiTujuan)} />
          </div>
        )}
      {tujuan && !tujuan.bentrok && !sama(tujuan.nama, b.nama) && (
        <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 mt-2">Di cabang tujuan, kode {b.kode} bernama “{tujuan.nama}”. Pastikan barangnya sama.</p>
      )}
    </li>
  );
}

function FormSaldo({ isi, dari, ke, onKirim, sibuk }) {
  const [akunDari, setAkunDari] = useState('');
  const [akunKe, setAkunKe] = useState('');
  const [nominal, setNominal] = useState('');
  const [biaya, setBiaya] = useState('');
  const a = isi.akunDari.find(x => x._id === akunDari);
  // Tujuan mengikuti akun yang sama, kecuali dipilih sendiri.
  const pasangan = a && (isi.akunKe.find(x => x.akunId === a.akunId) || isi.akunKe.find(x => sama(x.namaAkun, a.namaAkun)));
  const b = isi.akunKe.find(x => x._id === akunKe) || pasangan;
  const n = Number(nominal) || 0, by = Number(biaya) || 0;
  const kurang = a && n + by > a.saldo;
  const label = 'text-xs font-bold text-slate-600 dark:text-slate-300 block min-w-0';
  const kotak = (nama, akun, sesudah) => (
    <div className="rounded-xl border border-pink-100 dark:border-slate-600 bg-white dark:bg-slate-800 p-3 min-w-0">
      <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300 break-words">{nama}, {akun.namaAkun}</span>
      {akun.saldo === null ? <b className="text-sm text-green-700 dark:text-green-400">bertambah {formatRupiah(n)}</b> : (
        <>
          <strong className={`block text-sm sm:text-base font-extrabold whitespace-nowrap ${sesudah < 0 ? 'text-red-700 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'}`}>{formatRupiah(sesudah)}</strong>
          <span className="block text-xs text-slate-600 dark:text-slate-300">tadinya {formatRupiah(akun.saldo)}</span>
        </>
      )}
    </div>
  );
  return (
    <form onSubmit={e => { e.preventDefault(); onKirim({ akunDari: a._id, akunKe: b._id, nominal: n, biaya: by }, `${a.namaAkun} ${formatRupiah(n)}`); }}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <label className={label}>Dari akun
          <select className="input mt-1" value={akunDari} onChange={e => { setAkunDari(e.target.value); setAkunKe(''); }}>
            <option value="">Pilih akun</option>
            {isi.akunDari.map(x => <option key={x._id} value={x._id}>{x.namaAkun} ({formatRupiah(x.saldo)})</option>)}
          </select>
        </label>
        <label className={label}>Ke akun
          <select className="input mt-1" value={b?._id || ''} onChange={e => setAkunKe(e.target.value)}>
            <option value="">Pilih akun</option>
            {isi.akunKe.map(x => <option key={x._id} value={x._id}>{x.namaAkun}</option>)}
          </select>
        </label>
        <label className={label}>Nominal<div className="mt-1"><RupiahInput value={nominal} onChange={setNominal} /></div></label>
        <label className={label}>Biaya admin, kalau ada<div className="mt-1"><RupiahInput value={biaya} onChange={setBiaya} /></div></label>
      </div>
      {a && b && n > 0 && <div className="grid grid-cols-2 gap-2.5 mb-3">{kotak(dari.nama, a, a.saldo - n - by)}{kotak(ke.nama, b, (b.saldo || 0) + n)}</div>}
      {kurang
        ? <p className="rounded-xl bg-red-100 text-red-800 text-sm font-bold px-3.5 py-2.5 mb-3">Saldo {a.namaAkun} di {dari.nama} tidak cukup.</p>
        : <p className="rounded-xl bg-blue-50 text-blue-900 text-sm px-3.5 py-2.5 mb-3">KonterA hanya mencatat. Uang aslinya tetap Anda kirim sendiri.</p>}
      <button type="submit" className="btn btn-primary w-full justify-center py-3" disabled={sibuk || !a || !b || !n || kurang}>Catat transfer saldo</button>
    </form>
  );
}

function BarisRiwayat({ t, onAksi }) {
  const [buka, setBuka] = useState(false);
  const [teks, warna] = lencana(t);
  const barang = t.jenis === 'barang';
  const aksi = 'text-sm font-bold py-2 pr-4';
  return (
    <li className="py-3 border-t border-pink-100 dark:border-slate-700 first:border-0">
      <div className="flex justify-between items-start gap-2.5">
        <b className="text-sm text-slate-800 dark:text-slate-100 break-words min-w-0">{t.dariNama} ke {t.keNama}</b>
        <span className={`text-xs font-bold rounded-full px-2.5 py-1 flex-shrink-0 ${warna}`}>{teks}</span>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 break-words">
        {barang ? `${jumlahBarang(t)} barang${t.nilai !== null ? `, modal ${formatRupiah(t.nilai)}` : ''}`
          : `${sama(t.akunDariNama, t.akunKeNama) ? t.akunDariNama : `${t.akunDariNama} ke ${t.akunKeNama}`} ${formatRupiah(t.nilai)}${t.biaya ? `, biaya ${formatRupiah(t.biaya)}` : ''}`}
        {' · '}{formatDateTime(t.createdAt)} · {t.olehNama}
      </p>
      {buka && (
        <ul className="mt-2 rounded-xl bg-white dark:bg-slate-800 border border-pink-100 dark:border-slate-600 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 space-y-1">
          {t.items.map(i => (
            <li key={i._id} className="flex justify-between gap-3">
              <span className="break-words min-w-0">{i.nama}</span>
              <b className="whitespace-nowrap">{i.diterima === null ? i.jumlah : `${i.diterima} dari ${i.jumlah}`}</b>
            </li>
          ))}
          {t.diterimaNama && <li className="text-xs text-slate-600 dark:text-slate-300">Diterima {t.diterimaNama}, {formatDateTime(t.diterimaPada)}</li>}
          {t.dibatalkanNama && <li className="text-xs text-slate-600 dark:text-slate-300">Dibatalkan {t.dibatalkanNama}</li>}
        </ul>
      )}
      <div className="flex flex-wrap">
        {barang && <button type="button" className={`${aksi} text-blue-700 dark:text-blue-300`} aria-expanded={buka} onClick={() => setBuka(v => !v)}>{buka ? 'Tutup daftar' : 'Lihat barang'}</button>}
        {t.bisaPutus && <button type="button" className={`${aksi} text-red-700 dark:text-red-400`} onClick={() => onAksi('putus', t)}>Putuskan yang kurang</button>}
        {t.bisaTerima && <button type="button" className={`${aksi} text-green-700 dark:text-green-400`} onClick={() => onAksi('terima', t)}>Terima</button>}
        {t.bisaBatal && <button type="button" className={`${aksi} text-red-700 dark:text-red-400`} onClick={() => onAksi('batal', t)}>Batalkan</button>}
      </div>
    </li>
  );
}

export default function TransferCabangPage() {
  const { isOwner } = useAuth();
  const [cabang, setCabang] = useState(null);
  const [tetap, setTetap] = useState(null); // admin selalu mengirim dari cabangnya sendiri
  const [dari, setDari] = useState('');
  const [ke, setKe] = useState('');
  const [jenis, setJenis] = useState('barang');
  const [isi, setIsi] = useState(null);
  const [gagal, setGagal] = useState('');
  const [jumlah, setJumlah] = useState({});
  const [cari, setCari] = useState('');
  const [batas, setBatas] = useState(PER_HALAMAN);
  const [riwayat, setRiwayat] = useState(null);
  const [page, setPage] = useState(1);
  const [aksi, setAksi] = useState(null); // { apa: 'kirim' | 'batal' | 'terima' | 'putus', t }
  const [sibuk, setSibuk] = useState(false);
  const kunci = useRef(kunciBaru());
  const urutan = useRef(0);

  const muatCabang = useCallback(async () => {
    setGagal('');
    try {
      const { data, dariTetap } = (await transferCabangAPI.cabang()).data;
      setCabang(data); setTetap(dariTetap);
      const asal = dariTetap || data[0]?._id || '';
      setDari(asal);
      setKe(data.find(c => c._id !== asal)?._id || '');
    } catch (err) { setGagal(pesanGalat(err, 'Daftar cabang gagal dimuat')); }
  }, []);
  const muatIsi = useCallback(async () => {
    if (!dari || !ke) return;
    urutan.current += 1;
    const no = urutan.current; // jawaban lama tidak boleh menimpa pilihan cabang yang lebih baru
    setGagal('');
    try {
      const { data } = (await transferCabangAPI.isi(dari, ke)).data;
      if (no === urutan.current) setIsi({ ...data, no });
    } catch (err) { if (no === urutan.current) setGagal(pesanGalat(err, 'Stok dan saldo gagal dimuat')); }
  }, [dari, ke]);
  const muatRiwayat = useCallback(async () => {
    try { setRiwayat((await transferCabangAPI.riwayat(page)).data); } catch { setRiwayat(r => r || { data: [], gagal: true }); }
  }, [page]);

  useEffect(() => { muatCabang(); }, [muatCabang]);
  useEffect(() => { setIsi(null); setJumlah({}); setBatas(PER_HALAMAN); kunci.current = kunciBaru(); muatIsi(); }, [muatIsi]);
  useEffect(() => { muatRiwayat(); }, [muatRiwayat]);

  const nama = (id) => cabang?.find(c => c._id === id) || { nama: '' };
  const pilihDari = (id) => { if (id === ke) setKe(dari); setDari(id); };
  const pilihKe = (id) => { if (id === dari) { if (tetap) return; setDari(ke); } setKe(id); };
  const ubahJumlah = (id, n) => { kunci.current = kunciBaru(); setJumlah(j => ({ ...j, [id]: n })); };

  const dipilih = useMemo(() => (isi?.barang || []).filter(b => jumlah[b._id] > 0), [isi, jumlah]);
  const total = dipilih.reduce((s, b) => s + jumlah[b._id], 0);
  const q = cari.trim().toLowerCase();
  const tampil = (isi?.barang || []).filter(b => (b.stok > 0) && (!q || b.nama.toLowerCase().includes(q) || b.kode.toLowerCase().includes(q)));

  const jalankan = async (kerja) => {
    setSibuk(true);
    try {
      const r = await kerja();
      toast.success(r.data.message);
      setAksi(null); setJumlah({});
      kunci.current = kunciBaru();
      await Promise.all([muatIsi(), muatRiwayat()]);
      return true;
    } catch (err) {
      toast.error(pesanGalat(err, 'Koneksi terputus. Periksa riwayat sebelum mencoba lagi.'));
      muatRiwayat();
      return false;
    } finally { setSibuk(false); }
  };
  const kirimBarang = () => jalankan(() => transferCabangAPI.kirimBarang({
    dari, ke, kunci: kunci.current, items: dipilih.map(b => ({ produk: b._id, jumlah: jumlah[b._id] })),
  }));
  const [saldoKirim, setSaldoKirim] = useState(null);
  const bukaSaldo = (d, ringkas) => {
    // Isian yang sama persis memakai kunci lama, jadi mengulang setelah koneksi putus tidak memindahkan dua kali.
    if (saldoKirim && JSON.stringify(saldoKirim.d) !== JSON.stringify(d)) kunci.current = kunciBaru();
    setSaldoKirim({ d, ringkas });
    setAksi({ apa: 'saldo' });
  };

  const kepala = <PageHeader title="Transfer Cabang" subtitle="Bandingkan isi dua cabang, lalu pindahkan yang kurang. Tidak dihitung sebagai penjualan." />;
  if (!cabang) return <div>{kepala}{gagal ? <Ulang pesan={gagal} onUlang={muatCabang} /> : <Loader />}</div>;
  if (cabang.length < 2) return <div>{kepala}<div className={KARTU}><EmptyState message={isOwner ? 'Transfer butuh minimal dua cabang aktif. Tambah cabang di menu Cabang.' : 'Belum ada cabang lain yang aktif.'} /></div></div>;

  return (
    <div className={`animate-fade-in-up min-w-0 ${total ? 'pb-44 lg:pb-24' : 'pb-24 lg:pb-0'}`} style={{ maxWidth: 1000 }}>
      {kepala}
      <div className="flex gap-1 p-1 rounded-xl bg-white/70 dark:bg-slate-800 border border-white dark:border-slate-700 w-full sm:w-max mb-4">
        {[['barang', 'Barang'], ['saldo', 'Saldo']].map(([k, teks]) => (
          <button key={k} type="button" aria-pressed={jenis === k} onClick={() => setJenis(k)}
            className={`flex-1 sm:flex-none px-5 py-2.5 rounded-lg text-sm font-bold ${jenis === k ? 'text-white' : 'text-slate-600 dark:text-slate-300'}`}
            style={jenis === k ? { background: '#2563eb' } : undefined}>{teks}</button>
        ))}
      </div>

      <section className={KARTU}>
        <div className="grid items-end gap-2 sm:gap-3.5 mb-3 grid-cols-[minmax(0,1fr)_44px] sm:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)]">
          <label className="text-xs font-bold text-slate-600 dark:text-slate-300 min-w-0">Dari
            <select className="input mt-1" value={dari} disabled={!!tetap} onChange={e => pilihDari(e.target.value)}>
              {cabang.map(c => <option key={c._id} value={c._id}>{c.nama}</option>)}
            </select>
          </label>
          <button type="button" aria-label="Tukar arah" disabled={!!tetap} onClick={() => { setDari(ke); setKe(dari); }}
            className="w-11 h-11 rounded-xl grid place-items-center row-span-2 sm:row-span-1 self-center sm:self-end rotate-90 sm:rotate-0 bg-blue-100 text-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"><ArrowLeftRight size={18} /></button>
          <label className="text-xs font-bold text-slate-600 dark:text-slate-300 min-w-0">Ke
            <select className="input mt-1" value={ke} onChange={e => pilihKe(e.target.value)}>
              {cabang.filter(c => !tetap || c._id !== tetap).map(c => <option key={c._id} value={c._id}>{c.nama}</option>)}
            </select>
          </label>
        </div>
        {gagal && !isi ? <Ulang pesan={gagal} onUlang={muatIsi} /> : !isi ? <Loader /> : jenis === 'saldo'
          ? <FormSaldo key={`${dari}${ke}${isi.no}`} isi={isi} dari={nama(dari)} ke={nama(ke)} sibuk={sibuk} onKirim={bukaSaldo} />
          : (
            <>
              <SearchInput value={cari} onChange={v => { setCari(v); setBatas(PER_HALAMAN); }} placeholder="Cari nama atau kode barang" className="mb-3" />
              {tampil.length === 0 ? <EmptyState message={q ? 'Barang tidak ditemukan' : `Tidak ada barang berstok di ${nama(dari).nama}`} /> : (
                <>
                <div className="flex justify-between gap-6 pb-2 text-xs font-bold text-[#8b1a6b] dark:text-pink-300"><span className="min-w-0 break-words">{nama(dari).nama}</span><span className="min-w-0 break-words text-right">{nama(ke).nama}</span></div>
                <ul>{tampil.slice(0, batas).map(b => <BarisBarang key={b._id} b={b} jumlah={jumlah[b._id] || 0} onJumlah={ubahJumlah} />)}</ul>
                </>
              )}
              {tampil.length > batas && <button type="button" className="btn btn-outline w-full justify-center" onClick={() => setBatas(n => n + PER_HALAMAN)}>Tampilkan lagi ({tampil.length - batas} barang)</button>}
            </>
          )}
      </section>

      {/* Portal: <main> memakai overflow, jadi `sticky` di dalamnya tidak menempel ke layar. */}
      {jenis === 'barang' && total > 0 && createPortal(
        <div className="fixed z-20 inset-x-3 bottom-20 lg:left-auto lg:right-6 lg:bottom-5 lg:w-[460px] rounded-2xl bg-white dark:bg-slate-800 px-4 py-3 flex items-center gap-3" style={{ boxShadow: '0 6px 24px rgba(139,26,107,0.22)' }}>
          <div className="flex-1 min-w-0">
            <b className="block text-base font-extrabold text-slate-800 dark:text-slate-100">{total} barang</b>
            <span className="block text-xs text-slate-600 dark:text-slate-300 break-words">{nama(dari).nama} ke {nama(ke).nama}</span>
          </div>
          <button type="button" className="btn btn-primary justify-center py-3 px-5 flex-shrink-0" disabled={sibuk} onClick={() => setAksi({ apa: 'kirim' })}>Kirim barang</button>
        </div>, document.body,
      )}

      <section className={KARTU}>
        <h2 className="text-sm font-extrabold mb-2 text-[#8b1a6b] dark:text-pink-300">Riwayat transfer</h2>
        {!riwayat ? <Loader /> : riwayat.gagal ? <Ulang pesan="Riwayat gagal dimuat" onUlang={muatRiwayat} /> : riwayat.data.length === 0
          ? <p className="text-sm text-slate-600 dark:text-slate-300 py-4">Belum ada transfer antar cabang.</p>
          : <ul>{riwayat.data.map(t => <BarisRiwayat key={t._id} t={t} onAksi={(apa, x) => setAksi({ apa, t: x })} />)}</ul>}
        {riwayat?.pages > 1 && <Pagination page={page} pages={riwayat.pages} total={riwayat.total} limit={20} onPage={setPage} />}
      </section>

      <Modal open={aksi?.apa === 'kirim'} onClose={() => !sibuk && setAksi(null)} title={`Kirim ke ${nama(ke).nama}?`}>
        <ul className="divide-y divide-slate-100 mb-3">
          {dipilih.map(b => <li key={b._id} className="flex justify-between gap-3 py-2 text-sm text-slate-800"><span className="break-words min-w-0">{b.nama}</span><b>{jumlah[b._id]}</b></li>)}
        </ul>
        <p className="text-sm text-slate-600 mb-4">Stok {nama(dari).nama} langsung berkurang. Stok {nama(ke).nama} bertambah setelah mereka menekan Terima.</p>
        <button type="button" className="btn btn-primary w-full justify-center py-3" disabled={sibuk} onClick={kirimBarang}>{sibuk ? 'Mengirim...' : `Kirim ${total} barang`}</button>
      </Modal>
      <Modal open={aksi?.apa === 'saldo'} onClose={() => !sibuk && setAksi(null)} title="Catat transfer saldo?" size="sm">
        <p className="text-sm text-slate-700 mb-4"><b>{saldoKirim?.ringkas}</b> pindah dari {nama(dari).nama} ke {nama(ke).nama}. Kedua saldo langsung berubah.</p>
        <button type="button" className="btn btn-primary w-full justify-center py-3" disabled={sibuk} onClick={() => jalankan(() => transferCabangAPI.kirimSaldo({ dari, ke, kunci: kunci.current, ...saldoKirim.d }))}>{sibuk ? 'Menyimpan...' : 'Catat transfer'}</button>
      </Modal>
      <ConfirmDialog open={aksi?.apa === 'batal'} onClose={() => setAksi(null)} loading={sibuk} title="Batalkan transfer ini?"
        message={aksi?.t && (aksi.t.jenis === 'barang' ? `${jumlahBarang(aksi.t)} barang kembali ke stok ${aksi.t.dariNama}.` : `${formatRupiah(aksi.t.nilai)} ditarik dari ${aksi.t.keNama} dan kembali ke ${aksi.t.dariNama}${aksi.t.biaya ? ', termasuk biaya adminnya' : ''}.`)}
        onConfirm={() => jalankan(() => transferCabangAPI.batal(aksi.t._id))} />
      <Modal open={aksi?.apa === 'terima'} onClose={() => !sibuk && setAksi(null)} title={`Barang untuk ${aksi?.t?.keNama || ''}`}>
        {aksi?.apa === 'terima' && <FormTerimaBarang t={aksi.t} onSelesai={() => { setAksi(null); muatIsi(); muatRiwayat(); }} />}
      </Modal>
      <Modal open={aksi?.apa === 'putus'} onClose={() => !sibuk && setAksi(null)} title="Barang yang kurang">
        {aksi?.apa === 'putus' && (
          <>
            <ul className="divide-y divide-slate-100 mb-3">
              {aksi.t.items.filter(i => i.diterima < i.jumlah).map(i => <li key={i._id} className="flex justify-between gap-3 py-2 text-sm text-slate-800"><span className="break-words min-w-0">{i.nama}</span><b className="whitespace-nowrap">kurang {i.jumlah - i.diterima}</b></li>)}
            </ul>
            <button type="button" className="btn btn-primary w-full justify-center py-3 mb-1" disabled={sibuk} onClick={() => jalankan(() => transferCabangAPI.putuskan(aksi.t._id, 'kembali'))}>Masih ada di {aksi.t.dariNama}</button>
            <p className="text-xs text-slate-600 mb-3">Stok {aksi.t.dariNama} ditambah lagi.</p>
            <button type="button" className="btn btn-danger w-full justify-center py-3 mb-1" disabled={sibuk} onClick={() => jalankan(() => transferCabangAPI.putuskan(aksi.t._id, 'hilang'))}>Catat hilang</button>
            <p className="text-xs text-slate-600">Tidak masuk stok cabang mana pun.</p>
          </>
        )}
      </Modal>
    </div>
  );
}

function Ulang({ pesan, onUlang }) {
  return (
    <div className="text-center py-8">
      <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">{pesan}</p>
      <button type="button" className="btn btn-outline mx-auto" onClick={onUlang}><RefreshCw size={14} /> Coba lagi</button>
    </div>
  );
}

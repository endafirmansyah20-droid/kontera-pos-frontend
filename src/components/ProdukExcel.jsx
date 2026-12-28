import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, FileSpreadsheet, Loader2, RefreshCw, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { kategoriAPI } from '../services/api';
import { Loader } from './UI';
import { bacaFileProduk, unduhContoh, unduhProduk } from '../utils/excelProduk';

const KARTU = 'kartu-transfer rounded-2xl p-4 sm:p-5 mb-4 min-w-0 border border-white shadow-sm';
const PER_KIRIM = 150;
const TAMPIL = 10;
const JENIS_FILE = '.xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv';

function Langkah({ no, judul, children }) {
  return (
    <section className={`${KARTU} sm:flex sm:gap-4`}>
      <span className="w-9 h-9 sm:w-11 sm:h-11 mb-2 rounded-full grid place-items-center flex-shrink-0 text-white font-extrabold" style={{ background: '#8b1a6b' }} aria-hidden="true">{no}</span>
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-extrabold" style={{ color: '#8b1a6b' }}>{judul}</h2>
        {children}
      </div>
    </section>
  );
}

function DaftarBaris({ data, isi }) {
  const [semua, setSemua] = useState(false);
  return (
    <>
      <ul className="mt-1 space-y-0.5">{(semua ? data : data.slice(0, TAMPIL)).map(b => <li key={b.baris} className="break-words">{isi(b)}</li>)}</ul>
      {data.length > TAMPIL && <button type="button" className="font-bold underline py-2" onClick={() => setSemua(v => !v)}>{semua ? 'Tampilkan sedikit' : `Lihat semua (${data.length})`}</button>}
    </>
  );
}

// Owner memasukkan produk dari Excel ke satu cabang, atau mengunduh daftarnya.
export default function ProdukExcel({ cabang, productAPI, kategoriSendiri, onKategoriBaru, onTutup }) {
  const namaKategori = kategoriSendiri.map(k => k.nama);
  const [buat, setBuat] = useState([]); // kategori dari file yang mau dibuat
  const [tab, setTab] = useState('masuk');
  const [produk, setProduk] = useState(null); // produk di cabang ini, untuk mengenali yang sudah ada
  const [gagal, setGagal] = useState(false);
  const [hasil, setHasil] = useState(null); // { berkas, ...pilahBaris }
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(''); // '' | 'contoh' | 'baca' | 'kirim' | 'unduh'
  const [terkirim, setTerkirim] = useState(0);
  const [selesai, setSelesai] = useState(null);
  const [denganStok, setDenganStok] = useState(true);
  const [menipis, setMenipis] = useState(false);
  const input = useRef(null);

  const muat = useCallback(async () => {
    setGagal(false);
    try {
      const data = (await productAPI.getAll()).data.data || [];
      setProduk(data);
      return data;
    } catch { setGagal(true); return null; }
  }, [productAPI]);
  useEffect(() => { muat(); }, [muat]);

  const pilih = async (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // file yang sama bisa dipilih lagi setelah dibetulkan
    if (!file) return;
    setSibuk('baca'); setGalat(''); setHasil(null); setBuat([]);
    try { setHasil({ berkas: file.name, ...(await bacaFileProduk(file, produk, namaKategori)) }); }
    catch (err) { setGalat(err.message || 'File tidak bisa dibaca'); }
    finally { setSibuk(''); }
  };

  const kirim = async () => {
    setSibuk('kirim'); setTerkirim(0);
    let masuk = 0, dilewati = 0;
    const jadi = {}; // kategori di file → nama yang tersimpan
    for (const nama of buat) {
      try { jadi[nama] = (await kategoriAPI.tambah(nama)).data.data.nama; }
      catch (err) {
        if (err.response?.status === 409) { jadi[nama] = nama; continue; } // sudah dibuat pada percobaan sebelumnya
        toast.error(err.response?.data?.message || 'Koneksi terputus, coba lagi', { duration: 6000 });
        if (err.response?.status === 400) setBuat(b => b.filter(x => x !== nama));
        setSibuk('');
        return;
      }
    }
    if (buat.length) onKategoriBaru();
    const siap = hasil.siap.map(({ kategoriAsing, ...i }) => ({ ...i, kategori: jadi[kategoriAsing] || i.kategori }));
    try {
      for (let i = 0; i < hasil.siap.length; i += PER_KIRIM) {
        const { data } = await productAPI.importExcel({ items: siap.slice(i, i + PER_KIRIM) });
        masuk += data.data.diimpor; dilewati += data.data.dilewati;
        setTerkirim(Math.min(i + PER_KIRIM, hasil.siap.length));
      }
      setSelesai({ masuk, dilewati });
      window.dispatchEvent(new Event('stok-berubah'));
    } catch (err) {
      setGalat(`${err.response?.data?.message || 'Koneksi terputus.'} ${masuk ? `${masuk} produk sudah masuk. ` : ''}Pilih filenya lagi untuk melanjutkan, yang sudah masuk tidak akan dobel.`);
      setHasil(null);
      muat();
    } finally { setSibuk(''); }
  };

  const unduh = async (apa, kerja) => {
    setSibuk(apa);
    try { await kerja(); } catch { toast.error('File gagal dibuat, coba lagi'); } finally { setSibuk(''); }
  };

  const fisik = (produk || []).filter(p => p.type === 'fisik');
  const diunduh = menipis ? fisik.filter(p => p.stock <= p.minStock) : fisik;
  const putar = <Loader2 size={18} className="animate-spin" />;
  const cek = 'flex items-start gap-3 py-2 text-sm font-semibold text-slate-800 cursor-pointer';

  let isi;
  if (gagal && !produk) isi = (
    <section className={`${KARTU} text-center`}>
      <p className="text-sm text-slate-700 mb-3">Daftar produk gagal dimuat.</p>
      <button type="button" className="btn btn-outline mx-auto" onClick={muat}><RefreshCw size={14} /> Coba lagi</button>
    </section>
  );
  else if (!produk) isi = <Loader />;
  else if (tab === 'unduh') isi = (
    <section className={KARTU} style={{ maxWidth: 620 }}>
      <h2 className="text-base font-extrabold" style={{ color: '#8b1a6b' }}>Unduh daftar produk</h2>
      <p className="text-sm text-slate-600 mb-2">{fisik.length} barang di {cabang.nama}.</p>
      <label className={cek}>
        <input type="checkbox" className="w-5 h-5 flex-shrink-0 accent-blue-600" checked={denganStok} onChange={e => setDenganStok(e.target.checked)} />
        <span>Sertakan stok dan harga modal
          <span className="block text-xs font-medium text-slate-600">Matikan kalau filenya untuk mengisi cabang lain, supaya stoknya tidak tercatat dua kali.</span>
        </span>
      </label>
      <label className={cek}>
        <input type="checkbox" className="w-5 h-5 flex-shrink-0 accent-blue-600" checked={menipis} onChange={e => setMenipis(e.target.checked)} />
        Hanya yang stoknya menipis
      </label>
      <button type="button" className="btn btn-primary w-full sm:w-auto justify-center py-3 px-6 mt-3" disabled={!!sibuk || !diunduh.length}
        onClick={() => unduh('unduh', () => unduhProduk(diunduh, cabang.nama, { denganStok }))}>
        {sibuk === 'unduh' ? putar : <Download size={18} />} {diunduh.length ? `Unduh ${diunduh.length} barang` : 'Tidak ada barang'}
      </button>
    </section>
  );
  else if (selesai) isi = (
    <section className={KARTU} style={{ maxWidth: 620 }}>
      <h2 className="text-lg font-extrabold" style={{ color: '#8b1a6b' }}>{selesai.masuk} produk sudah masuk</h2>
      <p className="text-sm text-slate-700 mt-1">Barangnya sudah bisa dijual di kasir {cabang.nama}.{selesai.dilewati > 0 && ` ${selesai.dilewati} dilewati karena sudah ada.`}</p>
      <button type="button" className="btn btn-primary w-full sm:w-auto justify-center py-3 px-6 mt-4" onClick={onTutup}>Lihat halaman Stok</button>
    </section>
  );
  else isi = (
    <>
      <Langkah no="1" judul="Unduh file contoh">
        <p className="text-sm text-slate-600">Kolomnya sudah disiapkan. Salin daftar barang Anda ke dalamnya.</p>
        <div className="overflow-x-auto mt-3 rounded-xl border border-green-200 bg-white" tabIndex={0} role="region" aria-label="Contoh isi file">
          <table className="w-full text-sm text-slate-800 whitespace-nowrap">
            <thead><tr className="text-left text-white" style={{ background: '#166534' }}>
              {[['Nama', 'wajib'], ['Harga jual', 'wajib'], ['Harga modal', 'wajib kalau ada stok'], ['Stok'], ['Kode'], ['Kategori'], ['Harga grosir'], ['Stok minimal']].map(([n, k]) => (
                <th key={n} className="px-3 py-2 font-bold align-top">{n}{k && <span className="block text-xs font-medium">{k}</span>}</th>
              ))}
            </tr></thead>
            <tbody>
              {[['Charger Vivan 20W', 75000, 45000, 12, 'VV20W', 'Aksesoris', 70000, 5], ['Perdana Telkomsel 5GB', 35000, 28000, 18, '', 'Kartu Perdana', '', '']].map(r => (
                <tr key={r[0]} className="border-t border-green-100">{r.map((c, i) => <td key={i} className="px-3 py-2">{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" className="btn btn-outline w-full sm:w-auto justify-center py-3 px-5 mt-3" disabled={!!sibuk} onClick={() => unduh('contoh', () => unduhContoh(namaKategori))}>
          {sibuk === 'contoh' ? putar : <Download size={18} />} Unduh file contoh
        </button>
      </Langkah>

      <Langkah no="2" judul="Unggah file yang sudah diisi">
        <input ref={input} type="file" accept={JENIS_FILE} className="hidden" onChange={pilih} aria-label="File Excel" />
        {hasil ? (
          <div className="flex items-center gap-3 mt-2">
            <FileSpreadsheet size={28} className="text-green-700 flex-shrink-0" />
            <div className="flex-1 min-w-0"><b className="block text-sm text-slate-800 break-words">{hasil.berkas}</b><span className="text-xs text-slate-600">{hasil.jumlah} baris dibaca</span></div>
            <button type="button" className="text-sm font-bold text-blue-700 py-3 px-2" disabled={!!sibuk} onClick={() => input.current.click()}>Ganti</button>
          </div>
        ) : (
          <>
            {galat ? <p className="rounded-xl bg-red-100 text-red-800 text-sm font-semibold px-3.5 py-2.5 mt-2" role="alert">{galat}</p>
              : <p className="text-sm text-slate-600">Pilih file dari HP atau komputer.</p>}
            <button type="button" className="btn btn-primary w-full sm:w-auto justify-center py-3 px-5 mt-3" disabled={!!sibuk} onClick={() => input.current.click()}>
              {sibuk === 'baca' ? putar : <Upload size={18} />} {sibuk === 'baca' ? 'Membaca...' : 'Pilih file Excel'}
            </button>
          </>
        )}
      </Langkah>

      {hasil && (
        <Langkah no="3" judul="Periksa lalu masukkan">
          <div className="text-sm space-y-3 mt-2">
            {hasil.siap.length > 0 && (
              <div className="rounded-xl bg-green-100 text-green-900 px-3.5 py-2.5">
                <b>{hasil.siap.length} produk siap dimasukkan</b>
                <span className="block">Total {hasil.siap.reduce((s, i) => s + i.stok, 0).toLocaleString('id-ID')} stok, modal Rp {hasil.siap.reduce((s, i) => s + i.stok * i.modal, 0).toLocaleString('id-ID')}</span>
              </div>
            )}
            {hasil.salah.length > 0 && (
              <div className="rounded-xl bg-red-100 text-red-800 px-3.5 py-2.5">
                <b>{hasil.salah.length} baris tidak ikut</b>
                <DaftarBaris data={hasil.salah} isi={b => `Baris ${b.baris}${b.nama ? `, ${b.nama}` : ''}: ${b.alasan}`} />
              </div>
            )}
            {hasil.ada.length > 0 && (
              <div className="rounded-xl bg-slate-100 text-slate-800 px-3.5 py-2.5">
                <b>{hasil.ada.length} produk sudah ada, tidak diubah</b>
                <DaftarBaris data={hasil.ada} isi={b => b.nama} />
              </div>
            )}
            {hasil.kategoriAsing.length > 0 && (
              <fieldset className="rounded-xl bg-amber-50 text-slate-800 px-3.5 py-2.5" disabled={!!sibuk}>
                <legend className="sr-only">Kategori yang belum ada</legend>
                <b>Kategori ini belum ada di KonterA</b>
                <p>Centang yang mau dibuat. Yang tidak dicentang masuk ke Lainnya.</p>
                {hasil.kategoriAsing.map(k => (
                  <label key={k.nama} className="flex items-center gap-3 py-2 font-semibold cursor-pointer">
                    <input type="checkbox" className="w-5 h-5 flex-shrink-0 accent-blue-600" checked={buat.includes(k.nama)}
                      onChange={e => setBuat(b => (e.target.checked ? [...b, k.nama] : b.filter(x => x !== k.nama)))} />
                    <span className="min-w-0 break-words">{k.nama} <span className="font-medium text-slate-600">({k.jumlah} produk)</span></span>
                  </label>
                ))}
              </fieldset>
            )}
            {hasil.salah.length > 0 && <p className="text-slate-700">Betulkan barisnya di Excel lalu unggah lagi. Yang sudah masuk tidak akan dobel.</p>}
            <p className="text-slate-700">Stok awal hanya dicatat sebagai stok. Saldo dan kas tidak berkurang.</p>
          </div>
          <button type="button" className="btn btn-primary w-full sm:w-auto justify-center py-3 px-6 mt-4" disabled={!!sibuk || !hasil.siap.length} onClick={kirim}>
            {sibuk === 'kirim' && putar}
            {sibuk === 'kirim' ? `Memasukkan ${terkirim} dari ${hasil.siap.length}...` : hasil.siap.length ? `Masukkan ${hasil.siap.length} produk` : 'Tidak ada yang bisa dimasukkan'}
          </button>
        </Langkah>
      )}
    </>
  );

  return (
    <div className="animate-fade-in-up min-w-0 pb-24 lg:pb-0" style={{ maxWidth: 1000 }}>
      <button type="button" className="flex items-center gap-1.5 text-sm font-bold text-slate-700 py-2 mb-1 disabled:opacity-50" disabled={sibuk === 'kirim'} onClick={onTutup}><ArrowLeft size={16} /> Stok</button>
      <h1 className="text-xl font-bold text-slate-800">Produk lewat Excel</h1>
      <p className="text-sm text-slate-600 mb-4">Cabang: {cabang.nama}</p>
      <div className="flex gap-1 p-1 rounded-xl bg-white/70 border border-white w-full sm:w-max mb-4">
        {[['masuk', 'Masukkan dari Excel'], ['unduh', 'Unduh ke Excel']].map(([k, teks]) => (
          <button key={k} type="button" aria-pressed={tab === k} disabled={sibuk === 'kirim'} onClick={() => setTab(k)}
            className={`flex-1 sm:flex-none px-3 sm:px-5 py-2.5 rounded-lg text-sm font-bold ${tab === k ? 'text-white' : 'text-slate-600'}`}
            style={tab === k ? { background: '#2563eb' } : undefined}>{teks}</button>
        ))}
      </div>
      {isi}
    </div>
  );
}

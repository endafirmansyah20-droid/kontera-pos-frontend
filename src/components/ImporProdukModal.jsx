import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiUntukCabang } from '../services/api';
import { formatRupiah, CATEGORY_LABELS } from '../utils/helpers';
import { Loader, Modal, SearchInput } from './UI';

const LABEL = { ...CATEGORY_LABELS, voucher_data: 'Voucher Data', parfum: 'Parfum', sparepart: 'Sparepart' };
const kodeRapi = (p) => String(p.code || '').trim().toUpperCase();

// Owner menyalin produk dari cabang lain miliknya ke `cabang`. Stok mulai 0;
// kode yang sudah ada di cabang tujuan tidak bisa dipilih (server juga melewatinya).
export default function ImporProdukModal({ cabang, cabangLain, onClose, onSelesai }) {
  const [asal, setAsal] = useState(cabangLain[0]._id);
  const [status, setStatus] = useState('memuat'); // memuat | siap | gagal
  const [produk, setProduk] = useState([]);
  const [kodeAda, setKodeAda] = useState(new Set());
  const [pilih, setPilih] = useState(new Set());
  const [cari, setCari] = useState('');
  const [kategori, setKategori] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);
  const [ulang, setUlang] = useState(0);

  useEffect(() => {
    let batal = false; // jawaban cabang sebelumnya diabaikan kalau pilihan sudah diganti
    setStatus('memuat'); setPilih(new Set()); setKategori('');
    Promise.all([apiUntukCabang(asal).productAPI.getAll(), apiUntukCabang(cabang._id).productAPI.getAll()])
      .then(([a, b]) => {
        if (batal) return;
        setProduk((a.data.data || []).filter(p => p.isActive !== false));
        setKodeAda(new Set((b.data.data || []).map(kodeRapi)));
        setStatus('siap');
      })
      .catch(() => { if (!batal) setStatus('gagal'); });
    return () => { batal = true; };
  }, [asal, cabang._id, ulang]);

  const daftarKategori = useMemo(() => [...new Set(produk.map(p => p.category))], [produk]);
  const q = cari.trim().toLowerCase();
  const tampil = produk.filter(p => (!kategori || p.category === kategori)
    && (!q || (p.name || '').toLowerCase().includes(q) || (p.code || '').toLowerCase().includes(q)));
  const bisa = tampil.filter(p => !kodeAda.has(kodeRapi(p)));
  const semuaTerpilih = bisa.length > 0 && bisa.every(p => pilih.has(p._id));

  const ubah = (daftar, masuk) => setPilih(s => {
    const n = new Set(s);
    daftar.forEach(p => (masuk ? n.add(p._id) : n.delete(p._id)));
    return n;
  });

  const tutup = () => { if (!menyimpan) onClose(); };

  const simpan = async () => {
    setMenyimpan(true);
    try {
      const { data } = await apiUntukCabang(cabang._id).productAPI.import({ dariCabang: asal, productIds: [...pilih] });
      const { diimpor, dilewati, gagal } = data.data;
      if (diimpor) toast.success(`${diimpor} produk diimpor. Isi stoknya lewat Input Pembelian.`, { duration: 5000 });
      if (dilewati) toast(`${dilewati} produk dilewati karena kodenya sudah ada`, { icon: 'ℹ️', duration: 5000 });
      if (gagal.length) toast.error(`Tidak bisa disalin, datanya perlu diperiksa: ${gagal.slice(0, 5).join(', ')}${gagal.length > 5 ? `, dan ${gagal.length - 5} lainnya` : ''}`, { duration: 8000 });
      onSelesai();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal mengimpor. Periksa daftar produk sebelum mencoba lagi.');
      setMenyimpan(false);
    }
  };

  return (
    <Modal open onClose={tutup} title="Impor Produk dari Cabang Lain" size="lg">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="impor-asal">Ambil dari cabang</label>
          <select id="impor-asal" className="input" value={asal} disabled={menyimpan} onChange={e => setAsal(e.target.value)}>
            {cabangLain.map(c => <option key={c._id} value={c._id}>{c.nama}{c.isActive === false ? ' (nonaktif)' : ''}</option>)}
          </select>
        </div>
        <SearchInput value={cari} onChange={setCari} placeholder="Cari produk / kode..." />
        <select className="input" aria-label="Kategori" value={kategori} onChange={e => setKategori(e.target.value)}>
          <option value="">Semua Kategori</option>
          {daftarKategori.map(k => <option key={k} value={k}>{LABEL[k] || k}</option>)}
        </select>
      </div>

      {status === 'memuat' && <Loader />}
      {status === 'gagal' && (
        <div className="text-center py-8">
          <p className="text-sm text-slate-600 mb-3">Gagal memuat produk.</p>
          <button className="btn btn-outline mx-auto" onClick={() => setUlang(n => n + 1)}><RefreshCw size={14} /> Coba lagi</button>
        </div>
      )}
      {status === 'siap' && (
        <>
          <label className="flex items-center gap-3 py-2 text-sm font-bold text-slate-800 cursor-pointer">
            <input type="checkbox" className="w-5 h-5 flex-shrink-0 accent-blue-600" checked={semuaTerpilih}
              disabled={!bisa.length || menyimpan} onChange={e => ubah(bisa, e.target.checked)} />
            Pilih semua yang tampil ({bisa.length})
          </label>
          <div className="overflow-y-auto border-y border-slate-200" style={{ height: '38vh' }}>
            {tampil.length === 0 && (
              <p className="text-center text-sm text-slate-600 py-10">
                {produk.length ? 'Produk tidak ditemukan.' : 'Cabang ini belum punya produk.'}
              </p>
            )}
            {tampil.map(p => {
              const ada = kodeAda.has(kodeRapi(p));
              return (
                <label key={p._id} className={`flex items-center gap-3 py-2.5 pr-2 border-b border-slate-100 ${ada ? '' : 'cursor-pointer'}`}>
                  <input type="checkbox" className="w-5 h-5 flex-shrink-0 accent-blue-600" checked={pilih.has(p._id)}
                    disabled={ada || menyimpan} onChange={e => ubah([p], e.target.checked)} />
                  <span className="flex-1 min-w-0">
                    <span className={`block text-sm font-semibold break-words ${ada ? 'text-slate-500' : 'text-slate-800'}`}>{p.name}</span>
                    <span className="block text-xs text-slate-600 mt-0.5"><span className="font-mono">{p.code}</span> · {LABEL[p.category] || p.category}</span>
                  </span>
                  {ada
                    ? <span className="badge badge-green flex-shrink-0">Sudah ada</span>
                    : <span className="text-sm font-bold text-slate-800 whitespace-nowrap">{formatRupiah(p.sellPrice)}</span>}
                </label>
              );
            })}
          </div>
        </>
      )}

      <p className="text-xs text-slate-600 my-3">Harga jual dan harga grosir ikut disalin. Stok mulai dari 0.</p>
      <button className="btn btn-primary w-full justify-center" disabled={!pilih.size || menyimpan || status !== 'siap'} onClick={simpan}>
        {menyimpan && <Loader2 size={16} className="animate-spin" />}
        {menyimpan ? 'Mengimpor...' : pilih.size ? `Impor ${pilih.size} Produk` : 'Pilih produk dulu'}
      </button>
    </Modal>
  );
}

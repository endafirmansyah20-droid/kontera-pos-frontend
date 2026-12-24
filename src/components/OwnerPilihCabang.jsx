import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { Loader, NamaCabangContext } from './UI';
import { PANEL_STYLE } from '../utils/ownerTheme';

// Kerangka halaman Owner yang memakai dropdown cabang.
// - "Semua Cabang": menampilkan `renderSemua(daftarCabang)`, hanya untuk melihat.
// - Satu cabang: menampilkan `renderCabang(cabang, daftarCabang)`. Diberi `key` cabang supaya
//   formulir yang sedang terbuka tidak terbawa saat pindah cabang.
// - `wajibPilih` (halaman Transaksi): tanpa "Semua Cabang"; owner dengan satu cabang
//   langsung masuk ke cabang itu.
export default function OwnerPilihCabang({ renderSemua, renderCabang, wajibPilih = false, petunjuk = 'Pilih cabang tempat Anda berjualan.' }) {
  const [params, setParams] = useSearchParams();
  const cabangId = params.get('cabang') || '';
  const [daftar, setDaftar] = useState([]);
  const [status, setStatus] = useState('memuat'); // memuat | siap | gagal

  const muat = useCallback(async () => {
    setStatus('memuat');
    try {
      const { data } = await api.get('/owner/cabang-summary');
      setDaftar(Array.isArray(data.data) ? data.data : []);
      setStatus('siap');
    } catch { setStatus('gagal'); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  if (status === 'memuat') return <Loader />;
  if (status === 'gagal') return (
    <div className="text-center" style={{ ...PANEL_STYLE, padding: 40 }}>
      <p className="text-sm text-slate-600 mb-3">Gagal memuat daftar cabang.</p>
      <button className="btn btn-primary mx-auto" onClick={muat}><RefreshCw size={14} /> Coba lagi</button>
    </div>
  );

  const cabang = daftar.find(c => c._id === cabangId)
    || (wajibPilih && daftar.length === 1 ? daftar[0] : null);

  return (
    <div className="max-w-6xl mx-auto pb-24 lg:pb-6 lg:pt-6">
      {!(wajibPilih && daftar.length <= 1) && <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3" style={PANEL_STYLE}>
        <label htmlFor="pilih-cabang" className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <Building2 size={16} style={{ color: '#8b1a6b' }} /> Pilih Cabang
        </label>
        <select id="pilih-cabang" className="input w-full sm:w-72" value={cabang?._id || ''}
          onChange={e => setParams(e.target.value ? { cabang: e.target.value } : {}, { replace: true })}>
          <option value="">{wajibPilih ? '-- Pilih cabang --' : 'Semua Cabang'}</option>
          {daftar.map(c => (
            <option key={c._id} value={c._id}>{c.nama}{c.isActive === false ? ' (nonaktif)' : ''}</option>
          ))}
        </select>
        {!cabang && <p className="text-xs text-slate-600">{wajibPilih ? petunjuk : 'Pilih satu cabang untuk mengedit.'}</p>}
      </div>}

      {cabang ? (
        <NamaCabangContext.Provider value={cabang.nama}>
          <div key={cabang._id}>{renderCabang(cabang, daftar)}</div>
        </NamaCabangContext.Provider>
      ) : renderSemua(daftar, (id) => setParams({ cabang: id }, { replace: true }))}
    </div>
  );
}

// Ambil data semua cabang sekaligus. Cabang yang gagal dilaporkan lewat `gagal`,
// supaya totalnya tidak dikira lengkap.
export function useSemuaCabang(daftar, ambil) {
  const [state, setState] = useState({ loading: true, hasil: [], gagal: [] });
  const muat = useCallback(async () => {
    setState(s => ({ ...s, loading: true }));
    const res = await Promise.allSettled(daftar.map(c => ambil(c._id)));
    const hasil = [], gagal = [];
    res.forEach((r, i) => (r.status === 'fulfilled'
      ? hasil.push({ cabang: daftar[i], data: r.value.data.data || [] })
      : gagal.push(daftar[i].nama)));
    setState({ loading: false, hasil, gagal });
  }, [daftar, ambil]);
  useEffect(() => { muat(); }, [muat]);
  return { ...state, muat };
}

export function PeringatanGagal({ gagal, onUlang }) {
  if (!gagal.length) return null;
  return (
    <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center gap-2 text-sm text-red-700">
      <span className="flex-1">Data belum lengkap. Gagal memuat: {gagal.join(', ')}</span>
      <button className="btn btn-outline py-1.5 text-xs" onClick={onUlang}><RefreshCw size={12} /> Coba lagi</button>
    </div>
  );
}

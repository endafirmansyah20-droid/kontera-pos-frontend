import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronRight, RefreshCw } from 'lucide-react';
import { apiUntukCabang } from '../services/api';
import { formatRupiah, CATEGORY_LABELS } from '../utils/helpers';
import { EmptyState, Loader, SearchInput } from '../components/UI';
import OwnerPilihCabang, { PeringatanGagal, useSemuaCabang } from '../components/OwnerPilihCabang';
import { CARD_BG, PANEL_STYLE } from '../utils/ownerTheme';
import StokPage from './StokPage';

const PER_HALAMAN = 100;
const ambilStok = (id) => apiUntukCabang(id).productAPI.getAll({ type: 'fisik' });
const menipis = (p) => (p.stock || 0) <= (p.minStock || 5); // batas sama dengan halaman Stok

function SemuaStok({ daftar, onPilih }) {
  const { loading, hasil, gagal, muat } = useSemuaCabang(daftar, ambilStok);
  const [cari, setCari] = useState('');
  const [hanyaMenipis, setHanyaMenipis] = useState(false);
  const [batas, setBatas] = useState(PER_HALAMAN);

  const semua = useMemo(() => hasil
    .flatMap(({ cabang, data }) => data.map(p => ({ ...p, cabangInfo: cabang })))
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'id')), [hasil]);

  const q = cari.trim().toLowerCase();
  const tampil = semua.filter(p => (!hanyaMenipis || menipis(p))
    && (!q || (p.name || '').toLowerCase().includes(q) || (p.code || '').toLowerCase().includes(q)));

  if (loading) return <Loader />;

  return (
    <>
      <PeringatanGagal gagal={gagal} onUlang={muat} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4" style={PANEL_STYLE}>
        {hasil.map(({ cabang, data }) => (
          <button key={cabang._id} type="button" onClick={() => onPilih(cabang._id)}
            className="text-left rounded-xl p-4 border border-slate-200 flex items-center gap-3" style={{ background: CARD_BG }}>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate">{cabang.nama}</p>
              <p className="text-xs text-slate-600 mt-1">{data.length} produk</p>
              <p className="text-xs font-semibold mt-0.5" style={{ color: data.some(menipis) ? '#b45309' : '#047857' }}>
                {data.filter(menipis).length} stok menipis
              </p>
            </div>
            <ChevronRight size={16} className="text-slate-500 flex-shrink-0" />
          </button>
        ))}
      </div>

      <div style={PANEL_STYLE}>
        <div className="flex flex-col sm:flex-row gap-2 mb-3">
          <SearchInput value={cari} onChange={v => { setCari(v); setBatas(PER_HALAMAN); }} placeholder="Cari produk / kode..." className="flex-1" />
          <button className={`btn justify-center ${hanyaMenipis ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => { setHanyaMenipis(v => !v); setBatas(PER_HALAMAN); }}>
            <AlertTriangle size={16} /> Stok Menipis
          </button>
          <button className="btn btn-outline justify-center" onClick={muat}><RefreshCw size={16} /> Refresh</button>
        </div>

        {tampil.length === 0 ? <EmptyState message="Tidak ada produk" /> : (
          <div className="space-y-2">
            {tampil.slice(0, batas).map(p => (
              <div key={p._id} className="rounded-xl px-4 py-3 border border-slate-200 flex items-center gap-3" style={{ background: CARD_BG }}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 break-words">{p.name}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{p.code} · {CATEGORY_LABELS?.[p.category] || p.category}</p>
                  <p className="text-xs font-semibold mt-0.5" style={{ color: '#8b1a6b' }}>{p.cabangInfo.nama}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-base font-black" style={{ color: (p.stock || 0) <= 0 ? '#dc2626' : menipis(p) ? '#b45309' : '#047857' }}>
                    {p.stock || 0} <span className="text-xs font-semibold">{p.unit || 'pcs'}</span>
                  </p>
                  <p className="text-xs text-slate-600">{formatRupiah(p.sellPrice)}</p>
                </div>
              </div>
            ))}
            {tampil.length > batas && (
              <button className="btn btn-outline w-full justify-center" onClick={() => setBatas(b => b + PER_HALAMAN)}>
                Tampilkan lagi ({tampil.length - batas} produk)
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default function OwnerStokPage() {
  return (
    <OwnerPilihCabang
      renderSemua={(daftar, pilih) => <SemuaStok daftar={daftar} onPilih={pilih} />}
      renderCabang={(cabang, daftar) => <StokPage cabang={cabang} daftarCabang={daftar} />}
    />
  );
}

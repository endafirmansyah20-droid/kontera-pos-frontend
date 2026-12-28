import React from 'react';
import { RefreshCw } from 'lucide-react';
import { apiUntukCabang } from '../services/api';
import { formatRupiah } from '../utils/helpers';
import { Loader } from '../components/UI';
import KartuSaldoCabang, { isBrankas, isDigital, isTunai, jumlah } from '../components/KartuSaldoCabang';
import OwnerPilihCabang, { PeringatanGagal, useSemuaCabang } from '../components/OwnerPilihCabang';
import { HERO_STYLE, PANEL_STYLE } from '../utils/ownerTheme';
import SaldoPage from './SaldoPage';

const ambilSaldo = (id) => apiUntukCabang(id).saldoAPI.getAll();

function SemuaSaldo({ daftar, onPilih }) {
  const { loading, hasil, gagal, muat } = useSemuaCabang(daftar, ambilSaldo);
  if (loading) return <Loader />;

  const semua = hasil.flatMap(h => h.data);
  return (
    <>
      <PeringatanGagal gagal={gagal} onUlang={muat} />
      <div className="rounded-2xl p-5 mb-4 text-white flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-8" style={HERO_STYLE}>
        <div className="lg:flex-1 min-w-0">
          <p className="text-sm font-semibold">Total uang di semua cabang</p>
          <p className="text-3xl font-black tabular-nums break-words">{formatRupiah(jumlah(semua))}</p>
        </div>
        <div className="flex flex-wrap gap-x-7 gap-y-2">
          {[['Saldo digital', isDigital], ['Kas tunai', isTunai], ['Brankas', isBrankas]].map(([label, cocok]) => (
            <div key={label}>
              <p className="text-xs font-semibold">{label}</p>
              <p className="text-base font-extrabold whitespace-nowrap tabular-nums">{formatRupiah(jumlah(semua.filter(cocok)))}</p>
            </div>
          ))}
        </div>
      </div>

      <div style={PANEL_STYLE}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-800">Saldo per Cabang</h2>
          <button className="btn btn-outline" onClick={muat}><RefreshCw size={14} /> Refresh</button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
          {hasil.map(({ cabang, data }) => (
            <KartuSaldoCabang key={cabang._id} cabang={cabang} data={data} onKelola={() => onPilih(cabang._id)} />
          ))}
        </div>
      </div>
    </>
  );
}

export default function OwnerSaldoPage() {
  return (
    <OwnerPilihCabang
      renderSemua={(daftar, pilih) => <SemuaSaldo daftar={daftar} onPilih={pilih} />}
      renderCabang={(cabang) => <SaldoPage cabang={cabang} />}
    />
  );
}

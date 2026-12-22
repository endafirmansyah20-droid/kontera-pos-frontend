import React from 'react';
import { Banknote, ChevronRight, Lock, RefreshCw, Wallet } from 'lucide-react';
import { apiUntukCabang } from '../services/api';
import { formatRupiah } from '../utils/helpers';
import { Loader } from '../components/UI';
import OwnerPilihCabang, { PeringatanGagal, useSemuaCabang } from '../components/OwnerPilihCabang';
import { CARD_BG, HERO_STYLE, PANEL_STYLE } from '../utils/ownerTheme';
import SaldoPage from './SaldoPage';

const ambilSaldo = (id) => apiUntukCabang(id).saldoAPI.getAll();
const isTunai = (a) => a.akunId.startsWith('tunai');
// Brankas bukan saldo digital, sama seperti hitungan Dashboard Owner
const isDigital = (a) => !isTunai(a) && a.akunId !== 'brankas';
const isBrankas = (a) => a.akunId === 'brankas';
const jumlah = (arr) => arr.reduce((t, a) => t + (a.saldo || 0), 0);

function SemuaSaldo({ daftar, onPilih }) {
  const { loading, hasil, gagal, muat } = useSemuaCabang(daftar, ambilSaldo);
  if (loading) return <Loader />;

  const semua = hasil.flatMap(h => h.data);
  return (
    <>
      <PeringatanGagal gagal={gagal} onUlang={muat} />
      <div className="rounded-xl p-5 mb-4 text-white grid grid-cols-1 sm:grid-cols-3 gap-4" style={HERO_STYLE}>
        {[['Total Saldo Digital', Wallet, jumlah(semua.filter(isDigital))],
          ['Total Kas Tunai', Banknote, jumlah(semua.filter(isTunai))],
          ['Total Brankas', Lock, jumlah(semua.filter(isBrankas))]].map(([label, Icon, nilai]) => (
          <div key={label} className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(255,255,255,0.18)' }}>
              <Icon size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold">{label}</p>
              <p className="text-xl font-black break-words">{formatRupiah(nilai)}</p>
            </div>
          </div>
        ))}
      </div>

      <div style={PANEL_STYLE}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-800">Saldo per Cabang</h2>
          <button className="btn btn-outline" onClick={muat}><RefreshCw size={14} /> Refresh</button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {hasil.map(({ cabang, data }) => (
            <div key={cabang._id} className="rounded-xl p-4 border border-slate-200" style={{ background: CARD_BG }}>
              <button type="button" onClick={() => onPilih(cabang._id)} className="w-full flex items-center justify-between gap-2 text-left mb-3">
                <span className="text-sm font-bold text-slate-800 truncate">{cabang.nama}</span>
                <span className="text-xs font-semibold text-blue-600 flex items-center flex-shrink-0">Kelola <ChevronRight size={14} /></span>
              </button>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
                <div><p className="text-xs text-slate-600">Saldo Digital</p>
                  <p className="text-sm font-bold text-slate-800 break-words">{formatRupiah(jumlah(data.filter(isDigital)))}</p></div>
                <div><p className="text-xs text-slate-600">Kas Tunai</p>
                  <p className="text-sm font-bold text-slate-800 break-words">{formatRupiah(jumlah(data.filter(isTunai)))}</p></div>
                <div><p className="text-xs text-slate-600">Brankas</p>
                  <p className="text-sm font-bold text-slate-800 break-words">{formatRupiah(jumlah(data.filter(isBrankas)))}</p></div>
              </div>
              <div className="border-t border-slate-200 pt-2">
                {data.filter(isDigital).map(a => (
                  <div key={a._id} className="flex justify-between gap-3 py-1 text-xs">
                    <span className="text-slate-600 truncate">{a.namaAkun}</span>
                    <span className="font-semibold whitespace-nowrap" style={{ color: a.saldo < 0 ? '#dc2626' : '#1e293b' }}>{formatRupiah(a.saldo)}</span>
                  </div>
                ))}
              </div>
            </div>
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

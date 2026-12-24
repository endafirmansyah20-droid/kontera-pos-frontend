import React from 'react';
import { ChevronRight, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import OwnerPilihCabang from './OwnerPilihCabang';
import { CARD_BG, PANEL_STYLE } from '../utils/ownerTheme';

function PilihToko({ daftar, onPilih, judul }) {
  if (!daftar.length) return (
    <div className="text-center" style={{ ...PANEL_STYLE, padding: 40 }}>
      <p className="text-base font-bold text-slate-800">Belum ada cabang aktif</p>
      <p className="text-sm text-slate-600 mt-1 mb-4">Tambahkan atau aktifkan cabang dulu.</p>
      <Link to="/owner/cabang" className="btn btn-primary mx-auto inline-flex">Buka menu Cabang</Link>
    </div>
  );
  return (
    <div style={PANEL_STYLE}>
      <h2 className="text-lg font-bold text-slate-800">{judul}</h2>
      <p className="text-sm text-slate-600 mt-0.5 mb-4">Stok, saldo, dan kas yang dipakai mengikuti cabang ini.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {daftar.map(c => (
          <button key={c._id} type="button" onClick={() => onPilih(c._id)}
            className="text-left rounded-xl p-4 border border-slate-200 flex items-center gap-3" style={{ background: CARD_BG }}>
            <Store size={22} style={{ color: '#8b1a6b' }} className="flex-shrink-0" />
            <span className="flex-1 min-w-0 text-base font-bold text-slate-800 break-words">{c.nama}</span>
            <ChevronRight size={18} className="text-slate-500 flex-shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}

// Owner mengerjakan tugas kasir (transaksi, servis, closing) di satu cabang, memakai
// halaman yang sama dengan karyawan. Cabang wajib dipilih dulu; kalau hanya satu, langsung masuk.
export default function OwnerKerjaCabang({ judul, petunjuk, children }) {
  return (
    <OwnerPilihCabang wajibPilih petunjuk={petunjuk}
      renderSemua={(daftar, pilih) => <PilihToko daftar={daftar} onPilih={pilih} judul={judul} />}
      renderCabang={children}
    />
  );
}

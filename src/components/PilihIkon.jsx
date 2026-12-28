import React, { useState } from 'react';
import { IKON_AKUN } from '../utils/ikonAkun';
import { SearchInput } from './UI';

const JUMLAH = Object.values(IKON_AKUN).flat().length;
const rapikan = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, '');

// Pilihan ikon di Kelola Akun. Kelompok yang sama dengan grup akunnya tampil paling atas.
export default function PilihIkon({ value, grup, onChange }) {
  const [cari, setCari] = useState('');
  const kunci = rapikan(cari);
  const bagian = Object.entries(IKON_AKUN)
    .sort(([a], [b]) => (b === grup) - (a === grup))
    .map(([nama, isi]) => [nama, isi.filter(([k, label]) => rapikan(label + k).includes(kunci))])
    .filter(([, isi]) => isi.length);

  return (
    <div>
      <span className="label">Ikon</span>
      <SearchInput value={cari} onChange={setCari} placeholder={`Cari dari ${JUMLAH} ikon, contoh: Mandiri`} className="mb-2" />
      <div className="bg-slate-50 rounded-xl px-3 pb-3 overflow-y-auto" style={{ maxHeight: 280 }}>
        {bagian.length === 0 && <p className="pt-3 text-sm text-slate-600">Ikon tidak ditemukan. Pakai "Bank lain", "E-Wallet lain", atau salah satu ikon Server.</p>}
        {bagian.map(([nama, isi]) => (
          <div key={nama} role="group" aria-label={nama}>
            <p className="text-xs font-bold text-slate-600 pt-3 pb-1.5">{nama}</p>
            <div className="grid grid-cols-4 gap-2">
              {isi.map(([k, label]) => {
                const file = `${k}.png`;
                const dipilih = value === file;
                return (
                  <button key={k} type="button" aria-pressed={dipilih} onClick={() => onChange(file)}
                    className={`flex flex-col items-center gap-1 py-1.5 px-0 rounded-lg border-2 transition ${dipilih ? 'border-blue-500 bg-blue-50' : 'border-transparent bg-white hover:bg-slate-100'}`}>
                    <img src={`/icons/${file}`} alt="" loading="lazy" className="w-12 h-12 object-contain" />
                    <span className={`text-[11px] font-semibold leading-tight text-center break-words w-full ${dipilih ? 'text-blue-700' : 'text-slate-600'}`}>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

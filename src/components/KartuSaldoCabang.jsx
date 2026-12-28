import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import { formatRupiah } from '../utils/helpers';
import { CARD_BG } from '../utils/ownerTheme';
import { iconSrc } from './PilihAkun';

export const isTunai = (a) => a.akunId.startsWith('tunai');
// Brankas bukan saldo digital, sama seperti hitungan Dashboard Owner
export const isDigital = (a) => !isTunai(a) && a.akunId !== 'brankas';
export const isBrankas = (a) => a.akunId === 'brankas';
export const jumlah = (arr) => arr.reduce((t, a) => t + (a.saldo || 0), 0);

const GRUP = ['Server Pulsa', 'Bank', 'E-Wallet'];
const BAGIAN = [['Digital', isDigital, '#2563eb'], ['Kas tunai', isTunai, '#16a34a'], ['Brankas', isBrankas, '#d97706']];
const BATAS_RENDAH = 50000; // sama dengan tanda "Rendah" di SaldoPage

// Server pulsa yang pernah dipakai lalu Rp 0 berarti habis; akun Rp 0 lainnya dianggap tidak dipakai.
const tanda = (a) => {
  if (a.saldo < 0) return 'Minus';
  if (a.saldo > 0) return a.saldo < BATAS_RENDAH ? 'Rendah' : '';
  return a.group === 'Server Pulsa' && a.jumlahMutasi > 0 ? 'Habis' : '';
};

function BarisAkun({ akun }) {
  const t = tanda(akun);
  return (
    <div className="flex items-center gap-2.5 py-1.5">
      <span className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center flex-shrink-0 overflow-hidden">
        <img src={iconSrc(akun)} alt="" className="w-6 h-6 object-contain" />
      </span>
      <span className="flex-1 min-w-0 text-sm font-semibold text-slate-700 break-words">
        {akun.namaAkun}
        {t && <span className={`ml-1.5 inline-block rounded-md px-1.5 text-xs font-bold ${t === 'Rendah' ? 'bg-amber-200 text-amber-900' : 'bg-red-100 text-red-700'}`}>{t}</span>}
      </span>
      <span className={`text-sm font-bold whitespace-nowrap tabular-nums ${akun.saldo < 0 ? 'text-red-600' : 'text-slate-800'}`}>{formatRupiah(akun.saldo)}</span>
    </div>
  );
}

const TOMBOL = 'w-full min-h-[44px] flex items-center gap-1 text-left text-xs font-bold text-blue-700';

export default function KartuSaldoCabang({ cabang, data, onKelola }) {
  const [terbuka, setTerbuka] = useState(false);       // hanya berpengaruh di HP
  const [tampilKosong, setTampilKosong] = useState(false);

  const digital = data.filter(isDigital);
  const nilai = BAGIAN.map(([label, cocok, warna]) => ({ label, warna, saldo: jumlah(data.filter(cocok)) }));
  const total = nilai.reduce((t, n) => t + n.saldo, 0);
  const totalBar = nilai.reduce((t, n) => t + Math.max(0, n.saldo), 0);
  const minus = digital.filter(a => a.saldo < 0);
  const perluDiisi = digital.filter(a => ['Rendah', 'Habis'].includes(tanda(a)));
  const kosong = digital.filter(a => !a.saldo && !tanda(a));
  const tampil = tampilKosong ? digital : digital.filter(a => !kosong.includes(a));
  const grup = GRUP.concat('Lainnya')
    .map(g => [g, tampil.filter(a => (GRUP.includes(a.group) ? a.group : 'Lainnya') === g)])
    .filter(([, isi]) => isi.length);

  return (
    <article className="rounded-2xl p-4 border border-pink-200" style={{ background: CARD_BG }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-800 break-words">
            {cabang.nama}{cabang.isActive === false && <span className="font-semibold text-slate-500"> (nonaktif)</span>}
          </h3>
          <p className={`text-2xl font-black tabular-nums break-words ${total < 0 ? 'text-red-600' : 'text-slate-800'}`}>{formatRupiah(total)}</p>
        </div>
        <button type="button" onClick={onKelola} aria-label={`Kelola saldo ${cabang.nama}`}
          className="min-h-[44px] -mt-2.5 pl-2 text-xs font-bold text-blue-700 flex items-center flex-shrink-0">
          Kelola <ChevronRight size={14} />
        </button>
      </div>

      <div className="flex gap-0.5 h-2.5 rounded-full overflow-hidden bg-slate-200 mt-3 mb-2" aria-hidden="true">
        {nilai.filter(n => n.saldo > 0).map(n => (
          <span key={n.label} style={{ width: `${(n.saldo / totalBar) * 100}%`, background: n.warna }} />
        ))}
      </div>
      <div className="flex flex-wrap justify-between gap-x-3 gap-y-1.5">
        {nilai.map(n => (
          <div key={n.label}>
            <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm" style={{ background: n.warna }} />{n.label}
            </p>
            <p className={`text-[13px] font-bold whitespace-nowrap tabular-nums ${n.saldo < 0 ? 'text-red-600' : 'text-slate-800'}`}>{formatRupiah(n.saldo)}</p>
          </div>
        ))}
      </div>

      {minus.length > 0 && (
        <p className="mt-3 rounded-xl px-3 py-2 text-xs font-bold bg-red-100 text-red-800 flex gap-1.5">
          <AlertTriangle size={14} className="flex-shrink-0 mt-px" /> Saldo minus: {minus.map(a => a.namaAkun).join(', ')}
        </p>
      )}
      {perluDiisi.length > 0 && (
        <p className="mt-3 rounded-xl px-3 py-2 text-xs font-bold bg-yellow-100 text-yellow-900 flex gap-1.5">
          <AlertTriangle size={14} className="flex-shrink-0 mt-px" /> Perlu diisi: {perluDiisi.map(a => a.namaAkun).join(', ')}
        </p>
      )}

      {digital.length > 0 && (
        <>
          <button type="button" className={`${TOMBOL} sm:hidden mt-1 -mb-2`} aria-expanded={terbuka} onClick={() => setTerbuka(t => !t)}>
            {terbuka ? 'Tutup rincian' : 'Lihat rincian akun'} <ChevronDown size={14} className={terbuka ? 'rotate-180' : ''} />
          </button>
          <div className={`${terbuka ? 'block' : 'hidden'} sm:block border-t border-pink-200 mt-3 pt-1`}>
            {grup.map(([g, isi]) => (
              <div key={g} className="mt-2">
                <p className="text-xs font-bold text-slate-500">{g}</p>
                {isi.map(a => <BarisAkun key={a._id} akun={a} />)}
              </div>
            ))}
            {kosong.length > 0 && (
              <button type="button" className={`${TOMBOL} -mb-2`} aria-expanded={tampilKosong} onClick={() => setTampilKosong(t => !t)}>
                {tampilKosong ? 'Sembunyikan akun kosong' : `${kosong.length} akun kosong, tampilkan`}
              </button>
            )}
          </div>
        </>
      )}
    </article>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { formatRupiah } from '../utils/helpers';

const GRUP = ['Server Pulsa', 'Bank', 'E-Wallet', 'Tunai'];

export const getAkunIcon = (akunId = '') => {
  const id = String(akunId).toLowerCase();
  if (id.includes('brilink'))  return 'brilink.png';
  if (id.includes('brimo'))    return 'bri.png';
  if (id.includes('bri'))      return 'bri.png';
  if (id.includes('bca'))      return 'bca.png';
  if (id.includes('bni'))      return 'bni.png';
  if (id.includes('permata'))  return 'permata.png';
  if (id.includes('seabank'))  return 'seabank.png';
  if (id.includes('dana'))     return 'dana.png';
  if (id.includes('ovo'))      return 'ovo.png';
  if (id.includes('gopay'))    return 'gopay.png';
  if (id.includes('shopee'))   return 'shopeepay.png';
  if (id.includes('linkaja'))  return 'linkaja.png';
  if (id.includes('qris'))     return 'qris.png';
  if (id.includes('digipos'))  return 'digipos.png';
  if (id.includes('isaku'))    return 'isaku.png';
  if (id.includes('radar'))    return 'radarpulsa.png';
  if (id.includes('mitra'))    return 'mitrabl.png';
  if (id.includes('tunai'))    return 'kastunai.png';
  return 'bank.png';
};

// Logo akun: pilihan dari Kelola Akun, atau ditebak dari akunId.
export const iconSrc = (akun) => `/icons/${akun?.iconFile || getAkunIcon(akun?.akunId)}`;

// Pilihan akun dengan logo (select bawaan browser tidak bisa menampilkan gambar).
// Daftarnya terbuka di tempat, bukan melayang, supaya tidak terpotong di dalam Modal.
// `tampilSaldo` false menyembunyikan saldo.
export default function PilihAkun({ akun, value, onChange, label, urutanGrup = GRUP, tampilSaldo = true, kelasLabel = 'label' }) {
  const [buka, setBuka] = useState(false);
  const wadah = useRef(null);
  const tombol = useRef(null);
  const terpilih = akun.find(s => s.akunId === value);

  useEffect(() => {
    if (!buka) return undefined;
    wadah.current?.scrollIntoView({ block: 'nearest' });
    const diLuar = (e) => { if (!wadah.current?.contains(e.target)) setBuka(false); };
    document.addEventListener('pointerdown', diLuar);
    return () => document.removeEventListener('pointerdown', diLuar);
  }, [buka]);

  const tutup = () => { setBuka(false); tombol.current?.focus(); };
  const warnaSaldo = (s) => (s.saldo < 50000 ? 'text-red-600 dark:text-red-400' : 'text-green-700 dark:text-green-400');

  return (
    <div ref={wadah} onKeyDown={e => { if (e.key === 'Escape' && buka) { e.stopPropagation(); tutup(); } }}>
      <span className={kelasLabel}>{label}</span>
      <button ref={tombol} type="button" className="input !px-3 flex items-center gap-3 text-left"
        aria-expanded={buka} aria-label={`${label}: ${terpilih?.namaAkun || 'belum dipilih'}`} onClick={() => setBuka(b => !b)}>
        {terpilih ? (
          <>
            <img src={iconSrc(terpilih)} alt="" className="w-8 h-8 object-contain rounded-lg flex-shrink-0" />
            <span className="flex-1 min-w-0">
              <span className="block font-semibold break-words">{terpilih.namaAkun}</span>
              {tampilSaldo && <span className={`block text-xs font-bold ${warnaSaldo(terpilih)}`}>{formatRupiah(terpilih.saldo)}</span>}
            </span>
          </>
        ) : <span className="flex-1 text-slate-500 dark:text-slate-300">Pilih akun</span>}
        <ChevronDown size={18} className={`flex-shrink-0 text-slate-500 dark:text-slate-300 transition-transform ${buka ? 'rotate-180' : ''}`} />
      </button>
      {buka && (
        <div className="mt-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 overflow-y-auto" style={{ maxHeight: 260 }}>
          {akun.length === 0 && <p className="p-4 text-sm text-center text-slate-500 dark:text-slate-300">Tidak ada akun</p>}
          {urutanGrup.map(g => {
            const isi = akun.filter(s => s.group === g);
            if (!isi.length) return null;
            return (
              <div key={g} role="group" aria-label={g}>
                <p className="px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-200 bg-slate-100 dark:bg-slate-800">{g}</p>
                {isi.map(s => (
                  <button key={s.akunId} type="button" aria-pressed={s.akunId === value}
                    onClick={() => { onChange(s.akunId); tutup(); }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-left ${s.akunId === value ? 'bg-blue-50 dark:bg-slate-600' : 'hover:bg-slate-50 dark:hover:bg-slate-600'}`}>
                    <img src={iconSrc(s)} alt="" className="w-8 h-8 object-contain rounded-lg flex-shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100 break-words">{s.namaAkun}</span>
                      {tampilSaldo && <span className={`block text-xs font-bold ${warnaSaldo(s)}`}>{formatRupiah(s.saldo)}</span>}
                    </span>
                    {s.akunId === value && <Check size={18} className="text-blue-600 dark:text-blue-300 flex-shrink-0" />}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

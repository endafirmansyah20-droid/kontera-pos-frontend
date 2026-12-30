import React from 'react';
import { Plus, Trash2, X } from 'lucide-react';

export const JENIS_BARIS = [['pendapatan', 'Pendapatan'], ['potongan', 'Potongan']];

export function IsianRp({ nilai, onUbah, placeholder = '0', className = '', ...rest }) {
  return (
    <span className={`flex items-center rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-600 focus-within:ring-2 focus-within:ring-blue-300 ${className}`}>
      Rp
      <input inputMode="numeric" autoComplete="off" placeholder={placeholder} {...rest}
        className="w-full min-w-0 bg-transparent py-2.5 pl-2 font-bold text-slate-800 outline-none placeholder:font-medium placeholder:text-slate-500"
        value={nilai === '' || nilai == null ? '' : Number(nilai).toLocaleString('id-ID')}
        onChange={e => { const t = e.target.value.replace(/\D/g, '').slice(0, 9); onUbah(t === '' ? '' : Number(t)); }} />
    </span>
  );
}

const CONTOH = { pendapatan: 'Misalnya Uang transport', potongan: 'Misalnya Iuran BPJS' };

// Aturan Gaji: pendapatan atau potongan buatan Owner yang ikut dihitung setiap bulan.
export function BuatanOwner({ jenis, daftar, karyawan, onUbah }) {
  const nama = jenis === 'pendapatan' ? 'pendapatan' : 'potongan';
  const ganti = (kunci, v) => onUbah(daftar.map(b => (b.kunci === kunci ? { ...b, ...v } : b)));
  const pilih = (b, id) => ganti(b.kunci, { orang: b.orang.includes(id) ? b.orang.filter(x => x !== id) : [...b.orang, id] });
  const banyakCabang = new Set(karyawan.map(k => k.cabangNama)).size > 1;
  return (
    <section className="py-4 border-t border-slate-200">
      <h4 className="text-sm font-bold text-slate-800">{jenis === 'pendapatan' ? 'Pendapatan' : 'Potongan'} buatan sendiri</h4>
      <p className="text-xs text-slate-600">Muncul otomatis di slip setiap bulan dengan nama yang Anda tulis.</p>
      <div className="space-y-3 mt-3">
        {daftar.filter(b => b.jenis === jenis).map((b, i) => (
          <div key={b.kunci} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
            <div className="flex gap-2">
              <input className="input flex-1 min-w-0" maxLength={40} autoComplete="off" aria-label={`Nama ${nama} ${i + 1}`} placeholder={CONTOH[jenis]} value={b.nama} onChange={e => ganti(b.kunci, { nama: e.target.value })} />
              <button type="button" className="btn btn-outline p-2.5 text-red-600" aria-label={`Hapus ${b.nama || `${nama} ${i + 1}`}`} onClick={() => onUbah(daftar.filter(x => x.kunci !== b.kunci))}><Trash2 size={14} /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <IsianRp aria-label={`Besar ${b.nama || nama}`} nilai={b.nilai} onUbah={v => ganti(b.kunci, { nilai: v })} />
              <select className="input" aria-label={`${b.nama || nama} berlaku untuk`} value={b.semua ? 'semua' : 'pilih'} onChange={e => ganti(b.kunci, { semua: e.target.value === 'semua' })}>
                <option value="semua">Semua orang</option>
                <option value="pilih">Orang tertentu</option>
              </select>
            </div>
            {!b.semua && (
              <div className="grid sm:grid-cols-2 gap-x-3">
                {karyawan.map(k => (
                  <label key={k._id} className="flex items-center gap-2.5 py-2 text-sm text-slate-700 cursor-pointer">
                    <input type="checkbox" className="w-5 h-5 flex-shrink-0" checked={b.orang.includes(k._id)} onChange={() => pilih(b, k._id)} />
                    <span className="min-w-0 break-words">{k.name}{banyakCabang && <span className="block text-xs text-slate-600">{k.cabangNama}</span>}</span>
                  </label>
                ))}
                {!karyawan.length && <p className="text-sm text-slate-600">Belum ada karyawan.</p>}
              </div>
            )}
          </div>
        ))}
        <button type="button" className="btn btn-outline" onClick={() => onUbah([...daftar, { kunci: `baru-${Date.now()}`, jenis, nama: '', nilai: '', semua: true, orang: [] }])}><Plus size={14} /> Tambah {nama}</button>
      </div>
    </section>
  );
}

// Koreksi satu slip: baris yang hanya berlaku di bulan itu, misalnya kasbon.
export function KhususBulanIni({ jenis, daftar, onUbah }) {
  const nama = jenis === 'pendapatan' ? 'pendapatan' : 'potongan';
  const ganti = (kunci, v) => onUbah(daftar.map(b => (b.kunci === kunci ? { ...b, ...v } : b)));
  return (
    <>
      {daftar.filter(b => b.jenis === jenis).map((b, i) => (
        <div key={b.kunci} className="rounded-xl border border-slate-200 p-2.5 space-y-2">
          <div className="flex gap-2">
            <input className="input flex-1 min-w-0" maxLength={40} autoComplete="off" aria-label={`Keterangan ${nama} tambahan ${i + 1}`} placeholder={jenis === 'pendapatan' ? 'Misalnya Bonus target' : 'Misalnya Kasbon 12 Des'} value={b.nama} onChange={e => ganti(b.kunci, { nama: e.target.value })} />
            <button type="button" className="p-2.5 rounded-lg text-slate-600 hover:bg-slate-100" aria-label={`Hapus ${b.nama || `${nama} tambahan ${i + 1}`}`} onClick={() => onUbah(daftar.filter(x => x.kunci !== b.kunci))}><X size={18} /></button>
          </div>
          <IsianRp aria-label={`Besar ${b.nama || nama}`} nilai={b.nilai} onUbah={v => ganti(b.kunci, { nilai: v })} />
        </div>
      ))}
      <button type="button" className="w-full rounded-lg border-2 border-dashed border-blue-300 py-2.5 text-sm font-bold text-blue-700 flex items-center justify-center gap-1.5 hover:bg-blue-50"
        onClick={() => onUbah([...daftar, { kunci: `baru-${Date.now()}`, jenis, nama: '', nilai: '' }])}><Plus size={15} /> Tambah khusus bulan ini</button>
    </>
  );
}

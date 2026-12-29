import React, { useEffect, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';

const keTampil = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso || '') ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');

// "30/12/2026" → "2026-12-30"; null kalau belum lengkap atau tanggalnya tidak ada.
const keIso = (teks) => {
  const c = teks.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!c) return null;
  const [h, b, t] = c.slice(1).map(Number);
  const d = new Date(Date.UTC(t, b - 1, h));
  return t >= 1900 && d.getUTCMonth() === b - 1 && d.getUTCDate() === h ? d.toISOString().slice(0, 10) : null;
};

// Garis miring ditambahkan sendiri saat mengetik angka: 30122026 → 30/12/2026.
const rapikan = (teks) => {
  const t = teks.replace(/[^\d/]/g, '')
    .replace(/^(\d)\//, (_, h) => `0${h}/`)
    .replace(/^(\d\d)\/(\d)\//, (_, h, b) => `${h}/0${b}/`);
  const a = t.replace(/\D/g, '').slice(0, 8);
  const hasil = [a.slice(0, 2), a.slice(2, 4), a.slice(4)].filter(Boolean).join('/');
  return t.endsWith('/') && (a.length === 2 || a.length === 4) ? `${hasil}/` : hasil;
};

/**
 * Pengganti <input type="date">: selalu tanggal/bulan/tahun, sedangkan bawaan browser
 * mengikuti bahasa HP. `value` dan e.target.value tetap "YYYY-MM-DD".
 * Ikon (di HP: seluruh kolom) membuka kalender bawaan. `kotak` = kelas pembungkus (lebar, jarak).
 */
export default function InputTanggal({ value, onChange, min, max, className = 'input', style, kotak = '', ...lain }) {
  const [teks, setTeks] = useState(() => keTampil(value));
  const ref = useRef(null);
  const iso = keIso(teks);

  useEffect(() => { setTeks(t => ((keIso(t) || '') === (value || '') ? t : keTampil(value))); }, [value]);

  useEffect(() => {
    const salah = teks && !iso ? 'Tulis tanggal seperti 30/12/2026'
      : iso && min && iso < min ? `Paling awal ${keTampil(min)}`
        : iso && max && iso > max ? `Paling akhir ${keTampil(max)}` : '';
    ref.current.setCustomValidity(salah);
  }, [teks, iso, min, max]);

  const kirim = (v) => { if (v !== (value || '')) onChange({ target: { value: v } }); };
  const ketik = (e) => {
    const { value: v, selectionStart } = e.target;
    const baru = selectionStart === v.length ? rapikan(v) : v.replace(/[^\d/]/g, '').slice(0, 10);
    setTeks(baru);
    if (!baru) kirim('');
    else if (keIso(baru)) kirim(keIso(baru));
  };

  return (
    <span className={`relative block ${kotak}`}>
      <input {...lain} ref={ref} type="text" inputMode="numeric" autoComplete="off" placeholder="hh/bb/tttt"
        className={className} style={{ ...style, paddingRight: 34 }} value={teks} onChange={ketik}
        // Belum lengkap → kembali ke tanggal terakhir, supaya yang terlihat sama dengan yang disimpan.
        onBlur={() => setTeks(keTampil(value))} />
      <Calendar size={16} aria-hidden="true" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
      <input type="date" tabIndex={-1} aria-label="Pilih dari kalender" className="kalender-asli" value={keTampil(value) ? value.slice(0, 10) : ''} min={min} max={max}
        onClick={e => { try { e.currentTarget.showPicker(); } catch { /* browser lama membuka kalender sendiri */ } }}
        onChange={e => kirim(e.target.value)} />
    </span>
  );
}

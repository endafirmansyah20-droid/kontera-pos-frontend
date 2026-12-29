import React, { useEffect, useRef, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatRupiah } from '../utils/helpers';
import Donat from './Donat';

// Urutan ini sudah diperiksa agar tetap terbedakan oleh mata buta warna.
const WARNA = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
export const warnaCabang = (i) => WARNA[i] || '#94a3b8';

const angka = (n, d) => n.toLocaleString('id-ID', { maximumFractionDigits: d });
const ringkas = (n) => {
  const a = Math.abs(n);
  return a >= 1e9 ? `${angka(n / 1e9, 1)} M` : a >= 1e6 ? `${angka(n / 1e6, 1)} jt` : a >= 1e3 ? `${angka(n / 1e3, 0)} rb` : angka(n, 0);
};
const tanggalPendek = (l) => (/^\d{4}-\d{2}-\d{2}$/.test(l) ? `${+l.slice(8)}/${+l.slice(5, 7)}` : l);

const namaPendek = (nama) => { const n = nama.replace(/^cabang\s+/i, ''); return n.length > 11 ? `${n.slice(0, 10)}…` : n; };

const Kartu = ({ judul, sub, children }) => (
  <section className="min-w-0 rounded-2xl p-3 sm:p-5 bg-white border border-slate-100 shadow-sm flex flex-col">
    <h4 className="font-bold text-sm tracking-tight text-slate-800">{judul}</h4>
    <p className="text-xs text-slate-600 mb-3">{sub}</p>
    {children}
  </section>
);
const Isi = ({ memuat, kosong, children }) => (memuat || kosong ? (
  <div className="flex-1 min-h-[180px] flex items-center justify-center">
    {memuat ? <div className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full" />
      : <p className="text-xs text-slate-600 text-center">{kosong}</p>}
  </div>
) : children);
const Titik = ({ warna }) => <span className="w-2.5 h-2.5 rounded flex-shrink-0" style={{ background: warna }} />;

const Keterangan = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xl p-2.5 text-xs text-slate-700 whitespace-nowrap">
      <p className="font-bold text-slate-800">{tanggalPendek(label)}</p>
      <p className="font-extrabold text-sm text-slate-800 mb-1">{formatRupiah(payload.reduce((t, p) => t + p.value, 0))}</p>
      {[...payload].reverse().map(p => (
        <p key={p.dataKey} className="flex items-center gap-1.5"><Titik warna={p.stroke} />{namaPendek(p.name)}<b className="ml-auto pl-2">{ringkas(p.value)}</b></p>
      ))}
    </div>
  );
};

// Gelombang bertumpuk: puncaknya omset semua cabang, tiap lapis satu cabang.
export function GrafikOmset({ labels, series, period, memuat }) {
  let baris = labels.map((label, i) => ({ label, ...Object.fromEntries(series.map((s, x) => [`s${x}`, s.omset?.[i] || 0])) }));
  // Cabang tanpa penjualan tidak digambar: garisnya akan menutupi cabang lain.
  const tampil = series.map((s, i) => ({ ...s, i })).filter(s => (s.omset || []).some(Boolean));
  const ada = baris.map(b => series.some((_, x) => b[`s${x}`]));
  if (period === 'harian' && baris.length === 24) {
    // Jam yang belum datang tidak digambar sebagai nol, dan dini hari yang sepi dilewati.
    const jam = (new Date().getUTCHours() + 7) % 24;
    const pertama = ada.indexOf(true);
    const mulai = Math.max(0, Math.min(6, jam - 3, pertama < 0 ? 6 : pertama));
    baris = baris.slice(mulai, Math.max(jam, mulai + 1) + 1);
  }
  const sub = { harian: 'Per jam, hari ini', mingguan: '7 hari terakhir', bulanan: '30 hari terakhir' }[period];
  return (
    <Kartu judul="Omset per Cabang" sub={sub}>
      <Isi memuat={memuat} kosong={!ada.includes(true) && 'Belum ada penjualan'}>
        <div className="flex-1 min-h-[180px] sm:min-h-[210px] relative">
          <div className="absolute inset-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={baris} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <defs>
                  {series.map((_, i) => (
                    <linearGradient key={i} id={`omsetCabang${i}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor={warnaCabang(i)} stopOpacity={0.8} />
                      <stop offset="1" stopColor={warnaCabang(i)} stopOpacity={0.25} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tickFormatter={tanggalPendek} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={14} />
                <YAxis width={42} tickCount={4} tickFormatter={n => ringkas(n).replace(' ', '\u00a0')} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip content={<Keterangan />} cursor={{ stroke: '#94a3b8' }} wrapperStyle={{ zIndex: 10 }} />
                {tampil.map(({ i, ...s }) => (
                  <Area key={i} type="monotone" stackId="omset" dataKey={`s${i}`} name={s.nama || s.kode || `Cabang ${i + 1}`}
                    stroke={warnaCabang(i)} strokeWidth={2.5} fill={`url(#omsetCabang${i})`} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 mt-3 text-xs text-slate-700">
          {tampil.map(({ i, ...s }) => <li key={i} className="flex items-center gap-1.5 min-w-0"><Titik warna={warnaCabang(i)} /><span className="break-words min-w-0">{s.nama || s.kode}</span></li>)}
        </ul>
      </Isi>
    </Kartu>
  );
}

const lewati = (n) => ((n % 360) + 360) % 360;

// Donat yang bisa diputar: geser ke samping, atau panah kiri/kanan. Potongan yang
// berada di atas tampil di tengah. Ketuk untuk kembali ke total.
// Geser ke atas/bawah tetap menggulir halaman.
function DonatPutar({ cabang, onAtas }) {
  const [sudut, setSudut] = useState(null); // null = belum diputar, tampil total
  const tarik = useRef(null);
  const gerak = useRef(0);
  useEffect(() => () => cancelAnimationFrame(gerak.current), []);

  // Cabang yang rugi tidak punya potongan, tetapi angkanya tetap ada di daftar.
  const potong = cabang.map((c, i) => [i, c.nama, c.warna, Math.max(0, c.laba)]);
  const jumlah = potong.reduce((t, p) => t + p[3], 0);
  let atas = -1;
  if (sudut !== null && jumlah > 0) {
    let sisa = (lewati(-sudut) / 360) * jumlah;
    atas = potong.findIndex(p => { if (p[3] && sisa < p[3]) return true; sisa -= p[3]; return false; });
  }
  useEffect(() => { onAtas(atas); }, [atas, onAtas]);

  const tambah = (d) => setSudut(s => (s || 0) + d);
  const mulai = (e) => {
    if (!jumlah) return;
    cancelAnimationFrame(gerak.current);
    const k = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    tarik.current = { cx: k.left + k.width / 2, cy: k.top + k.height / 2, r: k.width / 2, x: e.clientX, y: e.clientY,
      paruh: e.clientY < k.top + k.height / 2 ? -1 : 1, jauh: 0, laju: 0, t: e.timeStamp };
  };
  const geser = (e) => {
    const p = tarik.current;
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.jauh += Math.hypot(dx, dy);
    // Paruh atas dan bawah berputar mengikuti jari, juga bila mulai dekat tengah.
    const ry = p.paruh * Math.max(p.r / 2, Math.abs(e.clientY - p.cy));
    const d = (((e.clientX - p.cx) * dy - ry * dx) / (p.r * p.r)) * (180 / Math.PI);
    p.laju = d / Math.max(8, e.timeStamp - p.t);
    p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp;
    if (p.jauh > 4) tambah(d);
  };
  const lepas = (e) => {
    const p = tarik.current;
    tarik.current = null;
    if (!p) return;
    if (p.jauh <= 4) { if (e.type === 'pointerup') setSudut(null); return; }
    let laju = e.timeStamp - p.t > 80 || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.max(-1.5, Math.min(1.5, p.laju));
    let lalu = performance.now();
    const jalan = (kini) => {
      const dt = Math.min(40, Math.max(0, kini - lalu)); lalu = kini;
      laju *= 0.996 ** dt;
      if (Math.abs(laju) < 0.01) return;
      tambah(laju * dt);
      gerak.current = requestAnimationFrame(jalan);
    };
    if (laju) gerak.current = requestAnimationFrame(jalan);
  };
  const tombol = (e) => {
    if (!jumlah) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); tambah(e.key === 'ArrowRight' ? 15 : -15); }
    if (e.key === 'Escape') setSudut(null);
  };

  const pilih = cabang[atas];
  const total = cabang.reduce((t, c) => t + c.laba, 0);
  return (
    <div className="text-center flex-shrink-0">
      <div role="group" tabIndex={0} aria-label="Donat laba, bisa diputar dengan panah kiri dan kanan" onKeyDown={tombol}
        onPointerDown={mulai} onPointerMove={geser} onPointerUp={lepas} onPointerCancel={lepas}
        className="relative inline-block rounded-full select-none cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        style={{ touchAction: 'pan-y' }}>
        {pilih && <span aria-hidden="true" className="absolute left-1/2 -translate-x-1/2 -top-1.5 border-x-[6px] border-x-transparent border-t-[8px] border-t-slate-700" />}
        <Donat kelas="w-[148px] h-[148px] sm:w-52 sm:h-52" kotak="1.5 1.5 39 39" data={potong} total={jumlah} putar={sudut || 0} tengah={ringkas(pilih ? pilih.laba : total)} ukuranTengah={6} ukuranSatuan={pilih ? 3.4 : 4}
          satuan={pilih ? namaPendek(pilih.nama) : 'total laba'}
          label={cabang.map(c => `${c.nama} ${formatRupiah(c.laba)}`).join(', ')} />
      </div>
      {jumlah > 0 && <p className="text-xs text-slate-600">{pilih ? 'Ketuk untuk total' : 'Geser untuk memutar'}</p>}
    </div>
  );
}

// Donat seperti Status langganan di super admin. cabang: [{ nama, warna, laba }]
export function GrafikLaba({ cabang, period }) {
  const [atas, setAtas] = useState(-1);
  const sub = { harian: 'Hari ini', mingguan: '7 hari terakhir', bulanan: 'Bulan ini' }[period];
  return (
    <Kartu judul="Laba per Cabang" sub={sub}>
      <div className="flex-1 flex items-center justify-center">
        <DonatPutar cabang={cabang} onAtas={setAtas} />
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 mt-3 text-xs text-slate-700">
        {cabang.map((c, i) => (
          <li key={i} className={`flex items-center gap-1.5 min-w-0 ${i === atas ? 'font-bold text-slate-900' : ''}`}>
            <Titik warna={c.warna} /><span className="break-words min-w-0">{c.nama}</span>
            {/* Cabang rugi tidak punya potongan donat, jadi hanya di sini ruginya terlihat. */}
            {c.laba < 0 && <b className="text-red-700 whitespace-nowrap">Rugi {ringkas(-c.laba)}</b>}
          </li>
        ))}
      </ul>
    </Kartu>
  );
}

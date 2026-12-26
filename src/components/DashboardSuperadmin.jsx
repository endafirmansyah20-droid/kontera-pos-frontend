import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CreditCard, Database, MessageSquare, Store } from 'lucide-react';
import { superadminAPI } from '../services/api';
import { formatRupiah } from '../utils/helpers';
import { PitaBackup } from './BackupDatabase';
import { Halaman, Muat, REDUP, TEKS, kapan, selisihHari, tgl } from './Superadmin';

const namaBulan = (b) => new Date(`${b}-15T12:00:00+07:00`).toLocaleDateString('id-ID', { month: 'short', timeZone: 'Asia/Jakarta' });
const salam = () => { const j = new Date().getHours(); return j < 4 || j >= 18 ? 'Selamat malam' : j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : 'Selamat sore'; };
const ringkas = (n) => (n >= 1e6 ? `${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt` : n >= 1000 ? `${Math.round(n / 1000)} rb` : n || '');
const STATUS = [['aktif', 'Aktif', '#0284c7'], ['gratis', 'Gratis', '#7dd3fc'], ['hampir', 'Hampir habis', '#f59e0b'], ['lewat', 'Masa habis', '#dc2626'], ['menunggu', 'Belum bayar', '#94a3b8']];
const PESAN = [['selesai', 'Selesai', '#0284c7'], ['diproses', 'Diproses', '#7dd3fc'], ['baru', 'Belum dibalas', '#f59e0b']];
const KABAR = { toko: [Store, '/client'], bayar: [CreditCard, '/subscriptions'], pesan: [MessageSquare, '/kritik-saran'], backup: [Database, '/database'] };

const Judul = ({ children }) => <h2 className={`font-extrabold ${TEKS}`}>{children}</h2>;
const Legenda = ({ data }) => (
  <ul className="flex-1 space-y-1.5">
    {data.map(([k, teks, warna, n]) => (
      <li key={k} className={`flex items-center gap-2 text-sm ${TEKS}`}><span className="w-3 h-3 rounded" style={{ background: warna }} />{teks}<b className="ml-auto">{n}</b></li>
    ))}
  </ul>
);

function Donat({ data, total }) {
  let mulai = 0;
  return (
    <svg viewBox="0 0 42 42" className="w-32 h-32 flex-shrink-0" role="img" aria-label={data.map(d => `${d[3]} ${d[1]}`).join(', ')}>
      {total === 0 && <circle cx="21" cy="21" r="16" fill="none" stroke="#cbd5e1" strokeWidth="6" />}
      {data.filter(d => d[3]).map(([k, , warna, n]) => {
        const celah = n === total ? 0 : total * 0.012;
        const el = <circle key={k} cx="21" cy="21" r="16" fill="none" stroke={warna} strokeWidth="6" pathLength={total} strokeDasharray={`${n - celah} ${total - n + celah}`} strokeDashoffset={-mulai} transform="rotate(-90 21 21)" />;
        mulai += n;
        return el;
      })}
      <text x="21" y="22" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100" style={{ fontSize: 9, fontWeight: 800 }}>{total}</text>
      <text x="21" y="27" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300" style={{ fontSize: 4, fontWeight: 600 }}>langganan</text>
    </svg>
  );
}

const Keterangan = ({ active, payload }) => (active && payload?.length ? (
  <div className="rounded-xl bg-sky-950 text-white text-sm px-3 py-1.5"><b>{payload[0].value} toko</b>, {namaBulan(payload[0].payload.bulan)}</div>
) : null);

export default function DashboardSuperadmin() {
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState(false);
  const muat = useCallback(async () => {
    setGagal(false);
    try { setData((await superadminAPI.dashboard()).data.data); } catch { setGagal(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);
  if (!data) return <Muat gagal={gagal} onUlang={muat} />;

  const ini = data.bulan[11];
  const enam = data.bulan.slice(6);
  const puncak = Math.max(1, ...enam.map(b => b.pemasukan));
  const adaBayar = data.bulan.some(b => b.pemasukan);
  const status = STATUS.map(s => [...s, data.status[s[0]] || 0]).filter(s => s[3] || ['aktif', 'gratis'].includes(s[0]));
  const totalStatus = status.reduce((t, s) => t + s[3], 0);
  const pesan = PESAN.map(p => [...p, data.pesan[p[0]] || 0]);
  const totalPesan = pesan.reduce((t, p) => t + p[3], 0);

  return (
    <Halaman>
      <PitaBackup />
      <div className="mb-4">
        <h1 className={`text-2xl font-extrabold ${TEKS}`}>{salam()}</h1>
        <p className={`text-sm ${REDUP}`}>{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>
      <div className="grid lg:grid-cols-12 gap-4">
        <section className="sa-hero lg:col-span-8 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 pt-5">
            <p className="text-sm font-semibold">Toko yang memakai KonterA</p>
            <p className="text-4xl font-extrabold leading-tight">{data.jumlahToko} toko</p>
            <p className="text-sm font-semibold">{ini.tokoBaru ? `${ini.tokoBaru} toko baru bulan ini` : 'Belum ada toko baru bulan ini'}, {data.jumlahCabang} cabang seluruhnya</p>
          </div>
          <div className="mt-auto h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.bulan} margin={{ top: 14, right: 22, left: 22, bottom: 4 }}>
                <defs><linearGradient id="saToko" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sa-garis)" stopOpacity={0.45} /><stop offset="1" stopColor="var(--sa-garis)" stopOpacity={0} /></linearGradient></defs>
                <XAxis dataKey="bulan" tickFormatter={namaBulan} tick={{ fontSize: 12, fontWeight: 600, fill: 'var(--sa-hero-teks)' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis hide domain={[0, m => Math.ceil(m * 1.1)]} />
                <Tooltip content={<Keterangan />} />
                <Area type="monotone" dataKey="toko" stroke="var(--sa-garis)" isAnimationActive={false} strokeWidth={3.5} fill="url(#saToko)" activeDot={{ r: 6 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card lg:col-span-4">
          <Judul>Status langganan</Judul>
          <div className="flex items-center gap-5 mt-3"><Donat data={status} total={totalStatus} /><Legenda data={status} /></div>
        </section>

        <section className="card lg:col-span-7">
          <Judul>Pemasukan langganan per bulan</Judul>
          <p className={`text-2xl font-extrabold ${TEKS}`}>{formatRupiah(ini.pemasukan)}</p>
          {!adaBayar && <p className={`text-sm ${REDUP}`}>Mulai terisi dari pembayaran berikutnya yang Anda konfirmasi.</p>}
          <div className="grid grid-cols-6 gap-2 items-end mt-3 text-center" style={{ height: 160 }}>
            {enam.map((b, i) => (
              <div key={b.bulan}>
                <p className={`text-xs font-bold ${TEKS}`}>{ringkas(b.pemasukan)}</p>
                <div className={`rounded-lg my-1 ${i === 5 ? 'bg-sky-600' : 'bg-sky-200 dark:bg-sky-800'}`} style={{ height: Math.max(4, (b.pemasukan / puncak) * 108) }} />
                <p className={`text-xs ${REDUP}`}>{namaBulan(b.bulan)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card lg:col-span-5">
          <Judul>Pesan pelanggan bulan ini</Judul>
          <p className={`text-2xl font-extrabold ${TEKS}`}>{totalPesan} pesan</p>
          <div className="flex gap-1 h-3.5 my-3">
            {totalPesan === 0 && <span className="flex-1 rounded bg-slate-200 dark:bg-slate-700" />}
            {pesan.filter(p => p[3]).map(p => <span key={p[0]} className="rounded" style={{ flex: p[3], background: p[2] }} />)}
          </div>
          <Legenda data={pesan} />
        </section>

        <section className="card lg:col-span-7">
          <Judul>Langganan yang segera habis</Judul>
          {data.segeraHabis.length === 0 && <p className={`text-sm py-4 ${REDUP}`}>Tidak ada langganan berbayar yang akan habis.</p>}
          <ul className="divide-y divide-slate-100 dark:divide-slate-700 mt-1">
            {data.segeraHabis.map(l => {
              const n = selisihHari(l.berlakuSampai);
              return (
                <li key={l._id}>
                  <Link to={`/subscriptions?pilih=${l._id}`} className={`flex justify-between gap-3 py-2.5 text-sm ${TEKS}`}>
                    <b className="break-words min-w-0">{l.nama}</b>
                    <span className={`whitespace-nowrap ${n < 0 ? 'text-red-700 dark:text-red-400 font-bold' : REDUP}`}>{n < 0 ? `Lewat ${-n} hari` : n === 0 ? 'Hari ini' : `${tgl(l.berlakuSampai)}, ${n} hari lagi`}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card lg:col-span-5">
          <Judul>Kabar terbaru</Judul>
          {data.kabar.length === 0 && <p className={`text-sm py-4 ${REDUP}`}>Belum ada kabar.</p>}
          <ul className="divide-y divide-slate-100 dark:divide-slate-700 mt-1">
            {data.kabar.map((k, i) => {
              const [Ikon, ke] = KABAR[k.jenis];
              return (
                <li key={i}><Link to={ke} className={`flex items-center gap-3 py-2.5 text-sm ${TEKS}`}>
                  <Ikon size={18} className="text-sky-700 dark:text-sky-400 flex-shrink-0" /><span className="flex-1 min-w-0 break-words">{k.teks}</span><span className={`text-xs whitespace-nowrap ${REDUP}`}>{kapan(k.pada)}</span>
                </Link></li>
              );
            })}
          </ul>
        </section>
      </div>
    </Halaman>
  );
}

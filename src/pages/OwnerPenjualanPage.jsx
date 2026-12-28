import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Printer, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../services/api';
import { Loader } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import useCabangTerpilih from '../hooks/useCabangTerpilih';
import { formatRupiah, CATEGORY_LABELS, PAYMENT_LABELS } from '../utils/helpers';
import { HERO_STYLE, PANEL_STYLE } from '../utils/ownerTheme';

// Warna mengikuti urutan cabang. Cabang ke-9 dan seterusnya abu-abu, namanya tetap tertulis.
const WARNA = ['#2563eb', '#d97706', '#0d9488', '#c026d3', '#65a30d', '#7c3aed', '#ea580c', '#0891b2'];
const warnaCabang = (i) => WARNA[i] || '#64748b';
const WARNA_BAYAR = { cash: '#16a34a', qris: '#2563eb', transfer: '#d97706', hutang: '#c026d3' };

const PERIODE = {
  today: { tombol: 'Hari Ini', judul: 'hari ini',         banding: 'dari kemarin sampai jam yang sama' },
  7:     { tombol: '7 Hari',   judul: '7 hari terakhir',  banding: 'dari 7 hari sebelumnya' },
  30:    { tombol: '30 Hari',  judul: '30 hari terakhir', banding: 'dari 30 hari sebelumnya' },
};
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const rp = (v) => formatRupiah(v || 0);
const angka = (v) => (v || 0).toLocaleString('id-ID');
const persen = (v, semua) => {
  const p = (v / semua) * 100;
  if (p > 0 && p < 1) return '<1%';
  return `${p > 99 && p < 100 ? 99 : Math.round(p)}%`;
};
// 'tarik_tunai' -> 'Tarik Tunai'
const namaKategori = (k) => CATEGORY_LABELS[k] || String(k || '—').replace(/_/g, ' ').replace(/^./, h => h.toUpperCase()).replace(/ ./g, h => h.toUpperCase());
const jam2 = (j) => String(j).padStart(2, '0');
const ringkas = (v) => (v >= 1e6 ? `${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })}\u00a0jt`
  : v >= 1e3 ? `${Math.round(v / 1e3)}\u00a0rb` : v);
const total = (arr, f) => arr.reduce((t, x) => t + (f(x) || 0), 0);

function Panel({ judul, children, className = '' }) {
  return (
    <section className={`report-panel min-w-0 ${className}`} style={PANEL_STYLE}>
      {judul && <h2 className="text-[15px] font-bold text-slate-800 mb-2">{judul}</h2>}
      {children}
    </section>
  );
}

const Kosong = ({ children = 'Belum ada penjualan di periode ini' }) => (
  <p className="py-8 text-center text-sm text-slate-600">{children}</p>
);

function Naik({ kini, lalu }) {
  if (!lalu) return <span className="inline-block rounded-md px-1.5 py-0.5 text-xs font-bold bg-slate-100 text-slate-700">belum ada pembanding</span>;
  const beda = Math.round(((kini - lalu) / Math.abs(lalu)) * 1000) / 10;
  const gaya = beda > 0 ? 'bg-green-100 text-green-800' : beda < 0 ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700';
  return (
    <span className={`inline-block rounded-md px-1.5 py-0.5 text-xs font-bold whitespace-nowrap ${gaya}`}>
      {beda > 0 ? '▲ naik ' : beda < 0 ? '▼ turun ' : 'sama'}{beda !== 0 && `${Math.abs(beda).toLocaleString('id-ID')}%`}
    </span>
  );
}

function Ringkasan({ periode, range }) {
  const { sekarang: k, sebelumnya: l } = periode;
  const p = PERIODE[range];
  return (
    <section className="report-panel rounded-2xl p-5 text-white flex flex-wrap items-center gap-x-9 gap-y-3" style={HERO_STYLE}>
      <div className="min-w-0 basis-full sm:basis-60 sm:flex-1">
        <p className="text-sm font-semibold">Omset {p.judul}</p>
        <p className="text-3xl font-black tabular-nums break-words">{rp(k.omset)}</p>
        <p className="text-[13px] font-medium mt-1"><Naik kini={k.omset} lalu={l.omset} /> {l.omset > 0 && p.banding}</p>
      </div>
      {[['Laba', rp(k.laba), k.laba, l.laba], ['Transaksi', angka(k.count), k.count, l.count]].map(([nama, teks, kini, lalu]) => (
        <div key={nama}>
          <p className="text-sm font-semibold">{nama}</p>
          <p className="text-lg font-extrabold tabular-nums whitespace-nowrap">{teks}</p>
          {l.count > 0 && <Naik kini={kini} lalu={lalu} />}
        </div>
      ))}
    </section>
  );
}

function IsiTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const baris = payload.filter(p => p.value > 0);
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs text-slate-700 min-w-[150px]">
      <p className="font-bold text-slate-800 mb-1">{payload[0].payload.lengkap}</p>
      {baris.map(p => (
        <p key={p.dataKey} className="flex justify-between gap-4">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: p.color }} />{p.name}</span>
          <b className="tabular-nums whitespace-nowrap">{rp(p.value)}</b>
        </p>
      ))}
      {baris.length !== 1 && <p className="flex justify-between gap-4 mt-1 pt-1 border-t border-slate-100"><span>Total</span><b className="tabular-nums">{rp(total(baris, p => p.value))}</b></p>}
    </div>
  );
}

// Label server: 'YYYY-MM-DD' (7/30 hari) atau 'HH:00' (hari ini)
const bacaLabel = (label, range) => {
  if (range === 'today') return { label: label.slice(0, 2), lengkap: `Jam ${label.slice(0, 2)}.00` };
  const d = new Date(`${label}T00:00:00`);
  return {
    label: range === '7' ? `${HARI[d.getDay()]} ${d.getDate()}` : String(d.getDate()),
    lengkap: d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }),
  };
};

function GrafikOmset({ trend, range }) {
  const series = trend?.series || [];
  let baris = (trend?.labels || []).map((label, i) => ({
    ...bacaLabel(label, range),
    ...Object.fromEntries(series.map((s, c) => [`c${c}`, s.omset?.[i] || 0])),
    total: total(series, s => s.omset?.[i]),
  }));
  const ada = baris.some(b => b.total > 0);
  // Jam tutup toko tidak perlu tampil, kecuali memang ada penjualan.
  if (range === 'today') baris = baris.filter((b, j) => (j >= 8 && j <= 21) || (baris.slice(0, j + 1).some(x => x.total) && baris.slice(j).some(x => x.total)));

  return (
    <Panel judul={range === 'today' ? 'Omset per jam' : 'Omset per hari'}>
      {!ada ? <Kosong /> : (
        <ResponsiveContainer width="100%" height={270}>
          <BarChart data={baris} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="18%">
            <CartesianGrid stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} interval="preserveStartEnd" minTickGap={6} />
            <YAxis width={46} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} tickFormatter={ringkas} tickCount={4} />
            <Tooltip content={<IsiTooltip />} cursor={{ fill: '#8b1a6b12' }} />
            {series.map((s, c) => (
              <Bar key={c} dataKey={`c${c}`} name={s.nama} stackId="omset" fill={warnaCabang(c)} stroke="#fff" strokeWidth={1} maxBarSize={28} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </Panel>
  );
}

function Baris({ nama, kanan, ket, persen, warna = '#2563eb' }) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold text-slate-700 min-w-0 break-words">{nama}</span>
        <b className="text-slate-800 whitespace-nowrap tabular-nums">{kanan}</b>
      </div>
      <p className="text-xs text-slate-500">{ket}</p>
      <div className="h-2 rounded-full overflow-hidden bg-slate-200/70 mt-1">
        <div className="h-full rounded-full" style={{ width: `${persen}%`, background: warna }} />
      </div>
    </>
  );
}

function UrutanCabang({ trend, idDari, onPilih }) {
  const daftar = (trend?.series || [])
    .map((s, i) => ({ nama: s.nama, id: idDari(i), warna: warnaCabang(i), omset: total(s.omset || [], v => v) }))
    .sort((a, b) => b.omset - a.omset);
  const semua = total(daftar, d => d.omset);
  const terbesar = daftar[0]?.omset || 0;
  return (
    <Panel judul="Urutan cabang">
      <div className="divide-y divide-pink-100">
        {daftar.map((d, i) => (
          <button key={d.id || i} type="button" className="block w-full text-left py-2" onClick={() => onPilih(d.id)}
            aria-label={`Lihat penjualan ${d.nama}`}>
            <Baris kanan={rp(d.omset)} warna={d.warna} persen={terbesar ? (d.omset / terbesar) * 100 : 0}
              ket={d.omset ? `${persen(d.omset, semua)} dari omset` : 'Belum ada penjualan'}
              nama={<><span className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5" style={{ background: d.warna }} />{d.nama}</>} />
          </button>
        ))}
      </div>
    </Panel>
  );
}

const TAB_BARANG = [['produkFisik', 'Fisik'], ['produkDigital', 'Digital'], ['kategori', 'Kategori']];

function BarangTerlaris({ data }) {
  const [tab, setTab] = useState('produkFisik');
  const kategori = tab === 'kategori';
  const isi = data?.[tab] || [];
  const nilai = (r) => (kategori ? r.omset : r.terjual) || 0;
  const terbesar = Math.max(1, ...isi.map(nilai));
  return (
    <Panel judul="Barang terlaris">
      <div className="report-hide-print flex gap-1 p-1 mb-1 rounded-xl bg-white border border-slate-200">
        {TAB_BARANG.map(([k, l]) => <TombolPilih key={k} aktif={tab === k} onClick={() => setTab(k)}>{l}</TombolPilih>)}
      </div>
      {isi.length === 0 ? <Kosong /> : (
        <div className="divide-y divide-pink-100">
          {isi.map((r, i) => {
            const terjual = `${angka(r.terjual)} terjual`;
            return (
              <div key={i} className="py-2">
                <Baris nama={kategori ? namaKategori(r.kategori) : r.nama || '—'} kanan={kategori ? rp(r.omset) : terjual} ket={kategori ? terjual : rp(r.omset)}
                  persen={(nilai(r) / terbesar) * 100} />
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function CaraBayar({ metode = [] }) {
  const semua = total(metode, m => m.total);
  return (
    <Panel judul="Cara bayar">
      {!semua ? <Kosong /> : (
        <>
          <div className="flex gap-0.5 h-3.5 rounded-full overflow-hidden mb-1" aria-hidden="true">
            {metode.filter(m => m.total > 0).map(m => <span key={m.method} style={{ width: `${(m.total / semua) * 100}%`, background: WARNA_BAYAR[m.method] || '#64748b' }} />)}
          </div>
          <div className="divide-y divide-pink-100">
            {metode.map(m => (
              <div key={m.method} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                <span className="font-semibold text-slate-700">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5" style={{ background: WARNA_BAYAR[m.method] || '#64748b' }} />
                  {PAYMENT_LABELS[m.method] || m.method} <span className="text-xs font-medium text-slate-500">{persen(m.total, semua)}</span>
                </span>
                <b className="text-slate-800 whitespace-nowrap tabular-nums">{rp(m.total)}</b>
              </div>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}

function JamRamai({ hours = [], hari = 30 }) {
  const isi = hours.filter(h => h.count > 0);
  if (!isi.length) return <Panel judul="Jam ramai"><Kosong>Belum ada penjualan dalam {hari} hari terakhir</Kosong></Panel>;
  const ramai = isi.reduce((a, b) => (b.count > a.count ? b : a));
  const awal = Math.min(8, isi[0].jam);
  const akhir = Math.max(21, isi[isi.length - 1].jam);
  const data = hours.filter(h => h.jam >= awal && h.jam <= akhir);
  return (
    <Panel judul="Jam ramai">
      <p className="text-[13px] text-slate-600 mb-2">
        Paling ramai jam <b className="text-slate-800 whitespace-nowrap">{jam2(ramai.jam)}.00 – {jam2((ramai.jam + 1) % 24)}.00</b>, dihitung dari {hari} hari terakhir
      </p>
      <ResponsiveContainer width="100%" height={140}>
        <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }} barCategoryGap="12%">
          <XAxis dataKey="jam" tick={{ fontSize: 11, fill: '#475569' }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} interval={2} tickFormatter={jam2} />
          <Tooltip cursor={{ fill: '#8b1a6b12' }} content={({ active, payload }) => (active && payload?.length ? (
            <div className="bg-white border border-slate-200 rounded-xl shadow-lg px-3 py-2 text-xs text-slate-700">
              <b>Jam {jam2(payload[0].payload.jam)}.00</b><br />{angka(payload[0].payload.count)} transaksi · {rp(payload[0].payload.omset)}
            </div>
          ) : null)} />
          <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false}>
            {data.map(h => <Cell key={h.jam} fill={h.jam === ramai.jam ? '#d97706' : '#93b4f5'} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Panel>
  );
}

function TransaksiBatal({ data }) {
  const [buka, setBuka] = useState(false);
  if (!data?.count) return <Panel><p className="text-sm font-semibold text-slate-700">Tidak ada transaksi yang dibatalkan</p></Panel>;
  const kolom = [
    ['Alasan terbanyak', (data.topReasons || []).map(r => [r.reason || 'Tanpa alasan', `${angka(r.count)} kali`])],
    ['Per cabang', (data.perCabang || []).filter(c => c.count).map(c => [c.cabangNama, `${angka(c.count)} kali · ${rp(c.totalNilai)}`])],
  ];
  return (
    <Panel>
      <button type="button" aria-expanded={buka} onClick={() => setBuka(b => !b)}
        className="w-full min-h-[44px] -my-2 flex items-center justify-between gap-3 text-left text-sm font-bold text-slate-800">
        <span>{angka(data.count)} transaksi dibatalkan, senilai <span className="whitespace-nowrap">{rp(data.totalNilai)}</span></span>
        <span className="report-hide-print flex items-center gap-1 text-blue-700 whitespace-nowrap">
          {buka ? 'Tutup' : 'Lihat alasan'} <ChevronDown size={15} className={buka ? 'rotate-180' : ''} />
        </span>
      </button>
      <div className={`${buka ? 'grid' : 'hidden'} print:!grid sm:grid-cols-2 gap-x-8 gap-y-3 mt-4 pt-3 border-t border-pink-200`}>
        {kolom.map(([judul, isi]) => (
          <div key={judul} className="min-w-0">
            <h3 className="text-xs font-bold text-slate-500">{judul}</h3>
            {isi.map(([kiri, kanan], i) => (
              <p key={i} className="flex justify-between gap-3 py-1.5 text-sm text-slate-700">
                <span className="min-w-0 break-words">{kiri}</span><b className="whitespace-nowrap tabular-nums">{kanan}</b>
              </p>
            ))}
          </div>
        ))}
      </div>
    </Panel>
  );
}

function TombolPilih({ aktif, onClick, children }) {
  return (
    <button type="button" aria-pressed={aktif} onClick={onClick}
      className={`flex-1 min-h-[38px] px-3.5 rounded-lg text-[13px] font-bold whitespace-nowrap ${aktif ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
      {children}
    </button>
  );
}

export default function OwnerPenjualanPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [cabangs, setCabangs] = useState([]);
  const [range, setRange] = useState('today');
  const [cabangId, setCabangId] = useCabangTerpilih();
  const [loading, setLoading] = useState(true);

  const loadCabangs = useCallback(async () => {
    try {
      const { data: res } = await api.get('/owner/dashboard');
      setCabangs((res.data?.subscriptions || []).filter(s => ['aktif', 'gratis'].includes(s.status) && s.cabang).map(s => s.cabang));
    } catch { /* pilihan cabang kosong, data semua cabang tetap tampil */ }
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = { range };
      if (cabangId) params.cabang = cabangId;
      const r = await api.get('/owner/penjualan-analytics', { params });
      setAnalytics(r.data?.data ?? r.data ?? null);
    } catch {
      setAnalytics(null);
      toast.error('Gagal memuat data penjualan');
    } finally {
      setLoading(false);
    }
  }, [range, cabangId]);

  useEffect(() => { if (user) loadCabangs(); }, [user, loadCabangs]);
  useEffect(() => { if (user) loadAnalytics(); }, [user, loadAnalytics]);

  // Cabang yang langganannya tidak aktif tidak ada di daftar, tetapi bisa dibuka dari Urutan cabang.
  const terdaftar = cabangs.find(c => c._id === cabangId);
  const namaCabang = !cabangId ? 'Semua Cabang' : terdaftar?.nama
    || (analytics?.metodePembayaran?.perCabang || []).find(c => c.cabangId === cabangId)?.cabangNama || 'Cabang terpilih';

  // Kelas ini menyalakan aturan cetak laporan (bukan struk) di index.css.
  const cetak = () => {
    const el = [document.documentElement, document.body];
    el.forEach(e => e.classList.add('printing-report'));
    window.addEventListener('afterprint', () => el.forEach(e => e.classList.remove('printing-report')), { once: true });
    window.print();
  };

  const perCabang = analytics?.metodePembayaran?.perCabang || []; // urutannya sama dengan trendHarian.series
  const banyakCabang = (analytics?.trendHarian?.series || []).length > 1;

  return (
    <div className="owner-report-root grid grid-cols-[minmax(0,1fr)] gap-3.5">
      <div className="print-only" style={{ display: 'none' }}>
        <h1>Laporan Penjualan</h1>
        <p>Periode: {PERIODE[range].tombol} · Cabang: {namaCabang} · Dicetak: {new Date().toLocaleString('id-ID')}</p>
      </div>

      <div className="report-hide-print flex flex-wrap items-center gap-2.5">
        <div className="flex gap-1 p-1 rounded-xl bg-white border border-slate-200 w-full sm:w-auto">
          {['today', '7', '30'].map(k => <TombolPilih key={k} aktif={range === k} onClick={() => setRange(k)}>{PERIODE[k].tombol}</TombolPilih>)}
        </div>
        <select aria-label="Pilih cabang" value={cabangId} onChange={e => setCabangId(e.target.value)}
          className="input !w-auto flex-1 sm:flex-none min-w-0 sm:ml-auto">
          <option value="">Semua Cabang</option>
          {cabangs.map(c => <option key={c._id} value={c._id}>{c.nama}</option>)}
          {cabangId && !terdaftar && <option value={cabangId}>{namaCabang}</option>}
        </select>
        <button type="button" onClick={loadAnalytics} aria-label="Muat ulang" title="Muat ulang" className="btn btn-outline min-h-[46px]"><RefreshCw size={16} /></button>
        <button type="button" onClick={cetak} disabled={loading || !analytics} className="btn btn-primary min-h-[46px]"><Printer size={16} /> Cetak</button>
      </div>

      {loading ? <Loader /> : !analytics ? (
        <Panel><Kosong>Data penjualan gagal dimuat. Tekan tombol muat ulang.</Kosong></Panel>
      ) : (
        <>
          {analytics.periode && <Ringkasan periode={analytics.periode} range={range} />}
          <div className={`grid grid-cols-[minmax(0,1fr)] gap-3.5 print:!block ${banyakCabang ? 'lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]' : ''}`}>
            <GrafikOmset trend={analytics.trendHarian} range={range} />
            {banyakCabang && <UrutanCabang trend={analytics.trendHarian} idDari={i => perCabang[i]?.cabangId} onPilih={setCabangId} />}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-2 gap-3.5 print:!block">
            <BarangTerlaris data={analytics.breakdown} />
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3.5 content-start print:!block">
              <CaraBayar metode={analytics.metodePembayaran?.global} />
              <JamRamai hours={analytics.peakHours?.hours} hari={analytics.peakHours?.windowDays} />
            </div>
          </div>
          <TransaksiBatal data={analytics.voidSummary} />
        </>
      )}
    </div>
  );
}

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Building2,
  DollarSign, TrendingUp, ShoppingCart,
  Package,
  Activity, Maximize2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { formatRupiah } from '../utils/helpers';
import AktivitasPenuh, { ActivityRow, mintaLayarPenuh } from '../components/AktivitasPenuh';
import { GrafikLaba, GrafikOmset, warnaCabang } from '../components/GrafikCabang';
import { PANEL_STYLE, HERO_STYLE } from '../utils/ownerTheme';

const fmtRp   = v => formatRupiah(v || 0);
const PERIODS = [['harian','Hari Ini'],['mingguan','7 Hari'],['bulanan','Bulan Ini']];

// Delta harian vs kemarin. Mode 'hero' pakai label "Hari pertama"
// saat kemarin=0; mode 'card' pakai "Baru".
function deltaInfo(today, yesterday, mode = 'card') {
  const t = today || 0;
  const y = yesterday || 0;
  if (y === 0) {
    if (t === 0) return { label: 'Sama seperti kemarin', color: 'gray' };
    return { label: mode === 'hero' ? 'Hari pertama' : 'Baru', color: 'green' };
  }
  const pct = ((t - y) / y) * 100;
  const rounded = pct.toFixed(1);
  if (pct > 0) return { label: `+${rounded}% dari kemarin`, color: 'green' };
  if (pct < 0) return { label: `${rounded}% dari kemarin`, color: 'red' };
  return { label: 'Sama seperti kemarin', color: 'gray' };
}

// Teks delta di atas pil putih (hero)
const DELTA_COLOR = {
  green: '#047857',
  red:   '#dc2626',
  gray:  '#475569',
};

// ── Period Selector ───────────────────────────────────────────────
function PeriodSel({ value, onChange }) {
  return (
    <div className="flex gap-1 bg-white border border-slate-100 rounded-xl p-1">
      {PERIODS.map(([k,l]) => (
        <button key={k} onClick={() => onChange(k)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            value===k ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}>{l}</button>
      ))}
    </div>
  );
}

// ── Mini Stat Strip ───────────────────────────────────────────────
function MiniStat({ icon: Icon, label, value, color }) {
  const colors = {
    blue:    'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    violet:  'bg-violet-50 text-violet-600',
  };
  return (
    <div className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3 border border-slate-100 shadow-sm flex-1">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${colors[color]}`}>
        <Icon size={16} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-400 truncate">{label}</p>
        <p className="text-lg font-black text-slate-800 leading-tight">{value}</p>
      </div>
    </div>
  );
}

// ── Sparkline (SVG murni, no library) ────────────────────────────
// Nge-stretch mengikuti lebar container via preserveAspectRatio="none".
// vectorEffect="non-scaling-stroke" jaga ketebalan garis tetap 1.5px
// meski viewBox di-stretch horizontal.
function Sparkline({ data, color, height = 40 }) {
  if (!data || data.length < 2) return null;
  const w = 100;
  const h = height;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min;
  const pad = h * 0.15;
  const yFor = (v) => range === 0
    ? h / 2
    : h - pad - ((v - min) / range) * (h - 2 * pad);
  const stepX = w / (data.length - 1);
  const points = data.map((v, i) => `${(i * stepX).toFixed(2)},${yFor(v).toFixed(2)}`).join(' ');
  const areaPoints = `0,${h} ${points} ${w},${h}`;
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none" style={{ display: 'block' }}>
      <polygon points={areaPoints} fill={color} opacity="0.15" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

// ── Metric Card ───────────────────────────────────────────────────
// Warna sama dengan kartu Dashboard admin: biru omset, hijau laba,
// ungu transaksi, oranye aset.
// Optional prop `sparkline` (array angka) → render mini chart di bawah value.
const METRIC_GRADIENT = {
  blue:   'from-blue-400 via-blue-500 to-blue-600',
  green:  'from-emerald-400 via-emerald-500 to-teal-600',
  violet: 'from-violet-400 via-violet-500 to-purple-600',
  amber:  'from-amber-400 via-amber-500 to-orange-600',
};
function MetricCard({ label, value, sub, delta, icon: Icon, accent = 'blue', sparkline }) {
  const hasSpark = sparkline && sparkline.length >= 2;
  return (
    <div className={`rounded-xl text-white bg-gradient-to-br ${METRIC_GRADIENT[accent]}`}
      style={{ padding: hasSpark ? '16px 16px 8px' : 16 }}>
      <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/20 mb-3">
        <Icon size={18} />
      </div>
      <p className="text-[11px] font-semibold tracking-wide">{label}</p>
      <p className="text-[15px] sm:text-lg font-bold leading-tight mt-1 break-words">{value}</p>
      {delta && <p className="text-[11px] font-semibold mt-1">{delta.label}</p>}
      {sub && <p className="text-[11px] mt-1 text-white/90">{sub}</p>}
      {hasSpark && (
        <div style={{ marginTop: 8 }}>
          <Sparkline data={sparkline} color="#ffffff" height={40} />
        </div>
      )}
    </div>
  );
}

// ── Aktivitas Terbaru ─────────────────────────────────────────────
function RecentActivity({ items, loading, warnaUntuk }) {
  const [penuh, setPenuh] = useState(false);
  const list = Array.isArray(items) ? items.slice(0, 10) : [];
  return (
    <div className="overflow-hidden" style={{
      background: '#ffffff',
      border: '1px solid #e2e8f0',
      borderRadius: 12,
    }}>
      <div className="px-5 py-2 flex items-center justify-between text-white"
        style={{ ...HERO_STYLE, boxShadow: 'none' }}>
        <h4 className="font-extrabold text-sm lg:text-base tracking-tight">Aktivitas Terbaru</h4>
        <button type="button" onClick={() => { mintaLayarPenuh(); setPenuh(true); }}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold bg-white text-[#8b1a6b] hover:bg-pink-50">
          <Maximize2 size={14} /> Layar penuh
        </button>
      </div>
      {loading ? (
        <div className="p-8 flex justify-center">
          <div className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full" />
        </div>
      ) : list.length === 0 ? (
        <div className="p-8 text-center">
          <Activity size={28} className="mx-auto mb-2" style={{ color: '#cbd5e1' }} />
          <p className="text-sm" style={{ color: '#64748b' }}>Belum ada aktivitas</p>
        </div>
      ) : (
        <div className="divide-y divide-white">
          {list.map(item => <ActivityRow key={item._id} item={item} warna={warnaUntuk(item.cabang?._id)} />)}
        </div>
      )}
      {penuh && <AktivitasPenuh awal={items} warnaUntuk={warnaUntuk} onTutup={() => setPenuh(false)} />}
    </div>
  );
}

// ── Dashboard Tab ─────────────────────────────────────────────────
function DashToko({ cabangList, period, recentActivity, loadingActivity, putaran }) {
  // Chart Omset/Laba per Cabang ikut prop `period` (top-level selector).
  // 'harian' → hourly hari ini, 'mingguan' → 7 hari, 'bulanan' → 30 hari.
  // Endpoint balik { labels, series }.
  const [chartData, setChartData]     = useState({ labels: [], series: [] });
  const [loadingChart, setLoadingChart] = useState(true);
  const periodeTampil = useRef(null);

  useEffect(() => {
    let alive = true;
    // Penyegaran otomatis diam-diam: grafik lama tetap tampil sampai yang baru datang.
    const diam = periodeTampil.current === period;
    if (!diam) setLoadingChart(true);
    const qs = period === 'mingguan' ? '?range=7'
             : period === 'bulanan'  ? '?range=30'
             : '';
    api.get('/owner/hourly-chart' + qs)
      .then(r => { if (!alive) return;
        const d = r.data?.data ?? r.data ?? {};
        setChartData({ labels: d.labels || [], series: d.series || [] });
        periodeTampil.current = period;
      })
      .catch(() => { if (alive && !diam) setChartData({ labels: [], series: [] }); })
      .finally(() => { if (alive) setLoadingChart(false); });
    return () => { alive = false; };
  }, [period, putaran]);

  // Satu cabang satu warna di grafik omset, grafik laba, dan Aktivitas Terbaru.
  const warnaUntuk = (id) => {
    const urut = chartData.series.findIndex(s => s.id === String(id));
    return warnaCabang(urut < 0 ? cabangList.findIndex(c => String(c._id) === String(id)) : urut);
  };

  const totalOmset = cabangList.reduce((t,c)=>t+(c[period]?.omset||0),0);
  const totalTx    = cabangList.reduce((t,c)=>t+(c[period]?.count||0),0);
  const totalLaba  = cabangList.reduce((t,c)=>t+(c[period]?.laba||0),0);
  const totalAset  = cabangList.reduce((s,c)=>s+(c.kasTunai||0)+(c.brankas||0)+(c.saldoDigital||0)+(c.nilaiStok||0),0);

  // Total hari ini vs kemarin (untuk delta % di kartu).
  // Selalu bandingkan harian vs kemarin, tidak ikut period tab.
  const totalOmsetHariIni  = cabangList.reduce((t,c)=>t+(c.harian?.omset  ||0),0);
  const totalLabaHariIni   = cabangList.reduce((t,c)=>t+(c.harian?.laba   ||0),0);
  const totalTxHariIni     = cabangList.reduce((t,c)=>t+(c.harian?.count  ||0),0);
  const totalOmsetKemarin  = cabangList.reduce((t,c)=>t+(c.kemarin?.omset ||0),0);
  const totalLabaKemarin   = cabangList.reduce((t,c)=>t+(c.kemarin?.laba  ||0),0);
  const totalTxKemarin     = cabangList.reduce((t,c)=>t+(c.kemarin?.count ||0),0);
  const deltaOmset = deltaInfo(totalOmsetHariIni, totalOmsetKemarin);
  const deltaLaba  = deltaInfo(totalLabaHariIni,  totalLabaKemarin);
  const deltaTx    = deltaInfo(totalTxHariIni,    totalTxKemarin);

  // Zip sparkline 7 hari dari semua cabang: sum omset/laba/tx per index tanggal.
  // Backend sudah pad 0 untuk hari kosong, jadi ?? 0 di sini defensif kalau
  // ada cabang yg belum kirim field sparkline.
  const sparklineGabungan = Array.from({ length: 7 }, (_, i) => ({
    omset:    cabangList.reduce((s, c) => s + (c.sparkline?.[i]?.omset    ?? 0), 0),
    laba:     cabangList.reduce((s, c) => s + (c.sparkline?.[i]?.laba     ?? 0), 0),
    jumlahTx: cabangList.reduce((s, c) => s + (c.sparkline?.[i]?.jumlahTx ?? 0), 0),
  }));

  return (
    <div className="space-y-4">
      {/* Panel untuk 4 kartu statistik */}
      <div style={PANEL_STYLE}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricCard label="Total Omset" value={fmtRp(totalOmset)} sub="Semua cabang"
            delta={deltaOmset}
            icon={DollarSign}  accent="blue"
            sparkline={sparklineGabungan.map(d => d.omset)} />
          <MetricCard label="Total Laba"  value={fmtRp(totalLaba)}  sub="Semua cabang"
            delta={deltaLaba}
            icon={TrendingUp}  accent="green"
            sparkline={sparklineGabungan.map(d => d.laba)} />
          <MetricCard label="Transaksi"   value={`${totalTx} tx`}   sub="Semua cabang"
            delta={deltaTx}
            icon={ShoppingCart} accent="violet"
            sparkline={sparklineGabungan.map(d => d.jumlahTx)} />
          <MetricCard label="Total Aset"  value={fmtRp(totalAset)}  sub="Kas · Stok · Digital"
            icon={Package}     accent="amber" />
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <GrafikOmset labels={chartData.labels} series={chartData.series} period={period} memuat={loadingChart} />
          <GrafikLaba period={period} cabang={cabangList.map(c => ({ nama: c.nama, warna: warnaUntuk(c._id), laba: c[period]?.laba || 0 }))} />
        </div>

      </div>

      <div style={PANEL_STYLE}>
        <RecentActivity items={recentActivity} loading={loadingActivity} warnaUntuk={warnaUntuk} />
      </div>
    </div>
  );
}

// ── Banner utama: omset hari ini paling menonjol, grafik 7 hari, 3 angka ringkas ──
const namaHari = (tanggal, gaya) =>
  new Date(`${tanggal}T00:00:00`).toLocaleDateString('id-ID', { weekday: gaya });

function HeroOmset({ cabangList, stats }) {
  const hariIni = cabangList.reduce((t, c) => t + (c.harian?.omset  || 0), 0);
  const kemarin = cabangList.reduce((t, c) => t + (c.kemarin?.omset || 0), 0);
  const delta   = deltaInfo(hariIni, kemarin, 'hero');
  const hari = (cabangList[0]?.sparkline || []).map((d, i) => ({
    tanggal: d.tanggal,
    omset: cabangList.reduce((t, c) => t + (c.sparkline?.[i]?.omset || 0), 0),
  }));
  const tertinggi = Math.max(...hari.map(d => d.omset), 1);

  return (
    <section className="rounded-2xl p-4 sm:p-6 mb-5 text-white" style={HERO_STYLE}>
      <div className="grid gap-5 sm:grid-cols-2 sm:items-end">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-pink-100">Omset hari ini, semua cabang</h2>
          <p className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight mt-1 break-words">{fmtRp(hariIni)}</p>
          <span className="inline-block bg-white rounded-full px-2.5 py-1 mt-2 text-xs font-bold"
            style={{ color: DELTA_COLOR[delta.color] }}>{delta.label}</span>
          <p className="text-xs text-pink-100 mt-2">Kemarin {fmtRp(kemarin)}</p>
        </div>
        {hari.length > 0 && (
          <ol className="grid grid-cols-7 gap-1.5 sm:gap-2 items-end" aria-label="Omset 7 hari terakhir">
            {hari.map((d, i) => {
              const kini = i === hari.length - 1;
              const ket  = `${namaHari(d.tanggal, 'long')}: ${fmtRp(d.omset)}`;
              return (
                <li key={d.tanggal} title={ket} className="text-center">
                  <span className="sr-only">{ket}</span>
                  <div aria-hidden="true">
                    <div className={`rounded-md mb-1.5 ${kini ? 'bg-white' : 'bg-white/30'}`}
                      style={{ height: Math.max(4, Math.round((d.omset / tertinggi) * 64)) }} />
                    <span className={`text-[11px] ${kini ? 'font-extrabold' : 'text-pink-100'}`}>{namaHari(d.tanggal, 'short')}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <dl className="grid grid-cols-3 gap-2 mt-5">
        {stats.map(([label, nilai]) => (
          <div key={label} className="flex flex-col-reverse justify-end rounded-xl px-3 py-2.5 sm:px-4 sm:py-3" style={{ background: 'rgba(255,255,255,0.14)' }}>
            <dt className="text-xs font-semibold text-pink-100">{label}</dt>
            <dd className="text-xl font-extrabold leading-tight">{nilai}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const JEDA_SEGAR = 30 * 1000;      // angka dan grafik
const JEDA_AKTIVITAS = 15 * 1000;  // Aktivitas Terbaru, permintaan pemilik

// ── Main ──────────────────────────────────────────────────────────
export default function OwnerDashboardPage() {
  const { user } = useAuth();
  const [data, setData]             = useState(null);
  const [cabangList, setCabangList] = useState([]);
  const [users, setUsers]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [period, setPeriod]         = useState('harian');
  const [recentActivity, setRecentActivity]     = useState([]);
  const [loadingActivity, setLoadingActivity]   = useState(true);
  const [putaran, setPutaran]       = useState(0);    // naik setiap penyegaran otomatis
  const [diperbarui, setDiperbarui] = useState(null); // jam angka terakhir berhasil dimuat

  const load = async () => {
    try { const { data: res } = await api.get('/owner/dashboard'); setData(res.data); }
    catch { toast.error('Gagal memuat data'); }
    finally { setLoading(false); }
  };

  const loadCabangSummary = useCallback(async () => {
    try { const r = await api.get('/owner/cabang-summary'); setCabangList(r.data.data || []); setDiperbarui(new Date()); }
    catch {}
  }, []);

  const loadUsers = async () => {
    try { const { data: res } = await api.get('/owner/users'); setUsers(res.data); }
    catch {}
  };

  const loadRecentActivity = async () => {
    try {
      const r = await api.get('/owner/recent-activity');
      const list = r.data?.data ?? r.data ?? [];
      setRecentActivity(Array.isArray(list) ? list : []);
    } catch { /* silent */ }
    finally { setLoadingActivity(false); }
  };

  useEffect(() => {
    if (!user) return; // Tunggu user siap
    const t = setTimeout(() => { load(); loadUsers(); loadCabangSummary(); loadRecentActivity(); }, 300);
    return () => clearTimeout(t);
  }, [user, loadCabangSummary]);

  // Angka, grafik, dan aktivitas menyegarkan diri selama halaman ini terlihat,
  // dan langsung begitu aplikasi dibuka lagi.
  useEffect(() => {
    if (!user) return undefined;
    const angka = () => { if (!document.hidden) { loadCabangSummary(); setPutaran(n => n + 1); } };
    const aktivitas = () => { if (!document.hidden) loadRecentActivity(); };
    const dibuka = () => { angka(); aktivitas(); };
    const idAngka = setInterval(angka, JEDA_SEGAR);
    const idAktivitas = setInterval(aktivitas, JEDA_AKTIVITAS);
    document.addEventListener('visibilitychange', dibuka);
    return () => { clearInterval(idAngka); clearInterval(idAktivitas); document.removeEventListener('visibilitychange', dibuka); };
  }, [user, loadCabangSummary]);

  const activeCabangs = data?.subscriptions?.filter(s=>['aktif','gratis'].includes(s.status)) || [];

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="lg:p-6 max-w-6xl mx-auto pb-4 lg:pb-6">

      <HeroOmset cabangList={cabangList} stats={[
        ['Total cabang', data?.totalCabang ?? 0],
        ['Cabang aktif', activeCabangs.length],
        ['Total user',   users.length],
      ]} />

      {/* ── Dashboard Content ── */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <p className="text-xs font-semibold text-slate-600">Data berdasarkan periode:</p>
          {diperbarui && (
            <p className="text-xs text-slate-600 mt-0.5">
              Diperbarui otomatis, terakhir {diperbarui.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
          )}
        </div>
        <PeriodSel value={period} onChange={setPeriod} />
      </div>
      {cabangList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 text-center py-16">
          <Building2 size={36} className="text-slate-200 mx-auto mb-3" />
          <p className="text-slate-400">Belum ada data cabang</p>
        </div>
      ) : (
        <DashToko
          cabangList={cabangList}
          period={period}
          recentActivity={recentActivity}
          loadingActivity={loadingActivity}
          putaran={putaran}
        />
      )}

    </div>
  );
}

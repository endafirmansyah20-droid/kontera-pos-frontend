import React, { useEffect, useState, useCallback } from 'react';
import api, { dashboardAPI, transactionAPI } from '../services/api';
import { formatRupiah, formatNumber } from '../utils/helpers';
import { Loader, EmptyState } from '../components/UI';
import { useNavigate } from 'react-router-dom';
import { useAuth, useFitur } from '../context/AuthContext';
import {
  TrendingUp, TrendingDown, ShoppingCart,
  AlertTriangle, DollarSign, RefreshCw, Building2,
  BarChart2, Users, BarChart3,
  Target, Sparkles, ArrowUpRight,
  Calendar, Clock, Star, CreditCard
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell
} from 'recharts';
import DashboardSuperadmin from '../components/DashboardSuperadmin';

const R = (v) => formatRupiah(v || 0);
const PALETTE = ['#6366f1','#22c55e','#f59e0b','#ec4899','#14b8a6','#f97316','#8b5cf6'];

// ── Soft Tooltip ──────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/95 backdrop-blur border border-slate-100 rounded-2xl shadow-xl p-3.5 text-xs min-w-[150px]">
      <p className="font-bold text-slate-500 mb-2 pb-1.5 border-b border-slate-50">{label}</p>
      {payload.map((p,i) => (
        <div key={i} className="flex justify-between gap-4 mt-1.5">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{background: p.color}} />
            <span className="text-slate-500">{p.name}</span>
          </div>
          <span className="font-bold text-slate-700">
            {['Tx','Transaksi'].includes(p.name) ? p.value : R(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
};

// ── Soft StatCard ─────────────────────────────────────────────────────────
function SoftStatCard({ title, value, subtitle, icon: Icon, gradient, iconBg, iconColor }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 ${gradient}`}>
      <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full opacity-10 bg-white" />
      <div className="absolute -bottom-6 -left-3 w-16 h-16 rounded-full opacity-10 bg-white" />
      <div className="relative">
        <div className={`inline-flex items-center justify-center w-9 h-9 rounded-xl ${iconBg} mb-3`}>
          <Icon size={17} className={iconColor} />
        </div>
        <p className="text-xs font-medium opacity-70 mb-1 text-white">{title}</p>
        <p className="text-lg sm:text-xl font-black text-white leading-tight break-all">{value}</p>
        {subtitle && <p className="text-xs opacity-60 mt-1 text-white truncate">{subtitle}</p>}
      </div>
    </div>
  );
}

// ── Section Header ────────────────────────────────────────────────────────
function SectionHeader({ title, subtitle, icon: Icon, iconColor = 'text-slate-500', action }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2.5">
        {Icon && (
          <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center">
            <Icon size={15} className={iconColor} />
          </div>
        )}
        <div>
          <h3 className="font-bold text-slate-700 text-sm">{title}</h3>
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

// ── Target Omset Widget ───────────────────────────────────────────────────
// Read: HANYA useAuth().cabang.targetOmset — di-set Owner via halaman detail
// cabang, di-populate backend ke response /auth/me. Tidak ada fetch tambahan
// ke /dashboard/target-omset: dua sumber bikin nilai tidak stabil.
// Pencapaian omset bulan ini di-passing dari parent (data.month.revenue).
// Read-only: target hanya diubah Owner lewat halaman detail cabang.
function TargetOmsetWidget({ monthRevenue = 0 }) {
  const { cabang } = useAuth();

  const now = new Date();
  const bulan    = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const lastDay  = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const sisaHari = Math.max(lastDay - now.getDate(), 0);

  const targetOmset     = Number(cabang?.targetOmset)     || 0;
  const omsetBulanIni   = Number(monthRevenue)            || 0;
  const pct = targetOmset > 0
    ? Math.min(Math.round((omsetBulanIni / targetOmset) * 100), 999)
    : 0;
  const barColor = pct>=100?'#22c55e':pct>=70?'#3b82f6':pct>=40?'#f59e0b':'#ef4444';
  const barGradient = pct>=100?'from-emerald-400 to-emerald-500':pct>=70?'from-blue-400 to-blue-500':pct>=40?'from-amber-400 to-amber-500':'from-red-400 to-red-500';

  return (
    <>
      <div className="bg-gradient-to-r from-slate-50 via-white to-slate-50 rounded-2xl border border-slate-100 shadow-sm p-5 h-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center">
              <Target size={18} className="text-blue-600" />
            </div>
            <div>
              <p className="font-bold text-slate-700 text-sm">Target Omset</p>
              <p className="text-xs text-slate-400">{bulan} · {sisaHari} hari lagi</p>
            </div>
          </div>
        </div>

        {targetOmset > 0 ? (
          <>
            <div className="flex items-end justify-between mb-3">
              <div>
                <p className="text-2xl font-black text-slate-800">{R(omsetBulanIni)}</p>
                <p className="text-xs text-slate-400 mt-0.5">dari target {R(targetOmset)}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black" style={{color:barColor}}>{pct}%</p>
                <p className="text-xs text-slate-400">tercapai</p>
              </div>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-1000`}
                style={{width:`${Math.min(pct,100)}%`}} />
            </div>
            <p className="text-xs text-slate-400 mt-2">
              {pct>=100 ? '🎉 Target bulan ini tercapai!' : `Kurang ${R(targetOmset-omsetBulanIni)} lagi`}
            </p>
          </>
        ) : (
          <div className="text-center py-3">
            <p className="text-sm text-slate-400 mb-2">Belum ada target omset yang ditetapkan</p>
            <p className="text-xs text-slate-400">Target diatur oleh Owner</p>
          </div>
        )}
      </div>
    </>
  );
}

// ── Target Transaksi Widget ───────────────────────────────────────────────
// Read: HANYA useAuth().cabang.targetTransaksi — di-set Owner via halaman
// detail cabang, di-populate backend ke response /auth/me. Tidak ada fetch
// tambahan ke /dashboard/target-omset: dua sumber bikin nilai tidak stabil.
// Pencapaian di-passing dari parent (data.month.transactions).
// Read-only: target hanya diubah Owner lewat halaman detail cabang.
function TargetTransaksiWidget({ monthTransactions = 0 }) {
  const { cabang } = useAuth();

  const now = new Date();
  const bulan    = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const lastDay  = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const sisaHari = Math.max(lastDay - now.getDate(), 0);

  const targetTransaksi   = Number(cabang?.targetTransaksi) || 0;
  const transaksiBulanIni = Number(monthTransactions)       || 0;
  const pct = targetTransaksi > 0
    ? Math.min(Math.round((transaksiBulanIni / targetTransaksi) * 100), 999)
    : 0;
  const barColor = pct>=100?'#22c55e':pct>=70?'#3b82f6':pct>=40?'#f59e0b':'#ef4444';
  const barGradient = pct>=100?'from-emerald-400 to-emerald-500':pct>=70?'from-blue-400 to-blue-500':pct>=40?'from-amber-400 to-amber-500':'from-red-400 to-red-500';

  return (
    <>
      <div className="bg-gradient-to-r from-slate-50 via-white to-slate-50 rounded-2xl border border-slate-100 shadow-sm p-5 h-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-100 to-purple-100 flex items-center justify-center">
              <ShoppingCart size={18} className="text-violet-600" />
            </div>
            <div>
              <p className="font-bold text-slate-700 text-sm">Target Transaksi</p>
              <p className="text-xs text-slate-400">{bulan} · {sisaHari} hari lagi</p>
            </div>
          </div>
        </div>

        {targetTransaksi > 0 ? (
          <>
            <div className="flex items-end justify-between mb-3">
              <div>
                <p className="text-2xl font-black text-slate-800">{formatNumber(transaksiBulanIni)} <span className="text-base font-bold text-slate-500">transaksi</span></p>
                <p className="text-xs text-slate-400 mt-0.5">dari target {formatNumber(targetTransaksi)} transaksi</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black" style={{color:barColor}}>{pct}%</p>
                <p className="text-xs text-slate-400">tercapai</p>
              </div>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-1000`}
                style={{width:`${Math.min(pct,100)}%`}} />
            </div>
            <p className="text-xs text-slate-400 mt-2">
              {pct>=100 ? '🎉 Target bulan ini tercapai!' : `Kurang ${formatNumber(Math.max(targetTransaksi-transaksiBulanIni,0))} transaksi lagi`}
            </p>
          </>
        ) : (
          <div className="text-center py-3">
            <p className="text-sm text-slate-400 mb-2">Belum ada target transaksi yang ditetapkan</p>
            <p className="text-xs text-slate-400">Target diatur oleh Owner</p>
          </div>
        )}
      </div>
    </>
  );
}

// ── Normal Dashboard ──────────────────────────────────────────────────────
function NormalDashboard({ data, onRefresh, loading }) {
  const now = new Date();
  const [chartRange, setChartRange] = React.useState(7);
  const [chartData, setChartData] = React.useState(null);
  const [chartLoading, setChartLoading] = React.useState(false);
  const [kategoriStats, setKategoriStats]     = React.useState(null);
  const [periodeKategori, setPeriodeKategori] = React.useState('hari');
  const [loadingKategori, setLoadingKategori] = React.useState(false);

  React.useEffect(() => {
    setLoadingKategori(true);
    // FIXED: pakai api instance (axios) bukan native fetch, supaya baseURL & token otomatis
    api.get(`/dashboard/kategori-stats?periode=${periodeKategori}`)
      .then(r => setKategoriStats(r.data?.data || null))
      .catch(() => setKategoriStats(null))
      .finally(() => setLoadingKategori(false));
  }, [periodeKategori]);

  React.useEffect(() => {
    setChartLoading(true);
    // FIXED: pakai api instance (axios) bukan native fetch
    api.get(`/dashboard/chart-data?range=${chartRange}`)
      .then(r => setChartData(r.data?.data || null))
      .catch(() => {})
      .finally(() => setChartLoading(false));
  }, [chartRange]);

  const displayChartData = chartData || data?.chartData || [];

  const navigate = useNavigate();
  const { isAdmin, isOwner } = useAuth();
  const { izin } = useFitur();
  const [anomaly, setAnomaly] = useState(null);
  useEffect(() => {
    if (!isAdmin && !isOwner) return;
    transactionAPI.getAnomalyCount().then(r => setAnomaly(r.data)).catch(() => {});
  }, [isAdmin, isOwner]);
  const jam = now.getHours();
  const greeting = jam < 11 ? '☀️ Selamat Pagi' : jam < 15 ? '🌤 Selamat Siang' : jam < 18 ? '🌅 Selamat Sore' : '🌙 Selamat Malam';

  return (
    <div className="animate-fade-in-up pb-24 lg:pb-0">
      {/* Widget Anomali Transaksi */}
      {anomaly?.count > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle size={16} className="text-red-500" />
              </div>
              <div>
                <p className="font-bold text-red-700 text-sm">⚠️ {anomaly.count} Transaksi Profit Minus Hari Ini</p>
                <p className="text-xs text-red-500">Perlu diperiksa oleh admin</p>
              </div>
            </div>
            <button onClick={() => navigate('/transaksi', { state: { tab: 'riwayat', profitMinus: true } })}
              className="btn btn-danger py-1.5 px-3 text-xs">
              Lihat Semua
            </button>
          </div>
          <div className="space-y-1.5">
            {anomaly.data?.slice(0,3).map(tx => (
              <div key={tx._id} className="flex items-center justify-between bg-white rounded-xl px-3 py-2 text-xs">
                <div>
                  <span className="font-bold text-slate-700">{tx.invoiceNumber}</span>
                  <span className="text-slate-400 ml-2">{tx.items?.[0]?.name || '-'}</span>
                </div>
                <span className="font-bold text-red-600">{formatRupiah(tx.totalProfit)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <p className="text-xs text-slate-400 font-medium mb-0.5">{greeting}</p>
          <h1 className="text-xl font-black text-slate-800">Dashboard</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {now.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
          </p>
        </div>
        <button onClick={onRefresh} disabled={loading}
          className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-blue-600 bg-white border border-slate-200 hover:border-blue-200 px-3 py-2 rounded-xl transition-all">
          <RefreshCw size={13} className={loading?'animate-spin':''} /> Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
        <SoftStatCard title="Omset Hari Ini"  value={R(data?.today?.revenue)}
          subtitle={`${data?.today?.transactions||0} transaksi`}
          icon={DollarSign} gradient="bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600"
          iconBg="bg-white/20" iconColor="text-white" />
        {izin.laba ? <SoftStatCard title="Laba Hari Ini"   value={R(data?.today?.profit)}
          subtitle="Setelah modal"
          icon={TrendingUp} gradient="bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600"
          iconBg="bg-white/20" iconColor="text-white" />
        : <SoftStatCard title="Transaksi Hari Ini" value={formatNumber(data?.today?.transactions || 0)}
          subtitle="Nota penjualan"
          icon={ShoppingCart} gradient="bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600"
          iconBg="bg-white/20" iconColor="text-white" />}
        {izin.laba && <SoftStatCard title="Pengeluaran"     value={R(data?.today?.expense)}
          subtitle="Kas keluar hari ini"
          icon={TrendingDown} gradient="bg-gradient-to-br from-rose-400 via-rose-500 to-red-600"
          iconBg="bg-white/20" iconColor="text-white" />}
        <SoftStatCard title="Omset Bulan Ini" value={R(data?.month?.revenue)}
          subtitle={`${data?.month?.transactions||0} transaksi`}
          icon={ShoppingCart} gradient="bg-gradient-to-br from-violet-400 via-violet-500 to-purple-600"
          iconBg="bg-white/20" iconColor="text-white" />
        {!izin.laba && <SoftStatCard title="Transaksi Bulan Ini" value={formatNumber(data?.month?.transactions || 0)}
          subtitle="Nota penjualan"
          icon={Calendar} gradient="bg-gradient-to-br from-rose-400 via-rose-500 to-red-600"
          iconBg="bg-white/20" iconColor="text-white" />}
      </div>

      {/* Target */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
        <TargetOmsetWidget monthRevenue={data?.month?.revenue || 0} />
        <TargetTransaksiWidget monthTransactions={data?.month?.transactions || 0} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
        <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-2xl border border-slate-100 p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <SectionHeader title={`Grafik Penjualan ${chartRange === 7 ? "7 Hari" : "1 Bulan"}`} subtitle={izin.laba ? 'Pemasukan & Laba harian' : 'Pemasukan harian'} icon={BarChart2} iconColor="text-blue-500" />
            <div className="flex gap-1">
              {[7, 30].map(r => (
                <button key={r} onClick={() => setChartRange(r)}
                  className={`text-xs px-3 py-1 rounded-lg font-semibold transition-all ${
                    chartRange === r ? "bg-blue-500 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>
                  {r === 7 ? "7 Hari" : "1 Bulan"}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={displayChartData} margin={{top:5,right:10,left:0,bottom:0}}>
              <defs>
                <linearGradient id="gR" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="gP" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{fontSize:10,fill:'#94a3b8'}} axisLine={false} tickLine={false} />
              <YAxis tick={{fontSize:10,fill:'#94a3b8'}} axisLine={false} tickLine={false} tickFormatter={v=>`${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{fontSize:11}} />
              <Area type="monotone" dataKey="revenue" name="Pemasukan" stroke="#3b82f6" strokeWidth={2.5} fill="url(#gR)" dot={false} activeDot={{r:4}} />
              {izin.laba && <Area type="monotone" dataKey="profit"  name="Laba"      stroke="#22c55e" strokeWidth={2.5} fill="url(#gP)" dot={false} activeDot={{r:4}} />}
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-gradient-to-br from-slate-50 to-violet-50/30 rounded-2xl border border-slate-100 p-5">
          <SectionHeader title="Jumlah Transaksi" subtitle={`${chartRange} hari terakhir`} icon={BarChart3} iconColor="text-violet-500" />
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={displayChartData} margin={{top:5,right:5,left:0,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="date" tick={{fontSize:10,fill:'#94a3b8'}} axisLine={false} tickLine={false} />
              <YAxis tick={{fontSize:10,fill:'#94a3b8'}} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Transaksi" fill="#8b5cf6" radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Produk Terlaris */}
      {data?.topProductsToday?.length > 0 && (() => {
        const MEDALS = ['🥇','🥈','🥉','4️⃣','5️⃣','6️⃣','7️⃣'];
        const fisikList   = data.topProductsToday.filter(p => p.type === 'fisik');
        const digitalList = data.topProductsToday.filter(p => p.type === 'digital' || p.type === 'jasa');

        const renderList = (list, barColor, barFrom, barTo) => {
          if (!list.length) return (
            <div className="text-center py-4 text-slate-400 text-xs">Tidak ada transaksi</div>
          );
          const maxQty = list[0]?.totalQty || 1;
          return (
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1 -mr-1">
              {list.map((p, i) => {
                const barW = Math.round((p.totalQty / maxQty) * 100);
                return (
                  <div key={p._id} className="flex items-center gap-3">
                    <span className="text-lg w-7 text-center shrink-0">{MEDALS[i]}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-sm font-semibold text-slate-700 truncate">{p.productName}</p>
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${barColor}`}>{p.totalQty}x</span>
                          <span className="text-xs text-slate-500 hidden sm:inline">{R(p.totalOmset)}</span>
                          {izin.laba && <span className="text-xs font-semibold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-lg">+{R(p.totalLaba)}</span>}
                        </div>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full bg-gradient-to-r ${barFrom} ${barTo} transition-all duration-700`}
                          style={{width:`${barW}%`}} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        };

        return (
          <div className="bg-gradient-to-br from-amber-50/50 to-orange-50/30 rounded-2xl border border-amber-100/60 p-5 mb-5">
            <SectionHeader title="Produk Terlaris Bulan Ini" subtitle="Berdasarkan jumlah terjual" icon={Sparkles} iconColor="text-amber-500" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-1">
              {/* Produk Fisik */}
              <div className="bg-white/70 rounded-xl p-4 border border-blue-100/60">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-base">📦</span>
                  <p className="text-xs font-bold text-blue-700 uppercase tracking-wide">Produk Fisik</p>
                  <span className="ml-auto text-xs font-bold bg-blue-100 text-blue-600 px-2 py-0.5 rounded-lg">{fisikList.length} produk</span>
                </div>
                {renderList(fisikList, 'text-blue-600 bg-blue-100', 'from-blue-400', 'to-blue-500')}
              </div>
              {/* Produk Digital */}
              <div className="bg-white/70 rounded-xl p-4 border border-purple-100/60">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-base">⚡</span>
                  <p className="text-xs font-bold text-purple-700 uppercase tracking-wide">Produk Digital</p>
                  <span className="ml-auto text-xs font-bold bg-purple-100 text-purple-600 px-2 py-0.5 rounded-lg">{digitalList.length} produk</span>
                </div>
                {renderList(digitalList, 'text-purple-600 bg-purple-100', 'from-purple-400', 'to-purple-500')}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Widget Performa per Kategori */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-700 flex items-center gap-2"><span>📊</span> Performa per Kategori</h3>
            <p className="text-xs text-slate-400 mt-0.5">{izin.laba ? 'Omset, laba & transaksi' : 'Omset & transaksi'} per jenis produk</p>
          </div>
          <div className="flex gap-1">
            {[['hari','Hari Ini'],['minggu','Minggu Ini'],['bulan','Bulan Ini']].map(([val,label]) => (
              <button key={val}
                onClick={() => setPeriodeKategori(val)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  periodeKategori === val
                    ? 'bg-fuchsia-600 text-white'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}>{label}</button>
            ))}
          </div>
        </div>
        {loadingKategori ? (
          <div className="flex items-center justify-center h-48"><div className="animate-spin w-6 h-6 border-2 border-fuchsia-500 border-t-transparent rounded-full"/></div>
        ) : kategoriStats ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { key:'fisik',   label:'Fisik',   icon:'📦', gradient:'bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600' },
              { key:'digital', label:'Digital', icon:'⚡', gradient:'bg-gradient-to-br from-violet-400 via-purple-500 to-purple-600' },
              { key:'jasa',    label:'Jasa',    icon:'🛠️', gradient:'bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600' },
            ].map(k => {
              const s = kategoriStats[k.key] || { omset:0, laba:0, transaksi:0 };
              return (
                <div key={k.key} className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 ${k.gradient}`}>
                  <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full opacity-10 bg-white" />
                  <div className="absolute -bottom-6 -left-3 w-16 h-16 rounded-full opacity-10 bg-white" />
                  <div className="relative">
                    <div className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/20 mb-3 text-lg">
                      {k.icon}
                    </div>
                    <p className="text-xs font-medium opacity-70 mb-2 text-white">{k.label}</p>
                    <div className="space-y-1.5">
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-white/60 font-semibold">Omset</p>
                        <p className="text-base sm:text-lg font-black text-white leading-tight break-all">{R(s.omset)}</p>
                      </div>
                      {izin.laba && <div>
                        <p className="text-[10px] uppercase tracking-wide text-white/60 font-semibold">Laba</p>
                        <p className="text-sm sm:text-base font-bold text-white leading-tight break-all">{R(s.laba)}</p>
                      </div>}
                      <div>
                        <p className="text-[10px] uppercase tracking-wide text-white/60 font-semibold">Transaksi</p>
                        <p className="text-sm sm:text-base font-bold text-white leading-tight">{formatNumber(s.transaksi)} tx</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : <div className="text-center text-slate-400 text-sm py-12">Tidak ada data</div>}
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
        {/* Stok Menipis */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <SectionHeader title="Stok Menipis" icon={AlertTriangle} iconColor="text-orange-500"
            action={data?.products?.lowStock>0 && (
              <span className="text-xs font-bold bg-red-100 text-red-600 px-2.5 py-1 rounded-lg">{data.products.lowStock} produk</span>
            )} />
          {data?.lowStockProducts?.length>0
            ? <div className="space-y-2">
                {data.lowStockProducts.map(p=>(
                  <div key={p._id} className="flex items-center justify-between p-3 bg-gradient-to-r from-orange-50/60 to-amber-50/30 rounded-xl">
                    <div>
                      <p className="text-sm font-semibold text-slate-700">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.code}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${p.stock===0?'bg-red-100 text-red-600':'bg-amber-100 text-amber-700'}`}>
                        {p.stock===0?'Habis':p.stock+' pcs'}
                      </span>
                      <p className="text-xs text-slate-400 mt-0.5">min. {p.minStock}</p>
                    </div>
                  </div>
                ))}
              </div>
            : <div className="text-center py-6">
                <p className="text-2xl mb-1">✅</p>
                <p className="text-sm text-slate-400">Semua stok aman</p>
              </div>
          }
        </div>

        {/* Ringkasan Bulan */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <SectionHeader title="Ringkasan Bulan Ini" icon={Calendar} iconColor="text-blue-500" />
          <div className="space-y-2.5">
            {[
              {label:'Total Penjualan',  value:R(data?.month?.revenue),                         gradient:'from-blue-50 to-indigo-50', color:'text-blue-600'},
              {label:'Total Laba',       value:R(data?.month?.profit),                           gradient:'from-emerald-50 to-teal-50', color:'text-emerald-600'},
              {label:'Jumlah Transaksi', value:`${formatNumber(data?.month?.transactions)} tx`,  gradient:'from-violet-50 to-purple-50', color:'text-violet-600'},
              {label:'Total Produk',     value:`${formatNumber(data?.products?.total)} produk`,  gradient:'from-amber-50 to-orange-50', color:'text-amber-600'},
            ].filter(item => izin.laba || item.label !== 'Total Laba').map(item=>(
              <div key={item.label} className={`flex items-center justify-between p-3 bg-gradient-to-r ${item.gradient} rounded-xl`}>
                <p className="text-sm text-slate-600">{item.label}</p>
                <p className={`text-sm font-bold ${item.color}`}>{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Karyawan */}
      {data?.employeeStats?.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <SectionHeader title="Kinerja Hari Ini" icon={Clock} iconColor="text-blue-500" />
            {data?.employeeToday?.length>0
              ? <div className="space-y-3">
                  {data.employeeToday.map((e,i)=>(
                    <div key={e._id} className="flex items-center gap-3">
                      <span className="text-lg">{['🥇','🥈','🥉'][i]||`${i+1}`}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-semibold text-slate-700 text-sm truncate">{e._id||'Unknown'}</p>
                          <div className="text-right shrink-0 ml-2">
                            <span className="font-bold text-blue-600 text-sm">{e.totalTx} tx</span>
                            <span className="text-xs text-slate-400 ml-1.5">{R(e.totalOmset)}</span>
                          </div>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-500 transition-all"
                            style={{width:`${data.employeeToday[0].totalOmset>0?(e.totalOmset/data.employeeToday[0].totalOmset)*100:0}%`}} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              : <div className="text-center py-6"><p className="text-sm text-slate-400">Belum ada transaksi hari ini</p></div>
            }
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <SectionHeader title="Ranking Bulan Ini" icon={Star} iconColor="text-amber-400" />
            <div className="space-y-3">
              {data.employeeStats.map((e,i)=>{
                const maxOmset = data.employeeStats[0]?.totalOmset||1;
                return (
                  <div key={e._id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                          i===0?'bg-amber-400 text-white':i===1?'bg-slate-300 text-slate-700':i===2?'bg-amber-700 text-white':'bg-slate-100 text-slate-500'
                        }`}>{i+1}</span>
                        <span className="font-semibold text-slate-700 text-sm">{e._id||'Unknown'}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-700 text-sm">{e.totalTx} tx</span>
                        <span className="text-xs text-slate-400 ml-1.5">{R(e.totalOmset)}</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-purple-500 transition-all"
                        style={{width:`${(e.totalOmset/maxOmset)*100}%`}} />
                    </div>
                    <div className="flex justify-between text-xs text-slate-400 mt-0.5">
                      {izin.laba && <span>Laba: {R(e.totalLaba)}</span>}
                      <span>{e.totalItems} item</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { isSuperAdmin } = useAuth();
  return isSuperAdmin ? <DashboardSuperadmin /> : <DashboardToko />;
}

function DashboardToko() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const r = await dashboardAPI.get();
      setData(r.data.data);
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  if (loading) return <Loader />;
  return <NormalDashboard data={data} onRefresh={loadData} loading={loading} />;
}

import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw, Wrench, DollarSign, Search, ChevronRight, ClipboardList,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import useCabangTerpilih from '../hooks/useCabangTerpilih';
import { formatRupiah, formatDateTime } from '../utils/helpers';
import { Modal, Loader } from '../components/UI';
import OwnerKerjaCabang from '../components/OwnerKerjaCabang';
import ServicePage from './ServicePage';
import { PANEL_STYLE, CARD_BG, HERO_STYLE } from '../utils/ownerTheme';
import KeuanganServisOwner from '../components/KeuanganServisOwner';

// ── Theme ──────────────────────────────────────────────────────
const fmtRp = v => formatRupiah(v || 0);

const PERIODS = [
  ['today', 'Hari Ini'],
  ['7',     '7 Hari'],
  ['30',    '30 Hari'],
  ['month', 'Bulan Ini'],
];
const NAMA_PERIODE = { today: 'hari ini', 7: '7 hari terakhir', 30: '30 hari terakhir', month: 'bulan ini' };

// `color` untuk tulisan, `batang` untuk bar dan titik.
const STATUS_ITEMS = [
  { key: 'antrian', label: 'Antrian',    color: '#92400e', batang: '#f59e0b' },
  { key: 'proses',  label: 'Dikerjakan', color: '#1d4ed8', batang: '#3b82f6' },
  { key: 'selesai', label: 'Selesai',    color: '#166534', batang: '#22c55e' },
  { key: 'diambil', label: 'Diambil',    color: '#6d28d9', batang: '#8b5cf6' },
  { key: 'batal',   label: 'Batal',      color: '#b91c1c', batang: '#ef4444' },
];
const STATUS_META = Object.fromEntries(STATUS_ITEMS.map(s => [s.key, s]));

const STATUS_FILTERS = [
  ['',        'Semua'],
  ['antrian', 'Antrian'],
  ['proses',  'Dikerjakan'],
  ['selesai', 'Selesai'],
  ['diambil', 'Diambil'],
  ['batal',   'Batal'],
];

// Format durasi jam → "X jam" atau "X hari Y jam" bila > 24 jam.
function formatDuration(hours) {
  if (hours == null || Number.isNaN(hours)) return '—';
  const h = Number(hours);
  if (h < 1)  return `${Math.round(h * 60)} menit`;
  if (h < 24) return `${h.toFixed(1)} jam`;
  const days = Math.floor(h / 24);
  const remH = Math.round(h - days * 24);
  return remH > 0 ? `${days} hari ${remH} jam` : `${days} hari`;
}

// ── UI primitives ──────────────────────────────────────────────
function GradientPanel({ children, style = {}, className = '', ...rest }) {
  return (
    <div {...rest} className={className} style={{
      ...PANEL_STYLE, padding: 16,
      ...style,
    }}>{children}</div>
  );
}

function PeriodSel({ value, onChange }) {
  return (
    <div className="flex gap-1 rounded-lg p-1"
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
      }}>
      {PERIODS.map(([k, l]) => (
        <button key={k} type="button" onClick={() => onChange(k)}
          style={{
            padding: '4px 10px', borderRadius: 6,
            fontSize: 11, fontWeight: 600, border: 'none', cursor: 'pointer',
            background: value === k ? '#2563eb' : 'transparent',
            color: value === k ? '#fff' : '#475569',
            transition: 'background 0.15s',
          }}>{l}</button>
      ))}
    </div>
  );
}

// ── Banner: omset servis paling menonjol, 3 angka pendukung ─────
function HeroServis({ periode, omset, dibayar, stats }) {
  return (
    <section className="rounded-2xl p-4 sm:p-6 text-white grid gap-4 lg:grid-cols-[auto_1fr] lg:gap-7 lg:items-center" style={HERO_STYLE}>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-pink-100">Omset servis {periode}</h2>
        <p className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight mt-1 break-words">{fmtRp(omset)}</p>
        <p className="text-sm text-pink-100 mt-1">{dibayar > 0 ? `${dibayar} servis sudah dibayar` : 'Belum ada servis yang dibayar'}</p>
      </div>
      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {stats.map(([label, nilai], i) => (
          <div key={label} className={`flex flex-col-reverse justify-end rounded-xl px-3 py-2.5 sm:px-4 sm:py-3 min-w-0 ${i === 0 ? 'col-span-2 sm:col-span-1' : ''}`}
            style={{ background: 'rgba(255,255,255,0.14)' }}>
            <dt className="text-xs font-semibold text-pink-100">{label}</dt>
            <dd className="text-base sm:text-lg font-extrabold leading-snug break-words">{nilai}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Kartu({ judul, children }) {
  return (
    <section className="rounded-2xl p-4 sm:p-5 border border-white shadow-sm min-w-0" style={{ background: CARD_BG }}>
      <h2 className="text-base font-extrabold text-slate-800 mb-3">{judul}</h2>
      {children}
    </section>
  );
}

// ── Status Badge (dark theme) ──────────────────────────────────
function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status || '—', color: '#475569' };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: 999,
      fontSize: 11.5, fontWeight: 700,
      color: meta.color,
      background: `${meta.batang || meta.color}2e`,
      border: `1px solid ${meta.batang || meta.color}66`,
      whiteSpace: 'nowrap',
    }}>{meta.label}</span>
  );
}

// ── Semua status dalam satu batang ──────────────────────────────
function StatusServis({ counts, total, periode }) {
  const isi = STATUS_ITEMS.map(s => ({ ...s, n: counts?.[s.key] ?? 0 }));
  return (
    <Kartu judul={total > 0 ? `${total} servis masuk ${periode}` : `Belum ada servis masuk ${periode}`}>
      <div className="flex gap-[3px] h-3.5 rounded-md overflow-hidden bg-pink-100" aria-hidden="true">
        {isi.filter(s => s.n > 0).map(s => <div key={s.key} className="rounded" style={{ flex: s.n, background: s.batang }} />)}
      </div>
      <dl className="grid grid-cols-5 gap-1 mt-3">
        {isi.map(s => (
          <div key={s.key} className="flex flex-col items-center min-w-0">
            <dt className="order-3 text-[11px] sm:text-sm font-semibold text-slate-600">{s.label}</dt>
            <dd className="order-2 text-2xl font-extrabold text-slate-800 leading-tight">{s.n}</dd>
            <span className="order-1 w-2.5 h-2.5 rounded-full mb-1" style={{ background: s.batang }} aria-hidden="true" />
          </div>
        ))}
      </dl>
    </Kartu>
  );
}

// ── Peringkat dengan bar: keluhan & teknisi ─────────────────────
// `rows`: [{ nama, nilai, teks, ket }]
function Peringkat({ judul, rows, warna, kosong }) {
  const tertinggi = Math.max(...rows.map(r => r.nilai), 1);
  return (
    <Kartu judul={judul}>
      {rows.length === 0 ? <p className="text-sm text-slate-600 py-3">{kosong}</p> : (
        <ol className="space-y-3">
          {rows.slice(0, 6).map((r, i) => (
            <li key={`${r.nama}-${i}`}>
              <div className="flex items-baseline justify-between gap-3 text-sm font-bold text-slate-800">
                <span className="min-w-0 break-words">{r.nama}{r.ket && <span className="ml-1.5 text-xs font-medium text-slate-600">{r.ket}</span>}</span>
                <span className="whitespace-nowrap">{r.teks}</span>
              </div>
              <div className="h-2 rounded-full bg-pink-100 mt-1 overflow-hidden" aria-hidden="true">
                <div className="h-full rounded-full" style={{ width: `${(r.nilai / tertinggi) * 100}%`, background: warna }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </Kartu>
  );
}

// ── Service Terbaru list ────────────────────────────────────────
function ServiceRow({ item, onClick }) {
  const device = [item.deviceBrand, item.deviceModel].filter(Boolean).join(' ') || 'HP tanpa merek';
  const total  = item.totalCost ?? ((item.partsCost || 0) + (item.serviceFee || 0));
  return (
    <li className="border-t border-pink-100 first:border-t-0">
      <button type="button" onClick={onClick}
        className="w-full text-left flex items-center gap-3 py-3 px-2 -mx-2 rounded-lg hover:bg-white transition-colors" style={{ width: 'calc(100% + 16px)' }}>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-bold text-slate-800 break-words">{device}</span>
          <span className="block text-[13px] text-slate-600 truncate">{[item.customerName, item.complaint].filter(Boolean).join(', ')}</span>
        </span>
        <span className="flex flex-col items-end gap-1 flex-shrink-0">
          <span className="text-sm font-bold text-slate-800">{fmtRp(total)}</span>
          <StatusBadge status={item.status} />
        </span>
        <ChevronRight size={16} className="text-slate-500 flex-shrink-0" aria-hidden="true" />
      </button>
    </li>
  );
}

function ServiceTerbaruPanel({ list, loading, search, onSearch, statusFilter, onStatusFilter, onRowClick }) {
  return (
    <Kartu judul="Servis terbaru">
      {/* Search + status filter */}
      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <div className="relative flex-1 min-w-0">
          <Search size={13} style={{
            position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
            color: '#64748b',
          }} />
          <input
            value={search}
            onChange={e => onSearch(e.target.value)}
            placeholder="Cari nama atau tipe HP" aria-label="Cari servis"
            style={{
              width: '100%',
              background: '#fff',
              border: '1px solid #e2e8f0',
              color: '#1e293b', borderRadius: 8,
              padding: '7px 10px 7px 30px', fontSize: 12,
              outline: 'none',
            }}
          />
        </div>
        <select aria-label="Status servis" value={statusFilter} onChange={e => onStatusFilter(e.target.value)}
          style={{
            background: '#fff',
            border: '1px solid #e2e8f0',
            color: '#1e293b', borderRadius: 8,
            padding: '7px 10px', fontSize: 12,
            cursor: 'pointer', outline: 'none',
          }}>
          {STATUS_FILTERS.map(([k, l]) => (
            <option key={k} value={k} style={{ color: '#1e293b' }}>{l}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-8 flex justify-center">
          <div className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full" />
        </div>
      ) : list.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-slate-600">{search || statusFilter ? 'Tidak ada servis yang cocok' : 'Tidak ada servis masuk pada periode ini'}</p>
        </div>
      ) : (
        <ul>
          {list.map(item => (
            <ServiceRow key={item._id} item={item} onClick={() => onRowClick(item)} />
          ))}
        </ul>
      )}
    </Kartu>
  );
}

// ── Page ────────────────────────────────────────────────────────
// ── Rincian satu servis (hanya melihat) ─────────────────────────
function ServiceDetailModal({ item, onClose }) {
  const [data, setData]   = useState(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    let batal = false;
    api.get(`/owner/service/${item._id}`)
      .then(r => { if (!batal) setData(r.data.data); })
      .catch(() => { if (!batal) setGagal(true); });
    return () => { batal = true; };
  }, [item._id]);

  const baris = data && [
    ['Cabang',        data.cabang?.nama],
    ['Pelanggan',     data.customerName],
    ['No. HP',        data.customerPhone],
    ['Keluhan',       data.complaint],
    ['Diagnosa',      data.diagnosis],
    ['Teknisi',       data.technician?.name],
    ['Diterima oleh', data.createdBy?.name],
    ['Tanggal masuk', formatDateTime(data.receivedAt || data.createdAt)],
    ['Sparepart',     fmtRp(data.partsCost)],
    ['Jasa',          fmtRp(data.serviceFee)],
  ];

  return (
    <Modal open onClose={onClose} title="Rincian Servis">
      {gagal ? <p className="text-sm text-red-600 text-center py-6">Rincian gagal dimuat. Tutup lalu coba lagi.</p>
        : !data ? <Loader />
        : (
          <>
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="min-w-0">
                <p className="text-base font-bold text-slate-800 break-words">
                  {[data.deviceBrand, data.deviceModel].filter(Boolean).join(' ') || 'Perangkat'}
                </p>
                {data.invoiceNumber && <p className="text-xs text-slate-500 mt-0.5">{data.invoiceNumber}</p>}
              </div>
              <StatusBadge status={data.status} />
            </div>
            <dl className="divide-y divide-slate-100">
              {baris.map(([label, isi]) => (
                <div key={label} className="flex justify-between gap-4 py-2 text-sm">
                  <dt className="text-slate-500 shrink-0">{label}</dt>
                  <dd className="text-slate-800 font-medium text-right break-words min-w-0">{isi || '—'}</dd>
                </div>
              ))}
            </dl>
            <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-200">
              <span className="text-sm font-bold text-slate-700">Total</span>
              <span className="text-lg font-black text-slate-800">
                {fmtRp(data.totalCost ?? ((data.partsCost || 0) + (data.serviceFee || 0)))}
              </span>
            </div>
          </>
        )}
    </Modal>
  );
}

export default function OwnerServicePage() {
  const { user } = useAuth();
  const [detail, setDetail] = useState(null);
  const [tab, setTab]       = useState('ringkasan'); // 'ringkasan' | 'keuangan' | 'kelola'
  const [muatUlang, setMuatUlang] = useState(0);

  const [activeCabangs, setActiveCabangs] = useState([]);
  const [range, setRange]       = useState('month');
  const [cabangId, setCabangId] = useCabangTerpilih();

  const [summary, setSummary]     = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loadingSum, setLoadingSum] = useState(true);

  const [list, setList]           = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [search, setSearch]       = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Fetch daftar cabang aktif untuk dropdown
  const loadCabangs = useCallback(async () => {
    try {
      const { data: res } = await api.get('/owner/dashboard');
      const cabs = res.data?.subscriptions?.filter(s => ['aktif','gratis'].includes(s.status)) || [];
      setActiveCabangs(cabs);
    } catch { /* silent */ }
  }, []);

  // Fetch summary + analytics (satu useEffect biar sinkron dengan range/cabang)
  const loadSummaryAndAnalytics = useCallback(async () => {
    setLoadingSum(true);
    try {
      const params = { range, ikutPeriode: 1 };
      if (cabangId) params.cabang = cabangId;
      const [s, a] = await Promise.all([
        api.get('/owner/service-summary',  { params }),
        api.get('/owner/service-analytics', { params }),
      ]);
      setSummary(s.data?.data ?? s.data ?? null);
      setAnalytics(a.data?.data ?? a.data ?? null);
    } catch {
      toast.error('Gagal memuat ringkasan service');
      setSummary(null);
      setAnalytics(null);
    } finally { setLoadingSum(false); }
  }, [range, cabangId]);

  // Fetch service list (search + status filter dikirim ke server-side)
  const loadList = useCallback(async () => {
    setLoadingList(true);
    try {
      const params = { range, ikutPeriode: 1, limit: 10 };
      if (cabangId)     params.cabang = cabangId;
      if (search)       params.search = search;
      if (statusFilter) params.status = statusFilter;
      const r = await api.get('/owner/service-list', { params });
      setList(r.data?.data ?? []);
    } catch {
      toast.error('Gagal memuat daftar service');
      setList([]);
    } finally { setLoadingList(false); }
  }, [range, cabangId, search, statusFilter]);

  useEffect(() => { if (user) loadCabangs(); }, [user, loadCabangs]);
  useEffect(() => { if (user) loadSummaryAndAnalytics(); }, [user, loadSummaryAndAnalytics]);

  // Kembali dari Kelola Servis: angkanya mungkin sudah berubah
  const gantiTab = (k) => {
    if (tab === 'kelola' && k !== 'kelola') handleRefreshAll();
    setTab(k);
  };

  // Debounce search supaya tidak nembak endpoint tiap keystroke.
  useEffect(() => {
    if (!user) return;
    const id = setTimeout(loadList, 300);
    return () => clearTimeout(id);
  }, [user, loadList]);

  const handleRefreshAll = () => {
    loadSummaryAndAnalytics();
    loadList();
    setMuatUlang(n => n + 1);
  };

  // Derive nilai untuk metric cards dari shape yang mungkin dikembalikan
  // backend (defensif: coba beberapa field name yg umum).
  // Total unit = semua servis yang masuk pada periode ini, sama dengan isi daftar di bawah.
  // Omset & laba hanya dari servis yang sudah dibayar pada periode ini.
  const totalUnit    = Object.values(summary?.statusCount ?? {}).reduce((n, v) => n + v, 0);
  const jumlahDibayar = summary?.jumlahTx ?? 0;
  const omset        = summary?.omset        ?? summary?.omsetMurni ?? 0;
  const laba         = summary?.laba         ?? summary?.labaBersih ?? 0;
  const belumSelesai = summary?.belumSelesai
    ?? ((summary?.statusCount?.antrian ?? 0) + (summary?.statusCount?.proses ?? 0));
  const avgH         = summary?.avgDurationHours;
  const avgN         = summary?.avgDurationSampleSize ?? 0;
  const statusCount  = summary?.statusCount ?? {};
  const namaPeriode  = NAMA_PERIODE[range];

  return (
    <div className="p-4 lg:p-6 max-w-6xl mx-auto pb-24 lg:pb-6">

      {/* ── Tab ── */}
      <div className="flex gap-2 mb-3 overflow-x-auto">
        {[['ringkasan', 'Ringkasan', Wrench], ['keuangan', 'Keuangan', DollarSign], ['kelola', 'Kelola', ClipboardList]].map(([k, l, Icon]) => (
          <button key={k} type="button" onClick={() => gantiTab(k)} aria-pressed={tab === k}
            className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl px-2 sm:px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
            style={{
              background: tab === k ? '#2563eb' : '#fff',
              color:      tab === k ? '#fff' : '#475569',
              border: `1px solid ${tab === k ? '#2563eb' : '#e2e8f0'}`,
            }}>
            <Icon size={15} /> <span>{l}{k !== 'ringkasan' && <span className="hidden sm:inline"> Servis</span>}</span>
          </button>
        ))}
      </div>

      {/* Owner menerima & mengurus servis sendiri, memakai halaman yang sama dengan karyawan */}
      {tab === 'kelola' ? (
        <OwnerKerjaCabang judul="Mau mengurus servis di cabang mana?" petunjuk="Pilih cabang tempat servisnya.">
          {(cabang) => <ServicePage cabang={cabang} />}
        </OwnerKerjaCabang>
      ) : <>
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <PeriodSel value={range} onChange={setRange} />
        <div className="flex items-center gap-2 shrink-0">
          <select value={cabangId} onChange={e => setCabangId(e.target.value)}
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              color: '#1e293b', borderRadius: 10,
              padding: '7px 10px', fontSize: 12,
              cursor: 'pointer', outline: 'none',
            }}>
            <option value="" style={{ color: '#1e293b' }}>Semua Cabang</option>
            {activeCabangs.map(sub => (
              <option key={sub.cabang?._id} value={sub.cabang?._id} style={{ color: '#1e293b' }}>
                {sub.cabang?.nama}
              </option>
            ))}
          </select>
          <button type="button" onClick={handleRefreshAll} title="Muat ulang"
            style={{
              padding: 8, borderRadius: 10,
              background: '#fff',
              border: '1px solid #e2e8f0',
              color: '#1e293b', display: 'flex', alignItems: 'center',
              cursor: 'pointer',
            }}>
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {tab === 'keuangan' ? (
        <KeuanganServisOwner key={`${range}-${cabangId}`} range={range} cabangId={cabangId} muatUlang={muatUlang} />
      ) : loadingSum ? (
        <GradientPanel style={{ padding: 40 }}>
          <div className="flex justify-center">
            <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" />
          </div>
        </GradientPanel>
      ) : (
        <div className="space-y-4">

          <HeroServis periode={namaPeriode} omset={omset} dibayar={jumlahDibayar} stats={[
            ['Laba', fmtRp(laba)],
            ['Belum selesai', belumSelesai],
            ['Rata-rata pengerjaan', avgN > 0 ? formatDuration(avgH) : 'Belum ada'],
          ]} />
          <StatusServis counts={statusCount} total={totalUnit} periode={namaPeriode} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Peringkat judul="Keluhan terbanyak" warna="#c0398f" kosong="Belum ada keluhan pada periode ini"
              rows={(analytics?.topKeluhan || []).map(r => {
                const n = r.count ?? r.jumlah ?? 0;
                return { nama: r.label || r.kategori || r.kata || r._id || 'Lainnya', nilai: n, teks: `${n} servis` };
              })} />
            <Peringkat judul="Hasil per teknisi" warna="#3b82f6" kosong="Belum ada. Pilih teknisi saat menerima servis supaya hasilnya muncul di sini."
              rows={(analytics?.performaTeknisi || []).map(r => {
                const n = r.omset ?? r.total ?? 0;
                return { nama: r.nama || r.name || 'Tanpa nama', nilai: n, teks: fmtRp(n), ket: `${r.jumlahTx ?? r.count ?? r.jumlah ?? 0} servis` };
              }).sort((a, b) => b.nilai - a.nilai)} />
          </div>

          {/* ── Service Terbaru ── */}
          <ServiceTerbaruPanel
            list={list}
            loading={loadingList}
            search={search}
            onSearch={setSearch}
            statusFilter={statusFilter}
            onStatusFilter={setStatusFilter}
            onRowClick={setDetail}
          />
        </div>
      )}
      </>}
      {detail && <ServiceDetailModal item={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Building2, MapPin, Phone, Calendar,
  DollarSign, TrendingUp, ShoppingCart, Users,
  Power, Package, Target, Save,
  Wallet, Wallet2, BarChart3, Wrench, FileText, Fingerprint,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { ownerAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatRupiah } from '../utils/helpers';
import { PANEL_STYLE, CARD_BG } from '../utils/ownerTheme';
import LokasiAbsen from '../components/LokasiAbsen';

const fmtRp = v => formatRupiah(v || 0);

// ─── Helpers dark (konsisten dg halaman Owner lain) ─────────────
const AVATAR_COLORS = [
  { bg: 'rgba(127,119,221,0.25)', color: '#7c3aed' },
  { bg: 'rgba(251,146,60,0.22)',  color: '#c2410c' },
  { bg: 'rgba(59,130,246,0.22)',  color: '#2563eb' },
  { bg: 'rgba(16,185,129,0.22)',  color: '#047857' },
  { bg: 'rgba(236,72,153,0.22)',  color: '#be185d' },
  { bg: 'rgba(234,179,8,0.22)',   color: '#a16207' },
];

const ID_MONTHS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'];
const DOW_SHORT = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];

const hashIdx = (s = '', len = 1) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % len;
};

const getInitials = (nama) => {
  if (!nama) return '?';
  const words = nama.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const formatMemberSince = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return `${String(d.getDate()).padStart(2,'0')} ${ID_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  const then = new Date(dateStr);
  if (isNaN(then.getTime())) return null;
  return Math.ceil((then.getTime() - Date.now()) / 86400000);
};

// ─── Badges (pola sama dg OwnerCabangPage) ──────────────────────
function StatusBadge({ status }) {
  const map = {
    gratis:   { bg: 'rgba(16,185,129,0.2)',  color: '#047857', label: 'GRATIS' },
    aktif:    { bg: 'rgba(127,119,221,0.25)', color: '#7c3aed', label: 'AKTIF' },
    nonaktif: { bg: 'rgba(248,113,113,0.2)', color: '#dc2626', label: 'NONAKTIF' },
  };
  const conf = map[status] || map.nonaktif;
  return (
    <span style={{
      padding: '3px 8px', borderRadius: 8,
      background: conf.bg, color: conf.color,
      fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap',
    }}>{conf.label}</span>
  );
}
function CountdownBadge({ days }) {
  if (days == null) return null;
  let bg, color, text;
  if (days <= 0)      { bg = 'rgba(248,113,113,0.2)'; color = '#dc2626'; text = 'Expired'; }
  else if (days < 7)  { bg = 'rgba(251,146,60,0.2)';  color = '#c2410c'; text = `${days} hari lagi`; }
  else                { bg = 'rgba(16,185,129,0.15)'; color = '#047857'; text = `${days} hari lagi`; }
  return (
    <span style={{
      padding: '3px 8px', borderRadius: 8,
      background: bg, color, fontSize: 10, fontWeight: 600, whiteSpace: 'nowrap',
    }}>{text}</span>
  );
}
function ActiveBadge({ active }) {
  return (
    <span style={{
      padding: '3px 8px', borderRadius: 8,
      background: active ? 'rgba(16,185,129,0.20)' : 'rgba(248,113,113,0.20)',
      color: active ? '#047857' : '#dc2626',
      fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap',
      border: `0.5px solid ${active ? 'rgba(16,185,129,0.35)' : 'rgba(248,113,113,0.35)'}`,
    }}>{active ? 'Aktif' : 'Nonaktif'}</span>
  );
}

// ─── Kartu angka (warnanya sama dengan kartu Dashboard) ─────────
const WARNA_KARTU = {
  blue:   'from-blue-400 via-blue-500 to-blue-600',
  green:  'from-emerald-400 via-emerald-500 to-teal-600',
  violet: 'from-violet-400 via-violet-500 to-purple-600',
  amber:  'from-amber-400 via-amber-500 to-orange-600',
};
function StatCard({ label, value, icon: Icon, accent }) {
  return (
    <div className={`rounded-xl text-white bg-gradient-to-br p-4 ${WARNA_KARTU[accent]}`}>
      <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/20 mb-3"><Icon size={18} /></div>
      <p className="text-xs font-semibold">{label}</p>
      <p className="text-base sm:text-lg font-bold leading-tight mt-1 break-words">{value}</p>
    </div>
  );
}

// ─── Sparkline SVG (dipetik dari pola OwnerDashboardPage) ───────
function Sparkline({ data, color = '#7c3aed', height = 44 }) {
  if (!data || data.length < 2) return null;
  const w = 100, h = height;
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
      <polygon points={areaPoints} fill={color} opacity="0.18" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

// ─── Tombol pintas: membuka menu lain, langsung untuk toko ini ──
// `semua: false` = halamannya hanya mengenal toko yang langganannya aktif.
const PINTASAN = [
  { to: '/owner/stok',      label: 'Stok',       icon: Package,     warna: '#b45309', semua: true  },
  { to: '/owner/saldo',     label: 'Saldo',      icon: Wallet,      warna: '#2563eb', semua: true  },
  { to: '/owner/penjualan', label: 'Penjualan',  icon: BarChart3,   warna: '#7c3aed', semua: false },
  { to: '/owner/service',   label: 'Service HP', icon: Wrench,      warna: '#0f766e', semua: false },
  { to: '/keuangan',        label: 'Keuangan',   icon: Wallet2,     warna: '#047857', semua: false },
  { to: '/owner/laporan',   label: 'Laporan',    icon: FileText,    warna: '#c2410c', semua: false },
  { to: '/owner/karyawan',  label: 'Karyawan',   icon: Users,       warna: '#be185d', semua: true  },
  { to: '/owner/absensi',   label: 'Absensi',    icon: Fingerprint, warna: '#4338ca', semua: false },
];

function Pintasan({ cabangId, langgananAktif }) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3">
      {PINTASAN.filter(p => p.semua || langgananAktif).map(({ to, label, icon: Icon, warna }) => (
        <Link key={to} to={`${to}?cabang=${cabangId}`}
          className="rounded-xl border border-slate-200 px-1 py-3 sm:py-4 flex flex-col items-center gap-2 transition-shadow hover:shadow-md"
          style={{ background: CARD_BG }}>
          <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${warna}1f`, color: warna }}>
            <Icon size={20} />
          </span>
          <span className="text-xs sm:text-sm font-bold text-slate-800 text-center">{label}</span>
        </Link>
      ))}
    </div>
  );
}

const JudulBagian = ({ children }) => (
  <h2 className="text-sm font-bold text-slate-800 mb-2 mt-5">{children}</h2>
);

// ─── Target Bulanan per Cabang ──────────────────────────────────
// Owner men-set target omset & transaksi untuk cabang pada bulan berjalan.
// Field targetOmset / targetTransaksi datang dari payload /owner/cabang-summary
// yang di-fetch parent — tidak ada fetch tambahan di sini supaya form langsung
// ter-prefill dengan nilai yang sudah tersimpan.
function Capaian({ label, nilai, target, format }) {
  const persen = Math.round((nilai / target) * 100);
  return (
    <div>
      <div className="flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="text-slate-700"><b>{label}</b> {format(nilai)} dari {format(target)}</span>
        <span className="font-bold" style={{ color: persen >= 100 ? '#047857' : '#1e293b' }}>{persen}%</span>
      </div>
      <div className="h-2.5 rounded-full bg-slate-200 mt-1.5 overflow-hidden">
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, persen)}%` }} />
      </div>
    </div>
  );
}

function TargetCabangSection({ cabang }) {
  const [ubah, setUbah] = useState(false);
  const cabangId = cabang?._id;
  const [omset, setOmset]   = useState('');    // string digit only
  const [tx,    setTx]      = useState('');
  const [saving,  setSaving]  = useState(false);
  // Nilai "terakhir tersimpan" — ditampilkan di label kanan atas. Diinisialisasi
  // dari cabang prop; di-update setelah save berhasil (tanpa menunggu parent
  // reload) supaya tetap akurat.
  const [savedOmset, setSavedOmset] = useState(0);
  const [savedTx,    setSavedTx]    = useState(0);
  const [savedBulan, setSavedBulan] = useState('');

  // Sync initial & re-sync saat cabang berubah (mis. owner buka detail cabang
  // berbeda). Dependency sengaja ke _id, bukan ke objek cabang, supaya edit
  // form tidak ter-overwrite kalau parent re-render dengan referensi baru.
  useEffect(() => {
    if (!cabang) return;
    const o = Number(cabang.targetOmset)     || 0;
    const t = Number(cabang.targetTransaksi) || 0;
    setSavedOmset(o);
    setSavedTx(t);
    setSavedBulan(cabang.bulan || cabang.targetBulan || '');
    setOmset(o ? String(o) : '');
    setTx(t ? String(t) : '');
  }, [cabang?._id, cabang?.targetOmset, cabang?.targetTransaksi]);

  const handleSave = async () => {
    const valOmset = parseInt(omset.replace(/\D/g, ''), 10) || 0;
    const valTx    = parseInt(tx.replace(/\D/g, ''), 10) || 0;
    if (!valOmset && !valTx) {
      toast.error('Isi minimal salah satu target');
      return;
    }
    if (!cabangId) return;
    setSaving(true);
    try {
      const r = await ownerAPI.setCabangTarget(cabangId, {
        targetOmset:     valOmset,
        targetTransaksi: valTx,
      });
      toast.success('Target cabang disimpan');
      // Update state lokal langsung dari nilai yang baru disimpan — prefer
      // response backend (yang mungkin include field turunan: bulan, tahun)
      // dan fallback ke nilai yang dikirim supaya form tidak reset kalau
      // backend return payload minim.
      const saved = r?.data?.data || {};
      const nextOmset = Number(saved.targetOmset)     || valOmset;
      const nextTx    = Number(saved.targetTransaksi) || valTx;
      setSavedOmset(nextOmset);
      setSavedTx(nextTx);
      if (saved.bulan || saved.targetBulan) setSavedBulan(saved.bulan || saved.targetBulan);
      setOmset(String(nextOmset));
      setTx(String(nextTx));
      setUbah(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan target');
    } finally { setSaving(false); }
  };

  const fmtDigit = (s) => {
    const n = parseInt((s || '').replace(/\D/g, ''), 10);
    return Number.isFinite(n) ? new Intl.NumberFormat('id-ID').format(n) : '';
  };

  const inputStyle = {
    width: '100%',
    background: '#fff',
    border: '1px solid #e2e8f0',
    color: '#1e293b', borderRadius: 10,
    padding: '9px 12px', fontSize: 13, fontWeight: 600,
    outline: 'none', colorScheme: 'dark',
  };
  const inputRpStyle = { ...inputStyle, paddingLeft: 34 };

  const adaTarget = savedOmset > 0 || savedTx > 0;
  if (!ubah) return (
    <div className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-4" style={{ background: CARD_BG }}>
      <div className="flex-1 min-w-0 space-y-3">
        {!adaTarget && <p className="text-sm text-slate-600">Belum ada target untuk toko ini.</p>}
        {savedOmset > 0 && <Capaian label="Omset" nilai={cabang.bulanan?.omset || 0} target={savedOmset} format={fmtRp} />}
        {savedTx > 0 && <Capaian label="Transaksi" nilai={cabang.bulanan?.count || 0} target={savedTx} format={v => `${v.toLocaleString('id-ID')} tx`} />}
      </div>
      <button type="button" className="btn btn-outline justify-center" onClick={() => setUbah(true)}>
        <Target size={15} /> {adaTarget ? 'Ubah target' : 'Isi target'}
      </button>
    </div>
  );

  return (
    <div className="rounded-xl border border-slate-200 p-4" style={{ background: CARD_BG }}>
      <p className="text-xs text-slate-600 mb-3">
        {savedBulan ? `Berlaku untuk ${savedBulan}` : 'Berlaku untuk bulan berjalan'}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label style={{ display: 'block', color: '#475569', fontSize: 11, fontWeight: 600, marginBottom: 6 }}>
            Target Omset
          </label>
          <div style={{ position: 'relative' }}>
            <span style={{
              position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
              color: '#64748b', fontSize: 12, fontWeight: 700, pointerEvents: 'none',
            }}>Rp</span>
            <input
              type="text" inputMode="numeric" placeholder="0"
              value={fmtDigit(omset)}
              onChange={e => setOmset(e.target.value.replace(/\D/g, ''))}
              style={inputRpStyle}
            />
          </div>
        </div>
        <div>
          <label style={{ display: 'block', color: '#475569', fontSize: 11, fontWeight: 600, marginBottom: 6 }}>
            Target Transaksi
          </label>
          <input
            type="text" inputMode="numeric" placeholder="0"
            value={fmtDigit(tx)}
            onChange={e => setTx(e.target.value.replace(/\D/g, ''))}
            style={inputStyle}
          />
        </div>
      </div>

      <div className="mt-3 flex justify-end gap-2">
        <button type="button" className="btn btn-outline" disabled={saving}
          onClick={() => {
            setOmset(savedOmset ? String(savedOmset) : '');
            setTx(savedTx ? String(savedTx) : '');
            setUbah(false);
          }}>
          Batal
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{
            padding: '8px 14px', borderRadius: 10,
            background: saving ? '#94a3b8' : '#2563eb',
            border: '1px solid #e2e8f0',
            color: '#fff', display: 'inline-flex', alignItems: 'center', gap: 6,
            cursor: saving ? 'not-allowed' : 'pointer',
            fontSize: 12, fontWeight: 700,
            opacity: saving ? 0.7 : 1,
          }}>
          <Save size={13} /> {saving ? 'Menyimpan...' : 'Simpan Target'}
        </button>
      </div>
    </div>
  );
}

// ─── Main ───────────────────────────────────────────────────────
export default function OwnerCabangDetailPage() {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();

  const [cabang, setCabang]     = useState(null); // dari cabang-summary
  const [sub, setSub]           = useState(null); // dari dashboard.subscriptions
  const [loading, setLoading]   = useState(true);
  const [daftar, setDaftar]     = useState([]);   // untuk Ganti toko

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([
        api.get('/owner/cabang-summary'),
        api.get('/owner/dashboard'),
      ]);
      const list = r1.data?.data ?? r1.data ?? [];
      const subs = r2.data?.data?.subscriptions || [];
      const found = Array.isArray(list) ? list.find(c => String(c._id) === String(id)) : null;
      const foundSub = subs.find(s => String(s.cabang?._id) === String(id)) || null;
      setDaftar(Array.isArray(list) ? list : []);
      setCabang(found || null);
      setSub(foundSub);
    } catch { toast.error('Gagal memuat detail cabang'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { if (user) load(); }, [user, load]);

  const handleToggle = async () => {
    if (!cabang) return;
    const currentlyActive = cabang.isActive ?? true;
    if (currentlyActive && !window.confirm(`Nonaktifkan cabang "${cabang.nama}"?`)) return;
    try {
      await api.patch(`/owner/cabang/${cabang._id}/toggle`);
      toast.success(currentlyActive ? 'Cabang dinonaktifkan' : 'Cabang diaktifkan');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal ubah status');
    }
  };

  // Data turunan
  const avatar = useMemo(() => {
    if (!cabang) return AVATAR_COLORS[0];
    return AVATAR_COLORS[hashIdx(cabang._id || cabang.kode || cabang.nama || '', AVATAR_COLORS.length)];
  }, [cabang]);

  const hariTersisa = cabang?.hariTersisa ?? sub?.hariTersisa ?? daysUntil(sub?.expiredAt);
  const memberSince = formatMemberSince(cabang?.createdAt);
  const active = cabang?.isActive ?? (sub ? ['aktif','gratis'].includes(sub?.status) : true);
  const karyawanN = cabang?.karyawanCount ?? cabang?.jumlahKaryawan ?? cabang?.users?.length ?? 0;

  const sparklineData = useMemo(() => {
    const sp = cabang?.sparkline || [];
    if (!Array.isArray(sp) || sp.length === 0) return [];
    return sp.map(d => d?.omset ?? 0);
  }, [cabang]);

  const sparkLabels = useMemo(() => {
    const sp = cabang?.sparkline || [];
    if (!Array.isArray(sp) || sp.length === 0) return [];
    return sp.map((d, i) => {
      if (d?.date) {
        const dt = new Date(d.date);
        if (!isNaN(dt.getTime())) return DOW_SHORT[dt.getDay()];
      }
      // fallback: mundur dari hari ini
      const dt = new Date();
      dt.setDate(dt.getDate() - (sp.length - 1 - i));
      return DOW_SHORT[dt.getDay()];
    });
  }, [cabang]);

  const alamat = cabang?.alamat || sub?.cabang?.alamat || '';
  const telepon = cabang?.telepon || sub?.cabang?.telepon || '';
  const nama = cabang?.nama || sub?.cabang?.nama || 'Cabang';
  const kode = cabang?.kode || sub?.cabang?.kode || '—';
  const mapsHref = alamat ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(alamat)}` : null;

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!cabang && !sub) {
    return (
      <div className="p-4 lg:p-6 max-w-4xl mx-auto">
        <button type="button" onClick={() => navigate('/owner/cabang')}
          style={{
            padding: 8, borderRadius: 10,
            background: '#fff',
            border: '1px solid #e2e8f0',
            color: '#1e293b', display: 'inline-flex', alignItems: 'center', gap: 6,
            cursor: 'pointer', fontSize: 12, fontWeight: 600,
            marginBottom: 16,
          }}>
          <ArrowLeft size={14} /> Kembali
        </button>
        <div style={{
          ...PANEL_STYLE, padding: 32, textAlign: 'center',
        }}>
          <Building2 size={32} style={{ color: '#64748b', margin: '0 auto 12px', display: 'block' }} />
          <p style={{ color: '#475569', fontSize: 14, margin: 0 }}>
            Cabang tidak ditemukan atau kamu tidak memiliki akses.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto pb-24 lg:pb-6">
      {/* Back */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <button type="button" onClick={() => navigate('/owner/cabang')}
          style={{
            padding: '7px 12px', borderRadius: 10,
            background: '#fff',
            border: '1px solid #e2e8f0',
            color: '#1e293b', display: 'inline-flex', alignItems: 'center', gap: 6,
            cursor: 'pointer', fontSize: 12, fontWeight: 600,
          }}>
          <ArrowLeft size={13} /> <span className="whitespace-nowrap">Semua Cabang</span>
        </button>
        {daftar.length > 1 && cabang && (
          <select aria-label="Ganti toko" className="input w-auto min-w-0 max-w-[60%]" value={cabang._id}
            onChange={e => navigate(`/owner/cabang/${e.target.value}`, { replace: true })}>
            {daftar.map(c => <option key={c._id} value={c._id}>{c.nama}</option>)}
          </select>
        )}
      </div>

      {/* Header */}
      <div style={{
        ...PANEL_STYLE, padding: 18,
        marginBottom: 16,
      }}>
        <div className="flex items-start gap-3 flex-wrap">
          <div style={{
            width: 52, height: 52, borderRadius: '50%',
            background: avatar.bg, color: avatar.color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 18, flexShrink: 0,
            border: '1px solid #e2e8f0',
          }}>{getInitials(nama)}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <p style={{ margin: 0, color: '#1e293b', fontSize: 18, fontWeight: 700, lineHeight: 1.2 }}
              title={nama}>{nama}</p>
            <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12 }}>
              Kode: {kode}
            </p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <ActiveBadge active={active} />
              {sub?.status && <StatusBadge status={sub.status} />}
              {hariTersisa != null && <CountdownBadge days={hariTersisa} />}
            </div>
          </div>
          <button type="button" onClick={handleToggle}
            title={active ? 'Nonaktifkan cabang' : 'Aktifkan cabang'}
            style={{
              padding: '8px 12px', borderRadius: 10,
              background: active ? 'rgba(74,222,128,0.18)' : '#f1f5f9',
              color: active ? '#047857' : '#475569',
              border: '1px solid #e2e8f0',
              display: 'inline-flex', alignItems: 'center', gap: 6,
              cursor: 'pointer', fontSize: 12, fontWeight: 600, flexShrink: 0,
            }}>
            <Power size={13} /> {active ? 'Nonaktifkan' : 'Aktifkan'}
          </button>
        </div>

        {/* Info dasar */}
        <div className="mt-4 space-y-1.5">
          {alamat ? (
            <a href={mapsHref} target="_blank" rel="noopener noreferrer"
              className="flex items-start gap-2 text-xs"
              style={{ color: '#475569', textDecoration: 'none' }}
              onMouseEnter={e => e.currentTarget.style.color = '#1e293b'}
              onMouseLeave={e => e.currentTarget.style.color = '#475569'}>
              <MapPin size={12} style={{ color: '#64748b', marginTop: 2, flexShrink: 0 }} />
              <span>{alamat}</span>
            </a>
          ) : (
            <p className="flex items-center gap-2 text-xs" style={{ color: '#64748b', margin: 0 }}>
              <MapPin size={12} /> Alamat belum diisi
            </p>
          )}
          {telepon && (
            <a href={`tel:${telepon}`}
              className="flex items-center gap-2 text-xs"
              style={{ color: '#475569', textDecoration: 'none' }}
              onMouseEnter={e => e.currentTarget.style.color = '#1e293b'}
              onMouseLeave={e => e.currentTarget.style.color = '#475569'}>
              <Phone size={12} style={{ color: '#64748b', flexShrink: 0 }} />
              <span>{telepon}</span>
            </a>
          )}
          {memberSince && (
            <p className="flex items-center gap-2 text-xs" style={{ color: '#64748b', margin: 0 }}>
              <Calendar size={12} style={{ color: '#64748b', flexShrink: 0 }} />
              <span>Member sejak {memberSince}</span>
            </p>
          )}
        </div>
      </div>

      <JudulBagian>Hari ini</JudulBagian>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Omset"     value={fmtRp(cabang?.harian?.omset)} icon={DollarSign}   accent="blue" />
        <StatCard label="Laba"      value={fmtRp(cabang?.harian?.laba)}  icon={TrendingUp}   accent="green" />
        <StatCard label="Transaksi" value={`${cabang?.harian?.count || 0} tx`} icon={ShoppingCart} accent="violet" />
        <StatCard label="Karyawan"  value={`${karyawanN} orang`}         icon={Users}        accent="amber" />
      </div>

      {cabang && (
        <>
          <JudulBagian>Target bulan ini</JudulBagian>
          <TargetCabangSection key={cabang._id} cabang={cabang} />
          <JudulBagian>Lokasi absen</JudulBagian>
          <LokasiAbsen key={`lokasi-${cabang._id}`} cabang={cabang} />
        </>
      )}

      {/* Sparkline 7 hari */}
      {sparklineData.length >= 2 && (
        <div style={{
          background: CARD_BG,
          border: '1px solid #e2e8f0',
          borderRadius: 12, padding: 16, marginTop: 20,
        }}>
          <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
            <div>
              <p style={{ margin: 0, color: '#1e293b', fontSize: 13, fontWeight: 700 }}>Tren Omset 7 Hari</p>
              <p style={{ margin: '2px 0 0', color: '#64748b', fontSize: 11 }}>
                Omset per hari
              </p>
            </div>
            <p style={{ margin: 0, color: '#7c3aed', fontSize: 12, fontWeight: 700 }}>
              Total: {fmtRp(sparklineData.reduce((a, b) => a + b, 0))}
            </p>
          </div>
          <Sparkline data={sparklineData} color="#7c3aed" height={56} />
          {sparkLabels.length === sparklineData.length && (
            <div className="mt-2 flex justify-between" style={{ color: '#64748b', fontSize: 10 }}>
              {sparkLabels.map((l, i) => <span key={i}>{l}</span>)}
            </div>
          )}
        </div>
      )}

      <JudulBagian>Buka data toko ini</JudulBagian>
      <Pintasan cabangId={id} langgananAktif={['aktif', 'gratis'].includes(sub?.status)} />
    </div>
  );
}

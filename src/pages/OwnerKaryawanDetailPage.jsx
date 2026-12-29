import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ShoppingCart, DollarSign, TrendingUp, Receipt,
  CheckCircle2, XCircle, Clock, Loader2, FileText, AlertCircle,
  CalendarDays, User as UserIcon, Fingerprint, Activity,
  Shield, UserCheck, UserX, Store, AtSign, Calendar,
  Mail, Briefcase, MapPin, ExternalLink, Image as ImageIcon, ArrowLeftRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { ownerAPI, mediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/UI';
import PerformaAbsensi from '../components/PerformaAbsensi';
import PindahCabang from '../components/PindahCabang';
import { formatRupiah, formatDate, formatDateTime } from '../utils/helpers';
import { PANEL_STYLE, CARD_BG } from '../utils/ownerTheme';

const PAGE_SIZE = 20;
const fmtRp = v => formatRupiah(v || 0);

// ── Utils ────────────────────────────────────────────────────────
const initialsOf = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const bulanIniStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const formatJamFlex = (v) => {
  if (!v) return '-';
  if (typeof v === 'string' && /^\d{2}:\d{2}$/.test(v)) return v;
  const d = new Date(v);
  if (isNaN(d.getTime())) return '-';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const hitungDurasiMenit = (jamMulai, jamSelesai) => {
  if (!jamMulai || !jamSelesai) return 0;
  const parse = (v) => {
    if (typeof v === 'string' && /^\d{2}:\d{2}$/.test(v)) {
      const [h, m] = v.split(':').map(Number);
      return h * 60 + m;
    }
    const d = new Date(v);
    if (isNaN(d.getTime())) return null;
    return d.getHours() * 60 + d.getMinutes();
  };
  const s = parse(jamMulai);
  const e = parse(jamSelesai);
  if (s == null || e == null) return 0;
  return e - s;
};

const formatDurasiKompak = (menit) => {
  const m = Number(menit) || 0;
  const j = Math.floor(m / 60);
  const sisa = m % 60;
  return j > 0 ? `${j}j ${sisa}m` : `${sisa}m`;
};

const roleLabel = (r) => (r === 'admin' ? 'Admin' : 'Karyawan');
const roleStyleOf = (r) => r === 'admin'
  ? { bg: 'rgba(127,119,221,0.25)', color: '#7c3aed', ring: 'rgba(127,119,221,0.45)' }
  : { bg: 'rgba(59,130,246,0.22)',  color: '#2563eb', ring: 'rgba(59,130,246,0.45)' };

// ── Badges ────────────────────────────────────────────────────────
const APPROVAL_META = {
  pending:   { label: 'Pending',   bg: 'rgba(252,211,77,0.15)',  color: '#b45309', ring: 'rgba(252,211,77,0.35)' },
  disetujui: { label: 'Disetujui', bg: 'rgba(110,231,183,0.15)', color: '#047857', ring: 'rgba(110,231,183,0.35)' },
  ditolak:   { label: 'Ditolak',   bg: 'rgba(248,113,113,0.15)', color: '#dc2626', ring: 'rgba(248,113,113,0.35)' },
};

const STATUS_META = {
  hadir: { label: 'Hadir', bg: 'rgba(110,231,183,0.15)', color: '#047857', ring: 'rgba(110,231,183,0.35)' },
  izin:  { label: 'Izin',  bg: 'rgba(147,197,253,0.15)', color: '#2563eb', ring: 'rgba(147,197,253,0.35)' },
  sakit: { label: 'Sakit', bg: 'rgba(216,180,254,0.15)', color: '#7e22ce', ring: 'rgba(216,180,254,0.35)' },
  cuti:  { label: 'Cuti',  bg: 'rgba(175,169,236,0.15)', color: '#7c3aed', ring: 'rgba(175,169,236,0.35)' },
};

function Pill({ meta, icon: Icon }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 3,
      padding: '2px 8px', borderRadius: 999,
      background: meta.bg, color: meta.color,
      border: `0.5px solid ${meta.ring}`,
      fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap',
    }}>
      {Icon ? <Icon size={9} /> : null}
      {meta.label}
    </span>
  );
}

function ApprovalBadge({ approval }) {
  return <Pill meta={APPROVAL_META[approval] || APPROVAL_META.pending} />;
}

function StatusBadge({ status }) {
  const m = STATUS_META[status] || { label: status || '-', bg: '#fff', color: '#475569', ring: '#e2e8f0' };
  return <Pill meta={m} />;
}

function RoleBadge({ role }) {
  const s = roleStyleOf(role);
  return <Pill meta={{ label: roleLabel(role), ...s }} icon={Shield} />;
}

function ActiveBadge({ active }) {
  return active
    ? <Pill meta={{ label: 'Aktif',    bg: 'rgba(110,231,183,0.15)', color: '#047857', ring: 'rgba(110,231,183,0.35)' }} icon={UserCheck} />
    : <Pill meta={{ label: 'Nonaktif', bg: 'rgba(248,113,113,0.15)', color: '#dc2626', ring: 'rgba(248,113,113,0.35)' }} icon={UserX} />;
}

// ── UI primitives ────────────────────────────────────────────────
function MetricPill({ label, value, icon: Icon }) {
  return (
    <div style={{
      background: CARD_BG,
      border: '1px solid #e2e8f0',
      borderRadius: 12, padding: 14,
      flex: '1 1 0', minWidth: 0,
    }}>
      <div className="flex items-center gap-2 mb-2" style={{ color: '#64748b' }}>
        <Icon size={12} />
        <span className="text-xs">{label}</span>
      </div>
      <p className="text-base font-bold truncate" style={{ color: '#1e293b' }}>{value}</p>
    </div>
  );
}

function SummaryTile({ icon: Icon, label, value, color = '#7c3aed' }) {
  return (
    <div style={{
      background: CARD_BG,
      border: '1px solid #e2e8f0',
      borderRadius: 10, padding: 10,
    }}>
      <div className="flex items-center gap-1.5 mb-1.5">
        <div style={{
          width: 22, height: 22, borderRadius: 6,
          background: `${color}22`,
          border: `0.5px solid ${color}55`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Icon size={11} style={{ color }} />
        </div>
        <p style={{ color: '#64748b', fontSize: 10, fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase', margin: 0 }}>
          {label}
        </p>
      </div>
      <p style={{ color: '#1e293b', fontSize: 15, fontWeight: 700, margin: 0, lineHeight: 1.2, wordBreak: 'break-word' }}>
        {value}
      </p>
    </div>
  );
}

function GradientPanel({ children, style = {}, className = '' }) {
  return (
    <div className={className} style={{
      ...PANEL_STYLE, padding: 16,
      ...style,
    }}>{children}</div>
  );
}

// Satu keterangan di tab Info. warna: [latar ikon, warna ikon]
function InfoItem({ icon: Icon, label, value, warna, lebar, children }) {
  return (
    <div className={`flex items-center gap-3 p-3 sm:p-4 min-w-0 ${lebar ? 'sm:col-span-2' : ''}`}
      style={{ background: 'rgba(255,255,255,0.8)', borderRadius: 18, boxShadow: '0 4px 14px -8px rgba(139,26,107,0.18)' }}>
      <div className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: warna[0], color: warna[1] }}>
        <Icon size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <dt className="text-xs text-slate-600">{label}</dt>
        <dd className="text-[15px] font-semibold text-slate-800 break-words m-0 mt-0.5">{value || '—'}</dd>
      </div>
      {children}
    </div>
  );
}

// ── Period switcher (Performa tab) ───────────────────────────────
const PERIODS = [
  ['today', 'Hari Ini'],
  ['7',     '7 Hari'],
  ['30',    'Bulan Ini'],
];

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

// ── Tab bar ──────────────────────────────────────────────────────
const TABS = [
  { id: 'info',      label: 'Info',      icon: UserIcon },
  { id: 'absensi',   label: 'Absensi',   icon: Fingerprint },
  { id: 'performa',  label: 'Performa',  icon: Activity },
  { id: 'transaksi', label: 'Transaksi', icon: Receipt },
];

function TabBar({ active, onChange }) {
  return (
    <div className="flex gap-1 p-1 rounded-xl mb-4 overflow-x-auto"
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
      }}>
      {TABS.map(t => {
        const Icon = t.icon;
        const isActive = active === t.id;
        return (
          <button
            key={t.id} type="button"
            onClick={() => onChange(t.id)}
            style={{
              flex: '1 1 auto', minWidth: 0,
              padding: '8px 12px', borderRadius: 8,
              background: isActive ? '#2563eb' : 'transparent',
              color: isActive ? '#fff' : '#64748b',
              fontSize: 12, fontWeight: 600, border: 'none', cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              transition: 'background 0.15s',
              whiteSpace: 'nowrap',
            }}
          >
            <Icon size={13} /> {t.label}
          </button>
        );
      })}
    </div>
  );
}

// ── Detail Modal ─────────────────────────────────────────────────
// Menampilkan foto check-in/check-out (+lokasi) & lampiran izin/sakit.
// Foto/lampiran wajib dibungkus mediaUrl() supaya jalan di APK Capacitor
// (path relatif fail di webview capacitor://localhost).
function AbsensiDetailModal({ open, onClose, data }) {
  if (!data) return null;

  const jamCheckin     = data.checkIn?.waktu;
  const jamCheckout    = data.checkOut?.waktu;
  const fotoCheckin    = mediaUrl(data.checkIn?.fotoUrl);
  const fotoCheckout   = mediaUrl(data.checkOut?.fotoUrl);
  const lokasiCheckin  = data.checkIn?.lokasi;
  const lokasiCheckout = data.checkOut?.lokasi;
  const keterangan     = data.keterangan;
  const lampiran       = mediaUrl(data.lampiranUrl);
  const alasanTolak    = data.alasanTolak;
  const approvedByNama = data.approvedBy?.name;
  const approvedAt     = data.approvedAt;

  const gmapsUrl = (loc) => {
    if (!loc?.lat || !loc?.lng) return null;
    return `https://www.google.com/maps?q=${loc.lat},${loc.lng}`;
  };

  const FotoCard = ({ title, url, jam, lokasi, badgeColor, wajah }) => {
    if (!url && !jam) return null;
    return (
      <div style={{
        border: '1px solid #e2e8f0', borderRadius: 10, padding: 10, background: '#f8fafc',
      }}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span style={{ fontSize: 11, fontWeight: 700, color: badgeColor }}>{title}</span>
          {jam && (
            <span style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
              {formatJamFlex(jam)}
            </span>
          )}
        </div>
        {url ? (
          <img
            src={url}
            alt={title}
            style={{
              width: '100%', borderRadius: 8, objectFit: 'contain',
              maxHeight: 340, background: '#e2e8f0',
            }}
          />
        ) : (
          <div style={{
            width: '100%', height: 120, borderRadius: 8,
            background: '#e2e8f0', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            color: '#94a3b8',
          }}>
            <ImageIcon size={20} />
          </div>
        )}
        {url && wajah === 'belum' && (
          <p className="text-xs font-bold rounded-lg px-2 py-1.5 mt-2" style={{ background: '#fef3c7', color: '#92400e' }}>Wajah belum diperiksa, lihat fotonya</p>
        )}
        {gmapsUrl(lokasi) && (
          <a
            href={gmapsUrl(lokasi)}
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              marginTop: 8, fontSize: 11, color: '#3b82f6', fontWeight: 600,
            }}
          >
            <MapPin size={11} />
            {lokasi.lat.toFixed(5)}, {lokasi.lng.toFixed(5)}
            <ExternalLink size={10} />
          </a>
        )}
      </div>
    );
  };

  return (
    <Modal open={open} onClose={onClose} title="Detail Absensi" size="lg">
      <div className="space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>
            {formatDate(data.tanggal, { weekday: 'long' })}
          </span>
          <StatusBadge status={data.status} />
          {data.approvalStatus && <ApprovalBadge approval={data.approvalStatus} />}
        </div>

        {keterangan && (
          <div style={{
            padding: 12, borderRadius: 10,
            background: '#eff6ff', border: '1px solid #bfdbfe',
          }}>
            <p style={{ fontSize: 10, fontWeight: 700, color: '#1e40af', textTransform: 'uppercase', margin: 0 }}>
              Keterangan
            </p>
            <p style={{ fontSize: 13, color: '#1e293b', margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>
              {keterangan}
            </p>
          </div>
        )}

        {alasanTolak && (
          <div style={{
            padding: 12, borderRadius: 10,
            background: '#fef2f2', border: '1px solid #fecaca',
          }}>
            <p style={{ fontSize: 10, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase', margin: 0 }}>
              Alasan Ditolak {approvedByNama ? `oleh ${approvedByNama}` : ''}
            </p>
            <p style={{ fontSize: 13, color: '#1e293b', margin: '4px 0 0' }}>{alasanTolak}</p>
          </div>
        )}

        {(fotoCheckin || fotoCheckout || jamCheckin || jamCheckout) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FotoCard title="CHECK-IN"  url={fotoCheckin}  jam={jamCheckin}  lokasi={lokasiCheckin} wajah={data.checkIn?.wajah}  badgeColor="#059669" />
            <FotoCard title="CHECK-OUT" url={fotoCheckout} jam={jamCheckout} lokasi={lokasiCheckout} wajah={data.checkOut?.wajah} badgeColor="#ea580c" />
          </div>
        )}

        {lampiran && (
          <div>
            <p style={{ color: 'rgba(100,116,139,0.9)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', margin: '0 0 6px' }}>
              Lampiran
            </p>
            <a
              href={lampiran}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '8px 12px', borderRadius: 8,
                background: '#f1f5f9', border: '1px solid #e2e8f0',
                color: '#3b82f6', fontSize: 12, fontWeight: 600,
              }}
            >
              <FileText size={13} /> Lihat Lampiran <ExternalLink size={11} />
            </a>
          </div>
        )}

        {data.approvalStatus === 'disetujui' && approvedByNama && (
          <p className="text-xs text-slate-500">
            Disetujui oleh <b>{approvedByNama}</b>
            {approvedAt && <> · {formatDateTime(approvedAt)}</>}
          </p>
        )}
      </div>
    </Modal>
  );
}

// ═════════════════════════════════════════════════════════════════
export default function OwnerKaryawanDetailPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { cashierId } = useParams(); // route param — treat as generic userId

  // ── User data (from /owner/users/:userId) ──
  const [userData, setUserData] = useState(null);
  const [userLoading, setUserLoading] = useState(true);

  // Fallback dari location.state (dipakai sampai fetch selesai)
  const fbNama   = location.state?.nama;
  const fbRole   = location.state?.role;
  const fbCabang = location.state?.cabang;

  const [activeTab, setActiveTab] = useState('info');
  const [pindah, setPindah] = useState(false);

  // ── Absensi tab state ──
  const [absensiBulan, setAbsensiBulan] = useState(bulanIniStr());
  const [absensiSummary, setAbsensiSummary] = useState({
    hadir: 0, izin: 0, sakit: 0, cuti: 0, totalJamLembur: 0,
  });
  const [absensiList, setAbsensiList] = useState([]);
  const [absensiLoading, setAbsensiLoading] = useState(false);
  const [approvingLemburId, setApprovingLemburId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);

  // ── Performa tab state ──
  const [perfRange, setPerfRange] = useState('30');
  const [perfStats, setPerfStats] = useState(null);
  const [perfLoading, setPerfLoading] = useState(false);

  // ── Transaksi tab state ──
  const [txs, setTxs]           = useState([]);
  const [txPage, setTxPage]     = useState(1);
  const [txPages, setTxPages]   = useState(1);
  const [txTotal, setTxTotal]   = useState(0);
  const [txLoading, setTxLoading]         = useState(false);
  const [txLoadingMore, setTxLoadingMore] = useState(false);
  const [txLoaded, setTxLoaded] = useState(false);

  // ── Load user data ──
  const loadUser = useCallback(async () => {
    setUserLoading(true);
    try {
      const r = await api.get(`/owner/users/${cashierId}`);
      const u = r.data?.data ?? r.data ?? null;
      setUserData(u);
    } catch {
      // Endpoint mungkin belum ada — biarkan userData null, fallback ke
      // location.state di UI header. Tidak toast supaya tidak berisik.
      setUserData(null);
    } finally {
      setUserLoading(false);
    }
  }, [cashierId]);

  // ── Load absensi ──
  // Tile ringkasan (Hadir/Izin/Sakit/Cuti/Lembur) di-derive dari `absensiList`,
  // BUKAN dari /owner/absensi/summary. Alasan:
  //   1) Endpoint summary meng-aggregate per-cabang (bukan per-user); ketika
  //      difilter ?user=<id>, hasilnya tidak reliable & sering nol.
  //   2) Per-cabang summary tidak memuat totalJamLembur — hanya count status.
  // Deriving dari list menjamin tile konsisten dengan Riwayat di bawahnya.
  const loadAbsensiData = useCallback(async () => {
    setAbsensiLoading(true);
    try {
      // limit tinggi supaya cukup untuk 1 bulan penuh + lembur padat.
      const listRes = await ownerAPI.getAbsensiList({
        user: cashierId, bulan: absensiBulan, limit: 100,
      });

      const listBody = listRes.data || {};
      const listData = listBody?.data?.items ?? listBody?.data ?? listBody ?? [];
      const records  = Array.isArray(listData) ? listData : [];
      records.sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
      setAbsensiList(records);

      const agg = records.reduce((acc, r) => {
        if (r.status === 'hadir') acc.hadir++;
        else if (r.status === 'izin') acc.izin++;
        else if (r.status === 'sakit') acc.sakit++;
        else if (r.status === 'cuti') acc.cuti++;
        const lemburArr = Array.isArray(r.lembur) ? r.lembur : [];
        for (const l of lemburArr) {
          // Skip lembur yang ditolak; pending & disetujui tetap dihitung agar
          // angka Lembur tidak melompat setiap approve.
          if ((l.approvalStatus || 'pending') === 'ditolak') continue;
          const d = l.durasi != null
            ? Number(l.durasi)
            : hitungDurasiMenit(l.jamMulai, l.jamSelesai);
          acc.totalJamLembur += d || 0;
        }
        return acc;
      }, { hadir: 0, izin: 0, sakit: 0, cuti: 0, totalJamLembur: 0 });
      setAbsensiSummary(agg);
    } catch {
      setAbsensiSummary({ hadir: 0, izin: 0, sakit: 0, cuti: 0, totalJamLembur: 0 });
      setAbsensiList([]);
    } finally {
      setAbsensiLoading(false);
    }
  }, [cashierId, absensiBulan]);

  // ── Load performa ──
  const loadPerf = useCallback(async () => {
    setPerfLoading(true);
    try {
      // Kirim `cashier` param (kalau backend support server-side filter) +
      // filter client-side lewat .find() sebagai fallback yang selalu jalan.
      const r = await api.get('/owner/employee-stats', {
        params: { cashier: cashierId, range: perfRange },
      });
      const list = r.data?.data || [];
      const found = list.find(e => e.cashierId === cashierId);
      setPerfStats(found || null);
    } catch {
      setPerfStats(null);
    } finally {
      setPerfLoading(false);
    }
  }, [cashierId, perfRange]);

  // ── Load transaksi ──
  const loadTransactions = useCallback(async (p, append) => {
    if (append) setTxLoadingMore(true); else setTxLoading(true);
    try {
      const r = await api.get('/owner/employee-transactions', {
        params: { cashier: cashierId, page: p, limit: PAGE_SIZE },
      });
      const body = r.data || {};
      const d    = body.data ?? body;
      const list = Array.isArray(d) ? d : (d.transactions || d.items || d.data || []);
      const pag  = d.pagination || body.pagination || d;
      setTxs(prev => append ? [...prev, ...list] : list);
      setTxPage(pag.page  || p);
      setTxPages(pag.pages || pag.totalPages || 1);
      setTxTotal(pag.total || pag.totalCount || list.length);
    } catch (err) {
      // Backend kadang balikin 404 kalau karyawan belum punya transaksi —
      // itu bukan error, cukup treat sebagai empty. Toast hanya kalau
      // request beneran gagal (network, 4xx/5xx lain, 5xx).
      const status = err?.response?.status;
      if (status === 404) {
        if (!append) {
          setTxs([]);
          setTxPage(1);
          setTxPages(1);
          setTxTotal(0);
        }
      } else if (!append) {
        toast.error('Gagal memuat riwayat transaksi');
      }
    } finally {
      if (append) setTxLoadingMore(false); else setTxLoading(false);
      setTxLoaded(true);
    }
  }, [cashierId]);

  // ── Bootstrap ──
  useEffect(() => { if (user) loadUser(); }, [user, loadUser]);

  // Absensi: fetch tiap tab aktif atau bulan berubah. `loadAbsensiData`
  // sudah tergantung `absensiBulan`, jadi identity-change memicu re-run.
  useEffect(() => {
    if (!user || activeTab !== 'absensi') return;
    loadAbsensiData();
  }, [user, activeTab, loadAbsensiData]);

  // Performa: sama, `loadPerf` tergantung `perfRange`.
  useEffect(() => {
    if (!user || activeTab !== 'performa') return;
    loadPerf();
  }, [user, activeTab, loadPerf]);

  // Transaksi: fetch sekali saat tab pertama diaktifkan. Pagination
  // di-preserve saat pindah tab bolak-balik.
  useEffect(() => {
    if (!user || activeTab !== 'transaksi' || txLoaded) return;
    loadTransactions(1, false);
  }, [user, activeTab, txLoaded, loadTransactions]);

  // ── Approve/reject lembur ──
  const handleApproveLembur = async (lemburId, approve) => {
    let alasanTolak;
    if (!approve) {
      const alasan = window.prompt('Alasan penolakan lembur:');
      if (alasan == null) return;
      if (!alasan.trim()) {
        toast.error('Alasan penolakan wajib diisi');
        return;
      }
      alasanTolak = alasan.trim();
    }
    setApprovingLemburId(lemburId);
    try {
      await ownerAPI.approveLembur(lemburId, {
        approve,
        ...(alasanTolak && { alasanTolak }),
      });
      toast.success(approve ? 'Lembur disetujui' : 'Lembur ditolak');
      loadAbsensiData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memproses lembur');
    } finally {
      setApprovingLemburId(null);
    }
  };

  // ── Derived header values ──
  const nama    = userData?.name    || fbNama    || 'Karyawan';
  const role    = userData?.role    || fbRole    || 'karyawan';
  const cabang  = userData?.cabang?.nama || fbCabang || '—';
  const isActive = userData ? userData.isActive !== false : true;
  const username = userData?.username;
  const email    = userData?.email;
  const createdAt = userData?.createdAt;

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto pb-24 lg:pb-6">

      {/* ── Header ── */}
      <div className="flex items-center gap-3 mb-4">
        <button type="button" onClick={() => navigate('/owner/karyawan')}
          style={{
            padding: 8, borderRadius: 10,
            background: '#fff',
            border: '1px solid #e2e8f0',
            color: '#1e293b', display: 'flex', alignItems: 'center',
            cursor: 'pointer', flexShrink: 0,
          }}>
          <ArrowLeft size={16} />
        </button>
        <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
          style={{
            background: 'rgba(127,119,221,0.25)', color: '#7c3aed',
            fontWeight: 700, fontSize: 14,
          }}>
          {initialsOf(nama)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold truncate" style={{ color: '#1e293b' }} title={nama}>
            {nama}
          </p>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <RoleBadge role={role} />
            <ActiveBadge active={isActive} />
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <TabBar active={activeTab} onChange={setActiveTab} />

      {/* ── INFO TAB ── */}
      {activeTab === 'info' && (
        <section className="p-3 sm:p-5"
          style={{ background: 'linear-gradient(160deg, #ffffff 0%, #fdf4ff 55%, #eff6ff 100%)', border: '1px solid #fff', borderRadius: 20, boxShadow: '0 10px 28px -14px rgba(139,26,107,0.3)' }}>
          {userLoading ? (
            <div className="py-8 flex justify-center">
              <div className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full" />
            </div>
          ) : (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 m-0">
              <InfoItem icon={UserIcon} label="Nama" value={nama} warna={['#fce7f3', '#9d174d']} />
              <InfoItem icon={AtSign} label="Username" value={username ? `@${username}` : '—'} warna={['#e0f2fe', '#075985']} />
              {email && <InfoItem icon={Mail} label="Email" value={email} warna={['#fef3c7', '#92400e']} lebar />}
              <InfoItem icon={Briefcase} label="Jabatan" value={roleLabel(role)} warna={['#ede9fe', '#5b21b6']} />
              <InfoItem icon={isActive ? UserCheck : UserX} label="Status" value={isActive ? 'Aktif' : 'Nonaktif'}
                warna={isActive ? ['#d1fae5', '#065f46'] : ['#ffe4e6', '#9f1239']} />
              <InfoItem icon={Store} label="Cabang" value={cabang} warna={['#ffedd5', '#9a3412']} lebar>
                {userData && (
                  <button type="button" onClick={() => setPindah(true)}
                    className="flex items-center gap-1.5 flex-shrink-0 rounded-full px-3.5 min-h-[40px] text-sm font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
                    <ArrowLeftRight size={15} /> Pindah<span className="hidden sm:inline -ml-0.5">cabang</span>
                  </button>
                )}
              </InfoItem>
              {createdAt && <InfoItem icon={Calendar} label="Bergabung sejak" value={formatDate(createdAt)} warna={['#cffafe', '#155e75']} lebar />}
            </dl>
          )}
        </section>
      )}

      {pindah && <PindahCabang karyawan={userData} onTutup={() => setPindah(false)} onPindah={() => { setPindah(false); loadUser(); }} />}

      {/* ── ABSENSI TAB ── */}
      {activeTab === 'absensi' && (
        <GradientPanel>
          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
            <div className="flex items-center gap-2">
              <CalendarDays size={14} style={{ color: '#475569' }} />
              <p className="text-xs" style={{ color: '#475569', fontWeight: 600 }}>
                Rekap Absensi
              </p>
            </div>
            <input
              type="month"
              value={absensiBulan}
              onChange={(e) => setAbsensiBulan(e.target.value)}
              style={{
                background: '#fff',
                border: '1px solid #e2e8f0',
                color: '#1e293b', borderRadius: 8,
                padding: '5px 8px', fontSize: 11,
                outline: 'none', colorScheme: 'dark', cursor: 'pointer',
              }}
            />
          </div>

          {/* 5 summary tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
            <SummaryTile icon={CheckCircle2} label="Hadir"  value={absensiLoading ? '…' : absensiSummary.hadir}  color="#047857" />
            <SummaryTile icon={FileText}     label="Izin"   value={absensiLoading ? '…' : absensiSummary.izin}   color="#2563eb" />
            <SummaryTile icon={AlertCircle}  label="Sakit"  value={absensiLoading ? '…' : absensiSummary.sakit}  color="#7e22ce" />
            <SummaryTile icon={CalendarDays} label="Cuti"   value={absensiLoading ? '…' : absensiSummary.cuti}   color="#7c3aed" />
            <SummaryTile icon={Clock}        label="Lembur" value={absensiLoading ? '…' : formatDurasiKompak(absensiSummary.totalJamLembur)} color="#b45309" />
          </div>

          <p className="text-xs mb-2" style={{ color: '#64748b', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>
            Riwayat Absensi
          </p>

          {absensiLoading ? (
            <div className="p-6 flex justify-center">
              <div className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full" />
            </div>
          ) : absensiList.length === 0 ? (
            <div style={{
              background: '#f8fafc',
              border: '1px dashed #cbd5e1',
              borderRadius: 10, padding: '24px 16px',
              textAlign: 'center',
            }}>
              <Fingerprint size={22} style={{ color: '#94a3b8', margin: '0 auto 6px' }} />
              <p style={{ color: '#64748b', fontSize: 12, margin: 0 }}>
                Belum ada absensi bulan ini
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {absensiList.map((r) => {
                const rKey = r._id || r.id || r.tanggal;
                const status = r.status;
                const approval = r.approvalStatus;
                const jamIn = r.checkIn?.waktu;
                const jamOut = r.checkOut?.waktu;
                const lemburArr = Array.isArray(r.lembur) ? r.lembur : [];
                const hasLemburPending = lemburArr.some(l => (l.approvalStatus || 'pending') === 'pending');
                const isRowHighlight = (approval === 'pending' && status !== 'hadir') || hasLemburPending;
                return (
                  <div key={rKey}
                    role="button"
                    tabIndex={0}
                    onClick={() => { setDetailData(r); setDetailOpen(true); }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setDetailData(r); setDetailOpen(true);
                      }
                    }}
                    style={{
                      background: CARD_BG,
                      border: isRowHighlight
                        ? '0.5px solid rgba(252,211,77,0.45)'
                        : '1px solid #e2e8f0',
                      borderRadius: 10, padding: 12,
                      cursor: 'pointer',
                    }}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold" style={{ color: '#1e293b' }}>
                            {formatDate(r.tanggal, { weekday: 'short' })}
                          </p>
                          <StatusBadge status={status} />
                          {approval && <ApprovalBadge approval={approval} />}
                        </div>
                        {r.keterangan && (
                          <p style={{ fontSize: 11, color: '#475569', margin: '6px 0 0' }}>
                            {r.keterangan}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0" style={{ minWidth: 90 }}>
                        {(jamIn || jamOut) ? (
                          <>
                            <p style={{ fontSize: 11, color: '#475569', fontFamily: 'monospace', margin: 0 }}>
                              <span style={{ color: '#047857' }}>IN</span> {formatJamFlex(jamIn)}
                            </p>
                            <p style={{ fontSize: 11, color: '#475569', fontFamily: 'monospace', margin: '2px 0 0' }}>
                              <span style={{ color: '#c2410c' }}>OUT</span> {formatJamFlex(jamOut)}
                            </p>
                          </>
                        ) : (
                          <p style={{ fontSize: 11, color: '#64748b', fontStyle: 'italic', margin: 0 }}>—</p>
                        )}
                      </div>
                    </div>

                    {/* Lembur embedded */}
                    {lemburArr.length > 0 && (
                      <div className="mt-3 pt-3" style={{ borderTop: '1px solid #e2e8f0' }}>
                        <div className="flex items-center gap-1.5 mb-2">
                          <Clock size={12} style={{ color: '#b45309' }} />
                          <span style={{ fontSize: 10, fontWeight: 700, color: '#475569', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                            Lembur ({lemburArr.length})
                          </span>
                        </div>
                        <div className="space-y-2">
                          {lemburArr.map((l) => {
                            const lId       = l._id || l.id;
                            const lApproval = l.approvalStatus || 'pending';
                            const lPending  = lApproval === 'pending';
                            const lLoading  = approvingLemburId === lId;
                            const durasi    = l.durasi != null
                              ? Number(l.durasi)
                              : hitungDurasiMenit(l.jamMulai, l.jamSelesai);
                            return (
                              <div key={lId || `${l.jamMulai}-${l.jamSelesai}`} style={{
                                background: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                borderRadius: 8, padding: 10,
                              }}>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span style={{ fontSize: 11, color: '#1e293b', fontFamily: 'monospace', fontWeight: 600 }}>
                                    {formatJamFlex(l.jamMulai)} – {formatJamFlex(l.jamSelesai)}
                                  </span>
                                  <span style={{ fontSize: 11, color: '#b45309', fontWeight: 700 }}>
                                    {formatDurasiKompak(durasi)}
                                  </span>
                                  <ApprovalBadge approval={lApproval} />
                                </div>
                                {l.alasan && (
                                  <p style={{ fontSize: 11, color: '#475569', margin: '6px 0 0' }}>
                                    {l.alasan}
                                  </p>
                                )}
                                {l.alasanTolak && (
                                  <p style={{ fontSize: 11, color: '#dc2626', margin: '6px 0 0' }}>
                                    Ditolak: {l.alasanTolak}
                                  </p>
                                )}
                                {lPending && lId && (
                                  <div className="mt-2 pt-2 flex gap-2 justify-end" style={{ borderTop: '1px solid #e2e8f0' }}>
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); handleApproveLembur(lId, false); }}
                                      disabled={lLoading}
                                      style={{
                                        padding: '5px 12px', borderRadius: 7,
                                        background: 'rgba(248,113,113,0.15)',
                                        border: '0.5px solid rgba(248,113,113,0.35)',
                                        color: '#dc2626', fontSize: 11, fontWeight: 600,
                                        cursor: lLoading ? 'wait' : 'pointer',
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        opacity: lLoading ? 0.6 : 1,
                                      }}
                                    >
                                      <XCircle size={12} /> Tolak Lembur
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); handleApproveLembur(lId, true); }}
                                      disabled={lLoading}
                                      style={{
                                        padding: '5px 12px', borderRadius: 7,
                                        background: 'rgba(110,231,183,0.15)',
                                        border: '0.5px solid rgba(110,231,183,0.4)',
                                        color: '#047857', fontSize: 11, fontWeight: 600,
                                        cursor: lLoading ? 'wait' : 'pointer',
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        opacity: lLoading ? 0.6 : 1,
                                      }}
                                    >
                                      {lLoading
                                        ? <Loader2 size={12} className="animate-spin" />
                                        : <CheckCircle2 size={12} />}
                                      Setuju Lembur
                                    </button>
                                  </div>
                                )}
                                {lApproval === 'disetujui' && lId && (
                                  <div className="mt-2 pt-2 flex justify-end" style={{ borderTop: '1px solid #e2e8f0' }}>
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); handleApproveLembur(lId, false); }}
                                      disabled={lLoading}
                                      style={{
                                        padding: '5px 12px', borderRadius: 7,
                                        background: 'rgba(248,113,113,0.15)',
                                        border: '0.5px solid rgba(248,113,113,0.35)',
                                        color: '#dc2626', fontSize: 11, fontWeight: 600,
                                        cursor: lLoading ? 'wait' : 'pointer',
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        opacity: lLoading ? 0.6 : 1,
                                      }}
                                    >
                                      {lLoading
                                        ? <Loader2 size={12} className="animate-spin" />
                                        : <XCircle size={12} />}
                                      Batalkan
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </GradientPanel>
      )}

      {/* ── PERFORMA TAB ── */}
      {activeTab === 'performa' && (
        <GradientPanel>
          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Activity size={14} style={{ color: '#475569' }} />
              <p className="text-xs" style={{ color: '#475569', fontWeight: 600 }}>
                Performa Penjualan
              </p>
            </div>
            <PeriodSel value={perfRange} onChange={setPerfRange} />
          </div>

          {perfLoading ? (
            <div className="p-8 flex justify-center">
              <div className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full" />
            </div>
          ) : !perfStats || (perfStats.totalTx || 0) === 0 ? (
            <div style={{
              background: '#f8fafc',
              border: '1px dashed #cbd5e1',
              borderRadius: 10, padding: '28px 16px',
              textAlign: 'center',
            }}>
              <Receipt size={26} style={{ color: '#94a3b8', margin: '0 auto 8px' }} />
              <p style={{ color: '#64748b', fontSize: 13, fontWeight: 600, margin: 0 }}>
                Tidak ada data transaksi
              </p>
              <p style={{ color: '#64748b', fontSize: 11, margin: '4px 0 0' }}>
                {role === 'admin' ? 'Admin ini belum melakukan transaksi kasir' : 'Belum ada transaksi di periode ini'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <SummaryTile icon={ShoppingCart} label="Total Tx"    value={`${perfStats.totalTx || 0}`}        color="#2563eb" />
              <SummaryTile icon={DollarSign}   label="Total Omset" value={fmtRp(perfStats.totalOmset)}        color="#047857" />
              <SummaryTile icon={TrendingUp}   label="Total Laba"  value={fmtRp(perfStats.totalLaba)}         color="#b45309" />
              <SummaryTile icon={Activity}     label="Rata / Tx"   value={fmtRp(perfStats.avgTx)}             color="#7c3aed" />
            </div>
          )}
        </GradientPanel>
      )}
      {activeTab === 'performa' && <PerformaAbsensi userId={cashierId} onDetail={(d) => { setDetailData(d); setDetailOpen(true); }} />}

      {/* ── TRANSAKSI TAB ── */}
      {activeTab === 'transaksi' && (
        <GradientPanel>
          <p className="text-xs mb-3" style={{ color: '#475569', fontWeight: 600 }}>
            Riwayat Transaksi
            {txTotal > 0 && (
              <span style={{ color: '#64748b', fontWeight: 400 }}>
                {' '}· {txs.length} / {txTotal}
              </span>
            )}
          </p>

          {txLoading ? (
            <div className="p-10 flex justify-center">
              <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" />
            </div>
          ) : txs.length === 0 ? (
            <div style={{
              background: '#f8fafc',
              border: '1px dashed #cbd5e1',
              borderRadius: 10, padding: '28px 16px',
              textAlign: 'center',
            }}>
              <Receipt size={26} style={{ color: '#94a3b8', margin: '0 auto 8px' }} />
              <p style={{ color: '#64748b', fontSize: 13, fontWeight: 600, margin: 0 }}>
                Belum ada riwayat transaksi
              </p>
              <p style={{ color: '#64748b', fontSize: 11, margin: '4px 0 0' }}>
                Karyawan ini belum pernah memproses transaksi kasir
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {txs.map(tx => (
                  <div key={tx._id || tx.invoiceNumber}
                    style={{
                      background: CARD_BG,
                      border: '1px solid #e2e8f0',
                      borderRadius: 10, padding: 12,
                    }}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-semibold" style={{ color: '#1e293b' }}>
                            {tx.invoiceNumber || '—'}
                          </span>
                          {tx.isVoid && (
                            <span style={{
                              padding: '2px 7px', borderRadius: 6,
                              background: 'rgba(248,113,113,0.2)',
                              color: '#dc2626', fontSize: 9, fontWeight: 700,
                            }}>VOID</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs flex-wrap"
                          style={{ color: '#64748b' }}>
                          <span>{formatDateTime(tx.transactionDate ?? tx.createdAt)}</span>
                          {tx.cabang?.nama && (
                            <>
                              <span style={{ color: '#94a3b8' }}>·</span>
                              <span>{tx.cabang.nama}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold" style={{
                          color: tx.isVoid ? '#64748b' : '#1e293b',
                          textDecoration: tx.isVoid ? 'line-through' : 'none',
                        }}>
                          {fmtRp(tx.total)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {txPage < txPages && (
                <div className="mt-4 flex justify-center">
                  <button type="button"
                    onClick={() => loadTransactions(txPage + 1, true)}
                    disabled={txLoadingMore}
                    style={{
                      padding: '9px 18px', borderRadius: 10,
                      background: '#fff',
                      border: '1px solid #e2e8f0',
                      color: '#1e293b', fontSize: 12, fontWeight: 600,
                      cursor: txLoadingMore ? 'default' : 'pointer',
                      opacity: txLoadingMore ? 0.6 : 1,
                    }}>
                    {txLoadingMore
                      ? 'Memuat...'
                      : `Muat lebih banyak (hal ${txPage + 1} / ${txPages})`}
                  </button>
                </div>
              )}
            </>
          )}

          {/* Quick metric strip */}
          {!txLoading && txs.length > 0 && (
            <div className="flex gap-2 mt-4 flex-wrap">
              <MetricPill label="Total Tx" value={`${txTotal || txs.length} tx`} icon={ShoppingCart} />
            </div>
          )}
        </GradientPanel>
      )}

      <AbsensiDetailModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        data={detailData}
      />
    </div>
  );
}

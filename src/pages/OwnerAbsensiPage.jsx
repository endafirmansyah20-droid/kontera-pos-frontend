import React, { useState, useEffect, useCallback } from 'react';
import JadwalKaryawan from '../components/JadwalKaryawan';
import {
  Fingerprint, RefreshCw, Filter, CheckCircle2, XCircle, Clock,
  MapPin, FileText, Image as ImageIcon, AlertCircle, Loader2,
  CalendarDays, ExternalLink, Users, LogIn, LogOut,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { ownerAPI, mediaUrl } from '../services/api';
import { useAuth, useFitur } from '../context/AuthContext';
import useCabangTerpilih from '../hooks/useCabangTerpilih';
import { Modal } from '../components/UI';
import { AturanGajiOwner, GajiOwner } from '../components/GajiOwner';
import { formatDate, formatDateTime } from '../utils/helpers';
import { PANEL_STYLE, CARD_BG } from '../utils/ownerTheme';

// ── Theme ────────────────────────────────────────────────────────
const PAGE_SIZE = 20;

const STATUS_META = {
  hadir: { label: 'Hadir', bg: 'rgba(110,231,183,0.15)', color: '#047857', ring: 'rgba(110,231,183,0.35)' },
  izin:  { label: 'Izin',  bg: 'rgba(147,197,253,0.15)', color: '#2563eb', ring: 'rgba(147,197,253,0.35)' },
  sakit: { label: 'Sakit', bg: 'rgba(216,180,254,0.15)', color: '#7e22ce', ring: 'rgba(216,180,254,0.35)' },
  cuti:  { label: 'Cuti',  bg: 'rgba(175,169,236,0.15)', color: '#7c3aed', ring: 'rgba(175,169,236,0.35)' },
};

const APPROVAL_META = {
  pending:   { label: 'Menunggu',  bg: 'rgba(252,211,77,0.15)',  color: '#b45309', ring: 'rgba(252,211,77,0.35)' },
  disetujui: { label: 'Disetujui', bg: 'rgba(110,231,183,0.15)', color: '#047857', ring: 'rgba(110,231,183,0.35)' },
  ditolak:   { label: 'Ditolak',   bg: 'rgba(248,113,113,0.15)', color: '#dc2626', ring: 'rgba(248,113,113,0.35)' },
};

const STATUS_FILTERS = [
  ['',      'Semua'],
  ['hadir', 'Hadir'],
  ['izin',  'Izin'],
  ['sakit', 'Sakit'],
  ['cuti',  'Cuti'],
];

const APPROVAL_FILTERS = [
  ['',          'Semua'],
  ['pending',   'Pending'],
  ['disetujui', 'Disetujui'],
  ['ditolak',   'Ditolak'],
];

const AVATAR_COLORS = [
  { bg: 'rgba(127,119,221,0.25)', color: '#7c3aed' },
  { bg: 'rgba(251,146,60,0.22)',  color: '#c2410c' },
  { bg: 'rgba(59,130,246,0.22)',  color: '#2563eb' },
  { bg: 'rgba(16,185,129,0.22)',  color: '#047857' },
];

const controlBase = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  color: '#1e293b', borderRadius: 10,
  padding: '7px 10px', fontSize: 12,
  outline: 'none',
};

const initialsOf = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const hashIdx = (s = '', len = 1) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % len;
};

const bulanIniStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const formatJam = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Accept "HH:MM" atau ISO datetime — backend embed lembur[] bisa balikin
// dua-duanya tergantung skema. Robust parser biar UI tidak pecah.
const formatJamFlex = (v) => {
  if (!v) return '-';
  if (typeof v === 'string' && /^\d{2}:\d{2}$/.test(v)) return v;
  return formatJam(v);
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

// ── UI primitives ────────────────────────────────────────────────
function GradientPanel({ children, style = {}, className = '' }) {
  return (
    <div className={className} style={{
      ...PANEL_STYLE, padding: 16,
      ...style,
    }}>{children}</div>
  );
}

function StatusBadge({ status }) {
  const m = STATUS_META[status] || { label: status || '-', bg: '#fff', color: '#475569', ring: '#e2e8f0' };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: 999,
      background: m.bg, color: m.color,
      border: `0.5px solid ${m.ring}`,
      fontSize: 10, fontWeight: 700,
      whiteSpace: 'nowrap',
    }}>{m.label}</span>
  );
}

function ApprovalBadge({ approval }) {
  if (!approval) return null;
  const m = APPROVAL_META[approval];
  if (!m) return null;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: 999,
      background: m.bg, color: m.color,
      border: `0.5px solid ${m.ring}`,
      fontSize: 10, fontWeight: 700,
      whiteSpace: 'nowrap',
    }}>{m.label}</span>
  );
}

function SummaryCard({ icon: Icon, label, value, color = '#7c3aed' }) {
  return (
    <div
      className="p-2 sm:p-[14px] rounded-lg sm:rounded-xl min-w-0"
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1 sm:gap-2 mb-1 sm:mb-2 min-w-0">
        <div
          className="w-6 h-6 sm:w-[30px] sm:h-[30px] rounded-md sm:rounded-lg shrink-0 flex items-center justify-center"
          style={{
            background: `${color}22`,
            border: `0.5px solid ${color}55`,
          }}
        >
          <Icon size={11} className="sm:hidden" style={{ color }} />
          <Icon size={14} className="hidden sm:block" style={{ color }} />
        </div>
        <p
          className="whitespace-nowrap"
          style={{ color: '#475569', fontWeight: 700, margin: 0, fontSize: 12 }}
        >
          {label}
        </p>
      </div>
      <p
        style={{
          color: '#1e293b', fontWeight: 700, margin: 0, lineHeight: 1.1,
          fontSize: 'clamp(16px, 4.8vw, 22px)',
        }}
      >
        {value}
      </p>
    </div>
  );
}

// ── Modal Tolak (alasan) ─────────────────────────────────────────
function TolakModal({ open, onClose, onConfirm, loading }) {
  const [alasan, setAlasan] = useState('');
  useEffect(() => { if (!open) setAlasan(''); }, [open]);

  return (
    <Modal open={open} onClose={onClose} title="Tolak Pengajuan" size="sm">
      <p className="text-sm text-slate-600 mb-3">
        Berikan alasan penolakan (akan dikirim ke karyawan).
      </p>
      <textarea
        className="input min-h-[100px]"
        placeholder="Contoh: Kuota cuti bulan ini sudah habis..."
        value={alasan}
        onChange={(e) => setAlasan(e.target.value)}
      />
      <div className="flex gap-3 mt-4 justify-end">
        <button className="btn btn-outline" onClick={onClose} disabled={loading}>Batal</button>
        <button
          className="btn btn-danger"
          onClick={() => onConfirm(alasan.trim())}
          disabled={loading || !alasan.trim()}
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : null}
          Tolak Pengajuan
        </button>
      </div>
    </Modal>
  );
}

// ── Modal Detail ─────────────────────────────────────────────────
// `data` = raw Absensi doc dengan populated user/cabang/approvedBy.
function DetailModal({ open, onClose, data }) {
  if (!data) return null;

  const userNama       = data.user?.name;
  const cabangNama     = data.cabang?.nama;
  const tanggal        = data.tanggal;
  const status         = data.status;
  const approval       = data.approvalStatus;
  const jamCheckin     = data.checkIn?.waktu;
  const jamCheckout    = data.checkOut?.waktu;
  const lemburArr      = Array.isArray(data.lembur) ? data.lembur : [];
  // Foto/lampiran di-serve dari backend (path relatif /uploads/...) — di APK
  // Capacitor native, path relatif resolve ke capacitor://localhost dan gagal.
  // mediaUrl() prefix ke domain backend kalau native, biarkan relative di web.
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

  const KV = ({ label, value }) => (
    <div>
      <p style={{ color: 'rgba(100,116,139,0.9)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
        {label}
      </p>
      <p style={{ color: '#1e293b', fontSize: 13, fontWeight: 500, margin: '2px 0 0' }}>
        {value || '-'}
      </p>
    </div>
  );

  const FotoCard = ({ title, url, jam, lokasi, badgeColor, wajah }) => {
    if (!url && !jam) return null;
    return (
      <div style={{
        border: '1px solid #e2e8f0', borderRadius: 10, padding: 10, background: '#f8fafc',
      }}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span style={{ fontSize: 11, fontWeight: 700, color: badgeColor }}>{title}</span>
          {jam && <span style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>{formatJam(jam)}</span>}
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
            color: '#94a3b8', fontSize: 11,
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
        {/* Header info */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KV label="Karyawan" value={userNama} />
          <KV label="Cabang"   value={cabangNama} />
          <KV label="Tanggal"  value={formatDate(tanggal, { weekday: 'short' })} />
          <div>
            <p style={{ color: 'rgba(100,116,139,0.9)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
              Status
            </p>
            <div className="flex gap-1 mt-1 flex-wrap">
              <StatusBadge status={status} />
              <ApprovalBadge approval={approval} />
            </div>
          </div>
        </div>

        {/* Keterangan izin */}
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

        {/* Alasan tolak */}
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

        {/* Riwayat Lembur (read-only — aksi ada di row list) */}
        {lemburArr.length > 0 && (
          <div>
            <p style={{ color: 'rgba(100,116,139,0.9)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 6px' }}>
              Riwayat Lembur ({lemburArr.length})
            </p>
            <div className="space-y-2">
              {lemburArr.map((l) => {
                const lId       = l._id || l.id || `${l.jamMulai}-${l.jamSelesai}`;
                const lApproval = l.approvalStatus || 'pending';
                const durasi    = l.durasi != null
                  ? Number(l.durasi)
                  : hitungDurasiMenit(l.jamMulai, l.jamSelesai);
                return (
                  <div key={lId} style={{
                    background: '#f8fafc', border: '1px solid #e2e8f0',
                    borderRadius: 8, padding: 10,
                  }}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Clock size={12} style={{ color: '#d97706' }} />
                      <span style={{ fontSize: 12, fontFamily: 'monospace', fontWeight: 600, color: '#1e293b' }}>
                        {formatJamFlex(l.jamMulai)} – {formatJamFlex(l.jamSelesai)}
                      </span>
                      <span style={{ fontSize: 12, color: '#d97706', fontWeight: 700 }}>
                        {formatDurasiKompak(durasi)}
                      </span>
                      <ApprovalBadge approval={lApproval} />
                    </div>
                    {l.alasan && (
                      <p style={{ fontSize: 12, color: '#334155', margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>
                        {l.alasan}
                      </p>
                    )}
                    {l.alasanTolak && (
                      <p style={{ fontSize: 12, color: '#b91c1c', margin: '6px 0 0' }}>
                        Ditolak: {l.alasanTolak}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Foto & lokasi */}
        {(fotoCheckin || fotoCheckout || jamCheckin || jamCheckout) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FotoCard title="CHECK-IN" url={fotoCheckin} jam={jamCheckin} lokasi={lokasiCheckin} wajah={data.checkIn?.wajah} badgeColor="#059669" />
            <FotoCard title="CHECK-OUT" url={fotoCheckout} jam={jamCheckout} lokasi={lokasiCheckout} wajah={data.checkOut?.wajah} badgeColor="#ea580c" />
          </div>
        )}

        {/* Lampiran */}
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

        {approval === 'disetujui' && approvedByNama && (
          <p className="text-xs text-slate-500">
            Disetujui oleh <b>{approvedByNama}</b>
            {approvedAt && <> · {formatDateTime(approvedAt)}</>}
          </p>
        )}
      </div>
    </Modal>
  );
}

// ── Page ─────────────────────────────────────────────────────────
const TAB = [['absensi', 'Absensi'], ['jadwal', 'Jadwal'], ['gaji', 'Gaji'], ['aturan', 'Aturan Gaji']];

export default function OwnerAbsensiPage() {
  const { user } = useAuth();
  const { fitur } = useFitur();
  const [tab, setTab] = useState(useLocation().state?.tab || (fitur.absen ? 'absensi' : 'gaji'));
  const [activeCabangs, setActiveCabangs] = useState([]);

  const [bulan, setBulan]           = useState(bulanIniStr());
  const [cabangId, setCabangId] = useCabangTerpilih();
  // Jadwal selalu satu cabang: yang dipilih, atau cabang pertama.
  const cabangJadwal = (activeCabangs.find(s => s.cabang?._id === cabangId) || activeCabangs[0])?.cabang?._id || '';
  const [statusFilter, setStatusFilter]     = useState('');
  const [approvalFilter, setApprovalFilter] = useState('');

  // Aggregate totals dari backend summary array per cabang (default 0 semua)
  const [totals, setTotals] = useState({ hadir: 0, izin: 0, sakit: 0, cuti: 0 });
  const [pendingCount, setPendingCount] = useState(0);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage]       = useState(1);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);

  const [tolakOpen, setTolakOpen] = useState(false);
  const [tolakTarget, setTolakTarget] = useState(null);
  const [approvingId, setApprovingId] = useState(null);
  const [approvingLemburId, setApprovingLemburId] = useState(null);

  // Load cabang list
  const loadCabangs = useCallback(async () => {
    try {
      const { data: res } = await api.get('/owner/dashboard');
      const list = res.data?.subscriptions?.filter(s => ['aktif','gratis'].includes(s.status)) || [];
      setActiveCabangs(list);
    } catch { /* silent */ }
  }, []);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const params = { bulan };
      if (cabangId) params.cabang = cabangId;
      const r = await ownerAPI.getAbsensiSummary(params);
      // Backend: { success, startDate, endDate, summary: [...perCabang], pendingCount }
      // Setiap item: { cabangId, cabangNama, hadir, izin, sakit, cuti, total }
      const perCabang = Array.isArray(r.data?.summary) ? r.data.summary : [];
      const agg = perCabang.reduce((acc, s) => ({
        hadir: acc.hadir + (s.hadir || 0),
        izin:  acc.izin  + (s.izin  || 0),
        sakit: acc.sakit + (s.sakit || 0),
        cuti:  acc.cuti  + (s.cuti  || 0),
      }), { hadir: 0, izin: 0, sakit: 0, cuti: 0 });
      setTotals(agg);
      setPendingCount(r.data?.pendingCount || 0);
    } catch {
      setTotals({ hadir: 0, izin: 0, sakit: 0, cuti: 0 });
      setPendingCount(0);
    } finally { setSummaryLoading(false); }
  }, [bulan, cabangId]);

  const loadList = useCallback(async (targetPage = 1, append = false) => {
    if (append) setLoadingMore(true); else setLoading(true);
    try {
      const params = { page: targetPage, limit: PAGE_SIZE, bulan };
      if (cabangId)       params.cabang   = cabangId;
      if (statusFilter)   params.status   = statusFilter;
      if (approvalFilter) params.approvalStatus = approvalFilter;
      const r = await ownerAPI.getAbsensiList(params);
      const list = r.data?.data?.items ?? r.data?.data ?? r.data ?? [];
      const arr  = Array.isArray(list) ? list : [];
      setHasMore(arr.length >= PAGE_SIZE);
      if (append) {
        setItems(prev => {
          const seen = new Set(prev.map(x => x._id || x.id));
          return [...prev, ...arr.filter(x => !seen.has(x._id || x.id))];
        });
      } else {
        setItems(arr);
      }
    } catch {
      toast.error('Gagal memuat data absensi');
      if (!append) setItems([]);
      setHasMore(false);
    } finally {
      if (append) setLoadingMore(false); else setLoading(false);
    }
  }, [bulan, cabangId, statusFilter, approvalFilter]);

  useEffect(() => { if (user) loadCabangs(); }, [user, loadCabangs]);
  useEffect(() => { if (user) loadSummary(); }, [user, loadSummary]);
  useEffect(() => {
    if (!user) return;
    setPage(1);
    loadList(1, false);
  }, [user, loadList]);

  const handleMuatLebih = () => {
    const next = page + 1;
    setPage(next);
    loadList(next, true);
  };

  const handleRefresh = () => {
    setPage(1);
    loadList(1, false);
    loadSummary();
  };

  const openDetail = (item) => {
    setDetailData(item);
    setDetailOpen(true);
  };

  // Approve/reject
  const doApprove = async (item) => {
    const id = item._id || item.id;
    setApprovingId(id);
    try {
      await ownerAPI.approveAbsensi(id, { approve: true });
      toast.success('Pengajuan disetujui');
      handleRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyetujui');
    } finally {
      setApprovingId(null);
    }
  };

  const openTolak = (item) => {
    setTolakTarget(item);
    setTolakOpen(true);
  };

  const doReject = async (alasan) => {
    if (!tolakTarget) return;
    const id = tolakTarget._id || tolakTarget.id;
    setApprovingId(id);
    try {
      await ownerAPI.approveAbsensi(id, { approve: false, alasanTolak: alasan });
      toast.success('Pengajuan ditolak');
      setTolakOpen(false);
      setTolakTarget(null);
      handleRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menolak');
    } finally {
      setApprovingId(null);
    }
  };

  // Approve/reject lembur — reject pakai window.prompt (konsisten dgn
  // OwnerKaryawanDetailPage) supaya tidak menambah TolakModal target-type.
  const handleApproveLembur = async (lemburId, approve) => {
    let alasanTolak;
    if (!approve) {
      const alasan = window.prompt('Alasan penolakan lembur:');
      if (alasan == null) return; // user cancel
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
      handleRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memproses lembur');
    } finally {
      setApprovingLemburId(null);
    }
  };

  // pendingCount datang dari backend summary (global lintas semua absensi
  // yang ter-scope owner), bukan hasil filter items paginated — supaya angka
  // badge tetap akurat walau list sedang di-paging/di-filter.

  return (
    <div className="p-4 lg:p-6 max-w-6xl mx-auto pb-24 lg:pb-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div role="tablist" className="flex gap-1 p-1 rounded-xl bg-white/70 border border-white w-full sm:w-auto">
          {TAB.filter(([k]) => fitur.absen || k !== 'absensi').map(([k, nama]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className="flex-1 sm:flex-none px-1.5 sm:px-5 py-2 rounded-lg text-[13px] sm:text-sm font-bold whitespace-nowrap transition"
              style={tab === k ? { background: '#8b1a6b', color: '#fff' } : { color: '#475569' }}>{nama}</button>
          ))}
        </div>
        {tab === 'jadwal' && activeCabangs.length > 1 && (
          <select aria-label="Cabang" className="input w-full sm:w-60" value={cabangJadwal} onChange={e => setCabangId(e.target.value)}>
            {activeCabangs.map(s => <option key={s.cabang?._id} value={s.cabang?._id}>{s.cabang?.nama}</option>)}
          </select>
        )}
        {tab === 'gaji' && (
          <select aria-label="Cabang" className="input w-full sm:w-60" value={cabangId} onChange={e => setCabangId(e.target.value)}>
            <option value="">Semua Cabang</option>
            {activeCabangs.map(s => <option key={s.cabang?._id} value={s.cabang?._id}>{s.cabang?.nama}</option>)}
          </select>
        )}
      </div>

      {tab === 'jadwal' && (cabangJadwal
        ? <JadwalKaryawan key={cabangJadwal} cabangId={cabangJadwal} bolehJam />
        : <p className="text-sm text-slate-600">Belum ada cabang aktif.</p>)}
      {tab === 'gaji' && <GajiOwner cabangId={cabangId} onAturan={() => setTab('aturan')} />}
      {tab === 'aturan' && <AturanGajiOwner />}
      {tab === 'absensi' && <>
      {/* Header filter — padding & font mengecil di mobile */}
      <GradientPanel style={{ marginBottom: 16 }} className="!p-3 sm:!p-4">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-7 h-7 sm:w-[34px] sm:h-[34px] shrink-0 rounded-lg sm:rounded-[10px] flex items-center justify-center"
              style={{
                background: '#f1f5f9',
                border: '1px solid #e2e8f0',
              }}
            >
              <Fingerprint size={14} className="sm:hidden" style={{ color: '#1e293b' }} />
              <Fingerprint size={16} className="hidden sm:block" style={{ color: '#1e293b' }} />
            </div>
            <div className="min-w-0">
              <h2 className="text-[14px] sm:text-base" style={{ color: '#1e293b', fontWeight: 700, margin: 0, lineHeight: 1.2 }}>
                Absensi Karyawan
              </h2>
              <p className="text-[10px] sm:text-xs" style={{ color: '#475569', margin: '2px 0 0' }}>
                Pantau kehadiran & setujui pengajuan izin
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <input
              type="month"
              value={bulan}
              onChange={(e) => setBulan(e.target.value)}
              className="!py-1 !px-2 sm:!py-[7px] sm:!px-2.5"
              style={{ ...controlBase, cursor: 'pointer', colorScheme: 'dark' }}
            />
            <select
              value={cabangId}
              onChange={(e) => setCabangId(e.target.value)}
              className="!py-1 !px-2 sm:!py-[7px] sm:!px-2.5 max-w-[140px] sm:max-w-none truncate"
              style={{ ...controlBase, cursor: 'pointer' }}
            >
              <option value="" style={{ color: '#1e293b' }}>Semua Cabang</option>
              {activeCabangs.map(sub => (
                <option key={sub.cabang?._id} value={sub.cabang?._id} style={{ color: '#1e293b' }}>
                  {sub.cabang?.nama}
                </option>
              ))}
            </select>
            <button
              type="button" onClick={handleRefresh} disabled={loading}
              title="Muat ulang"
              className="p-1.5 sm:p-2 shrink-0"
              style={{
                borderRadius: 10,
                background: '#fff',
                border: '1px solid #e2e8f0',
                color: '#1e293b', display: 'flex', alignItems: 'center',
                cursor: loading ? 'wait' : 'pointer',
                opacity: loading ? 0.6 : 1,
              }}
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Filter status + approval — mobile: masing2 baris sendiri & scroll-x
            supaya semua chip bisa dijangkau tanpa kepotong. */}
        <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3">
          <div
            className="filter-scroll flex items-center gap-1.5 pr-4"
            style={{
              overflowX: 'auto',
              WebkitOverflowScrolling: 'touch',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            <Filter size={13} className="shrink-0" style={{ color: '#475569' }} />
            <span className="text-xs shrink-0" style={{ color: '#475569' }}>Status:</span>
            <div className="flex gap-1 p-1 rounded-lg shrink-0"
              style={{ background: '#fff', border: '1px solid #e2e8f0' }}>
              {STATUS_FILTERS.map(([k, l]) => (
                <button key={k || 'all-s'} type="button" onClick={() => setStatusFilter(k)}
                  style={{
                    padding: '4px 10px', borderRadius: 6,
                    fontSize: 11, fontWeight: 600, border: 'none', cursor: 'pointer',
                    background: statusFilter === k ? '#2563eb' : 'transparent',
                    color: statusFilter === k ? '#fff' : '#475569',
                    transition: 'background 0.15s',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}>{l}</button>
              ))}
            </div>
          </div>

          <div
            className="filter-scroll flex items-center gap-1.5 pr-4"
            style={{
              overflowX: 'auto',
              WebkitOverflowScrolling: 'touch',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            <span className="text-xs shrink-0" style={{ color: '#475569' }}>Approval:</span>
            <div className="flex gap-1 p-1 rounded-lg shrink-0"
              style={{ background: '#fff', border: '1px solid #e2e8f0' }}>
              {APPROVAL_FILTERS.map(([k, l]) => (
                <button key={k || 'all-a'} type="button" onClick={() => setApprovalFilter(k)}
                  style={{
                    padding: '4px 10px', borderRadius: 6,
                    fontSize: 11, fontWeight: 600, border: 'none', cursor: 'pointer',
                    background: approvalFilter === k ? '#2563eb' : 'transparent',
                    color: approvalFilter === k ? '#fff' : '#475569',
                    transition: 'background 0.15s',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}>{l}</button>
              ))}
            </div>
          </div>
        </div>
      </GradientPanel>

      {/* Summary cards — aggregate lintas cabang untuk periode bulan terpilih.
          Mobile: 4-in-a-row biar tetap 1 baris & compact (icon kecil + angka besar). */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3 mb-4">
        <SummaryCard icon={CheckCircle2} label="Hadir"  value={summaryLoading ? '…' : totals.hadir}  color="#047857" />
        <SummaryCard icon={FileText}     label="Izin"   value={summaryLoading ? '…' : totals.izin}   color="#2563eb" />
        <SummaryCard icon={AlertCircle}  label="Sakit"  value={summaryLoading ? '…' : totals.sakit}  color="#7e22ce" />
        <SummaryCard icon={CalendarDays} label="Cuti"   value={summaryLoading ? '…' : totals.cuti}   color="#7c3aed" />
      </div>

      {/* Pending badge */}
      {pendingCount > 0 && (
        <div style={{
          background: 'linear-gradient(90deg, rgba(252,211,77,0.18) 0%, rgba(251,146,60,0.15) 100%)',
          border: '1px solid #fbbf24',
          borderRadius: 12, padding: '10px 14px',
          marginBottom: 12,
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: 10,
            background: 'rgba(252,211,77,0.25)',
            border: '1px solid rgba(252,211,77,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <AlertCircle size={16} style={{ color: '#b45309' }} />
          </div>
          <div className="flex-1 min-w-0">
            <p style={{ color: '#1e293b', fontSize: 13, fontWeight: 700, margin: 0 }}>
              {pendingCount} Pengajuan Pending
            </p>
            <p style={{ color: '#475569', fontSize: 11, margin: '2px 0 0' }}>
              Menunggu persetujuan Owner
            </p>
          </div>
          <span style={{
            background: '#fcd34d', color: '#78350F',
            padding: '4px 10px', borderRadius: 999,
            fontSize: 12, fontWeight: 800,
          }}>{pendingCount}</span>
        </div>
      )}

      {/* List */}
      <GradientPanel>
        {loading ? (
          <div style={{ padding: '40px 0', display: 'flex', justifyContent: 'center' }}>
            <div className="animate-spin" style={{
              width: 24, height: 24, borderRadius: '50%',
              border: '2px solid #e2e8f0',
              borderTopColor: '#2563eb',
            }} />
          </div>
        ) : items.length === 0 ? (
          <div style={{
            background: '#f8fafc',
            border: '1px dashed #cbd5e1',
            borderRadius: 12, padding: '40px 20px',
            textAlign: 'center',
          }}>
            <Users size={28} style={{ color: '#64748b', margin: '0 auto 10px' }} />
            <p style={{ color: '#1e293b', fontSize: 13, fontWeight: 700, margin: 0 }}>
              Tidak ada data absensi
            </p>
            <p style={{ color: '#64748b', fontSize: 12, margin: '4px 0 0' }}>
              Coba ubah filter atau pilih bulan lain.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((r) => {
              const key         = r._id || r.id;
              // Backend populate: user = { _id, name, username, role }, cabang = { _id, nama, kode }
              const userName    = r.user?.name;
              const userIdSeed  = r.user?._id || userName || '';
              const cabangName  = r.cabang?.nama;
              const approval    = r.approvalStatus;
              const jamIn       = r.checkIn?.waktu;
              const jamOut      = r.checkOut?.waktu;
              const av          = AVATAR_COLORS[hashIdx(String(userIdSeed), AVATAR_COLORS.length)];
              // Yang perlu approval owner: hanya status non-hadir & masih pending
              const isPending   = approval === 'pending' && r.status !== 'hadir';
              // Lembur embed — bisa ada di record apapun (termasuk 'hadir').
              const lemburArr        = Array.isArray(r.lembur) ? r.lembur : [];
              const lemburPending    = lemburArr.filter(l => (l.approvalStatus || 'pending') === 'pending');
              const hasLemburPending = lemburPending.length > 0;
              return (
                <div
                  key={key}
                  onClick={() => openDetail(r)}
                  style={{
                    background: CARD_BG,
                    border: (isPending || hasLemburPending)
                      ? '1px solid #fbbf24'
                      : '1px solid #e2e8f0',
                    borderRadius: 12, padding: 14,
                    cursor: 'pointer', transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                  onMouseLeave={(e) => e.currentTarget.style.background = CARD_BG}
                >
                  <div className="flex items-start justify-between gap-3">
                    {/* Kiri: avatar + info */}
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                        style={{ background: av.bg, color: av.color, fontWeight: 700, fontSize: 13 }}>
                        {initialsOf(userName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold truncate" style={{ color: '#1e293b' }}>
                            {userName || '—'}
                          </p>
                          <StatusBadge status={r.status} />
                          <ApprovalBadge approval={approval} />
                        </div>
                        <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>
                          {cabangName || '—'} · {formatDate(r.tanggal, { weekday: 'short' })}
                        </p>
                        {r.keterangan && (
                          <p className="text-xs mt-1" style={{ color: '#475569', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {r.keterangan}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Kanan: jam / aksi */}
                    <div className="text-right shrink-0" style={{ minWidth: 90 }}>
                      {(jamIn || jamOut) ? (
                        <>
                          <p style={{ fontSize: 11, color: '#475569', fontFamily: 'monospace', margin: 0 }}>
                            <LogIn size={10} style={{ display: 'inline', color: '#047857', verticalAlign: 'middle' }} /> {formatJam(jamIn)}
                          </p>
                          <p style={{ fontSize: 11, color: '#475569', fontFamily: 'monospace', margin: '2px 0 0' }}>
                            <LogOut size={10} style={{ display: 'inline', color: '#c2410c', verticalAlign: 'middle' }} /> {formatJam(jamOut)}
                          </p>
                        </>
                      ) : (
                        <p style={{ fontSize: 11, color: '#64748b', fontStyle: 'italic', margin: 0 }}>—</p>
                      )}
                    </div>
                  </div>

                  {/* Approve/reject buttons */}
                  {isPending && (
                    <div className="mt-3 pt-3 flex gap-2 justify-end" style={{ borderTop: '1px solid #e2e8f0' }}>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openTolak(r); }}
                        disabled={approvingId === key}
                        style={{
                          padding: '6px 14px', borderRadius: 8,
                          background: 'rgba(248,113,113,0.15)',
                          border: '0.5px solid rgba(248,113,113,0.35)',
                          color: '#dc2626', fontSize: 12, fontWeight: 600,
                          cursor: approvingId === key ? 'wait' : 'pointer',
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          opacity: approvingId === key ? 0.6 : 1,
                        }}
                      >
                        <XCircle size={13} /> Tolak
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); doApprove(r); }}
                        disabled={approvingId === key}
                        style={{
                          padding: '6px 14px', borderRadius: 8,
                          background: 'rgba(110,231,183,0.15)',
                          border: '0.5px solid rgba(110,231,183,0.4)',
                          color: '#047857', fontSize: 12, fontWeight: 600,
                          cursor: approvingId === key ? 'wait' : 'pointer',
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          opacity: approvingId === key ? 0.6 : 1,
                        }}
                      >
                        {approvingId === key
                          ? <Loader2 size={13} className="animate-spin" />
                          : <CheckCircle2 size={13} />}
                        Setuju
                      </button>
                    </div>
                  )}

                  {/* Lembur section — tampil kalau record punya embed lembur.
                      Tombol aksi hanya untuk item pending. */}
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
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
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
                                    <p style={{ fontSize: 11, color: '#475569', margin: '4px 0 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                      {l.alasan}
                                    </p>
                                  )}
                                  {l.alasanTolak && (
                                    <p style={{ fontSize: 11, color: '#dc2626', margin: '4px 0 0' }}>
                                      Ditolak: {l.alasanTolak}
                                    </p>
                                  )}
                                </div>
                              </div>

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

            {hasMore && (
              <div className="pt-3 flex justify-center">
                <button
                  type="button" onClick={handleMuatLebih} disabled={loadingMore}
                  style={{
                    padding: '8px 20px', borderRadius: 10,
                    background: '#fff',
                    border: '1px solid #e2e8f0',
                    color: '#1e293b', fontSize: 12, fontWeight: 600,
                    cursor: loadingMore ? 'wait' : 'pointer',
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    opacity: loadingMore ? 0.6 : 1,
                  }}
                >
                  {loadingMore ? <Loader2 size={13} className="animate-spin" /> : null}
                  {loadingMore ? 'Memuat...' : 'Muat lebih banyak'}
                </button>
              </div>
            )}
          </div>
        )}
      </GradientPanel>
      </>}

      <DetailModal open={detailOpen} onClose={() => setDetailOpen(false)} data={detailData} />
      <TolakModal
        open={tolakOpen}
        onClose={() => { setTolakOpen(false); setTolakTarget(null); }}
        onConfirm={doReject}
        loading={approvingId != null}
      />
    </div>
  );
}

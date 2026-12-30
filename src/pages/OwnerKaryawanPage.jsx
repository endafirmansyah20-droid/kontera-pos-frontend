import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Users, Search, Shield, UserCheck, UserX, UserPlus, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import useCabangTerpilih from '../hooks/useCabangTerpilih';
import { PANEL_STYLE, CARD_BG } from '../utils/ownerTheme';
import TambahKaryawan from '../components/TambahKaryawan';
import VersiKaryawan, { perluPerbarui } from '../components/VersiKaryawan';


const AVATAR_COLORS = [
  { bg: 'rgba(127,119,221,0.25)', color: '#7c3aed' },
  { bg: 'rgba(251,146,60,0.22)',  color: '#c2410c' },
  { bg: 'rgba(59,130,246,0.22)',  color: '#2563eb' },
  { bg: 'rgba(16,185,129,0.22)',  color: '#047857' },
];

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

const roleLabel = (r) => (r === 'admin' ? 'Admin' : 'Karyawan');
const roleStyleOf = (r) => r === 'admin'
  ? { bg: 'rgba(127,119,221,0.25)', color: '#7c3aed', ring: 'rgba(127,119,221,0.45)' }
  : { bg: 'rgba(59,130,246,0.22)',  color: '#2563eb', ring: 'rgba(59,130,246,0.45)' };

function RoleBadge({ role }) {
  const s = roleStyleOf(role);
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 3,
      padding: '2px 8px', borderRadius: 999,
      background: s.bg, color: s.color, border: `0.5px solid ${s.ring}`,
      fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap',
    }}>
      <Shield size={9} /> {roleLabel(role)}
    </span>
  );
}

function ActiveBadge({ active }) {
  return active ? (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 3,
      padding: '2px 8px', borderRadius: 999,
      background: 'rgba(110,231,183,0.15)', color: '#047857',
      border: '0.5px solid rgba(110,231,183,0.35)',
      fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap',
    }}><UserCheck size={9} /> Aktif</span>
  ) : (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 3,
      padding: '2px 8px', borderRadius: 999,
      background: 'rgba(248,113,113,0.15)', color: '#dc2626',
      border: '0.5px solid rgba(248,113,113,0.35)',
      fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap',
    }}><UserX size={9} /> Nonaktif</span>
  );
}

export default function OwnerKaryawanPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [cabangList, setCabangList] = useState([]);
  const [users, setUsers]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [cabangId, setCabangId] = useCabangTerpilih();
  const [search, setSearch]         = useState('');
  const [hanyaLama, setHanyaLama]   = useState(false);
  const [tambah, setTambah]         = useState(false);

  const loadCabangs = useCallback(async () => {
    try {
      const { data: res } = await api.get('/owner/cabang-summary');
      const list = res.data ?? res ?? [];
      setCabangList(Array.isArray(list) ? list : []);
    } catch { /* dropdown silently kosong */ }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = cabangId ? { cabang: cabangId } : {};
      const { data: res } = await api.get('/owner/users', { params });
      const list = res.data ?? [];
      // Client-side filter juga — backup kalau endpoint tidak filter server-side
      const arr = cabangId
        ? list.filter(u => String(u.cabang?._id || u.cabang || '') === String(cabangId))
        : list;
      setUsers(Array.isArray(arr) ? arr : []);
    } catch {
      toast.error('Gagal memuat daftar karyawan');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [cabangId]);

  useEffect(() => { if (user) loadCabangs(); }, [user, loadCabangs]);
  useEffect(() => { if (user) loadUsers(); }, [user, loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const dasar = hanyaLama ? users.filter(perluPerbarui) : users;
    if (!q) return dasar;
    return dasar.filter(u =>
      (u.name || '').toLowerCase().includes(q) ||
      (u.username || '').toLowerCase().includes(q)
    );
  }, [users, search, hanyaLama]);
  const jumlahLama = users.filter(perluPerbarui).length;

  return (
    <div className="p-4 lg:p-6 max-w-6xl mx-auto pb-24 lg:pb-6">
      {/* Header controls */}
      <div className="flex items-center gap-2 flex-wrap mb-4">
        <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 180 }}>
          <Search size={14} style={{
            position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
            color: '#64748b', pointerEvents: 'none',
          }} />
          <input
            type="text"
            placeholder="Cari nama / username..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%',
              background: '#fff',
              border: '1px solid #e2e8f0',
              color: '#1e293b', borderRadius: 10,
              padding: '9px 12px 9px 34px', fontSize: 13, outline: 'none',
            }}
          />
        </div>
        <select
          value={cabangId}
          onChange={e => setCabangId(e.target.value)}
          style={{
            background: '#fff',
            border: '1px solid #e2e8f0',
            color: '#1e293b', borderRadius: 10,
            padding: '9px 10px', fontSize: 12, cursor: 'pointer', outline: 'none',
          }}
        >
          <option value="" style={{ color: '#1e293b' }}>Semua Cabang</option>
          {cabangList.map(c => (
            <option key={c._id} value={c._id} style={{ color: '#1e293b' }}>
              {c.nama}
            </option>
          ))}
        </select>
        <button
          type="button" onClick={loadUsers} disabled={loading} title="Muat ulang"
          style={{
            padding: 9, borderRadius: 10,
            background: '#fff',
            border: '1px solid #e2e8f0',
            color: '#1e293b', display: 'flex', alignItems: 'center',
            cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.6 : 1,
          }}
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
        <button type="button" className="btn btn-primary w-full sm:w-auto justify-center" onClick={() => setTambah(true)}>
          <UserPlus size={15} /> Tambah Karyawan
        </button>
      </div>

      {!loading && (jumlahLama > 0 || hanyaLama) && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 mb-4">
          <AlertTriangle size={20} className="text-amber-700 flex-shrink-0" aria-hidden="true" />
          <p className="flex-1 min-w-[180px] text-sm font-semibold text-amber-900">
            {jumlahLama} karyawan belum memperbarui aplikasi
          </p>
          <button type="button" aria-pressed={hanyaLama} onClick={() => setHanyaLama(v => !v)}
            className="rounded-lg bg-white border border-amber-300 px-3 py-2.5 text-sm font-bold text-amber-900">
            {hanyaLama ? 'Tampilkan semua' : 'Lihat siapa saja'}
          </button>
        </div>
      )}

      {/* List */}
      <div style={{
        ...PANEL_STYLE, padding: 16,
      }}>
        {loading ? (
          <div className="p-10 flex justify-center">
            <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Users size={32} className="mx-auto mb-3" style={{ color: '#94a3b8' }} />
            <p className="text-sm" style={{ color: '#64748b' }}>
              {search ? 'Tidak ada karyawan cocok' : 'Belum ada karyawan'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((u) => {
              const av = AVATAR_COLORS[hashIdx(u._id || u.username || u.name || '', AVATAR_COLORS.length)];
              const isActive = u.isActive !== false;
              return (
                <div
                  key={u._id}
                  onClick={() => navigate(`/owner/karyawan/${u._id}`, {
                    state: { nama: u.name, role: u.role, cabang: u.cabang?.nama },
                  })}
                  style={{
                    background: CARD_BG,
                    border: '1px solid #e2e8f0',
                    borderRadius: 12, padding: 14,
                    cursor: 'pointer', transition: 'background 0.15s',
                    opacity: isActive ? 1 : 0.65,
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f1f5f9'}
                  onMouseLeave={e => e.currentTarget.style.background = CARD_BG}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: av.bg, color: av.color, fontWeight: 700, fontSize: 13 }}>
                      {initialsOf(u.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate" style={{ color: '#1e293b' }} title={u.name}>
                        {u.name || 'Tanpa nama'}
                      </p>
                      <p className="text-xs mt-0.5 truncate" style={{ color: '#64748b' }}>
                        @{u.username || '—'} · {u.cabang?.nama || '—'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 items-end shrink-0">
                      <RoleBadge role={u.role} />
                      <ActiveBadge active={isActive} />
                    </div>
                  </div>
                  <VersiKaryawan daftar={u.versiAplikasi} />
                </div>
              );
            })}
          </div>
        )}
      </div>
      {tambah && <TambahKaryawan cabangAwal={cabangId} onTutup={() => setTambah(false)} onSelesai={() => { setTambah(false); loadUsers(); }} />}
    </div>
  );
}

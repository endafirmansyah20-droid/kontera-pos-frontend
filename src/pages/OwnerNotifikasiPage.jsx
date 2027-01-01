import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Bell, RefreshCw, Filter, CreditCard, Package, Ban, Wrench,
  Coins, Calculator, Inbox, TrendingDown, Megaphone, Cpu, ArrowLeftRight, Receipt,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { notificationAPI, pengumumanAPI } from '../services/api';
import {
  SEVERITY_COLORS, severityIcon, formatRelativeID,
} from '../components/Layout';
import { formatDateTime, bukaTransaksiMinus } from '../utils/helpers';
import { PANEL_STYLE } from '../utils/ownerTheme';


// PENTING: value harus PERSIS sama dengan field `type` dari backend
// (owner/notifications). Cek ownerController.getOwnerNotifications.
const CATEGORIES = [
  ['',                    'Semua',        Bell],
  ['pengumuman',          'Pengumuman',   Megaphone],
  ['subscription',        'Tagihan', CreditCard],
  ['profit_minus',        'Transaksi Minus', Receipt],
  ['harga_rugi',          'Harga Rugi',   TrendingDown],
  ['low_stock',           'Stok',         Package],
  ['transfer_cabang',     'Transfer',     ArrowLeftRight],
  ['kartu_sim',           'Kartu SIM/chip', Cpu],
  ['void_besar',          'Void',         Ban],
  ['service_pending',     'Service',      Wrench],
  ['piutang_jatuh_tempo', 'Piutang',      Coins],
  ['closing_selisih',     'Closing',      Calculator],
];

function GradientPanel({ children, style = {}, className = '' }) {
  return (
    <div className={className} style={{
      ...PANEL_STYLE, padding: 16,
      ...style,
    }}>{children}</div>
  );
}

function CategoryTabs({ value, onChange, counts }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap min-w-0 max-w-full">
      {CATEGORIES.map(([key, label, Icon]) => {
        const active = value === key;
        const n = counts[key] || 0;
        return (
          <button key={key || 'all'} type="button" onClick={() => onChange(key)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 14px', borderRadius: 999,
              fontSize: 12, fontWeight: 600, cursor: 'pointer',
              background: active ? '#2563eb' : '#fff',
              border: active ? '0.5px solid #2563eb' : '1px solid #e2e8f0',
              color: active ? '#fff' : '#475569',
              whiteSpace: 'nowrap', flexShrink: 0,
              transition: 'background 0.15s',
            }}>
            <Icon size={13} /> {label}
            {n > 0 && (
              <span style={{
                background: active ? '#94a3b8' : '#f1f5f9',
                color: '#1e293b',
                borderRadius: 999,
                padding: '1px 7px',
                fontSize: 10, fontWeight: 700,
                lineHeight: 1.4,
              }}>{n}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function NotifCard({ item }) {
  const navigate = useNavigate();
  const sev  = SEVERITY_COLORS[item.severity] || SEVERITY_COLORS.info;
  const Icon = severityIcon(item.severity);
  const cabangNama = item.meta?.cabangNama;
  return (
    <div style={{
      background: '#f8fafc',
      border: '1px solid #e2e8f0',
      borderLeft: `3px solid ${sev.fg}`,
      borderRadius: 10, padding: 14,
      display: 'flex', gap: 12, alignItems: 'flex-start',
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: 10,
        background: sev.bg, color: sev.fg,
        border: `1px solid ${sev.ring}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={16} />
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <p style={{
            color: '#1e293b', fontSize: 13, fontWeight: 700,
            margin: 0, lineHeight: 1.35,
          }}>{item.title || '—'}</p>
          <span style={{
            color: '#64748b', fontSize: 11,
            whiteSpace: 'nowrap',
          }}>{formatRelativeID(item.createdAt)}</span>
        </div>
        {item.message && (
          <p style={{
            color: '#475569', fontSize: 12,
            margin: '4px 0 0', lineHeight: 1.5, whiteSpace: 'pre-line', overflowWrap: 'anywhere',
          }}>{item.message}</p>
        )}
        <div className="mt-2 flex items-center gap-2 flex-wrap" style={{
          fontSize: 10, color: '#64748b',
        }}>
          {item.type && (
            <span style={{
              padding: '1px 7px', borderRadius: 999,
              background: '#fff',
              border: '1px solid #e2e8f0',
              textTransform: 'capitalize',
            }}>{item.type}</span>
          )}
          {cabangNama && (
            <span style={{
              padding: '1px 7px', borderRadius: 999,
              background: 'rgba(96,165,250,0.12)',
              border: '0.5px solid rgba(96,165,250,0.28)',
              color: '#2563eb',
            }}>{cabangNama}</span>
          )}
          <span style={{ color: '#64748b' }}>
            {formatDateTime(item.createdAt)}
          </span>
        </div>
        {item.meta?.transaksiId && (
          <button type="button" className="btn btn-outline mt-2 py-1.5 px-3 text-xs"
            onClick={() => bukaTransaksiMinus(navigate, item.meta.cabangId, item.meta.transaksiId)}>
            Lihat transaksi
          </button>
        )}
      </div>
    </div>
  );
}

function EmptyState({ filter }) {
  const label = CATEGORIES.find(c => c[0] === filter)?.[1] || 'Semua';
  return (
    <div style={{
      background: '#f8fafc',
      border: '1px dashed #cbd5e1',
      borderRadius: 12, padding: '40px 20px',
      textAlign: 'center',
    }}>
      <Inbox size={28} style={{ color: '#64748b', margin: '0 auto 10px' }} />
      <p style={{ color: '#1e293b', fontSize: 13, fontWeight: 700, margin: 0 }}>
        Belum ada notifikasi
      </p>
      <p style={{ color: '#64748b', fontSize: 12, margin: '4px 0 0' }}>
        {filter
          ? <>Tidak ada notifikasi kategori <b style={{ color: '#1e293b' }}>{label}</b>.</>
          : 'Semua tenang di sini. Notifikasi baru akan muncul di sini.'}
      </p>
    </div>
  );
}

export default function OwnerNotifikasiPage() {
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState('');

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const r = await notificationAPI.getAll();
      const data = Array.isArray(r.data?.data) ? r.data.data
                 : Array.isArray(r.data)       ? r.data
                 : [];
      setItems(data);
      if (data.some(n => n.type === 'pengumuman' && !n.meta?.dibaca)) pengumumanAPI.bacaSemua().catch(() => {});
    } catch {
      if (!silent) toast.error('Gagal memuat notifikasi');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Tandai semua dibaca saat halaman dibuka
  useEffect(() => {
    localStorage.setItem('ownerNotifLastSeenAt', new Date().toISOString());
  }, []);

  const counts = useMemo(() => {
    const c = { '': items.length };
    items.forEach(n => {
      const t = n.type || 'lainnya';
      c[t] = (c[t] || 0) + 1;
    });
    return c;
  }, [items]);

  const visible = useMemo(() => {
    const filtered = filter ? items.filter(n => n.type === filter) : items;
    // Terbaru di atas, supaya yang baru muncul di jendela HP langsung terlihat.
    return [...filtered].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }, [items, filter]);

  return (
    <div className="space-y-4">
      <GradientPanel>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div style={{
                width: 34, height: 34, borderRadius: 10,
                background: '#f1f5f9',
                border: '1px solid #e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Bell size={16} style={{ color: '#1e293b' }} />
              </div>
              <div className="min-w-0">
                <h2 style={{
                  color: '#1e293b', fontSize: 16, fontWeight: 700,
                  margin: 0, lineHeight: 1.2,
                }}>Notifikasi</h2>
                <p style={{
                  color: '#475569', fontSize: 12,
                  margin: '2px 0 0',
                }}>
                  {items.length} notifikasi · terbaru di atas
                </p>
              </div>
            </div>
          </div>
          <button type="button" onClick={() => load()} disabled={loading}
            style={{
              padding: '8px 12px', borderRadius: 10,
              background: '#fff',
              border: '1px solid #e2e8f0',
              color: '#1e293b', fontSize: 12, fontWeight: 600,
              display: 'inline-flex', alignItems: 'center', gap: 6,
              cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.6 : 1,
            }}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Muat ulang</span>
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 flex-wrap">
          <Filter size={13} style={{ color: '#64748b' }} />
          <span style={{ color: '#475569', fontSize: 12, marginRight: 4 }}>
            Kategori:
          </span>
          <div className="min-w-0" style={{ flex: 1 }}>
            <CategoryTabs value={filter} onChange={setFilter} counts={counts} />
          </div>
        </div>
      </GradientPanel>

      <GradientPanel>
        {loading ? (
          <div style={{ padding: '40px 0', display: 'flex', justifyContent: 'center' }}>
            <div className="animate-spin" style={{
              width: 24, height: 24, borderRadius: '50%',
              border: '2px solid #e2e8f0',
              borderTopColor: '#2563eb',
            }} />
          </div>
        ) : visible.length === 0 ? (
          <EmptyState filter={filter} />
        ) : (
          <div className="space-y-2">
            {visible.map((n, i) => (
              <NotifCard key={n.id || n._id || i} item={n} />
            ))}
          </div>
        )}
      </GradientPanel>
    </div>
  );
}

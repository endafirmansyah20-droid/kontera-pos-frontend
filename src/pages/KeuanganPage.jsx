import React, { useEffect, useState, useCallback, useMemo } from 'react';
import ReactDOM from 'react-dom';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { financeAPI, brankasAPI, transactionAPI, saldoAPI } from '../services/api';
import api from '../services/api';
import { formatRupiah, formatDate, FINANCE_TYPE_LABELS, tanggalLokal } from '../utils/helpers';
import { Modal, PageHeader, EmptyState, Loader, StatCard, ConfirmDialog } from '../components/UI';
import InputTanggal from '../components/InputTanggal';
import { Plus, Trash2, Edit2, TrendingUp, TrendingDown, AlertCircle, DollarSign, Vault, RefreshCw, Building2, Wallet, Banknote, ArrowRightLeft, Lock, CreditCard, CheckCircle, Archive, FileSpreadsheet, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth, useFitur } from '../context/AuthContext';
import { CARD_BG } from '../utils/ownerTheme';
import useKembali from '../hooks/useKembali';


// ── SuperAdmin: Peninjauan Keuangan Semua Cabang ───────────────────────────
const R = v => formatRupiah(v || 0);

function KeuanganSuperAdmin() {
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await financeAPI.getAllCabang();
      setData(r.data.data || []);
    } catch { toast.error('Gagal memuat data keuangan'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Loader />;

  const totalOmset     = data.reduce((t,c) => t + c.bulanIni.omset,       0);
  const totalLaba      = data.reduce((t,c) => t + c.bulanIni.laba,        0);
  const totalPemasukan = data.reduce((t,c) => t + c.bulanIni.pemasukan,   0);
  const totalPengeluaran=data.reduce((t,c) => t + c.bulanIni.pengeluaran, 0);
  const totalAset      = data.reduce((t,c) => t + c.totalAset,            0);
  const totalHutang    = data.reduce((t,c) => t + c.hutangAktif,          0);
  const totalPiutang   = data.reduce((t,c) => t + c.piutangAktif,         0);

  return (
    <div className="animate-fade-in-up pb-24 lg:pb-0 min-w-0">
      <PageHeader
        title="Peninjauan Keuangan"
        subtitle="Ringkasan keuangan seluruh cabang bulan ini"
        actions={
          <button className="btn btn-outline py-2 px-3" onClick={load}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-4 sm:mb-6">
        <StatCard title="Total Omset Bulan Ini"    value={R(totalOmset)}      subtitle="Semua cabang" icon={DollarSign}   color="blue"   />
        <StatCard title="Total Laba Bulan Ini"     value={R(totalLaba)}       subtitle="Semua cabang" icon={TrendingUp}   color="green"  />
        <StatCard title="Total Pengeluaran"        value={R(totalPengeluaran)} subtitle="Bulan ini"   icon={TrendingDown} color="red"    />
        <StatCard title="Total Aset"               value={R(totalAset)}       subtitle="Kas+Brankas+Digital" icon={Wallet} color="purple" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 mb-4 sm:mb-6">
        <div className="bg-green-50 rounded-2xl p-3 sm:p-4 min-w-0">
          <p className="text-xs text-green-500 mb-1">Total Pemasukan Non-Penjualan</p>
          <p className="font-black text-lg sm:text-xl text-green-700 truncate">{R(totalPemasukan)}</p>
        </div>
        <div className="bg-red-50 rounded-2xl p-3 sm:p-4 min-w-0">
          <p className="text-xs text-red-400 mb-1">Total Hutang Aktif</p>
          <p className="font-black text-lg sm:text-xl text-red-700 truncate">{R(totalHutang)}</p>
        </div>
        <div className="bg-blue-50 rounded-2xl p-3 sm:p-4 min-w-0">
          <p className="text-xs text-blue-400 mb-1">Total Piutang Aktif</p>
          <p className="font-black text-lg sm:text-xl text-blue-700 truncate">{R(totalPiutang)}</p>
        </div>
      </div>

      <div className="space-y-3">
        {data.map((c, i) => (
          <div key={c._id} className="card min-w-0">
            <button
              onClick={() => setSelected(selected === c._id ? null : c._id)}
              className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-3 w-full sm:w-auto">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                    style={{ background: ['#6366f1','#22c55e','#f59e0b','#ec4899','#14b8a6'][i % 5] }}>
                    {c.kode}
                  </div>
                  <div className="text-left min-w-0">
                    <p className="font-bold text-slate-800 truncate">{c.nama}</p>
                    <p className="text-xs text-slate-400">Klik untuk detail</p>
                  </div>
                </div>
                <span className={`text-slate-400 transition-transform flex-shrink-0 sm:hidden ${selected===c._id?'rotate-180':''}`}>▼</span>
              </div>
              <div className="grid grid-cols-3 sm:flex sm:items-center sm:gap-6 gap-2 text-left sm:text-right w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-0 border-slate-100">
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs text-slate-400">Omset</p>
                  <p className="font-bold text-green-600 text-xs sm:text-base truncate">{R(c.bulanIni.omset)}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs text-slate-400">Pengeluaran</p>
                  <p className="font-bold text-red-500 text-xs sm:text-base truncate">{R(c.bulanIni.pengeluaran)}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs text-slate-400">Total Aset</p>
                  <p className="font-bold text-blue-600 text-xs sm:text-base truncate">{R(c.totalAset)}</p>
                </div>
                <span className={`text-slate-400 transition-transform flex-shrink-0 hidden sm:inline ${selected===c._id?'rotate-180':''}`}>▼</span>
              </div>
            </button>

            {selected === c._id && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                  {[
                    { label: 'Omset', value: R(c.bulanIni.omset),       color: 'text-blue-600',   bg: 'bg-blue-50'   },
                    { label: 'Laba',  value: R(c.bulanIni.laba),        color: 'text-green-600',  bg: 'bg-green-50'  },
                    { label: 'Pemasukan Lain', value: R(c.bulanIni.pemasukan), color:'text-teal-600', bg:'bg-teal-50' },
                    { label: 'Pengeluaran', value: R(c.bulanIni.pengeluaran), color:'text-red-600', bg:'bg-red-50'   },
                  ].map(s => (
                    <div key={s.label} className={`${s.bg} rounded-xl p-3`}>
                      <p className="text-xs text-slate-400">{s.label} Bulan Ini</p>
                      <p className={`font-bold text-sm ${s.color}`}>{s.value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                  {[
                    { label: '💵 Kas Tunai',    value: R(c.kasTunai),     color: 'text-green-700'  },
                    { label: '🏦 Brankas',       value: R(c.brankas),      color: 'text-amber-700'  },
                    { label: '💳 Saldo Digital', value: R(c.saldoDigital), color: 'text-blue-700'   },
                  ].map(s => (
                    <div key={s.label} className="border border-slate-100 rounded-xl p-3">
                      <p className="text-xs text-slate-400">{s.label}</p>
                      <p className={`font-bold ${s.color}`}>{s.value}</p>
                    </div>
                  ))}
                </div>

                {(c.hutangAktif > 0 || c.piutangAktif > 0) && (
                  <div className="grid grid-cols-2 gap-3">
                    {c.hutangAktif > 0 && (
                      <div className="bg-red-50 border border-red-100 rounded-xl p-3">
                        <p className="text-xs text-red-400">⚠️ Hutang Belum Lunas</p>
                        <p className="font-bold text-red-700">{R(c.hutangAktif)}</p>
                      </div>
                    )}
                    {c.piutangAktif > 0 && (
                      <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                        <p className="text-xs text-blue-400">📋 Piutang Belum Lunas</p>
                        <p className="font-bold text-blue-700">{R(c.piutangAktif)}</p>
                      </div>
                    )}
                  </div>
                )}

                {c.saldos?.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-slate-400 mb-2">Detail Saldo Digital</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
                      {c.saldos.filter(s => s.saldo > 0).map(s => (
                        <div key={s.akunId} className="bg-slate-50 rounded-lg p-2.5">
                          <p className="text-xs text-slate-400">{s.namaAkun}</p>
                          <p className="font-bold text-slate-700 text-xs">{R(s.saldo)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Brankas Section (untuk admin/owner cabang) ─────────────────────────────
// `variant` = 'light' (default, admin) atau 'dark' (glassmorphism, dipakai
// KeuanganOwner supaya konsisten dengan halaman Owner lain).
function BrankasSection({ isAdmin, cabangId, variant = 'light' }) {
  const [brankas, setBrankas]           = useState(0);
  const [loading, setLoading]           = useState(true);
  const [showEdit, setShowEdit]         = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [editVal, setEditVal]           = useState('');
  const [transferVal, setTransferVal]   = useState('');
  const [keterangan, setKeterangan]     = useState('');
  const [saving, setSaving]             = useState(false);

  const loadBrankas = useCallback(async () => {
    setLoading(true);
    try {
      const params = cabangId ? { params: { cabang: cabangId } } : {};
      const r = await brankasAPI.get(params);
      setBrankas(r.data.data?.brankasAmount || 0);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [cabangId]);

  useEffect(() => { loadBrankas(); }, [loadBrankas]);

  const handleUpdate = async () => {
    const nominal = parseInt(editVal.replace(/\D/g, '')) || 0;
    if (nominal < 0) return toast.error('Nominal tidak valid');
    setSaving(true);
    try {
      await brankasAPI.update({ brankasAmount: nominal }, cabangId ? { params: { cabang: cabangId } } : {});
      toast.success('Saldo brankas diperbarui');
      setBrankas(nominal);
      setShowEdit(false);
      setEditVal('');
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal update brankas'); }
    finally { setSaving(false); }
  };

  const handleTransfer = async () => {
    const nominal = parseInt(transferVal.replace(/\D/g, '')) || 0;
    if (!nominal || nominal <= 0) return toast.error('Nominal tidak valid');
    if (nominal > brankas) return toast.error(`Saldo brankas tidak cukup (Rp ${formatRupiah(brankas)})`);
    setSaving(true);
    try {
      const r = await brankasAPI.transfer({ amount: nominal, keterangan: keterangan || 'Transfer ke Kas Tunai' }, cabangId ? { params: { cabang: cabangId } } : {});
      toast.success(r.data.message || 'Transfer berhasil');
      setBrankas(r.data.data?.brankasAmount || 0);
      setShowTransfer(false);
      setTransferVal('');
      setKeterangan('');
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal transfer'); }
    finally { setSaving(false); }
  };

  if (loading) return null;

  const isDark = variant === 'dark';

  return (
    <>
      {/* Brankas Card */}
      {isDark ? (
        <div className="mb-6 min-w-0" style={{
          background: CARD_BG,
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          padding: 16,
        }}>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(239,159,39,0.25)', color: '#b45309' }}>
                <Lock size={22} />
              </div>
              <div className="min-w-0">
                <p style={{
                  fontSize: 11, fontWeight: 600, letterSpacing: '0.05em',
                  color: '#b45309', margin: 0, textTransform: 'uppercase',
                }}>Uang Brankas</p>
                <p className="text-2xl sm:text-3xl font-black whitespace-nowrap" style={{ color: '#1e293b', margin: '2px 0 0' }}>
                  {formatRupiah(brankas)}
                </p>
                <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>
                  Disimpan terpisah dari kas harian
                </p>
              </div>
            </div>
            {isAdmin && (
              <div className="flex flex-col gap-2 w-full sm:w-auto">
                <button
                  onClick={() => { setEditVal(brankas.toString()); setShowEdit(true); }}
                  style={{
                    padding: '8px 12px', borderRadius: 10,
                    background: '#fff',
                    border: '1px solid #e2e8f0',
                    color: '#b45309', fontSize: 12, fontWeight: 600,
                    cursor: 'pointer', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', gap: 6, width: '100%',
                  }}>
                  <Edit2 size={13} /> Edit Saldo
                </button>
                <button
                  onClick={() => setShowTransfer(true)}
                  disabled={brankas <= 0}
                  style={{
                    padding: '8px 12px', borderRadius: 10,
                    background: '#b45309', border: 'none',
                    color: '#fff', fontSize: 12, fontWeight: 700,
                    cursor: brankas <= 0 ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'center', gap: 6, width: '100%',
                    opacity: brankas <= 0 ? 0.5 : 1,
                  }}>
                  <ArrowRightLeft size={13} /> Ke Kas Tunai
                </button>
              </div>
            )}
          </div>

          {brankas > 0 && (
            <div className="mt-3 pt-3" style={{ borderTop: '1px solid #e2e8f0' }}>
              <p className="text-xs" style={{ color: '#64748b' }}>
                💡 Gunakan tombol "Ke Kas Tunai" untuk memindahkan uang brankas ke kas operasional
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="card mb-6 bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center flex-shrink-0">
                <Lock size={22} className="text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-amber-600 font-semibold uppercase tracking-wide">Uang Brankas</p>
                <p className="text-2xl sm:text-3xl font-black text-amber-800 whitespace-nowrap">{formatRupiah(brankas)}</p>
                <p className="text-xs text-amber-500 mt-0.5">Disimpan terpisah dari kas harian</p>
              </div>
            </div>
            {isAdmin && (
              <div className="flex flex-col gap-2 w-full sm:w-auto">
                <button
                  onClick={() => { setEditVal(brankas.toString()); setShowEdit(true); }}
                  className="btn btn-outline py-2 px-3 text-xs border-amber-300 text-amber-700 hover:bg-amber-100 w-full justify-center"
                >
                  <Edit2 size={13} /> Edit Saldo
                </button>
                <button
                  onClick={() => { setShowTransfer(true); }}
                  className="btn py-2 px-3 text-xs bg-amber-500 text-white hover:bg-amber-600 w-full justify-center"
                  disabled={brankas <= 0}
                >
                  <ArrowRightLeft size={13} /> Ke Kas Tunai
                </button>
              </div>
            )}
          </div>

          {brankas > 0 && (
            <div className="mt-3 pt-3 border-t border-amber-200">
              <p className="text-xs text-amber-600">
                💡 Gunakan tombol "Ke Kas Tunai" untuk memindahkan uang brankas ke kas operasional
              </p>
            </div>
          )}
        </div>
      )}

      {/* Modal Edit Brankas */}
      <Modal open={showEdit} onClose={() => setShowEdit(false)} title="Edit Saldo Brankas" size="sm">
        <div className="space-y-4">
          <div className="bg-amber-50 rounded-xl p-3 text-sm text-amber-700">
            ⚠️ Input saldo brankas aktual yang tersimpan. Ini akan menimpa saldo sebelumnya.
          </div>
          <div>
            <label className="label">Saldo Brankas (Rp)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold">Rp</span>
              <input
                className="input pl-10"
                inputMode="numeric"
                placeholder="0"
                value={editVal ? new Intl.NumberFormat('id-ID').format(parseInt(editVal.replace(/\D/g,'')||'0')) : ''}
                onChange={e => setEditVal(e.target.value.replace(/\D/g,''))}
              />
            </div>
          </div>
        </div>
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-5">
          <button className="btn btn-outline flex-1" onClick={() => setShowEdit(false)}>Batal</button>
          <button className="btn btn-primary flex-1 bg-amber-500 hover:bg-amber-600" onClick={handleUpdate} disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </Modal>

      {/* Modal Transfer Brankas → Kas */}
      <Modal open={showTransfer} onClose={() => setShowTransfer(false)} title="Transfer Brankas → Kas Tunai" size="sm">
        <div className="space-y-4">
          <div className="bg-blue-50 rounded-xl p-3">
            <p className="text-xs text-blue-600">Saldo Brankas Saat Ini</p>
            <p className="font-bold text-blue-800 text-lg">{formatRupiah(brankas)}</p>
          </div>
          <div>
            <label className="label">Nominal Transfer (Rp)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold">Rp</span>
              <input
                className="input pl-10"
                inputMode="numeric"
                placeholder="0"
                value={transferVal ? new Intl.NumberFormat('id-ID').format(parseInt(transferVal.replace(/\D/g,'')||'0')) : ''}
                onChange={e => setTransferVal(e.target.value.replace(/\D/g,''))}
              />
            </div>
          </div>
          <div>
            <label className="label">Keterangan (opsional)</label>
            <input
              className="input"
              value={keterangan}
              onChange={e => setKeterangan(e.target.value)}
              placeholder="Transfer ke kas operasional..."
            />
          </div>
        </div>
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-5">
          <button className="btn btn-outline flex-1" onClick={() => setShowTransfer(false)}>Batal</button>
          <button className="btn btn-primary flex-1" onClick={handleTransfer} disabled={saving}>
            {saving ? 'Memproses...' : 'Transfer'}
          </button>
        </div>
      </Modal>
    </>
  );
}

const FINANCE_TYPES = ['pemasukan', 'pengeluaran', 'hutang', 'piutang'];
const CATEGORIES = {
  pemasukan: ['Penjualan Tambahan', 'Modal', 'Investasi', 'Cashback / Fee', 'Lainnya'],
  pengeluaran: ['Sewa Tempat', 'Gaji', 'Listrik & Air', 'Internet', 'Pembelian Stok', 'Transportasi', 'Operasional', 'Lainnya'],
  hutang: ['Hutang Supplier', 'Hutang Bank', 'Hutang Pribadi', 'Lainnya'],
  piutang: ['Hutang Pelanggan', 'Piutang Lainnya']
};
// Utang baru pelanggan tidak bisa dicatat kalau Hutang piutang dimatikan Owner.
const kategoriBoleh = (type, hutang, sedangEdit) =>
  (CATEGORIES[type] || []).filter(c => hutang || sedangEdit || type !== 'piutang' || c !== 'Hutang Pelanggan');

const TYPE_COLORS = {
  pemasukan: 'badge-green', pengeluaran: 'badge-red', hutang: 'badge-yellow', piutang: 'badge-blue'
};

// Sel tabel dark reusable — dipakai untuk KeuanganOwner supaya row/td
// konsisten (padding + baseline color) tanpa harus menyalin object literal.
const cellStyleDark = {
  padding: '12px 16px',
  verticalAlign: 'middle',
  color: '#1e293b',
  whiteSpace: 'nowrap',
};

const defaultForm = { type: 'pengeluaran', category: '', description: '', amount: '', date: tanggalLokal(), relatedParty: '', dueDate: '', isPaid: false, sumberDana: '', sumberDanaName: '' };

// Akun yang saldonya ikut berubah oleh catatan ini. Dipakai form admin dan Owner; kosong = Kas Tunai.
function PilihAkun({ form, F, saldos }) {
  if (form.type !== 'pengeluaran' && form.type !== 'pemasukan') return null;
  const keluar = form.type === 'pengeluaran';
  return (
    <div>
      <label className="label" htmlFor="akun-keuangan">{keluar ? 'Sumber Dana' : 'Masuk ke Akun'}</label>
      <select id="akun-keuangan" className="input bg-white" value={form.sumberDana}
        onChange={e => {
          const akun = saldos.find(s => s.akunId === e.target.value);
          F('sumberDana', e.target.value);
          F('sumberDanaName', akun?.namaAkun || '');
        }}>
        <option value="">💵 Kas Tunai (default)</option>
        {/* Catatan lama yang akunnya sudah dinonaktifkan: tetap tampil, supaya tidak terlihat seperti Kas Tunai. */}
        {form.sumberDana && !saldos.some(s => s.akunId === form.sumberDana) && (
          <option value={form.sumberDana}>{form.sumberDanaName || form.sumberDana}</option>
        )}
        {saldos.map(s => (
          <option key={s.akunId} value={s.akunId}>{s.namaAkun} — {formatRupiah(s.saldo)}</option>
        ))}
      </select>
      <p className="text-xs text-slate-500 mt-1">Saldo akun yang dipilih akan {keluar ? 'berkurang' : 'bertambah'} otomatis</p>
    </div>
  );
}

// Range default halaman keuangan: tanggal 1 s/d akhir bulan ini, lokal.
// Pakai komponen lokal (y/m/d), bukan toISOString().slice(0,10) — di TZ +7
// konversi UTC bikin start-of-month mundur 1 hari.
const bulanIniRange = () => {
  const now  = new Date();
  const y    = now.getFullYear();
  const m0   = now.getMonth();
  const mm   = String(m0 + 1).padStart(2, '0');
  const last = new Date(y, m0 + 1, 0).getDate();
  return {
    startDate: `${y}-${mm}-01`,
    endDate:   `${y}-${mm}-${String(last).padStart(2, '0')}`,
  };
};

const BULAN_ID = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

// Semua bulan lampau sejak Januari dua tahun lalu, terbaru dulu — pakai komponen
// tanggal lokal biar konsisten sama bulanIniRange() (hindari shift UTC di TZ +7).
const pastMonths = () => {
  const now = new Date();
  const count = 24 + now.getMonth();
  const out = [];
  for (let i = 1; i <= count; i++) {
    const d    = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y    = d.getFullYear();
    const m0   = d.getMonth();
    const mm   = String(m0 + 1).padStart(2, '0');
    const last = new Date(y, m0 + 1, 0).getDate();
    out.push({
      key:        `${y}-${mm}`,
      label:      `${BULAN_ID[m0]} ${y}`,
      bulanName:  BULAN_ID[m0],
      year:       y,
      startDate:  `${y}-${mm}-01`,
      endDate:    `${y}-${mm}-${String(last).padStart(2, '0')}`,
    });
  }
  return out;
};

// ── Arsip: catatan keuangan bulan-bulan lampau + export Excel / PDF ─
function ArsipKeuangan({ cabangId = null, variant = 'light' }) {
  const months = useMemo(() => pastMonths(), []);
  const [tahun, setTahun]     = useState(months[0].year);
  const [bulan, setBulan]     = useState(''); // '01'–'12'
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const daftarTahun = [...new Set(months.map(m => m.year))];
  const daftarBulan = months.filter(m => m.year === tahun).reverse(); // Januari dulu
  const selectedMonth = bulan && `${tahun}-${bulan}`;
  const selected = months.find(m => m.key === selectedMonth);
  const gantiTahun = (t) => {
    setTahun(t);
    if (!months.some(m => m.key === `${t}-${bulan}`)) setBulan(''); // bulan itu belum lewat di tahun ini
  };
  const isDark = variant === 'dark';

  useEffect(() => {
    setRecords([]); // jangan sampai data bulan lama terexport dengan nama bulan baru
    if (!selected) { setLoading(false); return; }
    let batal = false;
    setLoading(true);
    const params = {
      startDate: selected.startDate,
      endDate:   selected.endDate,
      limit:     500,
      ...(cabangId ? { cabang: cabangId } : {}),
    };
    api.get('/finance', { params })
      .then(r => { if (!batal) setRecords(r.data.data || []); })
      .catch(() => { if (!batal) toast.error('Gagal memuat data arsip'); })
      .finally(() => { if (!batal) setLoading(false); });
    return () => { batal = true; };
  }, [selectedMonth, cabangId]);

  const pilihan = (
    <div className="grid grid-cols-2 gap-2 sm:w-80">
      <label className="min-w-0">
        <span className="label">Bulan</span>
        <select className="input" value={bulan} onChange={e => setBulan(e.target.value)}>
          <option value="">Pilih bulan</option>
          {daftarBulan.map(m => <option key={m.key} value={m.key.slice(5)}>{m.bulanName}</option>)}
        </select>
      </label>
      <label className="min-w-0">
        <span className="label">Tahun</span>
        <select className="input" value={tahun} onChange={e => gantiTahun(Number(e.target.value))}>
          {daftarTahun.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </label>
    </div>
  );

  const fileBase = selected ? `Keuangan_${selected.bulanName}_${selected.year}` : 'Keuangan';

  const exportExcel = () => {
    if (!selected || records.length === 0) return toast.error('Tidak ada data untuk diexport');
    const rows = records.map(r => ({
      Tanggal:       formatDate(r.date),
      Tipe:          FINANCE_TYPE_LABELS[r.type] || r.type,
      Kategori:      r.category,
      Deskripsi:     r.description,
      'Pihak Terkait': r.relatedParty || '',
      Nominal:       r.amount,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Keuangan');
    XLSX.writeFile(wb, `${fileBase}.xlsx`);
  };

  const exportPDF = () => {
    if (!selected || records.length === 0) return toast.error('Tidak ada data untuk diexport');
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(`Laporan Keuangan — ${selected.label}`, 14, 15);
    autoTable(doc, {
      startY: 22,
      head: [['Tanggal','Tipe','Kategori','Deskripsi','Pihak','Nominal']],
      body: records.map(r => [
        formatDate(r.date),
        FINANCE_TYPE_LABELS[r.type] || r.type,
        r.category,
        r.description,
        r.relatedParty || '-',
        formatRupiah(r.amount),
      ]),
      styles:     { fontSize: 9, cellPadding: 2 },
      headStyles: { fillColor: [99, 102, 241], textColor: 255 },
    });
    doc.save(`${fileBase}.pdf`);
  };

  // ── Dark variant (Owner) ───────────────────────────────────────
  if (isDark) {
    return (
      <div className="animate-fade-in-up">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-4">
          {pilihan}
          <div className="flex gap-2 sm:ml-auto">
            <button onClick={exportExcel} disabled={records.length === 0}
              style={{
                padding: '8px 12px', borderRadius: 10,
                background: records.length === 0 ? '#f8fafc' : '#10B981',
                border: '1px solid #e2e8f0',
                color: records.length === 0 ? '#94a3b8' : '#fff',
                fontSize: 12, fontWeight: 600,
                cursor: records.length === 0 ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
              <FileSpreadsheet size={14} /> Export Excel
            </button>
            <button onClick={exportPDF} disabled={records.length === 0}
              style={{
                padding: '8px 12px', borderRadius: 10,
                background: records.length === 0 ? '#f8fafc' : '#EF4444',
                border: '1px solid #e2e8f0',
                color: records.length === 0 ? '#94a3b8' : '#fff',
                fontSize: 12, fontWeight: 600,
                cursor: records.length === 0 ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
              <FileText size={14} /> Export PDF
            </button>
          </div>
        </div>

        {!selected ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10" style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
          }}>
            <Archive size={28} style={{ color: '#94a3b8' }} />
            <p className="text-sm" style={{ color: '#64748b' }}>
              Pilih bulan untuk melihat arsip
            </p>
          </div>
        ) : loading ? <Loader /> : (
          <div style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            overflow: 'hidden',
          }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    {['Tanggal','Tipe','Kategori','Deskripsi','Pihak','Nominal'].map(h => (
                      <th key={h} style={{
                        padding: '12px 16px', textAlign: 'left',
                        fontSize: 10, fontWeight: 700, letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        color: '#64748b',
                        whiteSpace: 'nowrap',
                        borderBottom: '1px solid #e2e8f0',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: 32 }}>
                      <div className="flex flex-col items-center justify-center gap-2 py-6">
                        <Archive size={28} style={{ color: '#94a3b8' }} />
                        <p className="text-sm" style={{ color: '#64748b' }}>
                          Tidak ada catatan di {selected.label}
                        </p>
                      </div>
                    </td></tr>
                  ) : records.map(r => (
                    <tr key={r._id} style={{
                      background: '#f8fafc',
                      borderBottom: '1px solid #e2e8f0',
                    }}>
                      <td style={cellStyleDark} className="text-xs">{formatDate(r.date)}</td>
                      <td style={cellStyleDark}><span className={`badge ${TYPE_COLORS[r.type]}`}>{FINANCE_TYPE_LABELS[r.type]}</span></td>
                      <td style={{ ...cellStyleDark, color: '#64748b', fontSize: 12 }}>{r.category}</td>
                      <td style={{ ...cellStyleDark, color: '#334155', fontWeight: 500 }}>{r.description}</td>
                      <td style={{ ...cellStyleDark, color: '#64748b', fontSize: 12 }}>{r.relatedParty || '-'}</td>
                      <td style={{
                        ...cellStyleDark, fontWeight: 700,
                        color: r.type === 'pemasukan' ? '#047857'
                             : r.type === 'pengeluaran' ? '#dc2626'
                             : '#1e293b',
                      }}>
                        {r.type==='pemasukan'?'+':r.type==='pengeluaran'?'-':''}{formatRupiah(r.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Light variant (Admin default) ──────────────────────────────
  return (
    <div className="animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-4">
        {pilihan}
        <div className="flex gap-2 sm:ml-auto">
          <button className="btn btn-success py-2 px-3 text-xs sm:text-sm"
            onClick={exportExcel} disabled={records.length === 0}>
            <FileSpreadsheet size={16} /> Export Excel
          </button>
          <button className="btn btn-danger py-2 px-3 text-xs sm:text-sm"
            onClick={exportPDF} disabled={records.length === 0}>
            <FileText size={16} /> Export PDF
          </button>
        </div>
      </div>

      {!selected ? (
        <EmptyState message="Pilih bulan untuk melihat arsip" />
      ) : loading ? <Loader /> : records.length === 0 ? (
        <EmptyState message={`Tidak ada catatan di ${selected.label}`} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Tanggal</th><th>Tipe</th><th>Kategori</th><th>Deskripsi</th><th>Pihak</th><th>Nominal</th></tr>
            </thead>
            <tbody className="bg-white">
              {records.map(r => (
                <tr key={r._id}>
                  <td className="text-xs">{formatDate(r.date)}</td>
                  <td><span className={`badge ${TYPE_COLORS[r.type]}`}>{FINANCE_TYPE_LABELS[r.type]}</span></td>
                  <td className="text-slate-500 text-xs">{r.category}</td>
                  <td className="font-medium text-slate-700">{r.description}</td>
                  <td className="text-slate-500 text-xs">{r.relatedParty || '-'}</td>
                  <td className={`font-bold ${r.type === 'pemasukan' ? 'text-green-600' : r.type === 'pengeluaran' ? 'text-red-500' : 'text-slate-700'}`}>
                    {r.type === 'pemasukan' ? '+' : r.type === 'pengeluaran' ? '-' : ''}{formatRupiah(r.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}


// ── Owner: Keuangan Per Cabang ─────────────────────────────────
function KeuanganOwner() {
  const [cabangs, setCabangs]           = useState([]);
  const [selectedCabang, setSelectedCabang] = useState(null);
  const { fitur } = useFitur(selectedCabang);
  const [records, setRecords]           = useState([]);
  const [summary, setSummary]           = useState(null);
  const [loading, setLoading]           = useState(true);
  const [loadingRec, setLoadingRec]     = useState(false);
  const [typeFilter, setTypeFilter]     = useState('');
  const [currentPage, setCurrentPage]   = useState(1);
  const [activeMainTab, setActiveMainTab] = useState('catatan');
  const [showModal, setShowModal]       = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editRecord, setEditRecord]     = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm]                 = useState(defaultForm);
  const [saving, setSaving]             = useState(false);
  const [deleting, setDeleting]         = useState(false);
  const [saldos, setSaldos]             = useState([]);
  const [showLunasiFinModal, setShowLunasiFinModal] = useState(false);
  useKembali(showLunasiFinModal, () => setShowLunasiFinModal(false));
  const [lunasiFinRec, setLunasiFinRec] = useState(null);
  const [lunasiFinMetode, setLunasiFinMetode]   = useState('cash');
  const [lunasiFinAkunId, setLunasiFinAkunId]   = useState('');
  const [lunasiFinLoading, setLunasiFinLoading] = useState(false);

  // Load daftar cabang milik owner
  useEffect(() => {
    api.get('/owner/dashboard').then(r => {
      const subs = r.data.data?.subscriptions?.filter(s => ['aktif','gratis'].includes(s.status)) || [];
      const list = subs.map(s => s.cabang).filter(Boolean);
      setCabangs(list);
      const dariAlamat = new URLSearchParams(window.location.search).get('cabang');
      const awal = list.find(c => c._id === dariAlamat) || list[0];
      if (awal) setSelectedCabang(awal._id);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const loadRecords = useCallback(async () => {
    if (!selectedCabang) return;
    setLoadingRec(true);
    try {
      const range = bulanIniRange();
      const [r, s, sl] = await Promise.all([
        api.get('/finance', { params: { cabang: selectedCabang, ...range, limit: 50, page: currentPage, ...(typeFilter ? { type: typeFilter } : {}) } }),
        api.get('/finance/summary', { params: { cabang: selectedCabang, ...range } }),
        api.get('/saldo', { params: { cabang: selectedCabang, _t: Date.now() } })
      ]);
      setRecords(r.data.data || []);
      setSummary(s.data.data);
      setSaldos((sl.data.data || []).filter(a => a.akunId !== 'brankas' && a.isActive));
    } catch { toast.error('Gagal memuat data keuangan'); }
    finally { setLoadingRec(false); }
  }, [selectedCabang, typeFilter, currentPage]);

  useEffect(() => { loadRecords(); }, [loadRecords]);

  const openAdd  = () => { setEditRecord(null); setForm({ ...defaultForm }); setShowModal(true); };
  const openEdit = (r) => {
    setEditRecord(r);
    setForm({ type: r.type, category: r.category, description: r.description, amount: r.amount, date: r.date?.slice(0,10)||'', relatedParty: r.relatedParty||'', dueDate: r.dueDate?.slice(0,10)||'', isPaid: r.isPaid, sumberDana: r.sumberDana||'', sumberDanaName: r.sumberDanaName||'' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.category || !form.description || !form.amount) return toast.error('Kategori, deskripsi, dan nominal wajib diisi');
    setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount), cabang: selectedCabang };
      if (editRecord) await api.put(`/finance/${editRecord._id}`, payload);
      else await api.post('/finance', payload, { params: { cabang: selectedCabang } });
      toast.success(editRecord ? 'Data diperbarui' : 'Data ditambahkan');
      setShowModal(false); loadRecords();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/finance/${selectedRecord._id}`);
      toast.success('Data dihapus');
      setShowDeleteConfirm(false); loadRecords();
    } catch { toast.error('Gagal menghapus'); }
    finally { setDeleting(false); }
  };

  const openLunasiFin = (r) => {
    setLunasiFinRec(r);
    setLunasiFinMetode('cash');
    setLunasiFinAkunId('');
    setShowLunasiFinModal(true);
  };

  const handleKonfirmasiLunasiFin = async () => {
    if (!lunasiFinRec) return;
    const needAkun = lunasiFinMetode === 'transfer' || lunasiFinMetode === 'qris';
    if (needAkun && !lunasiFinAkunId) return toast.error('Pilih akun tujuan pembayaran!');
    setLunasiFinLoading(true);
    try {
      await api.put(`/finance/${lunasiFinRec._id}`, {
        type: lunasiFinRec.type,
        category: lunasiFinRec.category,
        description: lunasiFinRec.description,
        amount: lunasiFinRec.amount,
        date: lunasiFinRec.date,
        relatedParty: lunasiFinRec.relatedParty,
        dueDate: lunasiFinRec.dueDate,
        isPaid: true,
        metode: lunasiFinMetode,
        akunId: needAkun ? lunasiFinAkunId : undefined,
        cabang: selectedCabang,
      });
      toast.success(`${lunasiFinRec.type === 'hutang' ? 'Hutang' : 'Piutang'} berhasil dilunasi! ✅`);
      setShowLunasiFinModal(false);
      setLunasiFinRec(null);
      loadRecords();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal melunasi'); }
    finally { setLunasiFinLoading(false); }
  };

  const F = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const cabangNama = cabangs.find(c => c._id === selectedCabang)?.nama || '';

  if (loading) return <Loader />;

  return (
    <div className="animate-fade-in-up pb-24 lg:pb-0 min-w-0">
      {/* ── Header dark (title dari OwnerTopBar; di sini cuma actions) ── */}
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <p className="text-xs" style={{ color: '#64748b' }}>
          Pembukuan per cabang
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={selectedCabang || ''}
            onChange={e => { setSelectedCabang(e.target.value); setTypeFilter(''); setCurrentPage(1); }}
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              color: '#1e293b', borderRadius: 10,
              padding: '7px 10px', fontSize: 12,
              cursor: 'pointer', outline: 'none',
            }}>
            {cabangs.map(c => (
              <option key={c._id} value={c._id} style={{ color: '#1e293b' }}>{c.nama}</option>
            ))}
          </select>
          {activeMainTab === 'catatan' && (
            <button type="button" onClick={openAdd}
              style={{
                padding: '7px 12px', borderRadius: 10,
                background: '#2563eb',
                border: '1px solid #e2e8f0',
                color: '#fff', display: 'flex', alignItems: 'center', gap: 6,
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
              }}>
              <Plus size={14} /> Catat
            </button>
          )}
        </div>
      </div>

      {/* Main tabs: Catatan / Arsip */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
        {[['catatan','Catatan', DollarSign], ['arsip','Arsip', Archive]].map(([val, label, Icon]) => {
          const active = activeMainTab === val;
          return (
            <button key={val} onClick={() => setActiveMainTab(val)}
              style={{
                padding: '7px 14px', borderRadius: 999,
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
                background: active ? '#2563eb' : '#fff',
                border: active ? '0.5px solid #2563eb' : '1px solid #e2e8f0',
                color: active ? '#fff' : '#475569',
                display: 'flex', alignItems: 'center', gap: 6,
                whiteSpace: 'nowrap', flexShrink: 0,
              }}>
              <Icon size={14} /> {label}
            </button>
          );
        })}
      </div>

      {/* Tab: Arsip */}
      {activeMainTab === 'arsip' && selectedCabang && (
        <ArsipKeuangan cabangId={selectedCabang} variant="dark" />
      )}

      {/* Tab: Catatan (default view) */}
      {activeMainTab === 'catatan' && (<>

      {/* Brankas per cabang — dark variant */}
      {selectedCabang && <BrankasSection isAdmin={true} cabangId={selectedCabang} variant="dark" />}

      {/* Summary */}
      {summary && (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-4 mb-4 sm:mb-6">
          <StatCard title="Total Penjualan"     value={formatRupiah(summary.salesRevenue)}   subtitle="Bulan ini" icon={TrendingUp}   color="blue"   />
          <StatCard title="Total Pemasukan"     value={formatRupiah(summary.totalIncome)}     subtitle="Bulan ini" icon={DollarSign}   color="green"  />
          <StatCard title="Total Pengeluaran"   value={formatRupiah(summary.totalExpense)}    subtitle="Bulan ini" icon={TrendingDown} color="orange" />
          <StatCard title="Piutang Belum Lunas" value={formatRupiah(summary.totalReceivable)} icon={AlertCircle}  color="red"    />
        </div>
      )}

      {/* Filter — pill tabs dark */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap min-w-0 max-w-full">
        {['', ...FINANCE_TYPES].map(t => {
          const active = typeFilter === t;
          return (
            <button key={t} onClick={() => { setTypeFilter(t); setCurrentPage(1); }}
              style={{
                padding: '7px 14px', borderRadius: 999,
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
                background: active ? '#2563eb' : '#fff',
                border: active ? '0.5px solid #2563eb' : '1px solid #e2e8f0',
                color: active ? '#fff' : '#475569',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                transition: 'background 0.15s',
              }}>
              {t ? FINANCE_TYPE_LABELS[t] : 'Semua'}
            </button>
          );
        })}
      </div>

      {loadingRec ? <Loader /> : (
        <div style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          overflow: 'hidden',
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  {['Tanggal','Tipe','Kategori','Deskripsi','Pihak Terkait','Akun','Nominal','Status','Aksi'].map(h => (
                    <th key={h} style={{
                      padding: '12px 16px', textAlign: 'left',
                      fontSize: 10, fontWeight: 700, letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      color: '#64748b',
                      whiteSpace: 'nowrap',
                      borderBottom: '1px solid #e2e8f0',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ padding: 32 }}>
                      <div className="flex flex-col items-center justify-center gap-2 py-6">
                        <DollarSign size={28} style={{ color: '#94a3b8' }} />
                        <p className="text-sm" style={{ color: '#64748b' }}>
                          Belum ada catatan keuangan
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : records.map(r => (
                  <tr key={r._id} style={{
                    background: '#f8fafc',
                    borderBottom: '1px solid #e2e8f0',
                  }}>
                    <td style={cellStyleDark} className="text-xs">
                      <div style={{ color: '#334155' }}>{formatDate(r.date)}</div>
                      {r.createdAt && (
                        <div style={{ color: '#64748b', fontSize: 10 }}>
                          {new Date(r.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false })}
                        </div>
                      )}
                    </td>
                    <td style={cellStyleDark}><span className={`badge ${TYPE_COLORS[r.type]}`}>{FINANCE_TYPE_LABELS[r.type]}</span></td>
                    <td style={{ ...cellStyleDark, color: '#64748b', fontSize: 12 }}>{r.category}</td>
                    <td style={{ ...cellStyleDark, color: '#334155', fontWeight: 500 }}>{r.description}</td>
                    <td style={{ ...cellStyleDark, color: '#64748b', fontSize: 12 }}>{r.relatedParty || '-'}</td>
                    <td style={{ ...cellStyleDark, color: '#475569', fontSize: 12 }}>
                      {r.sumberDanaName || (r.type === 'pemasukan' || r.type === 'pengeluaran' || r.isPaid ? 'Kas Tunai' : '-')}
                    </td>
                    <td style={{
                      ...cellStyleDark,
                      fontWeight: 700,
                      color: r.type === 'pemasukan' ? '#047857'
                           : r.type === 'pengeluaran' ? '#dc2626'
                           : '#1e293b',
                    }}>
                      {r.type==='pemasukan'?'+':r.type==='pengeluaran'?'-':''}{formatRupiah(r.amount)}
                    </td>
                    <td style={cellStyleDark}>
                      {(r.type==='hutang'||r.type==='piutang')
                        ? <span className={`badge ${r.isPaid?'badge-green':'badge-red'}`}>{r.isPaid?'Lunas':'Belum Lunas'}</span>
                        : <span style={{
                            fontSize: 11, color: '#64748b',
                          }}>-</span>}
                    </td>
                    <td style={cellStyleDark}>
                      <div className="flex gap-1.5 flex-wrap">
                        {(r.type === 'hutang' || r.type === 'piutang') && !r.isPaid && (
                          <button onClick={() => openLunasiFin(r)} className="btn btn-success py-1.5 px-2.5 text-xs" title="Lunasi">
                            <CheckCircle size={13} /> Lunasi
                          </button>
                        )}
                        {r.servisRef ? <span className="text-xs text-slate-500">Ubah di Service HP</span> : <>
                          <button onClick={() => openEdit(r)} className="btn btn-outline py-1.5 px-2.5 text-xs"><Edit2 size={13} /></button>
                          <button onClick={() => { setSelectedRecord(r); setShowDeleteConfirm(true); }} className="btn btn-danger py-1.5 px-2.5 text-xs"><Trash2 size={13} /></button>
                        </>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between" style={{
            padding: '10px 16px',
            borderTop: '1px solid #e2e8f0',
          }}>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Halaman {currentPage}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1 || loadingRec}
                style={{
                  padding: '6px 12px', borderRadius: 8,
                  background: '#fff',
                  border: '1px solid #e2e8f0',
                  color: currentPage === 1 ? '#94a3b8' : '#334155',
                  fontSize: 12, fontWeight: 600,
                  cursor: (currentPage === 1 || loadingRec) ? 'not-allowed' : 'pointer',
                }}
              >← Sebelumnya</button>
              <button
                onClick={() => setCurrentPage(p => p + 1)}
                disabled={records.length < 50 || loadingRec}
                style={{
                  padding: '6px 12px', borderRadius: 8,
                  background: '#fff',
                  border: '1px solid #e2e8f0',
                  color: records.length < 50 ? '#94a3b8' : '#334155',
                  fontSize: 12, fontWeight: 600,
                  cursor: (records.length < 50 || loadingRec) ? 'not-allowed' : 'pointer',
                }}
              >Berikutnya →</button>
            </div>
          </div>
        </div>
      )}

      </>)}

      {/* Modal Add/Edit */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={editRecord ? 'Edit Catatan' : `Catat Keuangan — ${cabangNama}`} size="md">
        <div className="space-y-4">
          <div>
            <label className="label">Tipe *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FINANCE_TYPES.map(t => (
                <button key={t} onClick={() => F('type', t)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition ${form.type===t?'bg-primary-600 text-white border-primary-600':'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                  {FINANCE_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Kategori *</label>
            <select className="input" value={form.category} onChange={e => F('category', e.target.value)}>
              <option value="">-- Pilih Kategori --</option>
              {kategoriBoleh(form.type, fitur.hutang, editRecord).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div><label className="label">Deskripsi *</label><input className="input" value={form.description} onChange={e => F('description', e.target.value)} placeholder="Keterangan..." /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Nominal (Rp) *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold select-none pointer-events-none">Rp</span>
                <input className="input pl-10" inputMode="numeric" placeholder="0"
                  value={form.amount ? new Intl.NumberFormat('id-ID').format(parseInt(form.amount)) : ''}
                  onChange={e => F('amount', e.target.value.replace(/\D/g,''))} />
              </div>
            </div>
            <div><label className="label">Tanggal</label><InputTanggal className="input" value={form.date} onChange={e => F('date', e.target.value)} /></div>
          </div>
          <PilihAkun form={form} F={F} saldos={saldos} />
          {(form.type==='hutang'||form.type==='piutang') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="label">Nama Pihak</label><input className="input" value={form.relatedParty} onChange={e => F('relatedParty', e.target.value)} placeholder="Nama supplier/pelanggan" /></div>
              <div><label className="label">Jatuh Tempo</label><InputTanggal className="input" value={form.dueDate} onChange={e => F('dueDate', e.target.value)} /></div>
              <div className="sm:col-span-2">
                <div className="flex items-center gap-2 opacity-60">
                  <input type="checkbox" id="isPaid" checked={form.isPaid} disabled className="rounded cursor-not-allowed" />
                  <label htmlFor="isPaid" className="text-sm text-slate-700 dark:text-slate-300 cursor-not-allowed">Sudah Lunas</label>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Gunakan tombol "Lunasi" pada daftar untuk menandai status lunas</p>
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-5">
          <button className="btn btn-outline flex-1" onClick={() => setShowModal(false)}>Batal</button>
          <button className="btn btn-primary flex-1" onClick={handleSave} disabled={saving}>{saving?'Menyimpan...':'Simpan'}</button>
        </div>
      </Modal>

      <ConfirmDialog open={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)} onConfirm={handleDelete}
        title="Hapus Catatan" message="Yakin ingin menghapus catatan keuangan ini?" loading={deleting} />

      {/* Modal Lunasi Hutang/Piutang (Finance) */}
      {showLunasiFinModal && lunasiFinRec && ReactDOM.createPortal(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-3 sm:p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-4 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-slate-800 mb-1">Lunasi {lunasiFinRec.type === 'hutang' ? 'Hutang' : 'Piutang'}</h3>
            <div className="bg-slate-50 rounded-xl p-3 mb-4 min-w-0">
              <p className="text-xs text-slate-500 truncate">{lunasiFinRec.description}{lunasiFinRec.relatedParty ? ` · ${lunasiFinRec.relatedParty}` : ''}</p>
              <p className="text-lg sm:text-xl font-black text-slate-800 mt-1 break-all">{formatRupiah(lunasiFinRec.amount)}</p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="label">Metode Pembayaran</label>
                <div className="grid grid-cols-3 gap-2">
                  {[["cash","💵 Tunai"],["transfer","🏦 Transfer"],["qris","📱 QRIS"]].map(([val, label]) => (
                    <button key={val} onClick={() => { setLunasiFinMetode(val); setLunasiFinAkunId(""); }}
                      className={"py-2 px-1 rounded-xl text-[11px] sm:text-xs font-semibold border transition whitespace-nowrap " + (lunasiFinMetode === val ? "bg-primary-600 text-white border-primary-600" : "border-slate-200 text-slate-600 hover:border-primary-300")}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {(lunasiFinMetode === "transfer" || lunasiFinMetode === "qris") && (
                <div>
                  <label className="label">Akun Tujuan</label>
                  <select className="input bg-white" value={lunasiFinAkunId} onChange={e => setLunasiFinAkunId(e.target.value)}>
                    <option value="">Pilih akun...</option>
                    {saldos.filter(s => s.group !== "Tunai" && s.akunId !== "brankas").map(s => (
                      <option key={s.akunId} value={s.akunId}>{s.namaAkun} — {formatRupiah(s.saldo)}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-2 mt-4">
              <button onClick={() => setShowLunasiFinModal(false)} className="btn btn-outline flex-1">Batal</button>
              <button onClick={handleKonfirmasiLunasiFin} disabled={lunasiFinLoading}
                className="btn btn-success flex-1 flex items-center justify-center gap-2">
                {lunasiFinLoading ? "..." : <><CheckCircle size={15} /> Lunasi</>}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default function KeuanganPage() {
  const { isAdmin, isSuperAdmin, isOwner, user } = useAuth();
  const { fitur, sisa } = useFitur();
  if (isSuperAdmin) return <KeuanganSuperAdmin />;
  if (isOwner) return <KeuanganOwner />;

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [activeMainTab, setActiveMainTab] = useState('keuangan');
  const [hutangList, setHutangList] = useState([]);
  const [hutangLoading, setHutangLoading] = useState(false);
  const [hutangFilter, setHutangFilter] = useState('hutang');
  const [bayarLoading, setBayarLoading] = useState(null);
  const [showBayarModal, setShowBayarModal] = useState(false);
  useKembali(showBayarModal, () => setShowBayarModal(false));
  const [bayarTx, setBayarTx] = useState(null);
  const [bayarMetode, setBayarMetode] = useState('cash');
  const [bayarAkunId, setBayarAkunId] = useState('');
  const [saldos, setSaldos] = useState([]); // daftar akun saldo untuk pilihan sumber dana
  const [showLunasiFinModal, setShowLunasiFinModal] = useState(false);
  useKembali(showLunasiFinModal, () => setShowLunasiFinModal(false));
  const [lunasiFinRec, setLunasiFinRec] = useState(null);
  const [lunasiFinMetode, setLunasiFinMetode] = useState('cash');
  const [lunasiFinAkunId, setLunasiFinAkunId] = useState('');
  const [lunasiFinLoading, setLunasiFinLoading] = useState(false);

  const loadHutang = useCallback(async () => {
    setHutangLoading(true);
    try {
      const r = await transactionAPI.getHutang({ status: hutangFilter });
      setHutangList(r.data.data || []);
    } catch { toast.error('Gagal memuat data hutang'); }
    finally { setHutangLoading(false); }
  }, [hutangFilter]);

  useEffect(() => { if (activeMainTab === 'hutang') loadHutang(); }, [activeMainTab, loadHutang]);

  const handleBayarHutang = (tx) => {
    setBayarTx(tx);
    setBayarMetode('cash');
    setBayarAkunId('');
    setShowBayarModal(true);
  };

  const handleKonfirmasiBayar = async () => {
    if (!bayarTx) return;
    if ((bayarMetode === 'transfer' || bayarMetode === 'qris') && !bayarAkunId)
      return toast.error('Pilih akun tujuan pembayaran!');
    setBayarLoading(bayarTx._id);
    try {
      const { data } = await transactionAPI.bayarHutang(bayarTx._id, { metode: bayarMetode, akunId: bayarAkunId });
      if (data.sudahLunas) toast(data.message, { icon: 'ℹ️', duration: 6000 });
      else toast.success(`Hutang ${bayarTx.invoiceNumber} berhasil dilunasi! ✅`);
      setShowBayarModal(false);
      setBayarTx(null);
      loadHutang();
      load(); // refresh saldo
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal melunasi hutang'); }
    finally { setBayarLoading(null); }
  };

  const openLunasiFin = (r) => {
    setLunasiFinRec(r);
    setLunasiFinMetode('cash');
    setLunasiFinAkunId('');
    setShowLunasiFinModal(true);
  };

  const handleKonfirmasiLunasiFin = async () => {
    if (!lunasiFinRec) return;
    const needAkun = lunasiFinMetode === 'transfer' || lunasiFinMetode === 'qris';
    if (needAkun && !lunasiFinAkunId) return toast.error('Pilih akun tujuan pembayaran!');
    setLunasiFinLoading(true);
    try {
      await financeAPI.update(lunasiFinRec._id, {
        type: lunasiFinRec.type,
        category: lunasiFinRec.category,
        description: lunasiFinRec.description,
        amount: lunasiFinRec.amount,
        date: lunasiFinRec.date,
        relatedParty: lunasiFinRec.relatedParty,
        dueDate: lunasiFinRec.dueDate,
        isPaid: true,
        metode: lunasiFinMetode,
        akunId: needAkun ? lunasiFinAkunId : undefined,
      });
      toast.success(`${lunasiFinRec.type === 'hutang' ? 'Hutang' : 'Piutang'} berhasil dilunasi! ✅`);
      setShowLunasiFinModal(false);
      setLunasiFinRec(null);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal melunasi'); }
    finally { setLunasiFinLoading(false); }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // Default halaman: catatan + summary bulan ini (tgl 1 s/d akhir bulan,
      // kalender lokal). Lihat bulanIniRange() untuk alasan tidak pakai UTC.
      const range = bulanIniRange();

      const [r, s, sl] = await Promise.all([
        financeAPI.getAll({ ...range, limit: 50, page: currentPage, ...(typeFilter ? { type: typeFilter } : {}) }),
        financeAPI.getSummary(range),
        saldoAPI.getAll()
      ]);
      setRecords(r.data.data || []);
      setSummary(s.data.data);
      // Semua akun kecuali brankas sebagai pilihan sumber dana
      setSaldos((sl.data.data || []).filter(a => a.akunId !== 'brankas' && a.isActive));
    } catch { toast.error('Gagal memuat data keuangan'); }
    finally { setLoading(false); }
  }, [typeFilter, currentPage]);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => { setEditRecord(null); setForm(defaultForm); setShowModal(true); };
  const openEdit = (r) => {
    setEditRecord(r);
    setForm({ type: r.type, category: r.category, description: r.description, amount: r.amount, date: r.date?.slice(0,10) || '', relatedParty: r.relatedParty || '', dueDate: r.dueDate?.slice(0,10) || '', isPaid: r.isPaid, sumberDana: r.sumberDana || '', sumberDanaName: r.sumberDanaName || '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.category || !form.description || !form.amount) return toast.error('Kategori, deskripsi, dan nominal wajib diisi');
    setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount) };
      if (editRecord) await financeAPI.update(editRecord._id, payload);
      else await financeAPI.create(payload);
      toast.success(editRecord ? 'Data diperbarui' : 'Data ditambahkan');
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await financeAPI.delete(selectedRecord._id);
      toast.success('Data dihapus');
      setShowDeleteConfirm(false); load();
    } catch { toast.error('Gagal menghapus data'); }
    finally { setDeleting(false); }
  };

  const F = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="animate-fade-in-up pb-24 lg:pb-0 min-w-0">
      <PageHeader title="Keuangan" subtitle="Pembukuan pemasukan, pengeluaran, hutang & piutang"
        actions={
          <div className="flex gap-2">
            {activeMainTab === 'keuangan' && <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> <span className="hidden sm:inline">Catat </span>Keuangan</button>}
            {activeMainTab === 'hutang' && <button className="btn btn-outline" onClick={loadHutang}><RefreshCw size={16} /> Refresh</button>}
          </div>
        }
      />

      {/* Main Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1 sm:pb-0 min-w-0 max-w-full">
        <button onClick={() => setActiveMainTab('keuangan')} className={`btn flex-shrink-0 whitespace-nowrap ${activeMainTab === 'keuangan' ? 'btn-primary' : 'btn-outline'}`}>
          <DollarSign size={16} /> Keuangan
        </button>
        {(fitur.hutang || sisa.hutang > 0 || activeMainTab === 'hutang') && <button onClick={() => setActiveMainTab('hutang')} className={`btn flex-shrink-0 whitespace-nowrap ${activeMainTab === 'hutang' ? 'btn-primary' : 'btn-outline'}`}>
          <CreditCard size={16} /> Hutang Pelanggan
        </button>}
        {user?.role === 'admin' && (
          <button onClick={() => setActiveMainTab('arsip')} className={`btn flex-shrink-0 whitespace-nowrap ${activeMainTab === 'arsip' ? 'btn-primary' : 'btn-outline'}`}>
            <Archive size={16} /> Arsip
          </button>
        )}
      </div>

      {/* Tab Hutang */}
      {activeMainTab === 'hutang' && (
        <div className="animate-fade-in-up min-w-0">
          <div className="flex gap-2 mb-4 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap min-w-0 max-w-full">
            <button onClick={() => setHutangFilter('hutang')} className={`btn ${hutangFilter === 'hutang' ? 'btn-danger' : 'btn-outline'} py-2 text-xs sm:text-sm flex-shrink-0 whitespace-nowrap`}>Belum Lunas</button>
            <button onClick={() => setHutangFilter('lunas')} className={`btn ${hutangFilter === 'lunas' ? 'btn-success' : 'btn-outline'} py-2 text-xs sm:text-sm flex-shrink-0 whitespace-nowrap`}>Sudah Lunas</button>
            <button onClick={() => setHutangFilter('')} className={`btn ${hutangFilter === '' ? 'btn-primary' : 'btn-outline'} py-2 text-xs sm:text-sm flex-shrink-0 whitespace-nowrap`}>Semua</button>
          </div>
          {hutangLoading ? <Loader /> : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Faktur</th><th>Tanggal</th><th>Pelanggan</th><th>Item</th><th>Total</th><th>Status</th><th>Aksi</th></tr>
                </thead>
                <tbody className="bg-white">
                  {hutangList.length === 0
                    ? <tr><td colSpan={7}><EmptyState message="Tidak ada data hutang" /></td></tr>
                    : hutangList.map(tx => (
                      <tr key={tx._id}>
                        <td><code className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded">{tx.invoiceNumber}</code></td>
                        <td className="text-xs text-slate-500">{new Date(tx.transactionDate).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}</td>
                        <td className="font-medium">{tx.customerName || 'Umum'}</td>
                        <td className="text-xs text-slate-500">{tx.items?.length || 0} item</td>
                        <td className="font-bold text-blue-600">{formatRupiah(tx.total)}</td>
                        <td>
                          <span className={`badge ${tx.paymentStatus === 'lunas' ? 'badge-green' : 'badge-red'}`}>
                            {tx.paymentStatus === 'lunas' ? 'Lunas' : 'Belum Lunas'}
                          </span>
                        </td>
                        <td>
                          {tx.paymentStatus !== 'lunas' && (
                            <button onClick={() => handleBayarHutang(tx)} disabled={bayarLoading === tx._id} className="btn btn-success py-1 px-3 text-xs">
                              {bayarLoading === tx._id ? '...' : <><CheckCircle size={12} /> Lunasi</>}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab Keuangan */}
      {activeMainTab === 'keuangan' && (
        <div className="min-w-0">
          <BrankasSection isAdmin={isAdmin} cabangId={null} />
          {summary && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-4 mb-4 sm:mb-6">
              <StatCard title="Total Penjualan" value={formatRupiah(summary.salesRevenue)} icon={TrendingUp} color="blue" />
              <StatCard title="Total Pemasukan" value={formatRupiah(summary.totalIncome)} icon={DollarSign} color="green" />
              <StatCard title="Total Pengeluaran" value={formatRupiah(summary.totalExpense)} icon={TrendingDown} color="orange" />
              <StatCard title="Piutang Belum Lunas" value={formatRupiah(summary.totalReceivable)} icon={AlertCircle} color="red" />
            </div>
          )}
          <div className="flex gap-2 mb-4 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap min-w-0 max-w-full">
            {['', ...FINANCE_TYPES].map(t => (
              <button key={t} onClick={() => { setTypeFilter(t); setCurrentPage(1); }} className={`btn ${typeFilter === t ? 'btn-primary' : 'btn-outline'} py-2 text-xs sm:text-sm flex-shrink-0 whitespace-nowrap`}>
                {t ? FINANCE_TYPE_LABELS[t] : 'Semua'}
              </button>
            ))}
          </div>
          {loading ? <Loader /> : (
            <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Tanggal</th><th>Tipe</th><th>Kategori</th><th>Deskripsi</th><th>Pihak Terkait</th><th>Sumber Dana</th><th>Nominal</th><th>Status</th><th>Aksi</th></tr>
                </thead>
                <tbody className="bg-white">
                  {records.length === 0
                    ? <tr><td colSpan={8}><EmptyState message="Belum ada catatan keuangan" /></td></tr>
                    : records.map(r => (
                      <tr key={r._id}>
                        <td className="text-xs">
                      <div>{formatDate(r.date)}</div>
                      {r.createdAt && (
                        <div className="text-xs text-slate-400">
                          {new Date(r.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false })}
                        </div>
                      )}
                    </td>
                        <td><span className={`badge ${TYPE_COLORS[r.type]}`}>{FINANCE_TYPE_LABELS[r.type]}</span></td>
                        <td className="text-slate-500 text-xs">{r.category}</td>
                        <td className="font-medium text-slate-700">{r.description}</td>
                        <td className="text-slate-500 text-xs">{r.relatedParty || '-'}</td>
                        <td className="text-slate-500 text-xs">
                          {r.sumberDanaName
                            ? <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-600 px-2 py-0.5 rounded-md font-medium">💳 {r.sumberDanaName}</span>
                            : <span className="text-slate-400">Kas Tunai</span>
                          }
                        </td>
                        <td className={`font-bold ${r.type === 'pemasukan' ? 'text-green-600' : r.type === 'pengeluaran' ? 'text-red-500' : 'text-slate-700'}`}>
                          {r.type === 'pemasukan' ? '+' : r.type === 'pengeluaran' ? '-' : ''}{formatRupiah(r.amount)}
                        </td>
                        <td>
                          {(r.type === 'hutang' || r.type === 'piutang')
                            ? <span className={`badge ${r.isPaid ? 'badge-green' : 'badge-red'}`}>{r.isPaid ? 'Lunas' : 'Belum Lunas'}</span>
                            : <span className="badge badge-gray">-</span>}
                        </td>
                        <td>
                          <div className="flex gap-1.5 flex-wrap">
                            {(r.type === 'hutang' || r.type === 'piutang') && !r.isPaid && (
                              <button onClick={() => openLunasiFin(r)} className="btn btn-success py-1.5 px-2.5 text-xs" title="Lunasi">
                                <CheckCircle size={13} /> Lunasi
                              </button>
                            )}
                            {r.servisRef ? <span className="text-xs text-slate-500">Ubah di Service HP</span> : <>
                              <button onClick={() => openEdit(r)} className="btn btn-outline py-1.5 px-2.5 text-xs"><Edit2 size={13} /></button>
                              <button onClick={() => { setSelectedRecord(r); setShowDeleteConfirm(true); }} className="btn btn-danger py-1.5 px-2.5 text-xs"><Trash2 size={13} /></button>
                            </>}
                          </div>
                        </td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between mt-3 px-1">
              <span className="text-xs text-slate-500">Halaman {currentPage}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1 || loading}
                  className="btn btn-outline py-1.5 px-3 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                >← Sebelumnya</button>
                <button
                  onClick={() => setCurrentPage(p => p + 1)}
                  disabled={records.length < 50 || loading}
                  className="btn btn-outline py-1.5 px-3 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                >Berikutnya →</button>
              </div>
            </div>
            </>
          )}
        </div>
      )}

      {/* Tab Arsip */}
      {activeMainTab === 'arsip' && user?.role === 'admin' && (
        <ArsipKeuangan />
      )}

      {/* Modal Add/Edit */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={editRecord ? 'Edit Catatan' : 'Catat Keuangan'} size="md">
        <div className="space-y-4">
          <div>
            <label className="label">Tipe *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FINANCE_TYPES.map(t => (
                <button key={t} onClick={() => F('type', t)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition ${form.type === t ? 'bg-primary-600 text-white border-primary-600' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                  {FINANCE_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Kategori *</label>
            <select className="input" value={form.category} onChange={e => F('category', e.target.value)}>
              <option value="">-- Pilih Kategori --</option>
              {kategoriBoleh(form.type, fitur.hutang, editRecord).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div><label className="label">Deskripsi *</label><input className="input" value={form.description} onChange={e => F('description', e.target.value)} placeholder="Keterangan..." /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Nominal (Rp) *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold select-none pointer-events-none">Rp</span>
                <input className="input pl-10" inputMode="numeric" placeholder="0"
                  value={form.amount ? new Intl.NumberFormat('id-ID').format(parseInt(form.amount)) : ''}
                  onChange={e => F('amount', e.target.value.replace(/\D/g, ''))} />
              </div>
            </div>
            <div><label className="label">Tanggal</label><InputTanggal className="input" value={form.date} onChange={e => F('date', e.target.value)} /></div>
          </div>
          <PilihAkun form={form} F={F} saldos={saldos} />
          {(form.type === 'hutang' || form.type === 'piutang') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="label">Nama Pihak</label><input className="input" value={form.relatedParty} onChange={e => F('relatedParty', e.target.value)} placeholder="Nama supplier/pelanggan" /></div>
              <div><label className="label">Jatuh Tempo</label><InputTanggal className="input" value={form.dueDate} onChange={e => F('dueDate', e.target.value)} /></div>
              <div className="sm:col-span-2">
                <div className="flex items-center gap-2 opacity-60">
                  <input type="checkbox" id="isPaid" checked={form.isPaid} disabled className="rounded cursor-not-allowed" />
                  <label htmlFor="isPaid" className="text-sm text-slate-700 cursor-not-allowed">Sudah Lunas</label>
                </div>
                <p className="text-xs text-slate-400 mt-1">Gunakan tombol "Lunasi" pada daftar untuk menandai status lunas</p>
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-5">
          <button className="btn btn-outline flex-1" onClick={() => setShowModal(false)}>Batal</button>
          <button className="btn btn-primary flex-1" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
        </div>
      </Modal>

      <ConfirmDialog open={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)} onConfirm={handleDelete}
        title="Hapus Catatan" message="Yakin ingin menghapus catatan keuangan ini?" loading={deleting} />

      {/* Modal Bayar Hutang */}
      {showBayarModal && bayarTx && ReactDOM.createPortal(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-3 sm:p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-4 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-slate-800 mb-1">Lunasi Hutang</h3>
            <div className="bg-slate-50 rounded-xl p-3 mb-4 min-w-0">
              <p className="text-xs text-slate-500 truncate">{bayarTx.invoiceNumber} · {bayarTx.customerName}</p>
              <p className="text-lg sm:text-xl font-black text-slate-800 mt-1 break-all">{formatRupiah(bayarTx.total)}</p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="label">Metode Pembayaran</label>
                <div className="grid grid-cols-3 gap-2">
                  {[["cash","💵 Tunai"],["transfer","🏦 Transfer"],["qris","📱 QRIS"]].map(([val, label]) => (
                    <button key={val} onClick={() => { setBayarMetode(val); setBayarAkunId(""); }}
                      className={"py-2 px-1 rounded-xl text-[11px] sm:text-xs font-semibold border transition whitespace-nowrap " + (bayarMetode === val ? "bg-primary-600 text-white border-primary-600" : "border-slate-200 text-slate-600 hover:border-primary-300")}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {(bayarMetode === "transfer" || bayarMetode === "qris") && (
                <div>
                  <label className="label">Akun Tujuan</label>
                  <select className="input bg-white" value={bayarAkunId} onChange={e => setBayarAkunId(e.target.value)}>
                    <option value="">Pilih akun...</option>
                    {saldos.filter(s => s.group !== "Tunai" && s.akunId !== "brankas").map(s => (
                      <option key={s.akunId} value={s.akunId}>{s.namaAkun} — {formatRupiah(s.saldo)}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-2 mt-4">
              <button onClick={() => setShowBayarModal(false)} className="btn btn-outline flex-1">Batal</button>
              <button onClick={handleKonfirmasiBayar} disabled={!!bayarLoading}
                className="btn btn-success flex-1 flex items-center justify-center gap-2">
                {bayarLoading ? "..." : <><CheckCircle size={15} /> Lunasi</>}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal Lunasi Hutang/Piutang (Finance) */}
      {showLunasiFinModal && lunasiFinRec && ReactDOM.createPortal(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-3 sm:p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-4 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-slate-800 mb-1">Lunasi {lunasiFinRec.type === 'hutang' ? 'Hutang' : 'Piutang'}</h3>
            <div className="bg-slate-50 rounded-xl p-3 mb-4 min-w-0">
              <p className="text-xs text-slate-500 truncate">{lunasiFinRec.description}{lunasiFinRec.relatedParty ? ` · ${lunasiFinRec.relatedParty}` : ''}</p>
              <p className="text-lg sm:text-xl font-black text-slate-800 mt-1 break-all">{formatRupiah(lunasiFinRec.amount)}</p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="label">Metode Pembayaran</label>
                <div className="grid grid-cols-3 gap-2">
                  {[["cash","💵 Tunai"],["transfer","🏦 Transfer"],["qris","📱 QRIS"]].map(([val, label]) => (
                    <button key={val} onClick={() => { setLunasiFinMetode(val); setLunasiFinAkunId(""); }}
                      className={"py-2 px-1 rounded-xl text-[11px] sm:text-xs font-semibold border transition whitespace-nowrap " + (lunasiFinMetode === val ? "bg-primary-600 text-white border-primary-600" : "border-slate-200 text-slate-600 hover:border-primary-300")}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {(lunasiFinMetode === "transfer" || lunasiFinMetode === "qris") && (
                <div>
                  <label className="label">Akun Tujuan</label>
                  <select className="input bg-white" value={lunasiFinAkunId} onChange={e => setLunasiFinAkunId(e.target.value)}>
                    <option value="">Pilih akun...</option>
                    {saldos.filter(s => s.group !== "Tunai" && s.akunId !== "brankas").map(s => (
                      <option key={s.akunId} value={s.akunId}>{s.namaAkun} — {formatRupiah(s.saldo)}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-2 mt-4">
              <button onClick={() => setShowLunasiFinModal(false)} className="btn btn-outline flex-1">Batal</button>
              <button onClick={handleKonfirmasiLunasiFin} disabled={lunasiFinLoading}
                className="btn btn-success flex-1 flex items-center justify-center gap-2">
                {lunasiFinLoading ? "..." : <><CheckCircle size={15} /> Lunasi</>}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

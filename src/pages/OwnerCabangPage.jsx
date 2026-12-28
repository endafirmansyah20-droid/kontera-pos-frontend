import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Plus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { kartuSimAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ConfirmDialog, Modal } from '../components/UI';
import KartuCabang from '../components/KartuCabang';
import useKartuSim from '../hooks/useKartuSim';
import { BiayaCabangBaru, KartuTagihan, ModalBayarTagihan, rp } from '../components/TagihanOwner';

// Class untuk input di modal (light) — biarkan konsisten dengan modal existing.
const inputCls = "w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition";

const omsetKini = (c) => c.sparkline?.[c.sparkline.length - 1]?.omset || 0;

// ── Main ─────────────────────────────────────────────────────────
export default function OwnerCabangPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData]         = useState(null);   // /owner/dashboard
  const [summary, setSummary]   = useState([]);     // /owner/cabang-summary
  const [loading, setLoading]   = useState(true);
  const kartuSim = useKartuSim(kartuSimAPI);
  const [showAdd, setShowAdd]   = useState(false);
  const [showPay, setShowPay]   = useState(false);
  const [matikan, setMatikan]   = useState(null);
  const [form, setForm]         = useState({ namaCabang: '', alamat: '', telepon: '' });
  const [saving, setSaving]     = useState(false);
  const [search, setSearch]     = useState('');
  const [sortBy, setSortBy]     = useState('nama');
  const harga = data?.hargaPerCabang || 10000; // harga menambah cabang, diatur superadmin

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([
        api.get('/owner/dashboard'),
        api.get('/owner/cabang-summary'),
      ]);
      setData(r1.data.data ?? r1.data ?? null);
      setSummary(r2.data?.data ?? r2.data ?? []);
    } catch { toast.error('Gagal memuat data'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!user) return;
    refresh();
  }, [user, refresh]);

  // cabang-summary hanya berisi cabang yang menyala. Sisanya (dimatikan atau menunggu
  // pembayaran) diambil dari subscriptions, supaya tetap terlihat dan bisa dinyalakan.
  const cabangList = useMemo(() => {
    const subs = (data?.subscriptions || []).filter(s => s.cabang);
    const list = Array.isArray(summary) ? summary : [];
    return [
      ...list.map(c => ({ ...c, subscription: subs.find(s => s.cabang._id === c._id) || null })),
      ...subs.filter(s => !list.some(c => c._id === s.cabang._id)).map(s => ({ ...s.cabang, subscription: s })),
    ];
  }, [summary, data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? cabangList.filter(c =>
          (c.nama || '').toLowerCase().includes(q) ||
          (c.kode || '').toLowerCase().includes(q))
      : cabangList;
    const sorted = [...list].sort((a, b) => {
      if (sortBy === 'omset') return omsetKini(b) - omsetKini(a);
      if (sortBy === 'karyawan') {
        const kA = a.karyawanCount ?? a.jumlahKaryawan ?? a.users?.length ?? 0;
        const kB = b.karyawanCount ?? b.jumlahKaryawan ?? b.users?.length ?? 0;
        return kB - kA;
      }
      return (a.nama || '').localeCompare(b.nama || '');
    });
    return sorted;
  }, [cabangList, search, sortBy]);

  const handleTambahCabang = async () => {
    if (!form.namaCabang) return toast.error('Nama cabang wajib diisi');
    setSaving(true);
    try {
      const { data: res } = await api.post('/owner/tambah-cabang', form);
      toast.success(res.message);
      setShowAdd(false);
      setForm({ namaCabang: '', alamat: '', telepon: '' });
      await refresh();
      if (res.data?.cara === 'bayar') setShowPay(true);
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal'); }
    finally { setSaving(false); }
  };

  const handleToggle = async (c, currentlyActive) => {
    setSaving(true);
    try {
      const r = await api.patch(`/owner/cabang/${c._id}/toggle`);
      toast.success(r.data.message);
      setMatikan(null);
      await refresh();
    } catch (err) {
      const d = err.response?.data;
      if (!currentlyActive && d?.kode === 'PERLU_BAYAR') { await refresh(); setShowPay(true); }
      else toast.error(d?.message || 'Gagal mengubah cabang');
    } finally { setSaving(false); }
  };

  const batalkan = async (c) => {
    try {
      const r = await api.patch(`/owner/cabang/${c._id}/batal`);
      toast.success(r.data.message);
      refresh();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal membatalkan'); }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
    </div>
  );

  const totalCabang = data?.totalCabang ?? 0;
  const maxCabang   = data?.maxCabang ?? 0;
  const sisaSlot    = data?.sisaSlot ?? 0;

  return (
    <div className="p-4 lg:p-6 max-w-6xl mx-auto pb-24 lg:pb-6">

      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-600"><b className="text-slate-800">{totalCabang}</b> dari {maxCabang} slot terpakai</p>
          <div className="flex gap-1 mt-2" aria-hidden="true">
            {Array.from({ length: maxCabang }, (_, i) => <span key={i} className={`w-1.5 sm:w-3.5 h-[7px] rounded-full ${i < totalCabang ? 'bg-[#8b1a6b]' : 'bg-white'}`} />)}
          </div>
        </div>
        {sisaSlot > 0 && <button type="button" onClick={() => setShowAdd(true)} className="btn btn-primary shrink-0"><Plus size={16} /> Tambah Cabang</button>}
      </div>

      <KartuTagihan tagihan={data?.tagihan} onBayar={() => setShowPay(true)} />

      {/* ── Search + Sort ── */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={14} style={{
            position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
            color: '#64748b', pointerEvents: 'none',
          }} />
          <input type="text" placeholder="Cari nama atau kode cabang..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%',
              background: '#fff',
              border: '1px solid #e2e8f0',
              color: '#1e293b', borderRadius: 10,
              padding: '9px 12px 9px 34px', fontSize: 13,
              outline: 'none',
            }} />
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          style={{
            background: '#fff',
            border: '1px solid #e2e8f0',
            color: '#1e293b', borderRadius: 10,
            padding: '9px 12px', fontSize: 13,
            cursor: 'pointer', outline: 'none',
          }}>
          <option value="nama"     style={{ color: '#1e293b' }}>Nama (A-Z)</option>
          <option value="omset"    style={{ color: '#1e293b' }}>Omset Tertinggi</option>
          <option value="karyawan" style={{ color: '#1e293b' }}>Karyawan Terbanyak</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center">
          <Building2 size={32} className="mx-auto mb-3 text-slate-400" />
          <p className="text-sm text-slate-600">{search ? 'Tidak ada cabang cocok' : 'Belum ada cabang'}</p>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,310px),1fr))]">
          {filtered.map(c => (
            <KartuCabang key={c._id} c={c} proses={saving} kartuSim={kartuSim?.filter(k => k.cabang === c._id)}
              onOpen={() => navigate(`/owner/cabang/${c._id}`)}
              onToggle={(cab, menyala) => (menyala ? setMatikan(cab) : handleToggle(cab, false))}
              onBayar={() => setShowPay(true)}
              onBatal={batalkan} />
          ))}
        </div>
      )}

      <p className="mt-4 text-[13px] text-slate-600">
        {rp(data?.hargaPertama || 35000)} per bulan untuk satu cabang, dan tambah {rp(harga)} untuk setiap cabang berikutnya. Semua cabang ditagih jadi satu.
      </p>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tambah cabang">
        <div className="space-y-3">
          {[['namaCabang', 'Nama cabang'], ['alamat', 'Alamat (boleh kosong)'], ['telepon', 'Telepon (boleh kosong)']].map(([k, label]) => (
            <label key={k} className="block text-sm font-semibold text-slate-700">{label}
              <input className={`${inputCls} mt-1 font-normal`} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} />
            </label>
          ))}
          <BiayaCabangBaru aturan={data?.tambah} tagihan={data?.tagihan} harga={data?.tagihan?.jumlahCabang ? harga : (data?.hargaPertama || 35000)} />
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => setShowAdd(false)} className="btn btn-outline flex-1 justify-center">Batal</button>
            {data?.tambah?.cara === 'tolak'
              ? <button type="button" onClick={() => { setShowAdd(false); setShowPay(true); }} className="btn btn-primary flex-1 justify-center">Lihat cara bayar</button>
              : <button type="button" onClick={handleTambahCabang} disabled={saving} className="btn btn-primary flex-1 justify-center">{saving ? 'Memproses...' : 'Buat cabang'}</button>}
          </div>
        </div>
      </Modal>

      {showPay && data?.tagihan && <ModalBayarTagihan tagihan={data.tagihan} rekening={data.rekening} onClose={() => setShowPay(false)} />}
      <ConfirmDialog open={!!matikan} onClose={() => setMatikan(null)} onConfirm={() => handleToggle(matikan, true)} loading={saving}
        title={`Nonaktifkan ${matikan?.nama}?`} message="Cabang tidak ikut dihitung di tagihan berikutnya. Kalau dinyalakan lagi setelah masanya lewat, cabang ini perlu dibayar dulu." />
    </div>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { katalogServisAPI } from '../services/api';
import { formatRupiah } from '../utils/helpers';
import { ConfirmDialog, EmptyState, Loader, Modal, RupiahInput } from './UI';

// ─── Mencocokkan harga toko dengan katalog developer ────────────
// Toko lama mengetik sendiri ("OPPO A12", "Oppo a12"), katalog menyimpan merek dan
// tipe terpisah. Keduanya disamakan supaya tidak muncul sebagai dua HP berbeda.
const ALIAS_MEREK = { apple: 'iphone', redmi: 'xiaomi', poco: 'xiaomi' };
const polos = (s) => String(s || '').toLowerCase().replace(/\+/g, 'plus').replace(/[^a-z0-9]/g, '');
const kunciMerek = (m) => ALIAS_MEREK[polos(m)] || polos(m);
const kunciTipe = (merek, tipe) => {
  const mk = kunciMerek(merek);
  let t = polos(tipe);
  if (t.startsWith(mk) && t.length > mk.length) t = t.slice(mk.length);
  return `${mk}|${t}`;
};
const kunciRusak = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

// Data lama hanya punya harga + keterangan, data baru hargaList.
const toHargaList = (p) => {
  if (Array.isArray(p?.hargaList) && p.hargaList.length > 0) return p.hargaList;
  return p?.harga != null ? [{ harga: p.harga, keterangan: p.keterangan || '' }] : [];
};
const hargaAwal = (p) => String(toHargaList(p)[0]?.harga || '');

function susunTipe(katalog, prices, tipeBaru) {
  const map = new Map();
  const taruh = (merek, tipeHP, label) => {
    const key = kunciTipe(merek, tipeHP);
    if (!map.has(key)) map.set(key, { key, mk: kunciMerek(merek), merek, tipeHP, label, items: [] });
    return map.get(key);
  };
  katalog.tipe.forEach(k => taruh(k.merek, `${k.merek} ${k.nama}`, `${k.merek} ${k.nama}`));
  tipeBaru.forEach(t => taruh(t.merek, t.tipeHP, t.tipeHP));
  prices.forEach(p => {
    const tipe = (p.tipeHP || '').trim();
    const g = taruh(p.merek, tipe, tipe || `${p.merek}, tanpa tipe HP`);
    // Harga baru mengikuti penulisan yang sudah dipakai toko, supaya tetap satu kelompok
    if (!g.items.length) { g.tipeHP = tipe; g.merek = p.merek; }
    g.items.push(p);
  });
  return [...map.values()];
}

function susunBaris(tipe, kerusakan) {
  const sisa = [...tipe.items];
  const baris = [];
  if (tipe.tipeHP) {
    kerusakan.forEach(k => {
      const cocok = sisa.filter(p => kunciRusak(p.jenisKerusakan) === kunciRusak(k.nama));
      if (!cocok.length) baris.push({ key: `baru:${k.nama}`, nama: k.nama });
      cocok.forEach(p => { baris.push({ key: p._id, nama: p.jenisKerusakan, item: p }); sisa.splice(sisa.indexOf(p), 1); });
    });
  }
  sisa.forEach(p => baris.push({ key: p._id, nama: p.jenisKerusakan || 'Tanpa nama', item: p }));
  return baris;
}

function RincianHarga({ list }) {
  return (
    <ul className="mt-1 space-y-0.5">
      {list.map((h, i) => (
        <li key={i} className="text-xs text-slate-600 break-words"><b className="text-slate-800">{formatRupiah(h.harga || 0)}</b>{h.keterangan && ` ${h.keterangan}`}</li>
      ))}
    </ul>
  );
}

function BarisHarga({ baris, nilai, berubah, canEdit, onNilai, onRincian, onHapus }) {
  const list = baris.item ? toHargaList(baris.item) : [];
  const banyak = list.length > 1;
  const perluRincian = banyak || !!list[0]?.keterangan;
  return (
    <li className="flex items-center gap-2 py-2 border-t border-slate-100 min-w-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 break-words">{baris.nama}</p>
        {banyak && <RincianHarga list={list} />}
        {!banyak && perluRincian && <p className="text-xs text-slate-600 break-words">{list[0].keterangan}</p>}
        {canEdit && baris.item && !banyak && (
          <button type="button" className="text-xs font-semibold text-blue-700 py-1 hover:underline" aria-label={`Rincian harga ${baris.nama}`} onClick={onRincian}>Ubah rincian</button>
        )}
      </div>
      {!canEdit ? (!banyak && <span className="text-sm font-bold text-slate-800 whitespace-nowrap">{formatRupiah(list[0]?.harga || 0)}</span>) : (
        <>
          {!banyak && (
            <label className={`flex items-center w-36 flex-shrink-0 rounded-lg border bg-white px-2.5 text-sm text-slate-600 focus-within:ring-2 focus-within:ring-blue-300 ${berubah ? 'border-blue-600' : 'border-slate-300'}`}>
              Rp
              <input inputMode="numeric" aria-label={`Harga ${baris.nama}`} placeholder="Belum diisi" autoComplete="off"
                className="w-full min-w-0 bg-transparent py-2.5 pl-1 text-right font-bold text-slate-800 outline-none placeholder:font-medium placeholder:text-slate-500"
                value={nilai ? Number(nilai).toLocaleString('id-ID') : ''}
                onChange={e => onNilai(e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9))} />
            </label>
          )}
          {banyak && <button type="button" className="btn btn-outline p-2.5 text-red-600 flex-shrink-0" aria-label={`Hapus harga ${baris.nama}`} onClick={onHapus}><Trash2 size={14} /></button>}
          {banyak && <button type="button" className="btn btn-outline p-2.5 flex-shrink-0" aria-label={`Rincian harga ${baris.nama}`} onClick={onRincian}><Pencil size={14} /></button>}
        </>
      )}
    </li>
  );
}

// ══════════════════════════════════════════════════════════════
// Tab Daftar Harga: pilih merek dan tipe HP, lalu isi harganya.
// ══════════════════════════════════════════════════════════════
export default function DaftarHargaServis({ canEdit, servicePriceAPI }) {
  const [katalog, setKatalog] = useState({ tipe: [], kerusakan: [] });
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gagal, setGagal] = useState(false);
  const [merek, setMerek] = useState('');
  const [cari, setCari] = useState('');
  const [pilih, setPilih] = useState(null);
  const [draf, setDraf] = useState({}); // { kunciTipe: { kunciBaris: '350000' } }, bertahan saat pindah tipe
  const [tipeBaru, setTipeBaru] = useState([]);
  const [formTipe, setFormTipe] = useState(false);
  const [rincian, setRincian] = useState(null); // { item } atau {} untuk kerusakan baru
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [hapus, setHapus] = useState(null); // baris dengan lebih dari satu harga
  const [saving, setSaving] = useState(false);

  const muat = useCallback(async () => {
    try {
      const [k, r] = await Promise.all([
        // Harga toko tetap bisa dibuka walau katalog gagal dimuat
        canEdit ? katalogServisAPI.daftar().then(x => x.data.data).catch(() => null) : null,
        servicePriceAPI.getAll({}),
      ]);
      if (k) setKatalog(k);
      setPrices((r.data?.data || []).flatMap(g => g.items || []));
      setGagal(false);
    } catch { setGagal(true); }
    finally { setLoading(false); }
  }, [canEdit, servicePriceAPI]);
  useEffect(() => { muat(); }, [muat]);

  const semua = useMemo(() => susunTipe(katalog, prices, tipeBaru), [katalog, prices, tipeBaru]);
  const mereks = useMemo(() => {
    const m = new Map();
    semua.forEach(t => { if (!m.has(t.mk)) m.set(t.mk, t.merek); });
    katalog.tipe.forEach(t => m.set(kunciMerek(t.merek), t.merek)); // penulisan katalog didahulukan
    return [...m.entries()];
  }, [semua, katalog]);
  const merekAktif = mereks.some(([k]) => k === merek) ? merek : mereks[0]?.[0];
  const q = polos(cari);
  const tampil = useMemo(() => semua.filter(t => (q ? polos(t.label).includes(q) : t.mk === merekAktif)), [semua, q, merekAktif]);

  const dipilih = semua.find(t => t.key === pilih);
  const tipe = dipilih || tampil[0]; // layar lebar langsung menampilkan tipe pertama
  const baris = useMemo(() => (tipe ? susunBaris(tipe, katalog.kerusakan) : []), [tipe, katalog]);
  const drafTipe = (tipe && draf[tipe.key]) || {};
  const nilaiAsli = (b) => (b.item ? hargaAwal(b.item) : '');
  const nilai = (b) => drafTipe[b.key] ?? nilaiAsli(b);
  const berubah = baris.filter(b => nilai(b) !== nilaiAsli(b));
  const dihapus = berubah.filter(b => b.item && !nilai(b));

  const isi = (b, v) => setDraf(d => ({ ...d, [tipe.key]: { ...d[tipe.key], [b.key]: v } }));
  const buangDraf = (key) => setDraf(d => { const { [key]: _, ...sisa } = d; return sisa; });
  const adaDraf = (t) => Object.entries(draf[t.key] || {}).some(([k, v]) => {
    const p = t.items.find(x => x._id === k);
    return v !== (p ? hargaAwal(p) : '');
  });

  const simpan = async () => {
    setKonfirmasi(false);
    setSaving(true);
    try {
      await servicePriceAPI.simpanMassal({
        merek: tipe.merek, tipeHP: tipe.tipeHP,
        items: berubah.map(b => ({ id: b.item?._id, jenisKerusakan: b.nama, harga: Number(nilai(b)) || 0 })),
      });
      await muat();
      buangDraf(tipe.key);
      toast.success(`Harga ${tipe.label} disimpan`);
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan'); }
    finally { setSaving(false); }
  };
  const hapusBaris = async () => {
    try {
      await servicePriceAPI.delete(hapus.item._id);
      setHapus(null);
      await muat();
      toast.success('Harga dihapus');
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menghapus'); }
  };
  const kirim = (e) => {
    e.preventDefault();
    if (!berubah.length || saving) return;
    if (dihapus.length) setKonfirmasi(true); else simpan();
  };

  const tambahTipe = ({ tipeHP, merek: m }) => {
    const key = kunciTipe(m, tipeHP);
    if (!semua.some(t => t.key === key)) setTipeBaru(t => [...t, { tipeHP, merek: m }]);
    setCari(''); setMerek(kunciMerek(m)); setPilih(key); setFormTipe(false);
  };

  const teksSimpan = saving ? 'Menyimpan...' : berubah.length ? `Simpan ${berubah.length} perubahan` : 'Simpan harga';

  if (loading) return <Loader />;
  if (gagal) return (
    <div className="card text-center py-8">
      <p className="text-sm text-slate-700 mb-3">Daftar harga gagal dimuat.</p>
      <button className="btn btn-primary mx-auto" onClick={() => { setLoading(true); muat(); }}>Coba lagi</button>
    </div>
  );

  return (
    <div className="min-w-0">
      <div className={`card mb-3 ${dipilih ? 'hidden lg:block' : ''}`}>
        {mereks.length > 0 && (
          <div className="flex gap-2 flex-wrap mb-3" role="group" aria-label="Merek">
            {mereks.map(([k, nama]) => (
              <button key={k} aria-pressed={!q && k === merekAktif} onClick={() => { setMerek(k); setCari(''); setPilih(null); }}
                className={`btn py-2 px-3 text-sm ${!q && k === merekAktif ? 'btn-primary' : 'btn-outline'}`}>{nama}</button>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input pl-9" placeholder="Cari tipe HP" aria-label="Cari tipe HP di semua merek" value={cari}
              onChange={e => { setCari(e.target.value); setPilih(null); }} />
          </div>
          {canEdit && <button className="btn btn-outline py-2 px-3 text-sm flex-shrink-0" onClick={() => setFormTipe(true)}><Plus size={14} /> Tipe lain</button>}
        </div>
      </div>

      {tampil.length === 0 && !dipilih ? (
        <div className="card"><EmptyState message={cari ? 'Tipe HP tidak ditemukan' : 'Belum ada daftar harga'} /></div>
      ) : (
        <div className="grid lg:grid-cols-[270px_1fr] gap-3 items-start">
          <div className={`card !p-2 lg:max-h-[70vh] lg:overflow-y-auto ${dipilih ? 'hidden lg:block' : ''}`}>
            {tampil.map(t => {
              const aktif = t.key === tipe?.key;
              return (
                <button key={t.key} type="button" onClick={() => setPilih(t.key)} aria-current={aktif || undefined}
                  className={`w-full text-left flex items-center gap-2 rounded-lg px-3 py-2.5 text-slate-800 hover:bg-slate-50 ${aktif ? 'lg:bg-blue-600 lg:text-white lg:hover:bg-blue-600' : ''}`}>
                  <span className="flex-1 min-w-0 text-sm font-semibold break-words">{t.label}</span>
                  <span className={`text-xs whitespace-nowrap ${aktif ? 'text-slate-600 lg:text-white' : 'text-slate-600'}`}>
                    {adaDraf(t) ? 'Belum disimpan' : t.items.length ? `${t.items.length} harga` : 'Belum diisi'}
                  </span>
                  <ChevronRight size={15} className="flex-shrink-0 lg:hidden text-slate-500" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {tipe && (
            <form id="form-harga-servis" onSubmit={kirim} className={`card min-w-0 ${dipilih ? '' : 'hidden lg:block'}`}>
              <button type="button" className="btn btn-outline py-2 px-3 text-sm mb-3 lg:hidden" onClick={() => setPilih(null)}><ChevronLeft size={15} /> Kembali</button>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold text-slate-800 break-words">{tipe.label}</h2>
                  {canEdit && <p className="text-xs text-slate-600">Kosongkan yang tidak dikerjakan toko.</p>}
                </div>
                {canEdit && tipe.tipeHP && <button type="button" className="btn btn-outline py-2 px-3 text-sm flex-shrink-0" onClick={() => setRincian({})}><Plus size={14} /> Kerusakan lain</button>}
              </div>
              <ul className={canEdit ? '2xl:grid 2xl:grid-cols-2 2xl:gap-x-8' : ''}>
                {baris.map(b => (
                  <BarisHarga key={b.key} baris={b} nilai={nilai(b)} berubah={berubah.includes(b)} canEdit={canEdit}
                    onNilai={v => isi(b, v)} onRincian={() => setRincian({ item: b.item })} onHapus={() => setHapus(b)} />
                ))}
              </ul>
              {canEdit && (
                <button className="btn btn-primary w-full justify-center py-3 mt-3" disabled={!berubah.length || saving}>{teksSimpan}</button>
              )}
            </form>
          )}
        </div>
      )}

      {/* Di HP daftarnya panjang: tombol simpan ikut terlihat di atas menu bawah selama ada perubahan.
          Lewat portal karena <main> memotong elemen sticky. */}
      {canEdit && dipilih && berubah.length > 0 && createPortal(
        <div className="lg:hidden fixed inset-x-4 z-30" style={{ bottom: 'calc(76px + env(safe-area-inset-bottom, 0px))' }}>
          <button form="form-harga-servis" className="btn btn-primary w-full justify-center py-3 shadow-lg" disabled={saving}>{teksSimpan}</button>
        </div>, document.body)}

      <TipeHPFormModal open={formTipe} onClose={() => setFormTipe(false)} onSubmit={tambahTipe} merekList={mereks.map(m => m[1])}
        merekAwal={mereks.find(([k]) => k === merekAktif)?.[1] || ''} />
      <ServicePriceModal open={!!rincian} editData={rincian?.item} onClose={() => setRincian(null)} servicePriceAPI={servicePriceAPI}
        onSaved={() => {
          if (rincian?.item) setDraf(d => { const { [rincian.item._id]: _, ...sisa } = d[tipe.key] || {}; return { ...d, [tipe.key]: sisa }; });
          muat();
        }}
        merekList={mereks.map(m => m[1])} jenisKerusakanList={katalog.kerusakan.map(k => k.nama)}
        tipeHPList={semua.map(t => t.label)} lockTipeHP={tipe?.tipeHP || null} defaultMerek={tipe?.merek || ''} />
      <ConfirmDialog open={!!hapus} onClose={() => setHapus(null)} onConfirm={hapusBaris} danger
        title="Hapus semua harga ini?" message={`Semua pilihan harga ${hapus?.nama || ''} untuk ${tipe?.label || ''} akan dihapus.`} />
      <ConfirmDialog open={konfirmasi} onClose={() => setKonfirmasi(false)} onConfirm={simpan} danger
        title={`Hapus ${dihapus.length} harga?`} message={`Harga yang dikosongkan akan dihapus: ${dihapus.map(b => b.nama).join(', ')}.`} />
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// Modal Tambah Tipe HP (hanya tipeHP + merek — kerusakan/harga
// ditambahkan belakangan dari halaman detail tipe tersebut).
// ══════════════════════════════════════════════════════════════
function TipeHPFormModal({ open, onClose, onSubmit, merekList, merekAwal }) {
  const [form, setForm]     = useState({ tipeHP: '', merek: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm({ tipeHP: '', merek: merekAwal });
  }, [open, merekAwal]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  function handleSave() {
    const tipeHP = form.tipeHP.trim();
    const merek  = form.merek.trim();
    if (!tipeHP) return toast.error('Tipe HP wajib diisi');
    if (!merek)  return toast.error('Merek wajib diisi');
    setSaving(true);
    try {
      onSubmit?.({ tipeHP, merek });
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Tambah Tipe HP" size="sm">
      <div className="space-y-3">
        <div>
          <label className="label">Tipe HP *</label>
          <input className="input"
            placeholder="Oppo A3s, iPhone 11, Samsung A51..."
            value={form.tipeHP}
            onChange={e => set('tipeHP', e.target.value)}
            autoComplete="off" />
        </div>
        <div>
          <label className="label">Merek *</label>
          <input className="input" list="merekListTambahTipe"
            placeholder="Apple, Samsung, Xiaomi..."
            value={form.merek}
            onChange={e => set('merek', e.target.value)}
            autoComplete="off" />
          <datalist id="merekListTambahTipe">
            {(merekList || []).map(m => <option key={m} value={m} />)}
          </datalist>
        </div>
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end pt-1">
          <button className="btn btn-outline w-full sm:w-auto" onClick={onClose}>Batal</button>
          <button className="btn btn-primary w-full sm:w-auto" onClick={handleSave} disabled={saving}>
            {saving ? 'Menyimpan...' : 'Tambahkan'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════
// Modal Tambah/Edit Daftar Harga
// ══════════════════════════════════════════════════════════════
function ServicePriceModal({ open, onClose, onSaved, editData, tipeHPList, merekList, jenisKerusakanList, lockTipeHP, defaultMerek, servicePriceAPI }) {
  const [form, setForm] = useState({
    tipeHP: '', merek: '', jenisKerusakan: '',
    hargaList: [{ harga: 0, keterangan: '' }],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (editData) {
        const list = toHargaList(editData);
        setForm({
          // Saat edit dari dalam detail tipe tertentu, tipeHP dipaksa ke tipe
          // itu supaya tidak lepas dari konteks grup yang sedang dibuka.
          tipeHP:         lockTipeHP || editData.tipeHP || '',
          merek:          editData.merek          || '',
          jenisKerusakan: editData.jenisKerusakan || '',
          hargaList: list.length > 0
            ? list.map(h => ({ harga: h.harga || 0, keterangan: h.keterangan || '' }))
            : [{ harga: 0, keterangan: '' }],
        });
      } else {
        setForm({
          tipeHP: lockTipeHP || '',
          merek:  defaultMerek || '',
          jenisKerusakan: '',
          hargaList: [{ harga: 0, keterangan: '' }],
        });
      }
    }
  }, [open, editData, lockTipeHP, defaultMerek]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const setHargaRow = (idx, key, val) => setForm(f => ({
    ...f,
    hargaList: f.hargaList.map((h, i) => i === idx ? { ...h, [key]: val } : h),
  }));
  const addHargaRow    = () => setForm(f => ({ ...f, hargaList: [...f.hargaList, { harga: 0, keterangan: '' }] }));
  const removeHargaRow = (idx) => setForm(f => ({
    ...f,
    hargaList: f.hargaList.length <= 1 ? f.hargaList : f.hargaList.filter((_, i) => i !== idx),
  }));

  async function handleSave() {
    if (!form.tipeHP.trim())         return toast.error('Tipe HP wajib diisi');
    if (!form.merek.trim())          return toast.error('Merek wajib diisi');
    if (!form.jenisKerusakan.trim()) return toast.error('Jenis kerusakan wajib diisi');

    const cleanList = form.hargaList
      .map(h => ({ harga: Number(h.harga) || 0, keterangan: (h.keterangan || '').trim() }))
      .filter(h => h.harga > 0);
    if (cleanList.length === 0) return toast.error('Minimal 1 harga wajib diisi');

    setSaving(true);
    try {
      const payload = {
        tipeHP:         form.tipeHP.trim(),
        merek:          form.merek.trim(),
        jenisKerusakan: form.jenisKerusakan.trim(),
        hargaList:      cleanList,
      };
      if (editData) {
        await servicePriceAPI.update(editData._id, payload);
        toast.success('Harga diperbarui');
      } else {
        await servicePriceAPI.create(payload);
        toast.success('Harga ditambahkan');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan');
    } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={editData ? 'Edit Harga' : 'Tambah Harga Baru'} size="sm">
      <div className="space-y-3">
        <div>
          <label className="label">Tipe HP *</label>
          <input
            className={`input ${lockTipeHP ? 'bg-slate-100 cursor-not-allowed text-slate-500' : ''}`}
            list="tipeHPList"
            placeholder="Oppo A3s, iPhone 11, Samsung A51..."
            value={form.tipeHP}
            onChange={e => set('tipeHP', e.target.value)}
            disabled={!!lockTipeHP}
            autoComplete="off"
          />
          <datalist id="tipeHPList">
            {(tipeHPList || []).map(t => <option key={t} value={t} />)}
          </datalist>
          {lockTipeHP && (
            <p className="text-[11px] text-slate-400 mt-1">Terkunci ke tipe HP yang sedang dibuka.</p>
          )}
        </div>
        <div>
          <label className="label">Merek *</label>
          <input className="input" list="merekList" placeholder="Apple, Samsung, Xiaomi..."
            value={form.merek} onChange={e => set('merek', e.target.value)} />
          <datalist id="merekList">
            {(merekList || []).map(m => <option key={m} value={m} />)}
          </datalist>
        </div>
        <div>
          <label className="label">Jenis Kerusakan *</label>
          <input className="input" list="jenisKerusakanList" placeholder="Ganti LCD, Ganti Baterai..."
            value={form.jenisKerusakan} onChange={e => set('jenisKerusakan', e.target.value)} />
          <datalist id="jenisKerusakanList">
            {(jenisKerusakanList || []).map(j => <option key={j} value={j} />)}
          </datalist>
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label !mb-0">Harga *</label>
            <button type="button" onClick={addHargaRow}
              className="btn btn-outline py-1 px-2 text-xs">
              <Plus size={12} /> Tambah Harga
            </button>
          </div>
          <div className="space-y-2">
            {form.hargaList.map((h, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-2 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary-100 text-primary-600 font-semibold text-[10px] flex-shrink-0">
                    {idx + 1}
                  </span>
                  <div className="flex-1">
                    <RupiahInput value={h.harga} onChange={v => setHargaRow(idx, 'harga', v)} />
                  </div>
                  {form.hargaList.length > 1 && (
                    <button type="button" onClick={() => removeHargaRow(idx)}
                      className="btn btn-outline py-1.5 px-2 text-xs text-red-500 flex-shrink-0"
                      title="Hapus harga">
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <input className="input !py-1.5 text-xs"
                  placeholder="Keterangan (misal: original, OEM, aftermarket...)"
                  value={h.keterangan}
                  onChange={e => setHargaRow(idx, 'keterangan', e.target.value)} />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end pt-1">
          <button className="btn btn-outline w-full sm:w-auto" onClick={onClose}>Batal</button>
          <button className="btn btn-primary w-full sm:w-auto" onClick={handleSave} disabled={saving}>
            {saving ? 'Menyimpan...' : editData ? 'Simpan Perubahan' : 'Tambahkan'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

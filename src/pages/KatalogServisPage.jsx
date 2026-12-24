import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { katalogServisAPI } from '../services/api';
import { ConfirmDialog, EmptyState, Loader, Modal, PageHeader } from '../components/UI';

const pesanGagal = (err) => err.response?.data?.message || 'Gagal menyimpan';

function Daftar({ rows, awalan = '', kosong, onUbah, onHapus }) {
  if (!rows.length) return <EmptyState message={kosong} />;
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-700">
      {rows.map(r => (
        <li key={r._id} className="flex items-center gap-2 py-1.5">
          <span className="flex-1 min-w-0 text-sm font-semibold text-slate-800 dark:text-slate-100 break-words">{awalan}{r.nama}</span>
          <button className="btn btn-outline p-2.5" aria-label={`Ubah ${awalan}${r.nama}`} onClick={() => onUbah(r)}><Pencil size={14} /></button>
          <button className="btn btn-outline p-2.5 text-red-600" aria-label={`Hapus ${awalan}${r.nama}`} onClick={() => onHapus(r)}><Trash2 size={14} /></button>
        </li>
      ))}
    </ul>
  );
}

// Tambah banyak nama sekaligus, satu baris satu nama.
function ModalTambah({ jenis, merekAwal, mereks, onClose, onSelesai }) {
  const [merek, setMerek] = useState(merekAwal);
  const [nama, setNama] = useState('');
  const [proses, setProses] = useState(false);
  const tipe = jenis === 'tipe';
  const simpan = async (e) => {
    e.preventDefault();
    const daftar = nama.split('\n').map(s => s.trim()).filter(Boolean);
    if (tipe && !merek.trim()) return toast.error('Isi mereknya dulu');
    if (!daftar.length) return toast.error('Isi namanya dulu');
    setProses(true);
    try {
      const { data } = await katalogServisAPI.tambah({ jenis, merek: merek.trim(), nama: daftar });
      const { ditambah, dilewati } = data.data;
      toast.success(`${ditambah} ditambahkan${dilewati ? `, ${dilewati} sudah ada` : ''}`);
      onSelesai(merek.trim());
    } catch (err) { toast.error(pesanGagal(err)); setProses(false); }
  };
  return (
    <Modal open onClose={onClose} title={tipe ? 'Tambah tipe HP' : 'Tambah kerusakan'} size="sm">
      <form onSubmit={simpan} className="space-y-3">
        {tipe && (
          <div>
            <label className="label" htmlFor="kat-merek">Merek</label>
            <input id="kat-merek" className="input" list="kat-mereks" maxLength={30} autoComplete="off" value={merek} onChange={e => setMerek(e.target.value)} />
            <datalist id="kat-mereks">{mereks.map(m => <option key={m} value={m} />)}</datalist>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">Ketik nama baru untuk menambah merek.</p>
          </div>
        )}
        <div>
          <label className="label" htmlFor="kat-nama">{tipe ? 'Tipe HP, satu baris satu tipe' : 'Kerusakan, satu baris satu nama'}</label>
          <textarea id="kat-nama" className="input" rows={5} placeholder={tipe ? 'A12\nA16' : 'Ganti LCD\nGanti baterai'} value={nama} onChange={e => setNama(e.target.value)} />
          {tipe && <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">Tulis tanpa nama merek.</p>}
        </div>
        <button className="btn btn-primary w-full justify-center" disabled={proses}>{proses ? 'Menyimpan...' : 'Tambahkan'}</button>
      </form>
    </Modal>
  );
}

function ModalUbah({ item, onClose, onSelesai }) {
  const [nama, setNama] = useState(item.nama);
  const [proses, setProses] = useState(false);
  const simpan = async (e) => {
    e.preventDefault();
    if (!nama.trim()) return toast.error('Nama wajib diisi');
    setProses(true);
    try { await katalogServisAPI.ubah(item._id, { nama: nama.trim() }); toast.success('Nama diubah'); onSelesai(); }
    catch (err) { toast.error(pesanGagal(err)); setProses(false); }
  };
  return (
    <Modal open onClose={onClose} title={item.jenis === 'tipe' ? `Ubah tipe ${item.merek}` : 'Ubah kerusakan'} size="sm">
      <form onSubmit={simpan} className="space-y-3">
        <div>
          <label className="label" htmlFor="kat-ubah">Nama</label>
          <input id="kat-ubah" className="input" maxLength={60} value={nama} onChange={e => setNama(e.target.value)} />
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">Harga yang sudah diisi toko tetap tersimpan dengan nama lama.</p>
        </div>
        <button className="btn btn-primary w-full justify-center" disabled={proses}>{proses ? 'Menyimpan...' : 'Simpan'}</button>
      </form>
    </Modal>
  );
}

// Super Admin: merek, tipe HP, dan kerusakan yang tampil di Daftar Harga semua toko.
export default function KatalogServisPage() {
  const [data, setData] = useState({ tipe: [], kerusakan: [] });
  const [loading, setLoading] = useState(true);
  const [gagal, setGagal] = useState(false);
  const [merek, setMerek] = useState('');
  const [tambah, setTambah] = useState(null);
  const [ubah, setUbah] = useState(null);
  const [hapus, setHapus] = useState(null);
  const [mengisi, setMengisi] = useState(false);

  const muat = useCallback(async () => {
    try { setData((await katalogServisAPI.daftar()).data.data); setGagal(false); }
    catch { setGagal(true); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const mereks = useMemo(() => [...new Set(data.tipe.map(t => t.merek))], [data.tipe]);
  const aktif = mereks.find(m => m.toLowerCase() === merek.toLowerCase()) || mereks[0] || '';
  const tipe = data.tipe.filter(t => t.merek === aktif);
  const kosong = !data.tipe.length && !data.kerusakan.length;

  const isiAwal = async () => {
    setMengisi(true);
    try { const r = await katalogServisAPI.isiAwal(); toast.success(`${r.data.data.ditambah} nama dimasukkan`); await muat(); }
    catch (err) { toast.error(pesanGagal(err)); }
    finally { setMengisi(false); }
  };
  const lakukanHapus = async () => {
    try { await katalogServisAPI.hapus(hapus._id); toast.success('Dihapus dari katalog'); setHapus(null); muat(); }
    catch (err) { toast.error(pesanGagal(err)); }
  };

  return (
    <div className="animate-fade-in-up pb-24 lg:pb-0">
      <PageHeader title="Katalog Servis" subtitle="Tipe HP dan kerusakan untuk Daftar Harga semua toko" />
      {loading ? <Loader /> : gagal ? (
        <div className="card text-center py-8">
          <p className="text-sm text-slate-700 dark:text-slate-200 mb-3">Katalog gagal dimuat.</p>
          <button className="btn btn-primary mx-auto" onClick={muat}>Coba lagi</button>
        </div>
      ) : (
        <>
          {kosong && (
            <div className="card mb-4">
              <p className="font-bold text-slate-800 dark:text-slate-100">Katalog masih kosong</p>
              <p className="text-sm text-slate-700 dark:text-slate-200 mt-1 mb-3">Isi dengan merek, tipe HP, dan kerusakan yang umum, lalu sesuaikan. Setelah diisi, langsung tampil di semua toko.</p>
              <button className="btn btn-primary" onClick={isiAwal} disabled={mengisi}>{mengisi ? 'Mengisi...' : 'Isi daftar awal'}</button>
            </div>
          )}
          <div className="grid lg:grid-cols-2 gap-4 items-start">
            <section className="card min-w-0">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-bold text-slate-800 dark:text-slate-100">Tipe HP ({data.tipe.length})</h2>
                <button className="btn btn-primary py-2 px-3 text-sm" onClick={() => setTambah('tipe')}><Plus size={14} /> Tipe HP</button>
              </div>
              <div className="flex gap-2 flex-wrap mb-2">
                {mereks.map(m => (
                  <button key={m} aria-pressed={m === aktif} onClick={() => setMerek(m)} className={`btn py-2 px-3 text-sm ${m === aktif ? 'btn-primary' : 'btn-outline'}`}>{m}</button>
                ))}
              </div>
              <Daftar rows={tipe} awalan={`${aktif} `} kosong="Belum ada tipe HP" onUbah={setUbah} onHapus={setHapus} />
            </section>
            <section className="card min-w-0">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="font-bold text-slate-800 dark:text-slate-100">Kerusakan ({data.kerusakan.length})</h2>
                <button className="btn btn-primary py-2 px-3 text-sm" onClick={() => setTambah('kerusakan')}><Plus size={14} /> Kerusakan</button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-1">Berlaku untuk semua merek.</p>
              <Daftar rows={data.kerusakan} kosong="Belum ada kerusakan" onUbah={setUbah} onHapus={setHapus} />
            </section>
          </div>
        </>
      )}
      {tambah && <ModalTambah jenis={tambah} merekAwal={aktif} mereks={mereks} onClose={() => setTambah(null)}
        onSelesai={(m) => { if (tambah === 'tipe') setMerek(m); setTambah(null); muat(); }} />}
      {ubah && <ModalUbah item={ubah} onClose={() => setUbah(null)} onSelesai={() => { setUbah(null); muat(); }} />}
      <ConfirmDialog open={!!hapus} onClose={() => setHapus(null)} onConfirm={lakukanHapus} danger
        title={`Hapus ${[hapus?.merek, hapus?.nama].filter(Boolean).join(' ')}?`}
        message="Tidak akan muncul lagi sebagai pilihan di toko. Harga yang sudah diisi toko tetap ada." />
    </div>
  );
}

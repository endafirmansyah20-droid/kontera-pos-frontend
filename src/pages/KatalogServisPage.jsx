import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { katalogServisAPI } from '../services/api';
import { ConfirmDialog, Modal } from '../components/UI';
import { Cari, DaftarRincian, Halaman, Hero, JudulRincian, Muat, REDUP, TEKS, TombolHero, pesanGagal, usePilihan } from '../components/Superadmin';

const KERUSAKAN = 'kerusakan'; // baris pertama di daftar, berdampingan dengan merek

const Kotak = ({ rows, onUbah, onHapus }) => (
  <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2 mt-4">
    {rows.map(r => (
      <li key={r._id} className="flex items-center rounded-xl bg-sky-50 dark:bg-slate-700/60 pl-3.5 pr-1 py-1">
        <span className={`flex-1 min-w-0 text-sm font-bold break-words ${TEKS}`}>{r.nama}</span>
        <button type="button" className={`p-2.5 ${REDUP}`} aria-label={`Ubah ${r.nama}`} onClick={() => onUbah(r)}><Pencil size={15} /></button>
        <button type="button" className="p-2.5 text-red-700 dark:text-red-400" aria-label={`Hapus ${r.nama}`} onClick={() => onHapus(r)}><Trash2 size={15} /></button>
      </li>
    ))}
  </ul>
);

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
      onSelesai();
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
            <p className="text-xs text-slate-600 mt-1">Ketik nama baru untuk menambah merek.</p>
          </div>
        )}
        <div>
          <label className="label" htmlFor="kat-nama">{tipe ? 'Tipe HP, satu baris satu tipe' : 'Kerusakan, satu baris satu nama'}</label>
          <textarea id="kat-nama" className="input" rows={5} placeholder={tipe ? 'A12\nA16' : 'Ganti LCD\nGanti baterai'} value={nama} onChange={e => setNama(e.target.value)} />
          {tipe && <p className="text-xs text-slate-600 mt-1">Tulis tanpa nama merek.</p>}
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
          <p className="text-xs text-slate-600 mt-1">Harga yang sudah diisi toko tetap tersimpan dengan nama lama.</p>
        </div>
        <button className="btn btn-primary w-full justify-center" disabled={proses}>{proses ? 'Menyimpan...' : 'Simpan'}</button>
      </form>
    </Modal>
  );
}

// Super Admin: merek, tipe HP, dan kerusakan yang tampil di Daftar Harga semua toko.
export default function KatalogServisPage() {
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [cari, setCari] = useState('');
  const [tambah, setTambah] = useState(null);
  const [ubah, setUbah] = useState(null);
  const [hapus, setHapus] = useState(null);
  const [mengisi, setMengisi] = useState(false);

  const muat = useCallback(async () => {
    setGagal(false);
    try { setData((await katalogServisAPI.daftar()).data.data); } catch { setGagal(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const mereks = useMemo(() => [...new Set((data?.tipe || []).map(t => t.merek))], [data]);
  const kata = cari.trim().toLowerCase();
  const cocok = (r) => !kata || `${r.merek || ''} ${r.nama}`.toLowerCase().includes(kata);
  const baris = (id, judul, isi, satuan) => ({ id, judul, isi, sub: kata ? isi.slice(0, 4).map(r => r.nama).join(', ') + (isi.length > 4 ? ', ...' : '') : `${isi.length} ${satuan}` });
  const rows = !data ? [] : [
    baris(KERUSAKAN, 'Kerusakan', data.kerusakan.filter(cocok), 'jenis, untuk semua merek'),
    ...mereks.map(m => baris(m, m, data.tipe.filter(t => t.merek === m && cocok(t)), 'tipe')),
  ].filter(r => !kata || r.isi.length);
  const pilihan = usePilihan(rows);
  const r = pilihan.terpilih;
  if (!data) return <Muat gagal={gagal} onUlang={muat} />;

  const isiAwal = async () => {
    setMengisi(true);
    try { const h = await katalogServisAPI.isiAwal(); toast.success(`${h.data.data.ditambah} nama dimasukkan`); await muat(); }
    catch (err) { toast.error(pesanGagal(err)); }
    finally { setMengisi(false); }
  };
  const lakukanHapus = async () => {
    try { await katalogServisAPI.hapus(hapus._id); toast.success('Dihapus dari katalog'); setHapus(null); muat(); }
    catch (err) { toast.error(pesanGagal(err)); }
  };

  return (
    <Halaman>
      <div className={pilihan.buka ? 'hidden lg:block' : ''}>
        <Hero label="Katalog servis untuk semua toko" judul={`${data.tipe.length} tipe HP`} angka={[[mereks.length, 'merek'], [data.kerusakan.length, 'kerusakan']]}>
          <TombolHero onClick={() => setTambah('tipe')}><Plus size={16} /> Tipe HP</TombolHero>
          <TombolHero onClick={() => setTambah(KERUSAKAN)}><Plus size={16} /> Kerusakan</TombolHero>
        </Hero>
        {!data.tipe.length && !data.kerusakan.length && (
          <div className="card mb-4">
            <p className={`font-bold ${TEKS}`}>Katalog masih kosong</p>
            <p className={`text-sm mt-1 mb-3 ${REDUP}`}>Isi dengan merek, tipe HP, dan kerusakan yang umum, lalu sesuaikan. Setelah diisi, langsung tampil di semua toko.</p>
            <button type="button" className="btn btn-primary" onClick={isiAwal} disabled={mengisi}>{mengisi ? 'Mengisi...' : 'Isi daftar awal'}</button>
          </div>
        )}
      </div>
      <DaftarRincian rows={rows} pilihan={pilihan} kosong="Tidak ada yang cocok" atas={<Cari nilai={cari} onUbah={setCari} teks="Cari tipe HP atau kerusakan" />}>
        {r && (
          <>
            <JudulRincian judul={r.judul} sub={kata ? `${r.isi.length} cocok dengan "${cari.trim()}"` : r.sub}
              kanan={<button type="button" className="btn btn-primary" onClick={() => setTambah(r.id === KERUSAKAN ? KERUSAKAN : 'tipe')}><Plus size={15} /> Tambah</button>} />
            <Kotak rows={r.isi} onUbah={setUbah} onHapus={setHapus} />
          </>
        )}
      </DaftarRincian>
      {tambah && <ModalTambah jenis={tambah} merekAwal={r && r.id !== KERUSAKAN ? r.id : ''} mereks={mereks} onClose={() => setTambah(null)} onSelesai={() => { setTambah(null); muat(); }} />}
      {ubah && <ModalUbah item={ubah} onClose={() => setUbah(null)} onSelesai={() => { setUbah(null); muat(); }} />}
      <ConfirmDialog open={!!hapus} onClose={() => setHapus(null)} onConfirm={lakukanHapus}
        title={`Hapus ${[hapus?.merek, hapus?.nama].filter(Boolean).join(' ')}?`}
        message="Tidak akan muncul lagi sebagai pilihan di toko. Harga yang sudah diisi toko tetap ada." />
    </Halaman>
  );
}

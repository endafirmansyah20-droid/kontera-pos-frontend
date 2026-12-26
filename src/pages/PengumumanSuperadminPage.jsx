import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { pengumumanAPI } from '../services/api';
import { ConfirmDialog, Modal } from '../components/UI';
import { formatDateTime } from '../utils/helpers';
import { DaftarRincian, Halaman, Hero, JudulRincian, Muat, TEKS, TombolHero, kapan, pesanGagal, usePilihan } from '../components/Superadmin';

const PERAN = [['owner', 'Owner'], ['admin', 'Admin'], ['karyawan', 'Karyawan']];
const tujuanTeks = (p) => (p.peran.length === PERAN.length ? 'Semua pengguna' : PERAN.filter(([k]) => p.peran.includes(k)).map(([, l]) => l).join(', '));
const bacaTeks = (p) => (p.jumlahTujuan ? `${p.jumlahBaca} dari ${p.jumlahTujuan} sudah baca` : 'Tidak ada penerima');

function ModalTulis({ onClose, onSelesai }) {
  const [tujuan, setTujuan] = useState([]); // kosong = semua
  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [ajakan, setAjakan] = useState(false);
  const [versi, setVersi] = useState('');
  const [proses, setProses] = useState(false);
  const kirim = async (e) => {
    e.preventDefault();
    if (!judul.trim() || !isi.trim()) return toast.error('Isi judul dan isi pengumuman dulu');
    if (ajakan && !versi.trim()) return toast.error('Isi versi aplikasi terbaru dulu');
    setProses(true);
    try {
      await pengumumanAPI.kirim({ judul, isi, peran: tujuan, versiApk: ajakan ? versi : '' });
      toast.success('Pengumuman terkirim');
      onSelesai();
    } catch (err) { toast.error(pesanGagal(err, 'Pengumuman gagal terkirim')); setProses(false); }
  };
  const pil = (aktif, onClick, teks) => (
    <button key={teks} type="button" aria-pressed={aktif} onClick={onClick}
      className={`rounded-xl border px-3.5 py-2.5 text-sm font-bold ${aktif ? 'bg-sky-100 border-sky-700 text-sky-800' : 'bg-white border-slate-300 text-slate-700'}`}>{teks}</button>
  );
  return (
    <Modal open onClose={onClose} title="Tulis pengumuman">
      <form onSubmit={kirim}>
        <span className="label" id="label-tujuan">Kirim ke</span>
        <div className="flex flex-wrap gap-2 mb-4" role="group" aria-labelledby="label-tujuan">
          {pil(!tujuan.length, () => setTujuan([]), 'Semua pengguna')}
          {PERAN.map(([k, l]) => pil(tujuan.includes(k), () => setTujuan(t => (t.includes(k) ? t.filter(x => x !== k) : [...t, k])), l))}
        </div>
        <label className="label" htmlFor="judul-pengumuman">Judul</label>
        <input id="judul-pengumuman" className="input mb-4" maxLength={100} value={judul} onChange={e => setJudul(e.target.value)} placeholder="Misalnya: Versi baru KonterA" />
        <label className="label" htmlFor="isi-pengumuman">Isi</label>
        <textarea id="isi-pengumuman" className="input" rows={4} maxLength={1000} value={isi} onChange={e => setIsi(e.target.value)} placeholder="Tulis pengumuman" />
        <label className="flex items-center gap-3 py-3 text-sm font-bold text-slate-800">
          <input type="checkbox" className="w-5 h-5" checked={ajakan} onChange={e => setAjakan(e.target.checked)} /> Ajakan memperbarui aplikasi
        </label>
        {ajakan && (
          <>
            <label className="label" htmlFor="versi-apk">Versi aplikasi terbaru</label>
            <input id="versi-apk" className="input" inputMode="decimal" value={versi} onChange={e => setVersi(e.target.value)} placeholder="Misalnya 1.2" />
            <p className="text-sm text-slate-600 mt-1.5">Pastikan APK versi ini sudah ada di kontera.id. HP dengan versi lebih lama akan melihat pita Perbarui.</p>
          </>
        )}
        <button className="btn btn-primary w-full justify-center mt-3" disabled={proses}>{proses ? 'Mengirim...' : 'Kirim pengumuman'}</button>
      </form>
    </Modal>
  );
}

// Super Admin: pengumuman untuk semua pengguna KonterA. Halaman Owner ada di KirimPengumumanPage.
export default function PengumumanSuperadminPage() {
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [tulis, setTulis] = useState(false);
  const [hapus, setHapus] = useState(null);
  const [proses, setProses] = useState(false);

  const muat = useCallback(async () => {
    setGagal(false);
    try { setData((await pengumumanAPI.terkirim()).data.data); } catch { setGagal(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const rows = (data || []).map(p => ({ ...p, id: p._id, judul: p.judul, isiPesan: p.isi, sub: `${tujuanTeks(p)}, ${kapan(p.createdAt).toLowerCase()}. ${bacaTeks(p)}` }));
  const pilihan = usePilihan(rows);
  const p = pilihan.terpilih;
  if (!data) return <Muat gagal={gagal} onUlang={muat} />;

  const jalankanHapus = async () => {
    setProses(true);
    try { await pengumumanAPI.hapus(hapus._id); toast.success('Pengumuman dihapus'); setHapus(null); pilihan.pilih(null); muat(); }
    catch (err) { toast.error(pesanGagal(err, 'Gagal menghapus')); }
    finally { setProses(false); }
  };

  return (
    <Halaman>
      <div className={pilihan.buka ? 'hidden lg:block' : ''}>
        <Hero label={data[0] ? `Pengumuman terakhir: ${data[0].judul}` : 'Pengumuman'} judul={data[0] ? bacaTeks(data[0]) : 'Belum ada pengumuman'}>
          <TombolHero onClick={() => setTulis(true)}><Plus size={16} /> Tulis pengumuman</TombolHero>
        </Hero>
      </div>
      {rows.length > 0 && (
        <DaftarRincian rows={rows} pilihan={pilihan}>
          {p && (
            <>
              <JudulRincian judul={p.judul} sub={`${tujuanTeks(p)}, ${formatDateTime(p.createdAt)}${p.versiApk ? `, versi ${p.versiApk}` : ''}`} />
              <p className={`text-sm whitespace-pre-wrap break-words my-4 ${TEKS}`}>{p.isiPesan}</p>
              <p className={`text-sm font-bold ${TEKS}`}>{bacaTeks(p)}</p>
              <div className="h-3 rounded-full bg-sky-100 dark:bg-slate-700 overflow-hidden mt-2 mb-5"><div className="h-full bg-sky-600" style={{ width: `${p.jumlahTujuan ? (p.jumlahBaca / p.jumlahTujuan) * 100 : 0}%` }} /></div>
              <button type="button" className="btn btn-outline !text-red-700 dark:!text-red-400" onClick={() => setHapus(p)}><Trash2 size={15} /> Hapus pengumuman</button>
            </>
          )}
        </DaftarRincian>
      )}
      {tulis && <ModalTulis onClose={() => setTulis(false)} onSelesai={() => { setTulis(false); muat(); }} />}
      <ConfirmDialog open={!!hapus} onClose={() => setHapus(null)} onConfirm={jalankanHapus} loading={proses} title="Hapus pengumuman?" message={`"${hapus?.judul}" akan hilang dari lonceng semua penerima.`} />
    </Halaman>
  );
}

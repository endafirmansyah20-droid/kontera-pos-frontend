import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { pengumumanAPI } from '../services/api';
import { Loader, Modal } from '../components/UI';
import { formatDateTime } from '../utils/helpers';
import { CARD_BG, PANEL_STYLE } from '../utils/ownerTheme';

function Pil({ aktif, onClick, children }) {
  return (
    <button type="button" aria-pressed={aktif} onClick={onClick}
      className={`rounded-xl border px-3.5 py-2.5 text-sm font-bold ${aktif ? 'bg-pink-50' : 'bg-white border-slate-300 text-slate-700'}`}
      style={aktif ? { borderColor: '#8b1a6b', color: '#8b1a6b' } : undefined}>
      {children}
    </button>
  );
}

const tujuanTeks = (p) => (p.semuaCabang ? 'Semua cabang' : p.namaCabang.join(', ') || 'Cabang sudah dihapus');

// Owner → admin & karyawan tokonya. Halaman superadmin ada di PengumumanSuperadminPage.
export default function KirimPengumumanPage() {
  const [cabangs, setCabangs] = useState([]);
  const [tujuan, setTujuan] = useState([]); // kosong = semua
  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [proses, setProses] = useState(false);
  const [terkirim, setTerkirim] = useState(null); // null = memuat
  const [gagal, setGagal] = useState(false);
  const [hapus, setHapus] = useState(null);

  const muat = useCallback(async () => {
    setGagal(false);
    try {
      const { data } = await pengumumanAPI.terkirim();
      setTerkirim(data.data);
      setCabangs(data.cabang);
    } catch { setGagal(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const pilihan = cabangs.map(c => [c._id, c.nama]);
  const ubahTujuan = (k) => setTujuan(t => (t.includes(k) ? t.filter(x => x !== k) : [...t, k]));

  const kirim = async (e) => {
    e.preventDefault();
    if (!judul.trim() || !isi.trim()) return toast.error('Isi judul dan isi pengumuman dulu');
    setProses(true);
    try {
      await pengumumanAPI.kirim({ judul, isi, cabang: tujuan });
      toast.success('Pengumuman terkirim');
      setJudul(''); setIsi(''); setTujuan([]);
      muat();
    } catch (err) { toast.error(err.response?.data?.message || 'Pengumuman gagal terkirim'); }
    finally { setProses(false); }
  };

  const jalankanHapus = async () => {
    setProses(true);
    try {
      await pengumumanAPI.hapus(hapus._id);
      toast.success('Pengumuman dihapus');
      setHapus(null);
      muat();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menghapus'); }
    finally { setProses(false); }
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto pb-24 lg:pb-0">
      <form style={PANEL_STYLE} onSubmit={kirim}>
        <h1 className="text-lg font-bold text-slate-800">Pengumuman</h1>
        <p className="text-sm text-slate-600 mb-4">Kirim ke admin dan karyawan toko Anda</p>

        <span className="label" id="label-tujuan">Kirim ke</span>
        <div className="flex flex-wrap gap-2 mb-4" role="group" aria-labelledby="label-tujuan">
          <Pil aktif={!tujuan.length} onClick={() => setTujuan([])}>Semua cabang</Pil>
          {pilihan.map(([k, label]) => <Pil key={k} aktif={tujuan.includes(k)} onClick={() => ubahTujuan(k)}>{label}</Pil>)}
        </div>

        <label className="label" htmlFor="judul-pengumuman">Judul</label>
        <input id="judul-pengumuman" className="input mb-4" maxLength={100} value={judul} onChange={e => setJudul(e.target.value)}
          placeholder="Misalnya: Besok buka lebih pagi" />
        <label className="label" htmlFor="isi-pengumuman">Isi</label>
        <textarea id="isi-pengumuman" className="input" rows={4} maxLength={1000} value={isi} onChange={e => setIsi(e.target.value)} placeholder="Tulis pengumuman" />

        <button className="btn btn-primary w-full justify-center mt-4" disabled={proses}>{proses ? 'Memproses…' : 'Kirim pengumuman'}</button>
      </form>

      <div style={PANEL_STYLE}>
        <h2 className="text-base font-bold text-slate-800 mb-3">Sudah dikirim</h2>
        {gagal ? (
          <p className="text-sm text-slate-700">Gagal dimuat. <button type="button" className="font-bold text-blue-700 underline" onClick={muat}>Coba lagi</button></p>
        ) : !terkirim ? <Loader /> : terkirim.length === 0 ? (
          <p className="text-sm text-slate-600 text-center py-6">Belum ada pengumuman</p>
        ) : (
          <div className="space-y-3">
            {terkirim.map(p => (
              <div key={p._id} className="rounded-xl border border-slate-200 p-4" style={{ background: CARD_BG }}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-slate-800 break-words min-w-0">{p.judul}</p>
                  <button type="button" onClick={() => setHapus(p)} aria-label={`Hapus pengumuman ${p.judul}`}
                    className="w-10 h-10 -mt-2 -mr-2 flex items-center justify-center rounded-lg text-red-700 hover:bg-red-50 flex-shrink-0"><Trash2 size={18} /></button>
                </div>
                <p className="text-xs text-slate-600">{tujuanTeks(p)} · {formatDateTime(p.createdAt)}</p>
                <p className="text-sm text-slate-800 mt-2 whitespace-pre-wrap break-words">{p.isi}</p>
                <div className="mt-3 pt-3 border-t border-pink-200 text-sm text-slate-700 space-y-1">
                  <p className="font-bold text-slate-800">{p.jumlahTujuan ? `${p.jumlahBaca} dari ${p.jumlahTujuan} sudah baca` : 'Tidak ada penerima'}</p>
                  {p.sudah?.length > 0 && <p className="break-words"><b>Sudah:</b> {p.sudah.join(', ')}</p>}
                  {p.belum?.length > 0 && <p className="break-words"><b>Belum:</b> {p.belum.join(', ')}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={!!hapus} onClose={() => setHapus(null)} title="Hapus pengumuman?" size="sm">
        <p className="text-sm text-slate-700 mb-4">"{hapus?.judul}" akan hilang dari lonceng semua penerima.</p>
        <div className="flex gap-3">
          <button className="btn btn-outline flex-1 justify-center" onClick={() => setHapus(null)}>Batal</button>
          <button className="btn btn-danger flex-1 justify-center" disabled={proses} onClick={jalankanHapus}>Hapus</button>
        </div>
      </Modal>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { ownerAPI } from '../services/api';
import { Modal } from './UI';

// Owner memindahkan karyawan ke cabang lain miliknya. Yang dipindah hanya tempat kerjanya;
// riwayat transaksi dan absen lama tetap tercatat di cabang lama.
export default function PindahCabang({ karyawan, onTutup, onPindah }) {
  const [cabang, setCabang] = useState(null);
  const [tujuan, setTujuan] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const asal = karyawan.cabang;

  useEffect(() => {
    api.get('/owner/dashboard')
      .then(r => setCabang((r.data.data?.subscriptions || [])
        .filter(s => ['aktif', 'gratis'].includes(s.status) && s.cabang && s.cabang.isActive !== false && s.cabang._id !== asal?._id)
        .map(s => s.cabang)))
      .catch(() => { toast.error('Gagal memuat daftar cabang'); setCabang([]); });
  }, [asal?._id]);

  const simpan = async (e) => {
    e.preventDefault();
    setSibuk(true);
    try {
      await ownerAPI.updateUser(karyawan._id, { cabangId: tujuan });
      toast.success(`${karyawan.name} pindah ke ${cabang.find(c => c._id === tujuan).nama}`);
      onPindah();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memindahkan, coba lagi');
      setSibuk(false);
    }
  };

  return (
    <Modal open onClose={onTutup} title={`Pindahkan ${karyawan.name}`} size="sm">
      {!cabang ? <Loader2 className="animate-spin mx-auto text-blue-600" /> : cabang.length === 0 ? (
        <p className="text-sm text-slate-600">Belum ada cabang aktif lain untuk tujuan pindah.</p>
      ) : (
        <form onSubmit={simpan}>
          <div className="flex items-end gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <span className="label">Dari</span>
              <p className="text-sm font-bold text-slate-800 break-words py-2.5">{asal?.nama || 'Belum ada cabang'}</p>
            </div>
            <ArrowRight size={18} className="text-slate-500 flex-shrink-0 mb-3" />
            <label className="flex-1 min-w-0">
              <span className="label">Ke cabang</span>
              <select className="input" value={tujuan} required onChange={e => setTujuan(e.target.value)}>
                <option value="">Pilih</option>
                {cabang.map(c => <option key={c._id} value={c._id}>{c.nama}</option>)}
              </select>
            </label>
          </div>
          <ul className="list-disc pl-4 space-y-1.5 text-sm text-slate-600 mb-5">
            <li>Berlaku saat itu juga. Setelah pindah, yang terlihat hanya data cabang baru.</li>
            <li>Transaksi dan absen yang lama tetap tercatat di cabang lama.</li>
            <li>Slip gaji bulan ini ikut ke cabang baru, dan jumlah hari masuknya tidak berkurang.</li>
            <li>Kalau hari ini sudah absen masuk, pindahkan setelah absen pulang. Lokasi absen langsung mengikuti cabang baru.</li>
          </ul>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn btn-outline justify-center" onClick={onTutup}>Batal</button>
            <button type="submit" className="btn btn-primary justify-center" disabled={!tujuan || sibuk}>{sibuk ? 'Memindahkan...' : 'Pindahkan'}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

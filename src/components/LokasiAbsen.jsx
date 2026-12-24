import React, { useState } from 'react';
import { ExternalLink, Loader2, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { ownerAPI } from '../services/api';
import { getGPS } from '../utils/gps';
import { CARD_BG } from '../utils/ownerTheme';
import { ConfirmDialog } from './UI';

// Titik toko yang meleset jauh membuat karyawan di toko ikut ditolak.
const MELESET_MAKS = 50;

// Panel di halaman detail cabang: titik toko dan jarak absen terjauh.
export default function LokasiAbsen({ cabang }) {
  const [lokasi, setLokasi] = useState(cabang.lokasi);
  const [radius, setRadius] = useState(cabang.radiusAbsen || 50);
  const [isian, setIsian] = useState(String(cabang.radiusAbsen || 50));
  const [proses, setProses] = useState(''); // 'gps' | 'radius' | 'hapus'
  const [calon, setCalon] = useState(null); // hasil GPS yang menunggu persetujuan Owner
  const [tanyaHapus, setTanyaHapus] = useState(false);
  const ada = lokasi?.lat != null;

  const simpan = async (jenis, isi) => {
    setProses(jenis);
    try {
      const { data } = await ownerAPI.setLokasiCabang(cabang._id, isi);
      setLokasi(data.data.lokasi); setRadius(data.data.radiusAbsen); setIsian(String(data.data.radiusAbsen));
      toast.success(data.message);
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan'); }
    setProses(''); setCalon(null); setTanyaHapus(false);
  };

  const ambil = async () => {
    setProses('gps');
    try {
      const g = await getGPS();
      if (g.akurasi > MELESET_MAKS) toast.error(`Lokasi belum tepat, bisa meleset ${Math.round(g.akurasi).toLocaleString('id-ID')} meter. Pakai HP, berdiri di dekat pintu toko, lalu coba lagi.`, { duration: 8000 });
      else setCalon(g);
    } catch (err) { toast.error(err.message); }
    setProses('');
  };

  const simpanRadius = (e) => {
    e.preventDefault();
    const n = Number(isian);
    if (!(n >= 20 && n <= 1000)) return toast.error('Jarak harus 20 sampai 1000 meter');
    return simpan('radius', { radius: n });
  };

  return (
    <div className="rounded-xl border border-slate-200 p-4" style={{ background: CARD_BG }}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1 min-w-0">
          {ada ? (
            <>
              <p className="text-sm font-bold text-slate-800">Karyawan hanya bisa absen paling jauh {radius} meter dari toko</p>
              <a href={`https://www.google.com/maps?q=${lokasi.lat},${lokasi.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 mt-1">Lihat titik toko di peta <ExternalLink size={13} /></a>
            </>
          ) : (
            <>
              <p className="text-sm font-bold" style={{ color: '#92400e' }}>Belum disimpan, karyawan bisa absen dari mana saja</p>
              <p className="text-sm text-slate-600 mt-0.5">Tekan tombol ini dari HP saat Anda sedang berada di toko.</p>
            </>
          )}
        </div>
        <button type="button" className={`btn justify-center ${ada ? 'btn-outline' : 'btn-primary'}`} onClick={ambil} disabled={!!proses}>
          {proses === 'gps' ? <Loader2 size={15} className="animate-spin" /> : <MapPin size={15} />}
          {proses === 'gps' ? 'Mencari lokasi...' : ada ? 'Ganti lokasi toko' : 'Simpan lokasi toko'}
        </button>
      </div>
      {ada && (
        <form onSubmit={simpanRadius} className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-200 text-sm text-slate-700">
          <label htmlFor="radius-absen" className="font-semibold">Jarak terjauh</label>
          <input id="radius-absen" inputMode="numeric" autoComplete="off" className="input text-center font-bold" style={{ width: 84 }} value={isian} onChange={e => setIsian(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          <span>meter</span>
          {Number(isian) !== radius && <button type="submit" className="btn btn-primary" disabled={!!proses}>Simpan jarak</button>}
          <button type="button" className="text-red-700 font-semibold py-2 sm:ml-auto" disabled={!!proses} onClick={() => setTanyaHapus(true)}>Hapus lokasi</button>
          <p className="w-full text-xs text-slate-600">GPS HP sering meleset 10 sampai 25 meter. Kalau terlalu kecil, karyawan yang sudah di toko bisa ikut ditolak.</p>
        </form>
      )}
      <ConfirmDialog open={!!calon} onClose={() => setCalon(null)} loading={proses === 'simpan'} title="Anda sedang di toko ini?"
        message={`Titik Anda sekarang akan menjadi lokasi ${cabang.nama}. Ketepatannya sekitar ${Math.max(1, Math.round(calon?.akurasi || 0))} meter. Setelah disimpan, absen dari luar ${radius} meter ditolak.`}
        onConfirm={() => simpan('simpan', { lat: calon.lat, lng: calon.lng })} />
      <ConfirmDialog open={tanyaHapus} onClose={() => setTanyaHapus(false)} loading={proses === 'hapus'} title="Hapus lokasi toko?"
        message="Jarak tidak diperiksa lagi, jadi karyawan bisa absen dari mana saja." onConfirm={() => simpan('hapus', { lat: null, lng: null })} />
    </div>
  );
}

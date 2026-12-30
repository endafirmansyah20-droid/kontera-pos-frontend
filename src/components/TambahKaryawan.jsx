import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { Loader, Modal } from './UI';

const Isian = ({ label, ket, children }) => (
  <label className="block">
    <span className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</span>
    {children}
    {ket && <span className="block text-xs text-slate-600 mt-1">{ket}</span>}
  </label>
);

// Formulir akun karyawan baru. Dipakai halaman Karyawan dan Pengaturan milik Owner.
export default function TambahKaryawan({ cabangAwal = '', onTutup, onSelesai }) {
  const [f, setF] = useState({ name: '', username: '', password: '', role: 'karyawan', cabangId: '' });
  const [cabangs, setCabangs] = useState([]);
  const [status, setStatus] = useState('memuat'); // memuat | siap | gagal
  const [lihat, setLihat] = useState(false);
  const [proses, setProses] = useState(false);
  const ubah = (k, v) => setF(x => ({ ...x, [k]: v }));

  const muat = useCallback(async () => {
    setStatus('memuat');
    try {
      const { data: res } = await api.get('/owner/dashboard');
      // Hanya cabang yang langganannya berjalan yang boleh ditambah karyawan.
      const aktif = (res.data?.subscriptions || []).filter(s => ['aktif', 'gratis'].includes(s.status) && s.cabang).map(s => s.cabang);
      setCabangs(aktif);
      const awal = aktif.find(c => String(c._id) === String(cabangAwal)) || (aktif.length === 1 ? aktif[0] : null);
      if (awal) setF(x => ({ ...x, cabangId: awal._id }));
      setStatus('siap');
    } catch { setStatus('gagal'); }
  }, [cabangAwal]);
  useEffect(() => { muat(); }, [muat]);

  const simpan = async (e) => {
    e.preventDefault();
    const name = f.name.trim();
    if (!name) return toast.error('Isi nama karyawan');
    if (!f.username) return toast.error('Isi username');
    if (f.password.length < 6) return toast.error('Password minimal 6 karakter');
    if (!f.cabangId) return toast.error('Pilih cabang');
    setProses(true);
    try {
      await api.post('/owner/users', { ...f, name });
      toast.success(`${name} ditambahkan di ${cabangs.find(c => c._id === f.cabangId)?.nama || 'cabang'}`);
      onSelesai();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menambah karyawan'); setProses(false); }
  };

  return (
    <Modal open onClose={onTutup} title="Tambah Karyawan" size="sm">
      {status === 'memuat' && <Loader />}
      {status === 'gagal' && (
        <div className="text-center py-6">
          <p className="text-sm text-slate-600 mb-3">Daftar cabang gagal dimuat.</p>
          <button type="button" className="btn btn-outline mx-auto" onClick={muat}><RefreshCw size={14} /> Coba lagi</button>
        </div>
      )}
      {status === 'siap' && !cabangs.length && <p className="text-sm text-slate-600 py-4">Belum ada cabang yang langganannya aktif, jadi karyawan belum bisa ditambahkan.</p>}
      {status === 'siap' && cabangs.length > 0 && (
        <form onSubmit={simpan} className="space-y-4">
          <Isian label="Nama lengkap"><input className="input" autoComplete="off" value={f.name} onChange={e => ubah('name', e.target.value)} /></Isian>
          <Isian label="Username" ket="Dipakai untuk masuk ke aplikasi, tanpa spasi.">
            <input className="input" autoComplete="off" autoCapitalize="none" spellCheck={false} value={f.username} onChange={e => ubah('username', e.target.value.toLowerCase().replace(/\s/g, ''))} />
          </Isian>
          <Isian label="Password">
            <span className="relative block">
              <input className="input" style={{ paddingRight: 48 }} type={lihat ? 'text' : 'password'} autoComplete="new-password" placeholder="Minimal 6 karakter" value={f.password} onChange={e => ubah('password', e.target.value)} />
              <button type="button" className="absolute right-0 top-0 h-full px-3.5 text-slate-600" aria-label={lihat ? 'Sembunyikan password' : 'Lihat password'} onClick={() => setLihat(v => !v)}>{lihat ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </span>
          </Isian>
          <Isian label="Jabatan">
            <select className="input" value={f.role} onChange={e => ubah('role', e.target.value)}><option value="karyawan">Karyawan</option><option value="admin">Admin</option></select>
          </Isian>
          <Isian label="Cabang">
            <select className="input" value={f.cabangId} onChange={e => ubah('cabangId', e.target.value)}>
              <option value="">Pilih cabang</option>
              {cabangs.map(c => <option key={c._id} value={c._id}>{c.nama}</option>)}
            </select>
          </Isian>
          <button type="submit" className="btn btn-primary w-full justify-center" disabled={proses}>{proses && <Loader2 size={15} className="animate-spin" />} Tambah Karyawan</button>
        </form>
      )}
    </Modal>
  );
}

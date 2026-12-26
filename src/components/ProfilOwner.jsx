import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Key, Loader2, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal } from './UI';

// Disimpan supaya langkah kode tidak hilang kalau HP menutup aplikasi saat Owner membuka email.
const SIMPAN = 'gantiEmail';
const bacaSimpanan = (idUser) => {
  try {
    const s = JSON.parse(localStorage.getItem(SIMPAN));
    return s?.id === idUser && s.sampai > Date.now() ? s : null;
  } catch { return null; }
};
const jam = (detik) => `${Math.floor(detik / 60)}.${String(detik % 60).padStart(2, '0')}`;

const Kartu = ({ ikon: Icon, judul, isi, tanda, tombol, onClick }) => (
  <div className="rounded-xl border border-slate-200 p-4" style={{ background: 'linear-gradient(135deg, #fff 0%, #fdf2f8 50%, #fce7f3 100%)' }}>
    <div className="flex items-center gap-3">
      <span className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-violet-100 to-purple-100 text-purple-700">
        <Icon size={18} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h4 className="text-sm font-bold text-slate-800">{judul}</h4>
        <p className="text-sm text-slate-600 break-words">{isi}</p>
        {tanda}
      </div>
    </div>
    <button type="button" className="btn btn-outline bg-white w-full justify-center mt-3" onClick={onClick}>{tombol}</button>
  </div>
);

// Jendela akun Owner, dibuka dengan mengklik profil di sidebar atau di HP.
export default function ProfilOwner({ onClose, gantiPassword }) {
  const { user, perbaruiUser } = useAuth();
  const [awal] = useState(() => bacaSimpanan(user._id));
  const [langkah, setLangkah]   = useState(awal ? 'kode' : 'profil');
  const [email, setEmail]       = useState(awal?.email || '');
  const [sampai, setSampai]     = useState(awal?.sampai || 0);
  const [password, setPassword] = useState('');
  const [kode, setKode]         = useState('');
  const [salah, setSalah]       = useState('');
  const [proses, setProses]     = useState(false);
  const [kini, setKini]         = useState(Date.now());

  useEffect(() => {
    if (langkah !== 'kode') return undefined;
    const t = setInterval(() => setKini(Date.now()), 1000);
    return () => clearInterval(t);
  }, [langkah]);

  const sisa  = Math.max(0, Math.ceil((sampai - kini) / 1000));
  const jeda  = Math.max(0, sisa - 540); // kirim ulang baru boleh 60 detik setelah kiriman terakhir
  const pesan = (err) => err.response?.data?.message || 'Tidak tersambung. Periksa internet lalu coba lagi.';
  const aksi  = user.email ? 'Ganti email' : 'Tambah email';

  const bukaIsian = () => { setSalah(''); setKode(''); setLangkah('isi'); };
  const keProfil = () => {
    localStorage.removeItem(SIMPAN);
    setEmail(''); setPassword(''); setSalah(''); setKode(''); setLangkah('profil');
  };

  const kirimKode = async (e) => {
    e?.preventDefault();
    if (proses) return;
    if (!password) { bukaIsian(); return; } // aplikasi sempat tertutup: password perlu diketik lagi
    setProses(true); setSalah('');
    try {
      await authAPI.mintaGantiEmail(email.trim(), password);
      const batas = Date.now() + 10 * 60 * 1000;
      localStorage.setItem(SIMPAN, JSON.stringify({ id: user._id, email: email.trim(), sampai: batas }));
      setSampai(batas); setKini(Date.now()); setKode('');
      if (langkah === 'kode') toast.success('Kode baru dikirim');
      setLangkah('kode');
    } catch (err) { setSalah(pesan(err)); }
    finally { setProses(false); }
  };

  const simpan = async (e) => {
    e.preventDefault();
    if (kode.length !== 6) { setSalah('Masukkan 6 angka dari email.'); return; }
    setProses(true);
    try {
      const { data } = await authAPI.simpanGantiEmail(kode);
      perbaruiUser({ email: data.email });
      toast.success('Email akun sudah disimpan');
      keProfil();
    } catch (err) { setSalah(pesan(err)); setKode(''); }
    finally { setProses(false); }
  };

  const kaki = (batal, teksBatal, teks) => (
    <div className="grid grid-cols-2 gap-3 mt-5">
      <button type="button" className="btn btn-outline justify-center" onClick={batal}>{teksBatal}</button>
      <button type="submit" className="btn justify-center text-white disabled:opacity-60" style={{ background: '#2563eb' }} disabled={proses}>
        {proses ? <><Loader2 size={16} className="animate-spin" /> Memproses...</> : teks}
      </button>
    </div>
  );
  const galat = <p id="profil-salah" role="alert" className="text-sm font-semibold text-red-700 mt-2">{salah}</p>;

  return (
    <Modal open onClose={onClose} size="sm"
      title={langkah === 'profil' ? 'Akun Saya' : langkah === 'isi' ? aksi : 'Cek email baru Anda'}>
      {langkah === 'profil' && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 pb-1">
            <span className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 text-white text-lg font-bold" style={{ background: '#8b1a6b' }}>
              {user.name?.[0]?.toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="font-bold text-slate-800 truncate">{user.name}</p>
              <p className="text-sm text-slate-600 truncate">Owner, username {user.username}</p>
            </div>
          </div>
          {!user.email && (
            <p className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              <AlertTriangle size={18} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span><b>Akun Anda belum punya email.</b> Tanpa email, password yang lupa tidak bisa diganti sendiri.</span>
            </p>
          )}
          <Kartu ikon={Mail} judul="Email Akun" isi={user.email || 'Belum diisi'} tombol={aksi} onClick={bukaIsian}
            tanda={user.email && (
              <p className="flex items-center gap-1 text-xs font-bold text-green-800 mt-0.5">
                <Check size={14} aria-hidden="true" /> Bisa dipakai untuk Lupa password
              </p>
            )} />
          <Kartu ikon={Key} judul="Password Akun" isi="Ganti password login Anda sendiri" tombol="Ganti password" onClick={gantiPassword} />
        </div>
      )}

      {langkah === 'isi' && (
        <form onSubmit={kirimKode}>
          <p className="text-sm text-slate-600 mb-4">
            Password diminta supaya orang lain yang memegang HP Anda tidak bisa mengganti email ini.
          </p>
          <label className="label" htmlFor="profil-email">{user.email ? 'Email baru' : 'Email Anda'}</label>
          <input id="profil-email" className="input mb-3" type="email" required autoFocus autoComplete="email" autoCapitalize="none" spellCheck={false}
            value={email} onChange={e => { setEmail(e.target.value); setSalah(''); }} />
          <label className="label" htmlFor="profil-password">Password akun saat ini</label>
          <input id="profil-password" className="input" type="password" required autoComplete="current-password"
            value={password} onChange={e => { setPassword(e.target.value); setSalah(''); }} />
          {galat}
          {kaki(keProfil, 'Batal', 'Kirim kode')}
        </form>
      )}

      {langkah === 'kode' && (
        <form onSubmit={simpan}>
          <p className="text-sm text-slate-600 mb-4 break-words">
            Kode 6 angka dikirim ke <b>{email.trim()}</b>. Email baru dipakai setelah kodenya cocok. Tidak ada? Lihat folder Spam.
          </p>
          <label className="label" htmlFor="profil-kode">Kode dari email</label>
          <div className="relative grid grid-cols-6 gap-2">
            <input id="profil-kode" className="peer absolute inset-0 w-full h-full opacity-0 cursor-text" inputMode="numeric"
              autoComplete="one-time-code" autoFocus aria-describedby="profil-salah"
              value={kode} onChange={e => { setKode(e.target.value.replace(/\D/g, '').slice(0, 6)); setSalah(''); }} />
            {[0, 1, 2, 3, 4, 5].map(i => (
              <span key={i} aria-hidden="true"
                className={`h-12 flex items-center justify-center rounded-xl border text-xl font-extrabold text-slate-800 ${
                  salah ? 'border-red-600' : 'border-slate-300'} ${
                  i === Math.min(kode.length, 5) ? 'peer-focus:border-blue-600 peer-focus:ring-4 peer-focus:ring-blue-100' : ''}`}>
                {kode[i]}
              </span>
            ))}
          </div>
          {galat}
          <div className="flex items-center justify-between gap-3 flex-wrap text-sm text-slate-600 mt-2">
            <span>{sisa ? `Berlaku ${jam(sisa)} lagi` : 'Kode sudah habis waktunya'}</span>
            <button type="button" className="font-bold text-blue-700 disabled:text-slate-500 py-1" disabled={jeda > 0 || proses} onClick={() => kirimKode()}>
              {jeda > 0 ? `Kirim ulang dalam ${jeda} detik` : 'Kirim ulang kode'}
            </button>
          </div>
          {kaki(bukaIsian, 'Kembali', 'Simpan email')}
        </form>
      )}
    </Modal>
  );
}

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';
import { Kanopi, Etalase } from '../components/TokoKontera';
import './LoginPage.css';

// Disimpan supaya langkahnya tidak hilang kalau HP menutup aplikasi saat Owner membuka email.
const SIMPAN = 'lupaPassword';
const bacaSimpanan = () => {
  try {
    const s = JSON.parse(localStorage.getItem(SIMPAN));
    return s?.sampai > Date.now() ? s : null;
  } catch { return null; }
};
const jam = (detik) => `${Math.floor(detik / 60)}.${String(detik % 60).padStart(2, '0')}`;

export default function LupaPasswordPage() {
  const [awal] = useState(bacaSimpanan);
  const [langkah, setLangkah] = useState(awal ? 'kode' : 'email');
  const [email, setEmail]     = useState(awal?.email || '');
  const [sampai, setSampai]   = useState(awal?.sampai || 0);
  const [kode, setKode]       = useState('');
  const [salah, setSalah]     = useState('');
  const [tiket, setTiket]     = useState('');
  const [password, setPassword] = useState('');
  const [lihat, setLihat]     = useState(false);
  const [proses, setProses]   = useState(false);
  const [kini, setKini]       = useState(Date.now());

  useEffect(() => {
    if (langkah !== 'kode') return undefined;
    const t = setInterval(() => setKini(Date.now()), 1000);
    return () => clearInterval(t);
  }, [langkah]);

  const sisa  = Math.max(0, Math.ceil((sampai - kini) / 1000));
  const jeda  = Math.max(0, sisa - 540); // kirim ulang baru boleh 60 detik setelah kiriman terakhir
  const pesan = (err) => err.response?.data?.message || 'Tidak tersambung. Periksa internet lalu coba lagi.';

  const mintaKode = async (e) => {
    e?.preventDefault();
    if (proses) return;
    setProses(true);
    try {
      await authAPI.lupaPassword(email.trim());
      const batas = Date.now() + 10 * 60 * 1000;
      localStorage.setItem(SIMPAN, JSON.stringify({ email: email.trim(), sampai: batas }));
      setSampai(batas); setKini(Date.now()); setKode(''); setSalah('');
      if (langkah === 'kode') toast.success('Kode baru dikirim');
      setLangkah('kode');
    } catch (err) { toast.error(pesan(err)); }
    finally { setProses(false); }
  };

  const cekKode = async (e) => {
    e.preventDefault();
    if (kode.length !== 6) return setSalah('Masukkan 6 angka dari email.');
    setProses(true);
    try {
      const { data } = await authAPI.cekKodeReset(email.trim(), kode);
      localStorage.removeItem(SIMPAN);
      setTiket(data.tiket);
      setLangkah('password');
    } catch (err) { setSalah(pesan(err)); setKode(''); }
    finally { setProses(false); }
    return undefined;
  };

  const simpan = async (e) => {
    e.preventDefault();
    if (password.length < 6) return toast.error('Password minimal 6 karakter');
    setProses(true);
    try {
      await authAPI.passwordBaru(email.trim(), tiket, password);
      setLangkah('selesai');
    } catch (err) {
      toast.error(pesan(err));
      if (err.response?.status === 410) ulangDariAwal();
    } finally { setProses(false); }
    return undefined;
  };

  const ulangDariAwal = () => {
    localStorage.removeItem(SIMPAN);
    setLangkah('email'); setKode(''); setSalah(''); setTiket('');
  };

  const tombol = (teks) => (
    <button type="submit" className="masuk" disabled={proses}>
      {proses ? <><Loader2 size={18} className="putar" />Memproses...</> : teks}
    </button>
  );

  return (
    <div className="masuk-kontera">
      <Kanopi />
      <main className="ruang">
        <div className="sapa sapa-lupa">
          <h1>Tenang, toko Anda tetap aman</h1>
          <p>Mengganti password tidak mengubah stok, saldo, atau transaksi.</p>
          <Etalase />
        </div>

        <div className="kartu">
          {langkah === 'email' && <>
            <Link className="kembali" to="/login"><ArrowLeft size={18} aria-hidden="true" />Kembali ke Masuk</Link>
            <h2>Lupa password?</h2>
            <p className="ket">Ketik email yang dipakai saat mendaftar. Kami kirim kode ke sana.</p>
            <form onSubmit={mintaKode}>
              <label htmlFor="lupa-email">Email akun Owner</label>
              <div className="kolom">
                <Mail size={18} aria-hidden="true" />
                <input id="lupa-email" type="email" required autoComplete="email" autoCapitalize="none" spellCheck={false}
                  value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              {tombol('Kirim kode')}
            </form>
            <p className="catatan">Admin atau karyawan? Minta Owner mengganti password Anda.</p>
          </>}

          {langkah === 'kode' && <>
            <button type="button" className="kembali" onClick={ulangDariAwal}><ArrowLeft size={18} aria-hidden="true" />Ganti email</button>
            <h2>Cek email Anda</h2>
            <p className="ket">Kalau <b>{email.trim()}</b> terdaftar sebagai Owner, kode 6 angka sudah dikirim ke sana. Tidak ada? Lihat folder Spam.</p>
            <form onSubmit={cekKode}>
              <label htmlFor="lupa-kode">Kode dari email</label>
              <div className={`kode-reset${salah ? ' salah' : ''}`}>
                <input id="lupa-kode" inputMode="numeric" autoComplete="one-time-code" autoFocus aria-describedby="lupa-salah"
                  value={kode} onChange={e => { setKode(e.target.value.replace(/\D/g, '').slice(0, 6)); setSalah(''); }} />
                {[0, 1, 2, 3, 4, 5].map(i => <span key={i} aria-hidden="true" className={i === Math.min(kode.length, 5) ? 'kini' : ''}>{kode[i]}</span>)}
              </div>
              <p id="lupa-salah" className="salah-teks" role="alert">{salah}</p>
              <div className="ulang">
                <span>{sisa ? `Berlaku ${jam(sisa)} lagi` : 'Kode sudah habis waktunya'}</span>
                <button type="button" className="tautan" disabled={jeda > 0 || proses} onClick={() => mintaKode()}>
                  {jeda > 0 ? `Kirim ulang dalam ${jeda} detik` : 'Kirim ulang kode'}
                </button>
              </div>
              {tombol('Lanjut')}
            </form>
          </>}

          {langkah === 'password' && <>
            <h2>Buat password baru</h2>
            <p className="ket">Pakai yang mudah Anda ingat dan sulit ditebak.</p>
            <form onSubmit={simpan}>
              <input type="text" hidden readOnly autoComplete="username" value={email.trim()} />
              <label htmlFor="lupa-password">Password baru</label>
              <div className="kolom">
                <Lock size={18} aria-hidden="true" />
                <input id="lupa-password" type={lihat ? 'text' : 'password'} autoComplete="new-password" autoFocus
                  value={password} onChange={e => setPassword(e.target.value)} />
                <button type="button" className="lihat" aria-label={lihat ? 'Sembunyikan password' : 'Lihat password'} onClick={() => setLihat(!lihat)}>
                  {lihat ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              <p className="bantu">Minimal 6 karakter. HP lain yang masih masuk ke akun ini akan keluar otomatis.</p>
              {tombol('Simpan password')}
            </form>
          </>}

          {langkah === 'selesai' && (
            <div className="berhasil" role="status">
              <span className="centang"><Check size={34} aria-hidden="true" /></span>
              <h2>Password sudah diganti</h2>
              <p className="ket">Silakan masuk dengan password baru.</p>
              <Link className="masuk" to="/login">Masuk</Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

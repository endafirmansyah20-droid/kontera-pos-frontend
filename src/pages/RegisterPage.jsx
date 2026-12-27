import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Check, User, Mail, Lock, Store, MapPin, Phone, AtSign } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { API_ORIGIN } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Kanopi, Etalase } from '../components/TokoKontera';
import './LoginPage.css';

const STEPS = ['Akun', 'Toko'];

function Kolom({ id, label, icon: Icon, opsional, children, ...input }) {
  return (
    <>
      <label htmlFor={id}>{label}{opsional && <span className="opsional"> (boleh dikosongkan)</span>}</label>
      <div className="kolom">
        <Icon size={18} aria-hidden="true" />
        <input id={id} {...input} />
        {children}
      </div>
    </>
  );
}

export default function RegisterPage() {
  const [step, setStep]     = useState(1);
  const [form, setForm]     = useState({ name:'', email:'', username:'', password:'', confirmPassword:'', namaToko:'', alamat:'', telepon:'' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { fetchMe } = useAuth();
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const nextStep = () => {
    if (!form.name || !form.username || !form.password) return toast.error('Semua field wajib diisi!');
    if (!form.email) return toast.error('Email wajib diisi');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return toast.error('Format email tidak valid');
    if (form.password.length < 6) return toast.error('Password minimal 6 karakter!');
    if (form.password !== form.confirmPassword) return toast.error('Password tidak cocok!');
    setStep(2);
  };

  const handleSubmit = async () => {
    if (!form.namaToko) return toast.error('Nama toko wajib diisi!');
    setLoading(true);
    try {
      const { data } = await api.post('/owner/register', {
        name: form.name, email: form.email, username: form.username, password: form.password,
        namaToko: form.namaToko, alamat: form.alamat, telepon: form.telepon,
      });
      localStorage.setItem('token', data.token);
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registrasi gagal');
    } finally { setLoading(false); }
  };

  // Token sudah tersimpan saat daftar, tapi data user belum dimuat. Tanpa fetchMe,
  // penjaga rute menganggap belum login dan melempar ke /login. Pindah halaman dulu,
  // karena begitu user terisi PublicRoute langsung mengalihkan ke /owner.
  const bukaPanduan = () => {
    navigate('/onboarding');
    fetchMe();
  };

  return (
    <div className="masuk-kontera">
      <Kanopi />
      <main className={`ruang${step > 1 ? ' info-toko' : ''}`}>
        <div className="sapa">
          <h1>{['Coba gratis 30 hari', 'Pasang papan nama toko Anda', 'Toko Anda siap dibuka'][step - 1]}</h1>
          <p>{step === 2 ? 'Nama ini tampil di aplikasi dan bisa langsung Anda lihat di sini.' : 'Semua fitur terbuka. Tidak perlu kartu kredit.'}</p>
          <Etalase papan={form.namaToko.trim() || 'Toko Anda'} />
        </div>

        <div className="kartu">
          <img className="logo" src="/logo-kontera.png" alt="KonterA" />

          {step < 3 && (
            <ol className="tahap">
              {STEPS.map((s, i) => (
                <li key={s} className={step >= i + 1 ? 'aktif' : ''} aria-current={step === i + 1 ? 'step' : undefined}>
                  <span>{step > i + 1 ? <Check size={15} strokeWidth={3} /> : i + 1}</span>{s}
                </li>
              ))}
            </ol>
          )}

          {step === 1 && (
            <form noValidate onSubmit={(e) => { e.preventDefault(); nextStep(); }}>
              <h2>Buat akun pemilik</h2>
              <p className="ket">Akun ini untuk Anda, dan bisa langsung dipakai berjualan. Akun karyawan bisa dibuat nanti.</p>
              <Kolom id="daftar-nama" label="Nama lengkap" icon={User} type="text" autoComplete="name" value={form.name} onChange={e=>set('name',e.target.value)} />
              <Kolom id="daftar-email" label="Email" icon={Mail} type="email" autoComplete="email" value={form.email} onChange={e=>set('email',e.target.value)} />
              <Kolom id="daftar-username" label="Username" icon={AtSign} type="text" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.username} onChange={e=>set('username',e.target.value)} />
              <Kolom id="daftar-password" label="Password" icon={Lock} type={showPw?'text':'password'} autoComplete="new-password" placeholder="Minimal 6 karakter" value={form.password} onChange={e=>set('password',e.target.value)}>
                <button type="button" className="lihat" aria-label={showPw?'Sembunyikan password':'Lihat password'} onClick={()=>setShowPw(!showPw)}>
                  {showPw?<EyeOff size={19}/>:<Eye size={19}/>}
                </button>
              </Kolom>
              <Kolom id="daftar-ulang" label="Ulangi password" icon={Lock} type={showPw?'text':'password'} autoComplete="new-password" value={form.confirmPassword} onChange={e=>set('confirmPassword',e.target.value)} />
              <button type="submit" className="masuk">Lanjut ke info toko</button>
            </form>
          )}

          {step === 2 && (
            <form noValidate onSubmit={(e) => { e.preventDefault(); if (!loading) handleSubmit(); }}>
              <h2>Info toko</h2>
              <p className="ket">Alamat dan telepon bisa dilengkapi nanti.</p>
              <Kolom id="daftar-toko" label="Nama toko" icon={Store} type="text" autoComplete="organization" placeholder="Contoh: Berkah Cell" value={form.namaToko} onChange={e=>set('namaToko',e.target.value)} />
              <Kolom id="daftar-alamat" label="Alamat" opsional icon={MapPin} type="text" autoComplete="street-address" value={form.alamat} onChange={e=>set('alamat',e.target.value)} />
              <Kolom id="daftar-telepon" label="Nomor telepon" opsional icon={Phone} type="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" value={form.telepon} onChange={e=>set('telepon',e.target.value)} />
              <button type="submit" className="masuk" disabled={loading}>
                {loading?<><Loader2 size={18} className="putar"/>Mendaftar...</>:'Daftar'}
              </button>
              <p className="setuju">Dengan mendaftar, Anda menyetujui <a href={`${API_ORIGIN}/syarat-ketentuan`} target="_blank" rel="noopener noreferrer">Syarat dan ketentuan</a> serta <a href={`${API_ORIGIN}/kebijakan-privasi`} target="_blank" rel="noopener noreferrer">Kebijakan privasi</a>.</p>
              <button type="button" className="pasang" onClick={()=>setStep(1)} disabled={loading}>Kembali</button>
            </form>
          )}

          {step === 3 && (
            <div className="berhasil">
              <span className="centang"><Check size={34} strokeWidth={3} aria-hidden="true" /></span>
              <h2>Akun berhasil dibuat</h2>
              <p className="ket">{form.namaToko} sudah terdaftar. Ikuti panduan singkat untuk mengisi barang dan saldo, lalu mulai berjualan.</p>
              <button type="button" className="masuk" onClick={bukaPanduan}>Lihat cara memulai</button>
            </div>
          )}

          {step < 3 && <p className="daftar">Sudah punya akun? <a href="/login">Masuk</a></p>}
        </div>
      </main>
    </div>
  );
}

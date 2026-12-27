import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, Loader2, Download, User, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { GoogleLogin } from '@react-oauth/google';
import { useInstallPrompt } from '../context/PwaInstallContext';
import { isAndroid, isIOS } from '../utils/device';
import IosInstallInstructionsModal from '../components/IosInstallInstructionsModal';
import { Kanopi, Etalase } from '../components/TokoKontera';
import TombolGoogleApk, { pakaiGoogleApk } from '../components/TombolGoogleApk';
import './LoginPage.css';

const sapaan = () => {
  const jam = new Date().getHours();
  if (jam >= 4 && jam < 11)  return 'Selamat pagi, siap buka toko?';
  if (jam >= 11 && jam < 15) return 'Selamat siang, semoga ramai pembeli';
  if (jam >= 15 && jam < 18) return 'Selamat sore, semoga laris';
  return 'Selamat malam, jangan lupa tutup kas';
};

const hariIni = () => new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function LoginPage() {
  const [form, setForm]       = useState({ username:'', password:'' });
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [iosModalOpen, setIosModalOpen] = useState(false);
  const { login, loginWithGoogle }  = useAuth();
  const { canInstall, promptInstall } = useInstallPrompt();
  const navigate   = useNavigate();
  const inputRef   = useRef();

  const ios = isIOS();
  const android = isAndroid();
  // Tombol muncul di: iOS (buka modal instruksi manual) ATAU desktop yang browser-nya fire beforeinstallprompt.
  // Android disembunyikan karena punya APK sendiri.
  const showInstallBtn = !android && (ios || canInstall);

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 400); }, []);

  const sambut = (hasil) => {
    navigate('/dashboard');
    toast.success(`Selamat datang, ${hasil?.user?.name || 'Pengguna'}! 👋`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) return toast.error('Isi username dan password!');
    setLoading(true);
    try {
      sambut(await login(form.username, form.password));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login gagal');
    } finally { setLoading(false); }
  };

  return (
    <div className="masuk-kontera">
      <Kanopi />

      <main className="ruang">
        <div className="sapa">
          <h1>{sapaan()}</h1>
          <p>{hariIni()}</p>
          <Etalase />
        </div>

        <div className="kartu">
          <img className="logo" src="/logo-kontera.png" alt="KonterA" />
          <h2>Masuk</h2>
          <p className="ket">Pakai akun KonterA Anda.</p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="login-username">Username atau email</label>
            <div className="kolom">
              <User size={18} aria-hidden="true" />
              <input id="login-username" ref={inputRef} type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                value={form.username} onChange={e=>setForm({...form,username:e.target.value})} autoComplete="username"/>
            </div>
            <label htmlFor="login-password">Password</label>
            <div className="kolom">
              <Lock size={18} aria-hidden="true" />
              <input id="login-password" type={showPw?'text':'password'}
                value={form.password} onChange={e=>setForm({...form,password:e.target.value})} autoComplete="current-password"/>
              <button type="button" className="lihat" aria-label={showPw?'Sembunyikan password':'Lihat password'} onClick={()=>setShowPw(!showPw)}>
                {showPw?<EyeOff size={19}/>:<Eye size={19}/>}
              </button>
            </div>
            <Link className="tautan lupa" to="/lupa-password">Lupa password?</Link>
            <button type="submit" className="masuk" disabled={loading}>
              {loading?<><Loader2 size={18} className="putar"/>Memproses...</>:'Masuk'}
            </button>
          </form>

          <div className="atau">atau</div>
          <div className="google">
            {pakaiGoogleApk ? <TombolGoogleApk onBerhasil={sambut} /> : <GoogleLogin
              theme="outline"
              size="large"
              text="signin_with"
              shape="rectangular"
              onSuccess={async (credentialResponse) => {
                try {
                  sambut(await loginWithGoogle(credentialResponse.credential));
                } catch (err) {
                  toast.error(err.response?.data?.message || 'Login Google gagal');
                }
              }}
              onError={() => toast.error('Login Google gagal, coba lagi')}
            />}
          </div>
          <p className="daftar">Belum punya akun? <a href="/daftar">Daftar gratis</a></p>
          <p className="setuju"><Link to="/kebijakan-privasi">Kebijakan privasi</Link> · <Link to="/syarat-ketentuan">Syarat dan ketentuan</Link></p>
          {showInstallBtn && (
            <button type="button" className="pasang" onClick={ios ? () => setIosModalOpen(true) : promptInstall}>
              <Download size={16}/> Pasang aplikasi
            </button>
          )}
        </div>
      </main>

      <IosInstallInstructionsModal open={iosModalOpen} onClose={() => setIosModalOpen(false)} />
    </div>
  );
}

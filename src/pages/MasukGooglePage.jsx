import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Smartphone } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { authAPI } from '../services/api';
import { Kanopi } from '../components/TokoKontera';
import './LoginPage.css';

// Dibuka APK di browser HP. Browser ini tidak ikut masuk ke akun: ia hanya membawa kode sekali pakai ke aplikasi.
export default function MasukGooglePage() {
  const tantangan = useSearchParams()[0].get('t') || '';
  const sah = /^[0-9a-f]{64}$/.test(tantangan);
  const [hasil, setHasil]   = useState(null);
  const [salah, setSalah]   = useState('');
  const [proses, setProses] = useState(false);

  const berhasilGoogle = async ({ credential }) => {
    setProses(true); setSalah('');
    try { setHasil((await authAPI.googleAplikasi(credential, tantangan)).data); }
    catch (err) { setSalah(err.response?.data?.message || 'Tidak tersambung. Periksa internet lalu coba lagi.'); }
    finally { setProses(false); }
  };

  return (
    <div className="masuk-kontera">
      <Kanopi />
      <main className="ruang ruang-satu">
        <div className="kartu">
          {!sah ? <>
            <h2>Buka dari aplikasi</h2>
            <p className="ket">Halaman ini dipakai saat masuk dengan Google dari aplikasi KonterA di HP.</p>
            <Link className="masuk" to="/login">Ke halaman Masuk</Link>
          </> : hasil ? (
            <div className="berhasil" role="status">
              <span className="centang"><Check size={34} aria-hidden="true" /></span>
              <h2>Halo, {hasil.nama}</h2>
              <p className="ket">Tekan tombol ini dalam 3 menit untuk masuk ke aplikasi.</p>
              {/* Nama paket disebut supaya kode hanya bisa dibuka aplikasi KonterA. */}
              <a className="masuk" href={`intent://masuk?kode=${hasil.kode}#Intent;scheme=id.kontera.app;package=id.kontera.app;end`}>
                <Smartphone size={18} aria-hidden="true" />Kembali ke aplikasi
              </a>
            </div>
          ) : <>
            <img className="logo" src="/logo-kontera.png" alt="KonterA" />
            <h2>Masuk ke aplikasi KonterA</h2>
            <p className="ket">Pilih akun Google yang emailnya terdaftar sebagai Owner.</p>
            <div className="google">
              <GoogleLogin theme="outline" size="large" text="signin_with" shape="rectangular"
                onSuccess={berhasilGoogle} onError={() => setSalah('Login Google gagal, coba lagi.')} />
            </div>
            <p className="salah-teks" role="alert">{salah}</p>
            <p className="catatan">{proses ? 'Memproses...' : 'Lanjutkan hanya kalau Anda baru saja menekan tombol Google di aplikasi KonterA.'}</p>
          </>}
        </div>
      </main>
    </div>
  );
}

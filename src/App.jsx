import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Capacitor } from '@capacitor/core';
import { AuthProvider, useAuth } from './context/AuthContext';

// Deteksi runtime APK sekali di module load — dipakai LandingRoute untuk
// skip landing page (landing hanya relevan untuk pengunjung browser/PWA).
const IS_NATIVE_APP = Capacitor.isNativePlatform();
import { PwaInstallProvider } from './context/PwaInstallContext';
import Layout from './components/Layout';
import KonfirmasiKeluar from './components/KonfirmasiKeluar';
import NotifikasiHP from './components/NotifikasiHP';
import LoginPage from './pages/LoginPage';
import LupaPasswordPage from './pages/LupaPasswordPage';
import RegisterPage from './pages/RegisterPage';
import OwnerDashboardPage from './pages/OwnerDashboardPage';
import OwnerCabangPage from './pages/OwnerCabangPage';
import OwnerBayarPage from './pages/OwnerBayarPage';
import OwnerCabangDetailPage from './pages/OwnerCabangDetailPage';
import OwnerKaryawanPage from './pages/OwnerKaryawanPage';
import OwnerKaryawanDetailPage from './pages/OwnerKaryawanDetailPage';
import OwnerAbsensiPage from './pages/OwnerAbsensiPage';
import OwnerStokPage from './pages/OwnerStokPage';
import OwnerTransaksiPage from './pages/OwnerTransaksiPage';
import OwnerSaldoPage from './pages/OwnerSaldoPage';
import TransferCabangPage from './pages/TransferCabangPage';
import OwnerPenjualanPage from './pages/OwnerPenjualanPage';
import OwnerServicePage from './pages/OwnerServicePage';
import OwnerClosingPage from './pages/OwnerClosingPage';
import OwnerLaporanPage from './pages/OwnerLaporanPage';
import OwnerNotifikasiPage from './pages/OwnerNotifikasiPage';
import OwnerBantuanPage from './pages/OwnerBantuanPage';
import OwnerModalHarianPage from './pages/OwnerModalHarianPage';
import OwnerFiturPage from './pages/OwnerFiturPage';
import DashboardPage from './pages/DashboardPage';
import TransaksiPage from './pages/TransaksiPage';
import StokPage from './pages/StokPage';
import KeuanganPage from './pages/KeuanganPage';
import { LaporanPage, PelangganPage, PengaturanPage } from './pages/OtherPages';
import ServicePage from './pages/ServicePage';
import CabangPage from './pages/CabangPage';
import { Loader } from './components/UI';
import SaldoPage from './pages/SaldoPage';
import ClosingKasPage from './pages/ClosingKasPage';
import AbsensiPage from './pages/AbsensiPage';
import SubscriptionPage from './pages/SubscriptionPage';
import KritikSaranPage from './pages/KritikSaranPage';
import KatalogServisPage from './pages/KatalogServisPage';
import DatabasePage from './pages/DatabasePage';
import KirimPengumumanPage from './pages/KirimPengumumanPage';
import PengumumanSuperadminPage from './pages/PengumumanSuperadminPage';
import OnboardingPage from './pages/OnboardingPage';
import LandingPage from './pages/LandingPage';
import DokumenPage from './pages/DokumenPage';
import MasukGooglePage from './pages/MasukGooglePage';

function OwnerRoute({ children }) {
  const { user, isOwner, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader size="lg" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isOwner) return <Navigate to="/dashboard" replace />;
  return <Layout>{children}</Layout>;
}

function ProtectedRoute({ children }) {
  const { user, isOwner, isSuperAdmin, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader size="lg" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (isOwner) return <Navigate to="/owner" replace />;
  if (isSuperAdmin) return <Navigate to="/dashboard" replace />;
  return <Layout>{children}</Layout>;
}

function AdminRoute({ children }) {
  const { user, isAdmin, isOwner, loading } = useAuth();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" replace />;
  if (isOwner) return <Navigate to="/owner" replace />;
  if (!isAdmin) return <Navigate to="/transaksi" replace />;
  return <Layout>{children}</Layout>;
}

function SuperAdminRoute({ children }) {
  const { user, isSuperAdmin, loading } = useAuth();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" replace />;
  if (!isSuperAdmin) return <Navigate to="/transaksi" replace />;
  return <Layout>{children}</Layout>;
}

function AnyAuthRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader size="lg" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

// Inner gate: blokir SuperAdmin dari halaman operasional toko (laporan/keuangan)
function NoSuperAdmin({ children }) {
  const { isSuperAdmin } = useAuth();
  if (isSuperAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

function DefaultRedirect() {
  const { user, isAdmin, isSuperAdmin, isOwner, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader size="lg" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (isSuperAdmin) return <Navigate to="/dashboard" replace />;
  if (isOwner) return <Navigate to="/owner" replace />;
  return <Navigate to={isAdmin ? "/dashboard" : "/transaksi"} replace />;
}

function PublicRoute({ children }) {
  const { user, isSuperAdmin, isOwner, loading } = useAuth();
  // Jangan tampilkan Loader di halaman publik (login/register) karena akan
  // unmount children → state error login hilang. Cukup tunggu loading selesai
  // dengan tetap render children, redirect hanya saat user sudah ada.
  if (loading) return children;
  if (user) {
    if (isSuperAdmin) return <Navigate to="/dashboard" replace />;
    if (isOwner) return <Navigate to="/owner" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

// Landing page: tamu → tampilkan marketing page, user login → redirect ke dashboard sesuai role.
// APK Android/iOS: skip landing total — user native app selalu ke /login (kalau anon) atau
// dashboard sesuai role (kalau sudah login). Landing hanya relevan untuk browser/PWA.
function LandingRoute({ children }) {
  const { user, isSuperAdmin, isOwner, loading } = useAuth();
  if (loading) {
    // APK: jangan flash landing selama auth resolve — render loader.
    // Browser: tetap render children (avoid empty flash pada landing).
    return IS_NATIVE_APP
      ? <div className="min-h-screen flex items-center justify-center"><Loader size="lg" /></div>
      : children;
  }
  if (user) {
    if (isSuperAdmin) return <Navigate to="/dashboard" replace />;
    if (isOwner) return <Navigate to="/owner" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  if (IS_NATIVE_APP) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login"         element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/lupa-password"         element={<PublicRoute><LupaPasswordPage /></PublicRoute>} />
      <Route path="/masuk-google"  element={<MasukGooglePage />} />
      <Route path="/kebijakan-privasi" element={<DokumenPage jenis="privasi" />} />
      <Route path="/syarat-ketentuan"  element={<DokumenPage jenis="syarat" />} />
      <Route path="/pengembalian-uang" element={<DokumenPage jenis="refund" />} />
      <Route path="/hapus-akun"        element={<DokumenPage jenis="hapus" />} />
      <Route path="/tanya-jawab"       element={<DokumenPage jenis="tanya" />} />
      <Route path="/kontak"            element={<DokumenPage jenis="kontak" />} />
      <Route path="/daftar"        element={<PublicRoute><RegisterPage /></PublicRoute>} />
      <Route path="/onboarding"    element={<OnboardingPage />} />
      <Route path="/owner"         element={<OwnerRoute><OwnerDashboardPage /></OwnerRoute>} />
      <Route path="/owner/modal-harian" element={<OwnerRoute><OwnerModalHarianPage /></OwnerRoute>} />
      <Route path="/owner/cabang"  element={<OwnerRoute><OwnerCabangPage /></OwnerRoute>} />
      <Route path="/owner/cabang/bayar" element={<OwnerRoute><OwnerBayarPage /></OwnerRoute>} />
      <Route path="/owner/cabang/:id" element={<OwnerRoute><OwnerCabangDetailPage /></OwnerRoute>} />
      <Route path="/owner/karyawan" element={<OwnerRoute><OwnerKaryawanPage /></OwnerRoute>} />
      <Route path="/owner/karyawan/:cashierId" element={<OwnerRoute><OwnerKaryawanDetailPage /></OwnerRoute>} />
      <Route path="/owner/absensi"   element={<OwnerRoute><OwnerAbsensiPage /></OwnerRoute>} />
      <Route path="/owner/transaksi" element={<OwnerRoute><OwnerTransaksiPage /></OwnerRoute>} />
      <Route path="/owner/stok"      element={<OwnerRoute><OwnerStokPage /></OwnerRoute>} />
      <Route path="/owner/saldo"     element={<OwnerRoute><OwnerSaldoPage /></OwnerRoute>} />
      <Route path="/owner/transfer"  element={<OwnerRoute><TransferCabangPage /></OwnerRoute>} />
      <Route path="/owner/penjualan" element={<OwnerRoute><OwnerPenjualanPage /></OwnerRoute>} />
      <Route path="/owner/service"   element={<OwnerRoute><OwnerServicePage /></OwnerRoute>} />
      <Route path="/owner/closing"   element={<OwnerRoute><OwnerClosingPage /></OwnerRoute>} />
      <Route path="/owner/laporan"   element={<OwnerRoute><OwnerLaporanPage /></OwnerRoute>} />
      <Route path="/owner/notifikasi" element={<OwnerRoute><OwnerNotifikasiPage /></OwnerRoute>} />
      <Route path="/owner/fitur"      element={<OwnerRoute><OwnerFiturPage /></OwnerRoute>} />
      <Route path="/owner/bantuan"    element={<OwnerRoute><OwnerBantuanPage /></OwnerRoute>} />
      <Route path="/pengaturan"    element={<AnyAuthRoute><PengaturanPage /></AnyAuthRoute>} />
      <Route path="/dashboard"     element={<AdminRoute><DashboardPage /></AdminRoute>} />
      <Route path="/transaksi"     element={<ProtectedRoute><TransaksiPage /></ProtectedRoute>} />
      <Route path="/stok"          element={<ProtectedRoute><StokPage /></ProtectedRoute>} />
      <Route path="/saldo"         element={<ProtectedRoute><SaldoPage /></ProtectedRoute>} />
      <Route path="/transfer-cabang" element={<AdminRoute><NoSuperAdmin><TransferCabangPage /></NoSuperAdmin></AdminRoute>} />
      <Route path="/keuangan"      element={<AnyAuthRoute><NoSuperAdmin><KeuanganPage /></NoSuperAdmin></AnyAuthRoute>} />
      <Route path="/laporan"       element={<AdminRoute><NoSuperAdmin><LaporanPage /></NoSuperAdmin></AdminRoute>} />
      <Route path="/service"       element={<ProtectedRoute><ServicePage /></ProtectedRoute>} />
      <Route path="/pelanggan"     element={<ProtectedRoute><PelangganPage /></ProtectedRoute>} />
      <Route path="/client"        element={<SuperAdminRoute><CabangPage /></SuperAdminRoute>} />
      <Route path="/closing-kas"   element={<ProtectedRoute><ClosingKasPage /></ProtectedRoute>} />
      <Route path="/absensi"       element={<ProtectedRoute><AbsensiPage /></ProtectedRoute>} />
      {/* ── BARU: Panel Langganan / Konfirmasi Pembayaran (superadmin) ── */}
      <Route path="/subscriptions" element={<SuperAdminRoute><SubscriptionPage /></SuperAdminRoute>} />
      <Route path="/kritik-saran"  element={<SuperAdminRoute><KritikSaranPage /></SuperAdminRoute>} />
      <Route path="/katalog-servis" element={<SuperAdminRoute><KatalogServisPage /></SuperAdminRoute>} />
      <Route path="/database" element={<SuperAdminRoute><DatabasePage /></SuperAdminRoute>} />
      <Route path="/pengumuman"    element={<SuperAdminRoute><PengumumanSuperadminPage /></SuperAdminRoute>} />
      <Route path="/owner/pengumuman" element={<OwnerRoute><KirimPengumumanPage /></OwnerRoute>} />
      <Route path="/"  element={<LandingRoute><LandingPage /></LandingRoute>} />
      <Route path="*"  element={<DefaultRedirect />} />
    </Routes>
  );
}

export default function App() {
  return (
    <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
    <BrowserRouter>
      <PwaInstallProvider>
        <AuthProvider>
          <AppRoutes />
          <KonfirmasiKeluar />
          <NotifikasiHP />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3000,
              style: { borderRadius: '12px', fontSize: '13px', fontWeight: 500, boxShadow: '0 4px 16px rgba(0,0,0,0.12)' },
              success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
              error: { duration: 5000, iconTheme: { primary: '#ef4444', secondary: '#fff' } }
            }}
          />
        </AuthProvider>
      </PwaInstallProvider>
    </BrowserRouter>
    </GoogleOAuthProvider>
  );
}

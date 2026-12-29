import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authAPI } from '../services/api';
import { lepasNotif } from '../utils/notifHP';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === 'true';
  });

  // Apply dark mode class ke <html>. Tampilan Owner selalu terang.
  const isOwnerUser = user?.role === 'owner';
  useEffect(() => {
    if (darkMode && !isOwnerUser) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode, isOwnerUser]);

  // Superadmin berwarna biru muda, supaya jelas beda dari tampilan toko.
  useEffect(() => {
    document.documentElement.classList.toggle('sa', user?.role === 'superadmin');
  }, [user?.role]);

  const toggleDarkMode = () => setDarkMode(v => {
    const next = !v;
    localStorage.setItem('darkMode', String(next));
    return next;
  });

  const fetchMe = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) { setLoading(false); return; }
      const { data } = await authAPI.getMe();
      setUser(data.user);
    } catch { localStorage.removeItem('token'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchMe(); }, [fetchMe]);

  // Jabatan, cabang, saklar, dan izin bisa diubah Owner saat aplikasi ini sedang terbuka, jadi diperiksa lagi
  // ketika aplikasi dibuka kembali atau pindah menu, paling sering semenit sekali.
  const terakhirSegar = useRef(Date.now());
  const segarkanFitur = useCallback(async (paksa = false) => {
    if (!localStorage.getItem('token') || (!paksa && Date.now() - terakhirSegar.current < 60000)) return;
    terakhirSegar.current = Date.now();
    try {
      const { fitur, izin, sisa, fiturCabang, role, name, cabang, _id } = (await authAPI.getMe()).data.user;
      setUser(u => {
        if (!u || u._id !== _id) return u;
        const sama = JSON.stringify([u.fitur, u.izin, u.sisa, u.fiturCabang, u.role, u.name, u.cabang]) === JSON.stringify([fitur, izin, sisa, fiturCabang, role, name, cabang]);
        return sama ? u : { ...u, fitur, izin, sisa, fiturCabang, role, name, cabang };
      });
    } catch { /* dicoba lagi berikutnya */ }
  }, []);
  useEffect(() => {
    const lihat = () => { if (document.visibilityState === 'visible') segarkanFitur(); };
    document.addEventListener('visibilitychange', lihat);
    return () => document.removeEventListener('visibilitychange', lihat);
  }, [segarkanFitur]);

  // Menu berganti sendiri saat Owner mengubah jabatan, jadi orangnya diberi tahu.
  const roleTadi = useRef(null);
  useEffect(() => {
    const tadi = roleTadi.current;
    roleTadi.current = user && { id: user._id, role: user.role };
    if (tadi && user && tadi.id === user._id && tadi.role !== user.role) {
      toast.success(`Jabatan kamu sekarang ${user.role === 'admin' ? 'Admin' : 'Karyawan'}. Menunya sudah disesuaikan.`, { duration: 6000 });
    }
  }, [user]);

  const login = async (username, password) => {
    const { data } = await authAPI.login({ username, password });
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data;
  };

  const loginWithGoogle = async (credential) => {
    const { data } = await authAPI.google({ credential });
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data;
  };

  // Login Google dari APK: kode dari browser HP ditukar dengan sesi masuk.
  const masukDenganKode = useCallback(async (kode, rahasia) => {
    const { data } = await authAPI.tukarKodeMasuk(kode, rahasia);
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data;
  }, []);

  const logout = () => {
    lepasNotif(localStorage.getItem('token')).catch(() => {}); // HP ini berhenti menerima notifikasi akun ini
    localStorage.removeItem('token');
    setUser(null);
    toast.success('Berhasil logout');
  };

  const perbaruiUser = useCallback((ubah) => setUser(u => (u ? { ...u, ...ubah } : u)), []);

  const isAdmin      = user?.role === 'admin' || user?.role === 'superadmin';
  const isSuperAdmin = user?.role === 'superadmin';
  const isOwner      = user?.role === 'owner';
  const cabang       = user?.cabang || null;

  return (
    <AuthContext.Provider value={{
      user, login, loginWithGoogle, masukDenganKode, logout, loading,
      isAdmin, isSuperAdmin, isOwner, cabang, fetchMe, segarkanFitur, perbaruiUser,
      darkMode, toggleDarkMode
    }}>
      {children}
    </AuthContext.Provider>
  );
};

const SEMUA_FITUR = { produk: true, plus: true, shift: true, grosir: true, hutang: true, poin: true, servis: true, absen: true, servisGabung: false };
const SEMUA_IZIN = { laba: true, modal: true, koreksi: true, batal: true, edit: true, transfer: false, jadwal: false };
const TANPA_SISA = { servis: 0, hutang: 0 };

// Saklar fitur dan izin yang berlaku. Owner mengisi cabangId untuk melihat saklar cabang itu;
// tanpa cabangId, fitur dianggap menyala kalau menyala di salah satu cabang.
export const useFitur = (cabangId) => {
  const { user } = useAuth();
  const c = (cabangId && user?.fiturCabang?.[cabangId]) || user;
  return { fitur: c?.fitur || SEMUA_FITUR, sisa: c?.sisa || TANPA_SISA, izin: user?.izin || SEMUA_IZIN };
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

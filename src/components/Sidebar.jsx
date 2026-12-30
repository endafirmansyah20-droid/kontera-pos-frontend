import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth, useFitur } from '../context/AuthContext';
import {
  LayoutDashboard, ShoppingCart, Package, Wallet, Wallet2,
  BarChart3, Users, FileText, Settings, LogOut, Smartphone, Menu, X,
  Calculator, Wrench, Building2, ChevronRight, Store, CreditCard,
  Moon, Sun, Lock, Bell, HelpCircle, Fingerprint, Landmark, MessageSquare, Megaphone, Database, ToggleRight, PanelLeftClose, PanelLeftOpen, ArrowLeftRight
} from 'lucide-react';
import api from '../services/api';
import { authAPI, kritikSaranAPI, backupAPI } from '../services/api';
import { backupBermasalah } from './BackupDatabase';
import ProfilOwner from './ProfilOwner';
import useKembali from '../hooks/useKembali';
import { NAMA_VERSI, VERSI } from '../utils/versi';
import toast from 'react-hot-toast';

// Nav untuk superadmin
const SUPER_NAV = [
  { to: '/dashboard',     icon: LayoutDashboard, label: 'Dashboard'     },
  { to: '/client',        icon: Building2,       label: 'Client'        },
  { to: '/subscriptions', icon: CreditCard,      label: 'Langganan',    badge: 'sub_pending' },
  { to: '/kritik-saran',  icon: MessageSquare,   label: 'Kritik & Saran', badge: 'saran' },
  { to: '/katalog-servis', icon: Wrench,         label: 'Katalog Servis' },
  { to: '/pengumuman',    icon: Megaphone,       label: 'Pengumuman'    },
  { to: '/database',      icon: Database,        label: 'Database',     badge: 'backup' },
  { to: '/pengaturan',    icon: Settings,        label: 'Pengaturan'    },
];

// Nav untuk owner. `grup` = judul kelompok yang tampil sebelum menu itu.
const OWNER_NAV = [
  { to: '/owner',           icon: LayoutDashboard, label: 'Dashboard',  grup: 'Ringkasan' },
  { to: '/owner/modal-harian', icon: Landmark,     label: 'Modal Harian' },
  { to: '/owner/cabang',    icon: Building2,       label: 'Cabang'     },
  { to: '/owner/transaksi', icon: ShoppingCart,    label: 'Transaksi',  grup: 'Operasional' },
  { to: '/owner/stok',      icon: Package,         label: 'Stok'       },
  { to: '/owner/saldo',     icon: Wallet,          label: 'Saldo'      },
  { to: '/owner/transfer',  icon: ArrowLeftRight,  label: 'Transfer Cabang' },
  { to: '/owner/penjualan', icon: BarChart3,       label: 'Penjualan'  },
  { to: '/owner/service',   icon: Wrench,          label: 'Service HP' },
  { to: '/owner/closing',   icon: Calculator,      label: 'Closing'    },
  { to: '/keuangan',        icon: Wallet2,         label: 'Keuangan'   },
  { to: '/owner/laporan',   icon: FileText,        label: 'Laporan'    },
  { to: '/owner/karyawan',  icon: Users,           label: 'Karyawan',   grup: 'Tim' },
  { to: '/owner/absensi',   icon: Fingerprint,     label: 'Absensi'    },
  { to: '/owner/pengumuman',icon: Megaphone,       label: 'Pengumuman' },
  { to: '/owner/fitur',     icon: ToggleRight,     label: 'Fitur & Izin', grup: 'Lainnya' },
  { to: '/pengaturan',      icon: Settings,        label: 'Pengaturan' },
  { to: '/owner/notifikasi',icon: Bell,            label: 'Notifikasi' },
  { to: '/owner/bantuan',   icon: HelpCircle,      label: 'Bantuan',    badge: 'saran' },
];
// Menu Owner di bilah bawah HP; sisanya masuk "Lainnya".
const OWNER_BOTTOM_KEYS = ['/owner', '/owner/transaksi', '/owner/cabang', '/owner/karyawan', '/owner/absensi'];

// Nav untuk admin & karyawan
const navItems = [
  { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard',  adminOnly: true },
  { to: '/transaksi',   icon: ShoppingCart,    label: 'Transaksi' },
  { to: '/stok',        icon: Package,         label: 'Stok',       badge: 'low_stock' },
  { to: '/service',     icon: Wrench,          label: 'Service HP' },
  { to: '/saldo',       icon: Wallet,          label: 'Saldo'     },
  { to: '/transfer-cabang', icon: ArrowLeftRight, label: 'Transfer Cabang', izin: 'transfer' },
  { to: '/closing-kas', icon: Calculator,      label: 'Closing'   },
  { to: '/keuangan',    icon: Wallet2,         label: 'Keuangan'  },
  { to: '/absensi',     icon: Fingerprint,     label: 'Absensi'   },
  { to: '/laporan',     icon: BarChart3,       label: 'Laporan',   adminOnly: true },
  { to: '/pelanggan',   icon: Users,           label: 'Pelanggan' },
  { to: '/pengaturan',  icon: Settings,        label: 'Pengaturan', adminOnly: true },
];

// Menu tetap menyala di halaman rinciannya, misalnya /owner/cabang/<id> → Cabang.
// '/owner' harus sama persis karena menjadi awalan semua menu Owner.
const menuAktif = (to, pathname) =>
  pathname === to || (to !== '/owner' && pathname.startsWith(`${to}/`));

const BOTTOM_NAV_KEYS = ['/dashboard', '/transaksi', '/stok', '/saldo', '/absensi', '/owner'];

// Hanya profil Owner yang bisa diklik (onClick terisi); peran lain tetap tampilan biasa.
const Profil = ({ onClick, className, children, ...sisa }) => (onClick
  ? <button type="button" onClick={onClick} aria-label="Akun saya" className={`${className} text-left`} {...sisa}>{children}</button>
  : <div className={className} {...sisa}>{children}</div>);

// Nama menu di sidebar kecil melayang di luar daftar yang bisa digeser, jadi letaknya
// diambil dari menu yang sedang ditunjuk.
const letakkanNama = (e) => {
  const link = e.target.closest?.('.sidebar-link');
  if (!link) return;
  const r = link.getBoundingClientRect();
  link.style.setProperty('--nama-y', `${r.top + r.height / 2}px`);
};

// kecil: sidebar komputer tinggal ikon. Tampilan HP tidak terpengaruh.
export default function Sidebar({ lowStockCount = 0, notifBell = null, loncengSamping = null, kecil = false, onUbahLebar }) {
  const { user, logout, isAdmin, isSuperAdmin, isOwner, cabang, darkMode, toggleDarkMode, segarkanFitur } = useAuth();
  const { fitur, sisa, izin } = useFitur();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  useKembali(drawerOpen, () => setDrawerOpen(false));
  const [pendingPayment, setPendingPayment] = useState(0);
  const [jumlahSaran, setJumlahSaran] = useState(0);
  const [masalahBackup, setMasalahBackup] = useState(false);

  // Ambil jumlah pembayaran pending untuk superadmin
  // Auto-close drawer & modal saat navigasi — cegah overlay tersangkut
  useEffect(() => {
    setDrawerOpen(false);
    setShowChangePw(false);
    setBukaProfil(false);
    segarkanFitur();
  }, [location.pathname, segarkanFitur]);

  // Tutup drawer/modal dengan tombol Escape
  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setShowChangePw(false);
      }
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, []);

  useEffect(() => {
    if (!isSuperAdmin) return undefined;
    const hitung = () => api.get('/superadmin/langganan')
      .then(r => {
        const { langganan, transfer = [] } = r.data.data;
        const dikirim = new Set(transfer.map(b => String(b.owner))); // yang sudah kirim bukti jangan dihitung dua kali
        setPendingPayment(transfer.length + langganan.filter(l => l.keadaan === 'menunggu' && !dikirim.has(String(l._id))).length);
      })
      .catch(() => {});
    hitung();
    window.addEventListener('langganan-berubah', hitung);
    return () => window.removeEventListener('langganan-berubah', hitung);
  }, [isSuperAdmin]);

  // Kritik & Saran: Owner = balasan belum dilihat, Super Admin = pesan belum dibalas.
  useEffect(() => {
    if (!isSuperAdmin && !isOwner) return undefined;
    const hitung = () => kritikSaranAPI.jumlah().then(r => setJumlahSaran(r.data.jumlah || 0)).catch(() => {});
    hitung();
    window.addEventListener('saran-berubah', hitung);
    return () => window.removeEventListener('saran-berubah', hitung);
  }, [isSuperAdmin, isOwner]);

  useEffect(() => {
    if (!isSuperAdmin) return undefined;
    const cek = () => backupAPI.status().then(r => setMasalahBackup(backupBermasalah(r.data.data))).catch(() => {});
    cek();
    window.addEventListener('backup-berubah', cek);
    return () => window.removeEventListener('backup-berubah', cek);
  }, [isSuperAdmin]);

  const handleLogout = () => { logout(); navigate('/login'); };

  // Profil Owner bisa diklik: email dan password akun.
  const [bukaProfil, setBukaProfil] = useState(false);
  const tanpaEmail = isOwner && !user?.email;
  const lihatProfil = isOwner ? () => { setDrawerOpen(false); setBukaProfil(true); } : undefined;

  // Ganti password sendiri — bisa diakses semua role dari sidebar
  const [showChangePw, setShowChangePw] = useState(false);
  useKembali(showChangePw, () => setShowChangePw(false));
  const [changePwForm, setChangePwForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPw, setChangingPw]     = useState(false);

  const handleChangeMyPassword = async () => {
    if (!changePwForm.oldPassword || !changePwForm.newPassword) return toast.error('Semua field wajib diisi');
    if (changePwForm.newPassword.length < 6) return toast.error('Password baru minimal 6 karakter');
    if (changePwForm.newPassword !== changePwForm.confirmPassword) return toast.error('Konfirmasi password tidak cocok');
    setChangingPw(true);
    try {
      await authAPI.changeMyPassword(changePwForm.oldPassword, changePwForm.newPassword);
      toast.success('Password berhasil diubah!');
      setShowChangePw(false);
      setChangePwForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) { toast.error(err.response?.data?.message || 'Password lama salah'); }
    finally { setChangingPw(false); }
  };

  const getBadgeCount = (badge) => {
    if (badge === 'low_stock') return lowStockCount;
    if (badge === 'sub_pending') return pendingPayment;
    if (badge === 'saran') return jumlahSaran;
    if (badge === 'backup') return masalahBackup ? 1 : 0;
    return 0;
  };

  // Servis yang belum selesai tetap bisa dibuka walaupun fiturnya mati.
  const servisTampil = fitur.servis || sisa.servis > 0;
  const activeNav = isSuperAdmin
    ? SUPER_NAV
    : (isOwner ? OWNER_NAV : navItems.filter(item => (!item.adminOnly || isAdmin) && (!item.izin || izin[item.izin])))
      .filter(item => servisTampil || !item.to.endsWith('/service'))
      .map(item => (!fitur.absen && item.to.endsWith('/absensi') ? { ...item, label: 'Slip Gaji' } : item));

  const mainItems = isSuperAdmin
    ? SUPER_NAV.slice(0, 4)
    : isOwner
      ? activeNav.filter(item => OWNER_BOTTOM_KEYS.includes(item.to))
      : activeNav.filter(item => BOTTOM_NAV_KEYS.includes(item.to));

  const moreItems = isSuperAdmin
    ? SUPER_NAV.slice(4)
    : isOwner
      ? activeNav.filter(item => !OWNER_BOTTOM_KEYS.includes(item.to))
      : activeNav.filter(item => !BOTTOM_NAV_KEYS.includes(item.to));
  const isMoreActive = moreItems.some(item => menuAktif(item.to, location.pathname));

  const roleLabel = isSuperAdmin
    ? '⭐ Super Admin'
    : isOwner
      ? '🏪 Owner'
      : cabang
        ? `📍 ${cabang.nama}`
        : 'Management System';

  const roleColor = isSuperAdmin
    ? 'text-amber-500'
    : isOwner
      ? 'text-green-500'
      : 'text-primary-500';

  // Tepat di bawah logo, di tempat yang sama saat menu lebar maupun kecil.
  const tombolLebar = (
    <button type="button" onClick={onUbahLebar} aria-expanded={!kecil} title={kecil ? 'Lebarkan menu' : undefined}
      aria-label={kecil ? 'Lebarkan menu' : 'Kecilkan menu'}
      className={`h-9 rounded-lg flex items-center gap-2 text-xs font-semibold text-white hover:bg-white/15 ${kecil ? 'w-10 justify-center' : 'mt-1.5 pl-2.5 pr-3'}`}>
      {kecil ? <PanelLeftOpen size={20} aria-hidden="true" /> : <><PanelLeftClose size={20} aria-hidden="true" /> Kecilkan menu</>}
    </button>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={`sidebar-utama hidden lg:flex flex-col ${kecil ? 'sidebar-kecil w-[72px]' : 'w-60'} fixed inset-y-0 left-0 z-30 shadow-lg`}
        onMouseOver={kecil ? letakkanNama : undefined} onFocus={kecil ? letakkanNama : undefined}>
        <div className="flex flex-col h-full">
          <div className={`px-4 pt-4 pb-2 border-b border-white/10`}>
            <div className={`flex items-center ${kecil ? 'flex-col gap-1.5' : 'gap-2.5'}`}>
              <div className="w-10 h-10 flex-shrink-0 rounded-xl overflow-hidden shadow-glow">
                <img src="/logo-kontera.png" alt="KonterA" className="w-full h-full object-contain" />
              </div>
              <div className="hanya-lebar flex-1 min-w-0">
                <p className="font-bold text-white text-sm leading-tight">KonterA</p>
                {isOwner ? (
                  <div className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide"
                    style={{background:'#FAEEDA', color:'#854F0B'}}>
                    ★ Owner plan
                  </div>
                ) : (
                  <p className={`text-xs font-semibold ${roleColor}`}>{roleLabel}</p>
                )}
              </div>
              {kecil && tombolLebar}
              {loncengSamping}
            </div>
            {!kecil && tombolLebar}
          </div>
          <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
            {activeNav.map(({ to, icon: Icon, label, badge, grup }, i) => {
              const count = badge ? getBadgeCount(badge) : 0;
              return (
                <React.Fragment key={to}>
                  {grup && kecil && i > 0 && <div className="border-t border-white/20 mx-2 my-2" />}
                  {grup && !kecil && (
                    <p className={`text-xs font-semibold text-white/75 px-4 mb-1 ${i > 0 ? 'pt-3' : ''}`}>{grup}</p>
                  )}
                  <NavLink to={to} end={to === '/owner'}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    style={({ isActive }) => isOwner && isActive
                      ? { boxShadow: 'inset 3px 0 0 #F59E0B' }
                      : undefined}>
                    <Icon size={18} />
                    <span className="flex-1">{label}</span>
                    {count > 0 && (
                      <span className="badge badge-red text-xs">{count > 99 ? '99+' : count}</span>
                    )}
                  </NavLink>
                </React.Fragment>
              );
            })}
          </nav>
          <div className="px-3 py-4 border-t border-white/10">
            {/* Saat kecil hanya profil Owner yang tetap ada, karena bisa diklik */}
            {(!kecil || isOwner) && <Profil onClick={lihatProfil} title={kecil ? user?.name : undefined}
              className={`flex items-center gap-3 py-2.5 rounded-xl mb-2 w-full ${kecil ? 'justify-center' : 'px-3'}`} style={{background:'rgba(255,255,255,0.10)'}}>
              <div className="relative w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white text-xs font-bold">
                {user?.name?.[0]?.toUpperCase()}
                {kecil && tanpaEmail && <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber-400" aria-hidden="true" />}
              </div>
              <div className="hanya-lebar flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
                {tanpaEmail
                  ? <p className="text-xs font-semibold text-amber-300">Email belum diisi</p>
                  : <p className={`text-xs capitalize ${isOwner ? 'text-white/80' : 'text-violet-300'}`}>{user?.role}</p>}
              </div>
              {isOwner && !kecil && <ChevronRight size={16} className="text-white/80 flex-shrink-0" aria-hidden="true" />}
            </Profil>}
            {isOwner && !kecil && (
              <div className="border-t border-white/10 mt-3 pt-3 mb-2 px-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md overflow-hidden shrink-0">
                    <img src="/logo-kontera.png" alt="" className="w-full h-full object-contain" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-white/80 leading-tight">KonterA</p>
                    <p className="text-[9px] text-white/70 leading-tight">Sistem Manajemen Konter</p>
                  </div>
                </div>
              </div>
            )}
            {/* Tampilan Owner selalu terang — toggle disembunyikan */}
            {!isOwner && (
              <button onClick={toggleDarkMode} className="sidebar-link w-full mb-1">
                {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            )}
            {!isAdmin && !isOwner && !isSuperAdmin && (
              <button onClick={() => setShowChangePw(true)} className="sidebar-link w-full mb-1">
                <Lock size={18} /><span>Ganti Password</span>
              </button>
            )}
            <p className={`text-[11px] text-white/80 pb-2 ${kecil ? 'text-center' : 'px-3'}`}>{kecil ? '' : '© 2026 KonterA · '}v{VERSI}</p>
            <button onClick={handleLogout} className="sidebar-link sidebar-keluar w-full"
              onMouseEnter={e=>e.currentTarget.style.background='rgba(239,68,68,0.15)'}
              onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
              <LogOut size={18} /><span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-white border-b border-slate-100 shadow-sm"
           style={{ paddingTop: 'var(--safe-top)' }}>
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg overflow-hidden">
              <img src="/logo-kontera.png" alt="KonterA" className="w-full h-full object-contain" />
            </div>
            <span className="font-bold text-slate-800 text-sm">KonterA</span>
          </div>
          <span className={`text-xs font-semibold uppercase tracking-wider ${isOwner ? 'text-slate-500' : isSuperAdmin ? 'text-sky-800' : 'text-violet-300/60'}`}>
            {activeNav.find(i => menuAktif(i.to, location.pathname))?.label || ''}
          </span>
          <div className="flex items-center gap-2">
          {notifBell}
          <Profil onClick={lihatProfil} className="relative">
            <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-xs font-bold">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            {/* Badge total notifikasi di mobile */}
            {(lowStockCount + pendingPayment) > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                {lowStockCount + pendingPayment > 9 ? '9+' : lowStockCount + pendingPayment}
              </span>
            )}
            {tanpaEmail && <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber-500 border-2 border-white" />}
          </Profil>
          </div>
        </div>
      </div>

      {/* Mobile Spacer */}
      <div className="lg:hidden h-14" />

      {/* Mobile Bottom Nav */}
      <nav className="bottom-nav lg:hidden">
        <div className="flex items-stretch px-1 pt-1">
          {mainItems.map(({ to, icon: Icon, label, badge }) => {
            const isActive = menuAktif(to, location.pathname);
            const count = badge ? getBadgeCount(badge) : 0;
            return (
              <NavLink key={to} to={to} end className={`bottom-nav-item ${isActive ? 'active' : ''}`}>
                <div className="relative">
                  <Icon size={22} strokeWidth={isActive ? 2.5 : 1.8} />
                  {count > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                      {count > 9 ? '9+' : count}
                    </span>
                  )}
                </div>
                <span>{label}</span>
                {isActive && <span className="active-dot" />}
              </NavLink>
            );
          })}
          {(moreItems.length > 0 || isOwner) && (
            <button className={`bottom-nav-item ${isMoreActive || drawerOpen ? 'active' : ''}`}
              onClick={() => setDrawerOpen(v => !v)}>
              <Menu size={22} strokeWidth={isMoreActive || drawerOpen ? 2.5 : 1.8} />
              <span>Lainnya</span>
              {(isMoreActive || drawerOpen) && <span className="active-dot" />}
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDrawerOpen(false)} />
          {/* Tidak boleh lebih tinggi dari layar: kepala dan Logout tetap terlihat, daftar menunya yang digeser. */}
          <div className="relative bg-white rounded-t-2xl shadow-2xl animate-slide-up flex flex-col"
               style={{ maxHeight: 'calc(100% - 1.5rem - var(--safe-top))', paddingBottom: 'calc(0.5rem + var(--safe-bottom))' }}>
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-200" />
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 flex-shrink-0">
              <Profil onClick={lihatProfil} className="flex items-center gap-3 min-w-0 flex-1 py-1">
                <div className="w-9 h-9 rounded-full bg-primary-600 flex items-center justify-center text-white text-sm font-bold">
                  {user?.name?.[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">{user?.name}</p>
                  {tanpaEmail
                    ? <p className="text-xs font-semibold text-amber-700">Email belum diisi</p>
                    : <p className={`text-xs ${isOwner ? 'text-slate-500' : 'text-slate-400 capitalize'}`}>{isOwner ? 'Owner, lihat akun' : user?.role}</p>}
                </div>
                {isOwner && <ChevronRight size={16} className="text-slate-500" aria-hidden="true" />}
              </Profil>
              <button onClick={() => setDrawerOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <X size={16} />
              </button>
            </div>
            <div className="px-3 py-3 space-y-0.5 flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {moreItems.map(({ to, icon: Icon, label, badge }) => {
                const isActive = menuAktif(to, location.pathname);
                const count = badge ? getBadgeCount(badge) : 0;
                return (
                  <NavLink key={to} to={to} onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all ${
                      isActive ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-50'
                    }`}>
                    <Icon size={20} />
                    <span className="flex-1 text-sm font-semibold">{label}</span>
                    {count > 0 && (
                      <span className="badge badge-red text-xs">{count}</span>
                    )}
                    <ChevronRight size={16} className="opacity-40" />
                  </NavLink>
                );
              })}
            </div>
            <div className="px-3 pt-1 border-t border-slate-100 mx-3 flex-shrink-0">
              {!isOwner && (
                <button onClick={toggleDarkMode}
                  className="flex items-center gap-4 w-full px-4 py-3.5 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all">
                  {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                  <span className="text-sm font-semibold">{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
              )}
              {!isAdmin && !isOwner && !isSuperAdmin && (
                <button onClick={() => { setShowChangePw(true); setDrawerOpen(false); }}
                  className="flex items-center gap-4 w-full px-4 py-3.5 rounded-xl text-slate-600 hover:bg-amber-50 hover:text-amber-600 transition-all">
                  <Lock size={20} />
                  <span className="text-sm font-semibold">Ganti Password</span>
                </button>
              )}
              <button onClick={handleLogout}
                className="flex items-center gap-4 w-full px-4 py-3.5 rounded-xl text-red-500 hover:bg-red-50 transition-all">
                <LogOut size={20} />
                <span className="text-sm font-semibold">Logout</span>
              </button>
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-2">{NAMA_VERSI}</p>
            </div>
          </div>
        </div>
      )}

      {bukaProfil && isOwner && (
        <ProfilOwner onClose={() => setBukaProfil(false)}
          gantiPassword={() => { setBukaProfil(false); setShowChangePw(true); }} />
      )}

      {/* Modal Ganti Password — semua role */}
      {showChangePw && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Lock size={18} className="text-primary-600" />
                <h3 className="font-bold text-slate-800">Ganti Password</h3>
              </div>
              <button onClick={() => { setShowChangePw(false); setChangePwForm({ oldPassword: '', newPassword: '', confirmPassword: '' }); }}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200">
                <X size={14} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Password Lama *</label>
                <input type="password" className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
                  placeholder="Password yang sekarang"
                  value={changePwForm.oldPassword} onChange={e => setChangePwForm(f => ({ ...f, oldPassword: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Password Baru *</label>
                <input type="password" className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
                  placeholder="Min. 6 karakter"
                  value={changePwForm.newPassword} onChange={e => setChangePwForm(f => ({ ...f, newPassword: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Konfirmasi Password Baru *</label>
                <input type="password" className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
                  placeholder="Ulangi password baru"
                  value={changePwForm.confirmPassword} onChange={e => setChangePwForm(f => ({ ...f, confirmPassword: e.target.value }))} />
              </div>
              {changePwForm.newPassword && changePwForm.confirmPassword && changePwForm.newPassword !== changePwForm.confirmPassword && (
                <p className="text-xs text-red-500">⚠️ Password tidak cocok</p>
              )}
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => { setShowChangePw(false); setChangePwForm({ oldPassword: '', newPassword: '', confirmPassword: '' }); }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50">
                Batal
              </button>
              <button onClick={handleChangeMyPassword} disabled={changingPw}
                className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-bold disabled:opacity-70">
                {changingPw ? 'Menyimpan...' : 'Simpan Password'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

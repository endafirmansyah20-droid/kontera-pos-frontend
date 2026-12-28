import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import KritikSaranOwner from '../components/KritikSaran';
import {
  HelpCircle, Search, MessageCircle, Mail, ChevronDown,
  LayoutDashboard, Building2, Users, ShoppingCart, Wrench,
  Wallet2, BarChart3, BookOpen, Inbox, Store, Calculator,
} from 'lucide-react';
import { PANEL_STYLE } from '../utils/ownerTheme';


const WA_NUMBER = '6288210152625';
const EMAIL     = 'konterapos@gmail.com';

const FAQ = [
  {
    q: 'Bagaimana cara menambah cabang baru?',
    a: 'Buka menu Cabang di sidebar Owner → klik tombol "Tambah Cabang" di kanan atas → isi nama, alamat, dan data kontak → simpan. Cabang baru langsung aktif dan bisa diisi karyawan lewat menu Karyawan.',
  },
  {
    q: 'Bagaimana cara reset password karyawan?',
    a: 'Buka menu Karyawan → klik nama karyawan yang password-nya mau direset → di halaman detail, klik "Reset Password" → masukkan password baru minimal 6 karakter → simpan. Password lama otomatis tidak berlaku.',
  },
  {
    q: 'Di mana saya bisa melihat laporan bulanan?',
    a: 'Buka menu Laporan → pilih tab "Laporan Bulanan". Pilih bulan dan tahun, laporan omzet, laba kotor, dan pengeluaran akan tampil per cabang. Bisa juga filter per cabang tertentu lewat dropdown di atas.',
  },
  {
    q: 'Bagaimana cara export laporan ke PDF?',
    a: 'Di halaman Laporan (baik Laporan Bulanan maupun Riwayat), setelah data tampil, klik tombol "Cetak / Print" di kanan atas. Browser akan membuka dialog print — pilih "Save as PDF" sebagai printer untuk menyimpan sebagai file PDF.',
  },
  {
    q: 'Apa itu mode Grosir dan kapan dipakai?',
    a: 'Mode Grosir dipakai saat transaksi dengan harga khusus (pembelian jumlah banyak/reseller). Di halaman Transaksi ada toggle Ritel/Grosir — kalau mode Grosir aktif, harga produk otomatis pakai "harga grosir" yang sudah diatur di Stok. Laporan Ritel vs Grosir menampilkan perbandingan omzet keduanya.',
  },
  {
    q: 'Bagaimana cara aktifkan login dengan Google?',
    a: 'Login Google khusus untuk Owner. Di halaman Masuk, klik tombol Google lalu pilih akun Google yang emailnya sama dengan email akun Owner Anda. Admin dan karyawan masuk dengan username dan password.',
  },
  {
    q: 'Saya lupa password, bagaimana cara masuk?',
    a: 'Owner: di halaman Masuk, ketuk "Lupa password?", ketik email akun Anda, lalu masukkan kode 6 angka yang dikirim ke email itu untuk membuat password baru. Admin dan karyawan: minta Owner mengganti password lewat menu Karyawan.',
  },
  {
    q: 'Bagaimana cara ganti password saya sendiri?',
    a: 'Untuk role karyawan/kasir: buka sidebar → klik "Ganti Password" di bagian bawah. Untuk Owner: masuk ke Pengaturan → tab Akun → isi password lama & baru → simpan. Password minimal 6 karakter.',
  },
  {
    q: 'Kenapa data tidak muncul setelah ganti cabang?',
    a: 'Coba refresh halaman (F5) — beberapa halaman cache data cabang sebelumnya. Kalau masih kosong, cek dropdown pemilih cabang di bagian atas halaman: pastikan cabang yang benar sudah dipilih. Kalau tetap tidak muncul, kemungkinan cabang tersebut memang belum ada transaksi di periode itu.',
  },
  {
    q: 'Bagaimana cara nonaktifkan cabang?',
    a: 'Buka menu Cabang → klik cabang yang mau dinonaktifkan → tombol "Nonaktifkan" di detail cabang. Cabang non-aktif tidak bisa dipakai transaksi baru, tapi data lama tetap tersimpan dan bisa dilihat di laporan. Bisa diaktifkan kembali kapan saja.',
  },
  {
    q: 'Berapa biaya langganannya?',
    a: 'Toko baru gratis 30 hari. Setelah itu Rp35.000/bulan untuk cabang pertama, dan setiap tambah cabang Rp10.000/bulan. Semua cabang ditagih jadi satu di tanggal yang sama. Cabang yang ditambah di tengah bulan langsung bisa dipakai, biayanya ikut tagihan berikutnya. Selama masa gratis Anda bisa punya 2 cabang; kalau mau lebih, bayar dulu dan sisa hari gratisnya tidak hangus. Untuk membayar, buka menu Cabang lalu tekan tombol bayar di kartu tagihan. QRIS (bila tersedia) langsung aktif setelah lunas, transfer bank dikonfirmasi dalam 1x24 jam.',
  },
];

const PANDUAN = [
  {
    icon: LayoutDashboard,
    title: 'Dashboard',
    desc: 'Ringkasan real-time seluruh cabang: total omzet hari ini, transaksi, top produk, dan grafik penjualan per jam. Cocok untuk cek kondisi bisnis sekilas.',
  },
  {
    icon: Store,
    title: 'Transaksi',
    desc: 'Kasir untuk Anda yang ikut jaga toko, tanpa perlu akun karyawan. Kalau cabangnya lebih dari satu, pilih dulu cabangnya. Transaksi tercatat atas nama Anda, dan stok serta saldo cabang itu ikut berubah.',
  },
  {
    icon: Building2,
    title: 'Cabang',
    desc: 'Kelola daftar cabang: tambah cabang baru, edit alamat/kontak, nonaktifkan cabang yang tidak dipakai. Setiap cabang punya data transaksi & stok terpisah.',
  },
  {
    icon: Users,
    title: 'Karyawan',
    desc: 'Daftar semua karyawan lintas cabang dengan statistik performa (transaksi, omzet). Klik nama untuk detail per-karyawan atau reset password.',
  },
  {
    icon: ShoppingCart,
    title: 'Penjualan',
    desc: 'Rekap transaksi penjualan semua cabang. Filter per tanggal, cabang, atau metode pembayaran. Bisa lihat detail transaksi termasuk transaksi yang di-void.',
  },
  {
    icon: Wrench,
    title: 'Service HP',
    desc: 'Rekap transaksi servis HP: daftar servis masuk, status pengerjaan, dan omzet servis per cabang. Termasuk keuangan spare-part servis. Buka tab Kelola Servis untuk menerima servis baru, mengubah status, dan mengurus sparepart sendiri.',
  },
  {
    icon: Calculator,
    title: 'Closing',
    desc: 'Tutup kas dan hitung stok sendiri, tanpa perlu akun karyawan. Kalau cabangnya lebih dari satu, pilih dulu cabangnya. Closing tercatat atas nama Anda.',
  },
  {
    icon: Wallet2,
    title: 'Keuangan',
    desc: 'Catatan pemasukan, pengeluaran, hutang, dan piutang lintas cabang. Buat entri manual di sini untuk biaya operasional yang tidak masuk kategori transaksi.',
  },
  {
    icon: BarChart3,
    title: 'Laporan',
    desc: 'Empat tab utama: Riwayat Closing kas, Riwayat Pembelian stok, Laporan Bulanan (omzet & laba), dan perbandingan Ritel vs Grosir. Bisa di-export.',
  },
];

function GradientPanel({ children, style = {}, className = '' }) {
  return (
    <div className={className} style={{
      ...PANEL_STYLE, padding: 16,
      ...style,
    }}>{children}</div>
  );
}

function ContactCard() {
  const btnBase = {
    flex: 1, minWidth: 180,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    padding: '12px 16px', borderRadius: 10,
    fontSize: 13, fontWeight: 700,
    textDecoration: 'none',
    transition: 'transform 0.1s, background 0.15s',
  };
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <a href={`https://wa.me/${WA_NUMBER}`} target="_blank" rel="noopener noreferrer"
        style={{
          ...btnBase,
          background: '#15803d', color: '#fff',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 12px -2px rgba(34,197,94,0.35)',
        }}
        onMouseEnter={e => e.currentTarget.style.background = '#166534'}
        onMouseLeave={e => e.currentTarget.style.background = '#15803d'}
      >
        <MessageCircle size={16} />
        <span>Chat WhatsApp</span>
      </a>
      <a href={`mailto:${EMAIL}`}
        style={{
          ...btnBase,
          background: '#f1f5f9', color: '#1e293b',
          border: '1px solid #e2e8f0',
        }}
        onMouseEnter={e => e.currentTarget.style.background = '#e2e8f0'}
        onMouseLeave={e => e.currentTarget.style.background = '#f1f5f9'}
      >
        <Mail size={16} />
        <span>Kirim Email</span>
      </a>
    </div>
  );
}

function FaqItem({ item, open, onToggle }) {
  return (
    <div style={{
      background: '#f8fafc',
      border: '1px solid #e2e8f0',
      borderRadius: 10,
      overflow: 'hidden',
    }}>
      <button type="button" onClick={onToggle}
        style={{
          width: '100%', padding: '12px 14px',
          background: 'transparent', border: 'none',
          display: 'flex', alignItems: 'center', gap: 10,
          cursor: 'pointer', color: '#1e293b',
          textAlign: 'left',
        }}>
        <HelpCircle size={14} style={{ color: '#4f46e5', flexShrink: 0 }} />
        <span style={{ flex: 1, fontSize: 13, fontWeight: 600, lineHeight: 1.4 }}>
          {item.q}
        </span>
        <ChevronDown size={16} style={{
          color: '#64748b',
          transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          transition: 'transform 0.2s',
          flexShrink: 0,
        }} />
      </button>
      {open && (
        <div style={{
          padding: '0 14px 14px 38px',
          color: '#475569',
          fontSize: 12, lineHeight: 1.6,
        }}>
          {item.a}
        </div>
      )}
    </div>
  );
}

function PanduanCard({ item }) {
  const Icon = item.icon;
  return (
    <div style={{
      background: '#f8fafc',
      border: '1px solid #e2e8f0',
      borderRadius: 10, padding: 14,
      display: 'flex', gap: 12, alignItems: 'flex-start',
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: 10,
        background: 'rgba(127,119,221,0.20)',
        border: '1px solid rgba(127,119,221,0.35)',
        color: '#4338ca',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={16} />
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <p style={{
          color: '#1e293b', fontSize: 13, fontWeight: 700,
          margin: 0, lineHeight: 1.3,
        }}>{item.title}</p>
        <p style={{
          color: '#475569', fontSize: 12,
          margin: '4px 0 0', lineHeight: 1.5,
        }}>{item.desc}</p>
      </div>
    </div>
  );
}

export default function OwnerBantuanPage() {
  const [search, setSearch] = useState('');
  const [openIdx, setOpenIdx] = useState(null);

  const filteredFaq = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return FAQ;
    return FAQ.filter(f =>
      f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div className="space-y-4">
      {/* Header + Search */}
      <GradientPanel>
        <div className="flex items-start gap-3 flex-wrap">
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: '#f1f5f9',
            border: '1px solid #e2e8f0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <HelpCircle size={18} style={{ color: '#1e293b' }} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 style={{
              color: '#1e293b', fontSize: 16, fontWeight: 700,
              margin: 0, lineHeight: 1.2,
            }}>Pusat Bantuan</h2>
            <p style={{
              color: '#475569', fontSize: 12,
              margin: '2px 0 0',
            }}>
              Cari jawaban dari pertanyaan umum atau hubungi tim support kami
            </p>
          </div>
        </div>

        <div className="mt-4" style={{ position: 'relative' }}>
          <Search size={14} style={{
            position: 'absolute', left: 12, top: '50%',
            transform: 'translateY(-50%)',
            color: '#64748b',
            pointerEvents: 'none',
          }} />
          <input type="text" value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari pertanyaan… (misal: reset password, cabang, laporan)"
            style={{
              width: '100%',
              background: '#fff',
              border: '1px solid #e2e8f0',
              color: '#1e293b',
              borderRadius: 10,
              padding: '10px 12px 10px 34px',
              fontSize: 13, outline: 'none',
            }} />
        </div>
      </GradientPanel>

      {/* Kontak Support */}
      <GradientPanel>
        <div className="flex items-center gap-2 mb-3">
          <MessageCircle size={14} style={{ color: '#4f46e5' }} />
          <h3 style={{
            color: '#1e293b', fontSize: 13, fontWeight: 700,
            margin: 0, textTransform: 'uppercase', letterSpacing: 0.5,
          }}>Butuh bantuan cepat?</h3>
        </div>
        <p style={{
          color: '#475569', fontSize: 12,
          margin: '0 0 12px', lineHeight: 1.5,
        }}>
          Tim support kami siap membantu setiap hari. Balasan WhatsApp biasanya dalam 15 menit di jam kerja.
        </p>
        <ContactCard />
      </GradientPanel>

      <KritikSaranOwner />

      {/* FAQ */}
      <GradientPanel>
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <div className="flex items-center gap-2">
            <HelpCircle size={14} style={{ color: '#4f46e5' }} />
            <h3 style={{
              color: '#1e293b', fontSize: 13, fontWeight: 700,
              margin: 0, textTransform: 'uppercase', letterSpacing: 0.5,
            }}>Pertanyaan yang sering diajukan</h3>
          </div>
          <span style={{ color: '#64748b', fontSize: 11 }}>
            {filteredFaq.length} dari {FAQ.length}
          </span>
        </div>

        {filteredFaq.length === 0 ? (
          <div style={{
            background: '#f8fafc',
            border: '1px dashed #cbd5e1',
            borderRadius: 12, padding: '32px 20px',
            textAlign: 'center',
          }}>
            <Inbox size={26} style={{ color: '#64748b', margin: '0 auto 8px' }} />
            <p style={{ color: '#1e293b', fontSize: 13, fontWeight: 700, margin: 0 }}>
              Tidak ada hasil untuk "{search}"
            </p>
            <p style={{ color: '#64748b', fontSize: 12, margin: '4px 0 0' }}>
              Coba kata kunci lain, atau hubungi support di atas.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredFaq.map((f, i) => (
              <FaqItem key={f.q} item={f}
                open={openIdx === i}
                onToggle={() => setOpenIdx(o => o === i ? null : i)} />
            ))}
          </div>
        )}
      </GradientPanel>

      {/* Panduan Penggunaan */}
      <GradientPanel>
        <div className="flex items-center gap-2 mb-3">
          <BookOpen size={14} style={{ color: '#4f46e5' }} />
          <h3 style={{
            color: '#1e293b', fontSize: 13, fontWeight: 700,
            margin: 0, textTransform: 'uppercase', letterSpacing: 0.5,
          }}>Panduan Penggunaan</h3>
        </div>
        <p style={{
          color: '#475569', fontSize: 12,
          margin: '0 0 12px', lineHeight: 1.5,
        }}>
          Ringkasan fungsi tiap menu di dashboard Owner.
        </p>
        <Link to="/onboarding" className="btn btn-primary mb-3"><BookOpen size={15} /> Buka panduan memulai</Link>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {PANDUAN.map(p => <PanduanCard key={p.title} item={p} />)}
        </div>
      </GradientPanel>

      <GradientPanel>
        <h3 className="font-bold text-slate-800 mb-1">Akun dan privasi</h3>
        <p className="text-sm text-slate-600 mb-3">Baca cara KonterA menjaga data toko Anda, atau minta akun dihapus.</p>
        <div className="flex flex-wrap gap-2">
          <Link to="/kebijakan-privasi" className="btn btn-outline">Kebijakan privasi</Link>
          <Link to="/syarat-ketentuan" className="btn btn-outline">Syarat dan ketentuan</Link>
          <Link to="/pengembalian-uang" className="btn btn-outline">Pengembalian uang</Link>
          <Link to="/tanya-jawab" className="btn btn-outline">Tanya jawab</Link>
          <Link to="/kontak" className="btn btn-outline">Kontak</Link>
          <Link to="/hapus-akun" className="btn btn-outline">Hapus akun</Link>
        </div>
      </GradientPanel>
    </div>
  );
}

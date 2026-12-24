import React, { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Package, Wallet, Users, Banknote, Landmark, Smartphone, Server,
  Lightbulb, Download, ChevronRight, LayoutDashboard, ShoppingCart,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Kanopi } from '../components/TokoKontera';
import './LoginPage.css';
import './OnboardingPage.css';

/* Panduan untuk pemilik toko yang baru mendaftar. Dibuka setelah daftar dan dari
   menu Bantuan. Nama menu dan tombol harus sama persis dengan yang ada di aplikasi.
   Angka di kolom contoh hanya karangan. */

const Cara = ({ langkah }) => <ol className="cara">{langkah.map((l, i) => <li key={i}>{l}</li>)}</ol>;
const Penting = ({ children }) => (
  <div className="penting"><Lightbulb size={19} aria-hidden="true" /><div>{children}</div></div>
);
const Baris = ({ icon: Icon, nama, ket, nilai }) => (
  <div className="baris">
    <span className="kiri">{Icon && <Icon size={20} aria-hidden="true" />}<span>{nama}{ket && <small>{ket}</small>}</span></span>
    <span>{nilai}</span>
  </div>
);

const HALAMAN = [
  {
    nama: 'Persiapan',
    judul: (toko) => `${toko} siap ditata`,
    antar: 'Isi barang dan saldo dulu, setelah itu Anda sudah bisa berjualan. Siapkan catatannya supaya sekali jalan langsung selesai.',
    isi: (
      <Cara langkah={[
        <>Masukkan barang yang dijual</>,
        <>Isi saldo awal: uang di laci, bank, e-wallet, dan server pulsa</>,
        <>Buat akun karyawan, kalau ada yang membantu</>,
        <>Mulai berjualan, dari akun Anda atau akun karyawan</>,
      ]} />
    ),
    contoh: (
      <div className="contoh">
        <small>Yang perlu disiapkan</small>
        <Baris icon={Package} nama="Daftar barang" ket="Nama, harga beli, harga jual, jumlah" />
        <Baris icon={Banknote} nama="Uang di laci" ket="Hitung uang tunai sekarang" />
        <Baris icon={Wallet} nama="Saldo setiap akun" ket="Bank, e-wallet, dan server pulsa" />
        <Baris icon={Users} nama="Nama karyawan" ket="Kalau ada yang membantu di toko" />
      </div>
    ),
  },
  {
    nama: 'Barang',
    judul: () => 'Masukkan barang yang dijual',
    antar: 'Mulai dari yang paling laku dulu. Sisanya bisa menyusul.',
    isi: (
      <>
        <Cara langkah={[
          <>Buka menu <b>Stok</b>, lalu pilih toko Anda di <b>Pilih Cabang</b></>,
          <>Tekan tombol <b>Tambah Produk</b></>,
          <>Isi nama, harga jual, harga modal, dan stok awal</>,
          <>Simpan, lalu ulangi untuk barang berikutnya</>,
        ]} />
        <Penting>Jangan lewatkan <b>harga modal</b>. Tanpa itu, laba yang tampil di laporan akan terlalu besar. Kalau nanti belanja barang lagi, pakai tombol <b>Pembelian</b> supaya stok dan uangnya ikut tercatat.</Penting>
      </>
    ),
    contoh: (
      <div className="contoh">
        <small>Contoh pengisian</small>
        <Baris nama="Nama produk" nilai="Voucher Axis 5GB" />
        <Baris nama="Harga jual" nilai="Rp 15.000" />
        <Baris nama="Harga modal" nilai="Rp 12.500" />
        <Baris nama="Stok awal" nilai="20" />
        <div className="untung"><span>Laba per lembar</span><span>Rp 2.500</span></div>
      </div>
    ),
  },
  {
    nama: 'Saldo',
    judul: () => 'Isi saldo awal',
    antar: 'Isi sesuai jumlah yang benar-benar ada sekarang. Setelah itu saldonya bergerak sendiri mengikuti transaksi.',
    isi: (
      <>
        <Cara langkah={[
          <>Buka menu <b>Saldo</b>, lalu pilih toko Anda di <b>Pilih Cabang</b></>,
          <>Di kartu Kas Tunai, tekan <b>Koreksi</b> dan isi jumlah uang di laci</>,
          <>Di akun lain, tekan tombol bergambar pensil dan isi saldonya</>,
          <>Akunnya belum ada? Tekan <b>Kelola Akun</b>, lalu <b>Tambah Akun</b></>,
        ]} />
        <Penting>Koreksi dipakai untuk saldo awal atau saat ada selisih. Untuk menambah saldo sehari-hari, pakai <b>Top Up</b> atau <b>Transfer Saldo</b>.</Penting>
      </>
    ),
    contoh: (
      <div className="contoh">
        <small>Contoh saldo awal</small>
        <Baris icon={Banknote} nama="Kas Tunai" ket="Uang di laci" nilai="Rp 1.500.000" />
        <Baris icon={Landmark} nama="BCA" ket="Bank" nilai="Rp 3.200.000" />
        <Baris icon={Smartphone} nama="DANA" ket="E-Wallet" nilai="Rp 750.000" />
        <Baris icon={Server} nama="Digipos" ket="Server Pulsa" nilai="Rp 1.000.000" />
      </div>
    ),
  },
  {
    nama: 'Karyawan',
    judul: () => 'Buat akun karyawan',
    antar: 'Anda bisa berjualan langsung dari akun pemilik. Menerima servis HP dan tutup kas juga bisa. Buat akun karyawan kalau ada yang membantu di toko.',
    isi: (
      <>
        <Cara langkah={[
          <>Buka menu <b>Pengaturan</b>, cari bagian <b>Manajemen Pengguna</b></>,
          <>Tekan <b>Tambah User</b></>,
          <>Isi nama, username, dan password</>,
          <>Pilih perannya dan cabang tempat bekerja, lalu simpan</>,
        ]} />
        <Penting>Buat satu akun untuk satu orang. Dengan begitu Anda tahu siapa yang melayani setiap transaksi.</Penting>
      </>
    ),
    contoh: (
      <div className="contoh">
        <small>Pilih peran yang sesuai</small>
        <div className="peran"><b>Karyawan</b><p>Transaksi, stok, servis HP, closing, dan absensi. Cocok untuk penjaga toko.</p></div>
        <div className="peran"><b>Admin</b><p>Semua menu karyawan, ditambah dashboard, laporan, dan pengaturan toko. Cocok untuk orang kepercayaan.</p></div>
      </div>
    ),
  },
  {
    nama: 'Jualan',
    judul: () => 'Mulai berjualan',
    antar: 'Pakai akun Anda sendiri, atau karyawan masuk dengan akunnya. Bisa di HP, laptop, atau komputer toko.',
    isi: (
      <>
        <Cara langkah={[
          <>Buka menu <b>Transaksi</b>. Kalau cabang Anda lebih dari satu, pilih dulu cabangnya</>,
          <>Pilih <b>Fisik</b> untuk barang, <b>Jasa</b> untuk layanan, atau <b>Digital</b> untuk pulsa dan sejenisnya</>,
          <>Pilih cara bayar: tunai, QRIS, transfer, atau hutang</>,
          <>Selesaikan transaksi, lalu tekan <b>Cetak</b> bila pembeli minta struk</>,
        ]} />
        <Penting>Salah input? Batalkan lewat menu Transaksi supaya stok dan saldonya kembali. Jangan ditutup dengan transaksi baru.</Penting>
        <a className="unduh" href="/downloads/konterapos.apk" download><Download size={18} aria-hidden="true" />Unduh aplikasi Android untuk cetak struk Bluetooth</a>
      </>
    ),
    contoh: (
      <div className="contoh">
        <small>Contoh satu hari di toko</small>
        {[
          ['Pagi', 'Karyawan absen', 'Menu Absensi, dengan foto dan lokasi'],
          ['Siang', 'Melayani pembeli', 'Menu Transaksi dan Service HP'],
          ['Malam', 'Tutup kas', 'Menu Closing, cocokkan uang di laci'],
          ['Kapan saja', 'Anda memantau', 'Dashboard, Penjualan, dan Laporan'],
        ].map(([jam, nama, ket]) => (
          <div className="baris" key={jam}><span className="kiri"><span className="jam">{jam}</span></span><span style={{ flex: 1, whiteSpace: 'normal', fontWeight: 600 }}>{nama}<small style={{ fontWeight: 500 }}>{ket}</small></span></div>
        ))}
      </div>
    ),
  },
  {
    nama: 'Selesai',
    judul: () => 'Mau mulai dari mana?',
    antar: 'Pilih salah satu dan langsung dikerjakan. Urutan yang disarankan dari atas ke bawah.',
    isi: (
      <Penting>Panduan ini bisa dibuka lagi kapan saja lewat menu <b>Bantuan</b>. Kalau masih bingung, <a href="https://wa.me/6288210152625" target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>tanya kami lewat WhatsApp</a>.</Penting>
    ),
    tujuan: [
      { icon: Package,         nama: 'Masukkan barang',   ket: 'Menu Stok',       ke: '/owner/stok' },
      { icon: Wallet,          nama: 'Isi saldo awal',    ket: 'Menu Saldo',      ke: '/owner/saldo' },
      { icon: Users,           nama: 'Buat akun karyawan', ket: 'Kalau ada yang membantu', ke: '/pengaturan' },
      { icon: ShoppingCart,    nama: 'Mulai berjualan',   ket: 'Menu Transaksi',  ke: '/owner/transaksi' },
      { icon: LayoutDashboard, nama: 'Lihat-lihat dulu',  ket: 'Dashboard',       ke: '/owner' },
    ],
  },
];

const AKHIR = HALAMAN.length - 1;

export default function OnboardingPage() {
  const { user, cabang, fetchMe } = useAuth();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const judulRef = useRef();
  const pertama = useRef(true);

  // Langkah disimpan di alamat, jadi tombol kembali di HP mundur satu langkah.
  const n = Math.min(AKHIR, Math.max(0, (parseInt(params.get('langkah'), 10) || 1) - 1));
  const h = HALAMAN[n];
  const buka = (i) => setParams({ langkah: String(i + 1) });

  useEffect(() => {
    if (pertama.current) { pertama.current = false; return; }
    window.scrollTo(0, 0);
    judulRef.current?.focus({ preventScroll: true });
  }, [n]);

  // Setelah daftar, data user bisa jadi belum selesai dimuat.
  const keluar = async (ke) => {
    if (!user) await fetchMe();
    navigate(ke);
  };

  return (
    <div className="masuk-kontera panduan">
      <Kanopi />
      <header className="kepala">
        <img className="logo" src="/logo-kontera.png" alt="KonterA" />
        {n < AKHIR && <button type="button" className="lewati" onClick={() => keluar('/dashboard')}>Lewati panduan</button>}
      </header>
      <nav className="garis" aria-label="Langkah panduan">
        {HALAMAN.map((x, i) => (
          <button key={x.nama} type="button" title={x.nama} aria-label={`Langkah ${i + 1}: ${x.nama}`}
            aria-current={i === n ? 'step' : undefined}
            className={i === n ? 'kini' : i < n ? 'sudah' : ''} onClick={() => buka(i)} />
        ))}
      </nav>

      <main className="isi-panduan">
        <div>
          <h1 ref={judulRef} tabIndex={-1}>{h.judul(cabang?.nama || 'Toko Anda')}</h1>
          <p className="antar">{h.antar}</p>
          {h.isi}
        </div>
        {h.contoh || (
          <div className="contoh">
            {h.tujuan.map(({ icon: Icon, nama, ket, ke }) => (
              <button key={ke} type="button" className="mulai" onClick={() => keluar(ke)}>
                <Icon size={23} aria-hidden="true" /><span>{nama}<small>{ket}</small></span><ChevronRight size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </main>

      <footer className="kaki">
        <div>
          {n > 0 ? <button type="button" className="pasang" onClick={() => buka(n - 1)}>Kembali</button> : <span />}
          {n < AKHIR && <button type="button" className="masuk" onClick={() => buka(n + 1)}>Lanjut: {HALAMAN[n + 1].nama}</button>}
        </div>
      </footer>
    </div>
  );
}

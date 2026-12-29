import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, MessageCircle } from 'lucide-react';
import { Kanopi } from '../components/TokoKontera';
import { rpHarga, tglPromo, useHarga } from '../utils/harga';
import './LandingPage.css';
import './DokumenPage.css';

// Halaman publik yang diminta Google Play. Isinya harus sesuai dengan yang benar-benar dilakukan aplikasi:
// kalau data yang disimpan atau layanan yang dipakai berubah, perbarui juga di sini berikut TANGGAL.
const TANGGAL = { privasi: '27 Desember 2026', syarat: '29 Desember 2026', refund: '28 Desember 2026' };
const EMAIL = 'konterapos@gmail.com';
// Halaman Kontak: iPaymu mencocokkan alamat dan nomor ini dengan yang terdaftar di akunnya.
// Kalau salah satunya berubah, samakan juga di iPaymu.
const ALAMAT = 'Jl. Suka Jaya, RT 008/RW 003, Desa Anggadita, Kec. Klari, Kab. Karawang';
const TELEPON = { teks: '0812-8813-2147', wa: '6281288132147' };
const PESAN_REFUND = 'Halo KonterA, saya ingin mengajukan pengembalian uang langganan.\n\nNama toko:\nUsername:\nTanggal dan jumlah bayar:\nAlasan:\n\nBukti bayar saya lampirkan.';
const PESAN_HAPUS = 'Halo KonterA, saya ingin menghapus akun.\n\nNama toko:\nUsername:\nEmail yang terdaftar:';
const surel = <a href={`mailto:${EMAIL}`}>{EMAIL}</a>;
const wa = <a href="https://wa.me/6288210152625" target="_blank" rel="noopener noreferrer">0882-1015-2625</a>;

function Privasi() {
  return <>
    <p>Kebijakan ini menjelaskan data apa yang disimpan KonterA, untuk apa, dan bagaimana Anda bisa menghapusnya. Berlaku untuk website kontera.id dan aplikasi Android KonterA, yang dikelola oleh pengembang KonterA di Indonesia.</p>

    <h2>Data yang kami simpan</h2>
    <ul>
      <li><b>Akun:</b> nama, username, email pemilik toko, password, peran, dan kapan terakhir memakai aplikasi. Password disimpan dalam bentuk acak yang tidak bisa dibaca, termasuk oleh kami.</li>
      <li><b>Toko:</b> nama, alamat, nomor telepon, dan lokasi toko kalau pemilik menyimpannya untuk absensi.</li>
      <li><b>Catatan usaha:</b> barang, stok, saldo, transaksi, servis, hutang, kas, dan laporan yang Anda isi.</li>
      <li><b>Pelanggan toko:</b> nama, nomor telepon, alamat, poin, serta data HP yang diservis seperti merek, keluhan, dan IMEI, kalau toko mengisinya.</li>
      <li><b>Karyawan:</b> absensi, foto absensi, lokasi saat absen, izin dan lampirannya, lembur, serta data gaji yang diisi toko.</li>
      <li><b>Kritik dan saran</b> yang Anda kirim, serta catatan pembayaran langganan. Kami tidak meminta data kartu.</li>
      <li><b>Kode perangkat</b> untuk mengirim notifikasi, hanya kalau Anda mengizinkan notifikasi.</li>
    </ul>

    <h2>Izin di HP</h2>
    <ul>
      <li><b>Lokasi</b> dibaca saat karyawan absen masuk atau pulang, untuk memastikan absennya di toko, dan saat pemilik menyimpan lokasi toko. Lokasi tidak dipantau terus-menerus dan tidak dibaca saat aplikasi ditutup.</li>
      <li><b>Kamera</b> dipakai untuk foto absensi. Aplikasi memeriksa di HP itu sendiri apakah ada wajah di foto. Kami tidak mengenali siapa orangnya dan tidak menyimpan data ciri wajah. Fotonya dikirim dan disimpan sebagai bukti absensi.</li>
      <li><b>Bluetooth</b> dipakai untuk menyambung ke printer struk.</li>
      <li><b>Notifikasi</b> dipakai untuk pengumuman dan pengingat, misalnya stok habis.</li>
    </ul>
    <p>Izin bisa Anda matikan kapan saja di pengaturan HP. Fitur yang memerlukannya tidak bisa dipakai selama izinnya mati.</p>

    <h2>Untuk apa data dipakai</h2>
    <p>Data dipakai untuk menjalankan aplikasi, menampilkan laporan toko Anda, menjaga keamanan akun, mengirim kode dan notifikasi, mengurus langganan, serta membantu saat Anda menghubungi kami. Kami tidak menjual data dan tidak menampilkan iklan.</p>

    <h2>Siapa yang bisa melihat data</h2>
    <p>Pemilik toko bisa melihat data semua cabangnya. Admin dan karyawan melihat data sesuai peran dan cabangnya. Pengembang KonterA hanya membuka data toko bila diperlukan untuk memperbaiki gangguan, menjaga keamanan, atau membantu atas permintaan Anda.</p>
    <p>Kami memakai layanan berikut untuk menjalankan aplikasi. Sebagian servernya bisa berada di luar Indonesia.</p>
    <ul>
      <li><b>IDCloudHost</b> untuk server aplikasi, foto, dan cadangan data.</li>
      <li><b>MongoDB Atlas</b> untuk penyimpanan data.</li>
      <li><b>Google</b> untuk login dengan Google, notifikasi HP (Firebase), pengiriman email kode, dan huruf di website. Dari login Google kami hanya memakai alamat email Anda untuk mencocokkan akun.</li>
    </ul>
    <p>Data juga dapat diberikan bila diwajibkan oleh hukum yang berlaku di Indonesia.</p>

    <h2>Keamanan</h2>
    <p>Data dikirim lewat sambungan terenkripsi (HTTPS), dan setiap akun dibatasi sesuai perannya. Tidak ada sistem yang aman sepenuhnya, jadi gunakan password yang kuat dan jangan membagikannya. Kalau terjadi kebocoran yang menyangkut data Anda, kami akan memberi tahu Anda.</p>

    <h2>Berapa lama data disimpan</h2>
    <p>Data disimpan selama akun toko masih ada, termasuk foto absensi. Setelah akun dihapus, salinan cadangan otomatis ikut hilang sekitar 7 hari kemudian karena diganti cadangan yang baru. Catatan pembayaran langganan dapat kami simpan lebih lama untuk pembukuan.</p>

    <h2>Hak Anda</h2>
    <p>Anda berhak melihat, memperbaiki, meminta salinan, atau menghapus data Anda sesuai Undang-Undang Pelindungan Data Pribadi. Sebagian besar bisa diubah langsung di aplikasi. Untuk menghapus akun, buka halaman <Link to="/hapus-akun">Hapus akun</Link>.</p>
    <p>Kalau Anda karyawan atau pelanggan sebuah toko, mintalah ke toko itu lebih dulu karena toko yang mengisi datanya. Kami akan membantu toko memenuhinya.</p>

    <h2>Anak-anak</h2>
    <p>KonterA dibuat untuk pemilik usaha dan karyawannya, bukan untuk anak-anak.</p>

    <h2>Perubahan dan kontak</h2>
    <p>Kalau kebijakan ini berubah, tanggal di atas kami perbarui, dan perubahan penting kami umumkan di aplikasi. Pertanyaan soal privasi bisa dikirim ke {surel} atau WhatsApp {wa}.</p>
  </>;
}

function Syarat() {
  return <>
    <p>Dengan mendaftar atau memakai KonterA, Anda menyetujui ketentuan di halaman ini dan <Link to="/kebijakan-privasi">Kebijakan Privasi</Link> kami.</p>

    <h2>Apa itu KonterA</h2>
    <p>KonterA adalah aplikasi kasir dan pencatatan untuk konter pulsa dan servis HP. KonterA mencatat usaha Anda. KonterA tidak menjual pulsa, tidak menyimpan uang Anda, dan tidak mengirim uang.</p>

    <h2>Akun</h2>
    <ul>
      <li>Isi data pendaftaran dengan benar dan pakai email yang masih aktif, karena kode ganti password dikirim ke sana.</li>
      <li>Pemilik toko bertanggung jawab atas akun admin dan karyawan yang dibuatnya, termasuk izin yang diberikan.</li>
      <li>Jaga password Anda. Segera hubungi kami kalau akun dipakai orang lain.</li>
    </ul>

    <h2>Masa gratis dan langganan</h2>
    <ul>
      <li>Toko baru bisa memakai semua fitur gratis selama 30 hari. Tidak perlu kartu dan tidak ada tagihan otomatis.</li>
      <li>Setelah itu berlaku biaya langganan per bulan. Harganya tertulis di halaman depan kontera.id, dan bertambah bila Anda menambah cabang.</li>
      <li>Semua cabang ditagih jadi satu setiap bulan. Cabang yang ditambah di tengah masa langganan langsung bisa dipakai, dan biayanya mulai dihitung di bulan langganan berikutnya.</li>
      <li>Selama masa gratis, satu akun bisa memakai paling banyak 2 cabang. Cabang berikutnya aktif setelah pembayaran, dan sisa hari gratis tidak hangus.</li>
      <li>Cabang yang dinonaktifkan tidak ikut ditagih. Untuk memakainya lagi setelah masanya lewat, biaya cabang itu dibayar dulu.</li>
      <li>Pembayaran dilakukan lewat transfer bank, atau QRIS bila tersedia. Pembayaran QRIS berlaku otomatis begitu uangnya masuk, sedangkan transfer berlaku setelah kami konfirmasi.</li>
      <li>Harga dapat berubah. Harga baru berlaku untuk pembayaran berikutnya, bukan untuk masa yang sudah dibayar.</li>
      <li>Toko yang daftar saat promo tetap memakai harga promo itu selama rutin membayar. Kalau telat lebih dari 30 hari, tagihannya mengikuti harga yang berlaku saat itu. Cabang yang ditambah belakangan memakai harga saat cabang itu ditambah.</li>
      <li>Kalau langganan tidak diperpanjang, toko dapat dinonaktifkan setelah kami beri tahu.</li>
      <li>Anda bisa berhenti kapan saja dengan tidak memperpanjang.</li>
      <li>Kapan uang langganan bisa dikembalikan dijelaskan di halaman <Link to="/pengembalian-uang">Pengembalian uang</Link>.</li>
    </ul>

    <h2>Tanggung jawab Anda</h2>
    <ul>
      <li>Pastikan harga, stok, dan saldo yang diisi sudah benar, dan cocokkan dengan uang serta barang di toko.</li>
      <li>Mintalah persetujuan karyawan sebelum memakai absensi dengan foto dan lokasi, dan beri tahu pelanggan kalau datanya dicatat.</li>
      <li>Pakai KonterA hanya untuk usaha yang sah.</li>
    </ul>

    <h2>Yang tidak boleh dilakukan</h2>
    <p>Anda tidak boleh mencoba masuk ke data toko lain, mengganggu server, menyebarkan program berbahaya, atau menjual ulang KonterA tanpa izin. Akun yang melanggar dapat kami nonaktifkan.</p>

    <h2>Data milik Anda</h2>
    <p>Catatan usaha yang Anda isi tetap milik Anda. Kami menyimpannya hanya untuk menjalankan layanan. Nama, logo, dan aplikasi KonterA tetap milik pengembang KonterA.</p>

    <h2>Gangguan dan batas tanggung jawab</h2>
    <p>Kami berusaha menjaga KonterA tetap berjalan dan mencadangkan data setiap hari, tetapi tidak bisa menjamin aplikasi bebas gangguan. Angka di laporan dan slip gaji bergantung pada data yang diisi, jadi periksa lagi sebelum dipakai untuk mengambil keputusan atau membayar. Sejauh diizinkan hukum, kami tidak menanggung kerugian usaha yang timbul dari kesalahan pengisian, gangguan internet, atau pemakaian akun oleh orang lain.</p>

    <h2>Berhenti memakai KonterA</h2>
    <p>Anda bisa meminta akun dan data toko dihapus lewat halaman <Link to="/hapus-akun">Hapus akun</Link>.</p>

    <h2>Perubahan, hukum, dan kontak</h2>
    <p>Kalau ketentuan ini berubah, tanggal di atas kami perbarui, dan perubahan penting kami umumkan di aplikasi. Ketentuan ini mengikuti hukum Indonesia, dan perselisihan diselesaikan lebih dulu dengan musyawarah. Hubungi kami di {surel} atau WhatsApp {wa}.</p>
  </>;
}

function Refund() {
  const teks = encodeURIComponent(PESAN_REFUND);
  return <>
    <p>Halaman ini berlaku untuk biaya langganan KonterA yang dibayar pemilik toko (kebijakan refund). Jual beli antara toko dan pelanggannya menjadi urusan toko itu sendiri.</p>

    <h2>Uang dikembalikan kalau</h2>
    <ul>
      <li><b>Terbayar dua kali</b> untuk tagihan yang sama. Pembayaran yang dobel kami kembalikan.</li>
      <li><b>Jumlahnya kelebihan.</b> Selisihnya kami kembalikan.</li>
      <li><b>Langganan tidak bisa kami aktifkan</b> padahal pembayarannya sudah kami terima.</li>
    </ul>

    <h2>Uang tidak dikembalikan kalau</h2>
    <ul>
      <li>Langganan sudah aktif dan berjalan normal. Masa gratis 30 hari disediakan supaya Anda bisa mencoba dulu sebelum membayar.</li>
      <li>Anda berhenti di tengah masa langganan. Toko tetap bisa dipakai sampai masa aktifnya habis, dan sisa harinya tidak diuangkan.</li>
    </ul>

    <h2>Cara mengajukan</h2>
    <ol>
      <li>Kirim permintaan paling lambat 7 hari setelah membayar, lengkap dengan bukti bayarnya.</li>
      <li>Kami mencocokkan pembayaran Anda, lalu memberi tahu hasilnya.</li>
      <li>Kalau disetujui, uang kami kirim lewat transfer bank paling lama 7 hari kerja. Kami akan menanyakan nomor rekeningnya. Jangan pernah mengirim password, PIN, atau kode OTP.</li>
    </ol>
    <div className="aksi">
      <a className="tombol k" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Pengembalian uang langganan KonterA')}&body=${teks}`}><Mail size={19} aria-hidden="true" />Ajukan lewat email</a>
      <a className="tombol o" href={`https://wa.me/6288210152625?text=${teks}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} aria-hidden="true" />Ajukan lewat WhatsApp</a>
    </div>

    <h2>Kontak</h2>
    <p>Ada pertanyaan soal pembayaran? Hubungi kami di {surel} atau WhatsApp {wa}. Aturan langganan selengkapnya ada di <Link to="/syarat-ketentuan">Syarat dan Ketentuan</Link>.</p>
  </>;
}

function Hapus() {
  const teks = encodeURIComponent(PESAN_HAPUS);
  return <>
    <p>Pemilik toko bisa meminta akun KonterA dan seluruh data tokonya dihapus. Kirim permintaannya lewat salah satu tombol ini.</p>
    <div className="aksi">
      <a className="tombol k" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Hapus akun KonterA')}&body=${teks}`}><Mail size={19} aria-hidden="true" />Minta lewat email</a>
      <a className="tombol o" href={`https://wa.me/6288210152625?text=${teks}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} aria-hidden="true" />Minta lewat WhatsApp</a>
    </div>

    <h2>Langkahnya</h2>
    <ol>
      <li>Isi nama toko, username, dan email yang terdaftar. Jangan kirim password.</li>
      <li>Kami menghubungi Anda untuk memastikan permintaan itu benar dari pemilik akun.</li>
      <li>Akun dan datanya kami hapus paling lama 30 hari setelah dipastikan, lalu Anda kami kabari.</li>
    </ol>

    <h2>Yang dihapus</h2>
    <ul>
      <li>Akun pemilik, admin, dan karyawan toko itu.</li>
      <li>Data semua cabang: barang, stok, transaksi, servis, pelanggan, kas, dan laporan.</li>
      <li>Absensi, foto absensi, dan data gaji.</li>
    </ul>
    <p>Data yang sudah dihapus tidak bisa dikembalikan. Simpan dulu laporan yang masih Anda perlukan.</p>

    <h2>Yang masih tersimpan sementara</h2>
    <p>Salinan cadangan otomatis hilang sekitar 7 hari setelah penghapusan. Catatan pembayaran langganan dapat kami simpan untuk pembukuan.</p>

    <h2>Kalau Anda admin atau karyawan</h2>
    <p>Mintalah pemilik toko menghapus akun Anda. Kalau tidak ditanggapi, hubungi kami di {surel}.</p>
  </>;
}

function Tanya() {
  const h = useHarga();
  return <>
    <p>Jawaban untuk hal yang sering ditanyakan pemilik konter sebelum dan sesudah memakai KonterA. Belum ketemu jawabannya? Buka halaman <Link to="/kontak">Kontak</Link>.</p>

    <h2>Tentang KonterA</h2>
    <h3>KonterA itu apa?</h3>
    <p>Aplikasi kasir dan pencatatan untuk konter pulsa dan servis HP. Di dalamnya ada kasir, stok, saldo, servis HP, kas, laporan, dan absensi karyawan. KonterA tidak menjual pulsa dan tidak menyimpan uang Anda.</p>
    <h3>Bisa dipakai di perangkat apa?</h3>
    <p>Di HP, laptop, dan komputer lewat browser, atau lewat aplikasi Android. Cetak struk Bluetooth memakai aplikasi Android.</p>

    <h2>Mendaftar dan berlangganan</h2>
    <h3>Bagaimana cara mulai memakai?</h3>
    <ol>
      <li>Buka halaman <Link to="/daftar">Daftar</Link>, lalu isi nama toko dan akun Anda.</li>
      <li>Masuk, lalu tambahkan barang, harga, dan saldo awal.</li>
      <li>Mulai berjualan. Semua fitur gratis selama 30 hari.</li>
    </ol>
    <h3>Berapa harganya?</h3>
    <p>{rpHarga(h.hargaPertama)} sebulan untuk satu cabang, sudah termasuk semua fitur dan karyawan. Setiap tambah cabang, tambah {rpHarga(h.hargaTambahan)} sebulan. Jadi 2 cabang {rpHarga(h.hargaPertama + h.hargaTambahan)}, dalam satu tagihan.</p>
    {h.promo && <p>Ini harga {h.promo.nama} untuk yang daftar sampai {tglPromo(h.promo.sampai)}, dan tetap berlaku selama Anda rutin membayar. Harga normalnya {rpHarga(h.normalPertama)}, dan {rpHarga(h.normalTambahan)} tiap tambah cabang.</p>}
    <h3>Apakah ada barang yang dikirim?</h3>
    <p>Tidak ada. KonterA adalah layanan online, jadi tidak ada barang yang dikirim dan tidak ada ongkos kirim. Setelah langganan aktif, toko Anda langsung bisa dipakai.</p>

    <h2>Pembayaran</h2>
    <h3>Bagaimana cara membayar langganan?</h3>
    <p>Masuk sebagai pemilik toko, buka menu Cabang, lalu buka tagihannya. Pembayaran dilakukan lewat transfer bank, atau QRIS bila tersedia.</p>
    <h3>Kapan langganan aktif setelah dibayar?</h3>
    <p>Pembayaran QRIS berlaku otomatis begitu uangnya masuk. Transfer bank berlaku setelah kami konfirmasi.</p>
    <h3>Apakah ada tagihan otomatis?</h3>
    <p>Tidak. Kami tidak meminta data kartu dan tidak memotong uang Anda. Anda membayar sendiri setiap kali memperpanjang.</p>
    <h3>Kalau salah bayar, apakah uangnya kembali?</h3>
    <p>Bisa, misalnya kalau terbayar dua kali atau jumlahnya kelebihan. Syarat, cara, dan lamanya ada di halaman <Link to="/pengembalian-uang">Pengembalian uang</Link>.</p>

    <h2>Berhenti dan data toko</h2>
    <h3>Bagaimana cara berhenti berlangganan?</h3>
    <p>Cukup tidak memperpanjang. Toko tetap bisa dipakai sampai masa aktifnya habis.</p>
    <h3>Apakah data toko saya aman?</h3>
    <p>Data dikirim lewat sambungan terenkripsi, tiap akun dibatasi sesuai perannya, dan data dicadangkan setiap hari. Penjelasan lengkapnya ada di <Link to="/kebijakan-privasi">Kebijakan Privasi</Link>.</p>
    <h3>Bisa minta akun dihapus?</h3>
    <p>Bisa, lewat halaman <Link to="/hapus-akun">Hapus akun</Link>.</p>
  </>;
}

function Kontak() {
  return <>
    <p>Hubungi kami untuk pertanyaan soal pendaftaran, langganan, pembayaran, atau kendala saat memakai aplikasi.</p>
    <dl className="kontak">
      <div><dt>Nama usaha</dt><dd>KonterA, aplikasi kasir untuk konter pulsa dan servis HP</dd></div>
      <div><dt>Alamat</dt><dd>{ALAMAT}</dd></div>
      <div><dt>Telepon dan WhatsApp</dt><dd><a href={`tel:+${TELEPON.wa}`}>{TELEPON.teks}</a></dd></div>
      <div><dt>Email</dt><dd>{surel}</dd></div>
      <div><dt>Website</dt><dd><a href="https://kontera.id">kontera.id</a></dd></div>
    </dl>
    <div className="aksi">
      <a className="tombol k" href={`https://wa.me/${TELEPON.wa}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} aria-hidden="true" />Tanya lewat WhatsApp</a>
      <a className="tombol o" href={`mailto:${EMAIL}`}><Mail size={19} aria-hidden="true" />Kirim email</a>
    </div>

    <h2>Sebelum menghubungi</h2>
    <ul>
      <li>Untuk soal akun atau pembayaran, sebutkan nama toko dan username Anda.</li>
      <li>Jangan pernah mengirim password, PIN, atau kode OTP. Kami tidak pernah memintanya.</li>
      <li>Banyak jawaban sudah ada di halaman <Link to="/tanya-jawab">Tanya jawab</Link>.</li>
    </ul>
  </>;
}

const KETERANGAN = {
  hapus:  'Untuk pemilik toko yang memakai aplikasi KonterA',
  tanya:  'Seputar aplikasi, langganan, dan pembayaran KonterA',
  kontak: 'Kami siap membantu pemilik konter',
};

const DOKUMEN = {
  privasi: ['Kebijakan Privasi', '/kebijakan-privasi', Privasi],
  syarat:  ['Syarat dan Ketentuan', '/syarat-ketentuan', Syarat],
  refund:  ['Pengembalian uang', '/pengembalian-uang', Refund],
  hapus:   ['Hapus akun', '/hapus-akun', Hapus],
  tanya:   ['Tanya jawab', '/tanya-jawab', Tanya],
  kontak:  ['Kontak', '/kontak', Kontak],
};

export default function DokumenPage({ jenis }) {
  const navigate = useNavigate();
  const [judul, , Isi] = DOKUMEN[jenis];
  useEffect(() => {
    const lama = document.title;
    document.title = `${judul} - KonterA`;
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => { document.title = lama; };
  }, [judul]);
  // Dibuka langsung dari Google Play: tidak ada halaman sebelumnya.
  const kembali = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));

  return (
    <div className="landing-kontera dok-kontera">
      <Kanopi />
      <main className="lembar">
        <div className="kepala">
          <img src="/logo-kontera.png" alt="KonterA" />
          <button type="button" className="kembali" onClick={kembali}><ArrowLeft size={18} aria-hidden="true" />Kembali</button>
        </div>
        <h1>{judul}</h1>
        <p className="tgl">{KETERANGAN[jenis] || `Berlaku sejak ${TANGGAL[jenis]}`}</p>
        <nav className="pilih" aria-label="Dokumen KonterA">
          {Object.entries(DOKUMEN).map(([k, [teks, ke]]) => <Link key={k} to={ke} replace aria-current={k === jenis ? 'page' : undefined}>{teks}</Link>)}
        </nav>
        <div className="naskah"><Isi /></div>
      </main>
    </div>
  );
}

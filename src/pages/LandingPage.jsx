import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart, Package, Wallet, Wrench, UserCheck, Calculator,
  BarChart3, Award, Printer, Download, Pointer,
} from 'lucide-react';
import { Kanopi } from '../components/TokoKontera';
import { rpHarga as rp, tglPromo, useHarga } from '../utils/harga';
import './LandingPage.css';

/* Halaman depan kontera.id untuk pengunjung yang belum login.
   Semua angka di sini karangan. Jangan memakai screenshot berisi data toko asli. */

const APK_URL = '/downloads/konterapos.apk';

const PRODUK = [
  { nama: 'Pulsa Telkomsel 10rb', harga: 12000, laba: 1500,  warna: '#e0261b' },
  { nama: 'Voucher XL 5GB',       harga: 25000, laba: 3500,  warna: '#1b5fd0' },
  { nama: 'Kabel Type-C',         harga: 35000, laba: 17000, warna: '#14a06a' },
  { nama: 'Token listrik 50rb',   harga: 52500, laba: 2500,  warna: '#ffb800' },
  { nama: 'Pasang anti gores',    harga: 20000, laba: 14000, warna: '#8b3fd1' },
  { nama: 'Transfer bank',        harga: 5000,  laba: 5000,  warna: '#0d9bb5' },
];

const FITUR = [
  { icon: ShoppingCart, judul: 'Kasir',              isi: 'Barang, jasa, dan produk digital. Tunai, QRIS, transfer, atau hutang.' },
  { icon: Package,      judul: 'Stok dan pembelian', isi: 'Kode produk, harga grosir, tanggal kedaluwarsa, peringatan stok menipis.' },
  { icon: Wallet,       judul: 'Saldo',              isi: 'Kas tunai, bank, e-wallet, dan server pulsa.' },
  { icon: Wrench,       judul: 'Servis HP',          isi: 'Status pengerjaan, biaya, dan keuangan servis.' },
  { icon: UserCheck,    judul: 'Absensi',            isi: 'Karyawan absen dengan foto dan lokasi di setiap cabang.' },
  { icon: Calculator,   judul: 'Tutup kas',          isi: 'Uang di laci dicocokkan dengan catatan.' },
  { icon: BarChart3,    judul: 'Laporan',            isi: 'Omset, laba, dan modal. Bisa diunduh ke Excel atau PDF.' },
  { icon: Award,        judul: 'Member dan poin',    isi: 'Poin dan hadiah untuk pelanggan setia.' },
  { icon: Printer,      judul: 'Cetak struk',        isi: 'Printer Bluetooth 58mm lewat aplikasi Android.' },
];

const LANGKAH = [
  { judul: 'Daftar',                    isi: 'Isi nama toko dan akun Anda. Tidak perlu kartu kredit.' },
  { judul: 'Masukkan produk dan saldo', isi: 'Tambahkan barang, harga, dan saldo awal.' },
  { judul: 'Mulai jualan',              isi: 'Buka dari HP, laptop, atau komputer.' },
];

const tanyaJawab = ({ normalPertama, normalTambahan, hargaPertama, hargaTambahan, promo }) => [
  { q: 'Bisa dipakai di HP Android biasa?',      a: 'Bisa, lewat browser atau aplikasi Android. Cetak struk Bluetooth memakai aplikasi Android.' },
  { q: 'Harus punya karyawan dulu?',             a: 'Tidak. Anda bisa berjualan langsung dari akun pemilik. Menerima servis HP dan tutup kas juga bisa. Akun karyawan dibuat kalau ada yang membantu, lengkap dengan absensinya.' },
  { q: 'Punya beberapa cabang, bayarnya berapa?', a: `${rp(hargaPertama)} sebulan untuk satu cabang. Setiap tambah cabang, tambah ${rp(hargaTambahan)} sebulan. Jadi 2 cabang ${rp(hargaPertama + hargaTambahan)} dan 3 cabang ${rp(hargaPertama + 2 * hargaTambahan)}, dalam satu tagihan. Tambah cabang di tengah bulan langsung bisa dipakai, biayanya ikut tagihan berikutnya.` },
  ...(promo ? [{ q: 'Setelah promo selesai, harganya naik?', a: `Tidak untuk Anda yang sudah daftar. Yang daftar sampai ${tglPromo(promo.sampai)} tetap memakai harga promo selama rutin membayar. Kalau telat lebih dari 30 hari, ikut harga yang berlaku saat itu. Cabang yang ditambah belakangan memakai harga saat cabang itu ditambah. Harga normalnya ${rp(normalPertama)}, dan ${rp(normalTambahan)} tiap tambah cabang.` }] : []),
  { q: 'Setelah 30 hari gratis bagaimana?',      a: `Lanjut mulai ${rp(hargaPertama)} sebulan bila cocok. Tidak ada kartu yang ditagih otomatis. Selama 30 hari itu Anda bisa mencoba sampai 2 cabang.` },
  { q: 'Kalau bingung, tanya ke siapa?',         a: 'Hubungi kami lewat WhatsApp di 0882-1015-2625.' },
];

const angka = (n) => n.toLocaleString('id-ID');

// Angka naik halus ke nilai baru; langsung berubah bila pengguna mematikan animasi.
function useAngkaNaik(target) {
  const [nilai, setNilai] = useState(target);
  const terakhir = useRef(target);
  useEffect(() => {
    const awal = terakhir.current;
    if (awal === target) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      terakhir.current = target;
      setNilai(target);
      return undefined;
    }
    const mulai = performance.now();
    let id;
    const langkah = (t) => {
      const k = Math.min(1, Math.max(0, (t - mulai) / 400));
      terakhir.current = Math.round(awal + (target - awal) * k);
      setNilai(terakhir.current);
      if (k < 1) id = requestAnimationFrame(langkah);
    };
    id = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(id);
  }, [target]);
  return nilai;
}

function KasirContoh() {
  const [omset, setOmset] = useState(2505000);
  const [laba, setLaba] = useState(315500);
  const [struk, setStruk] = useState([{ id: 0, ...PRODUK[1] }]);
  const nomor = useRef(1);
  const omsetTampil = useAngkaNaik(omset);

  const jual = (produk) => {
    const baris = { id: nomor.current++, ...produk };
    setOmset((n) => n + produk.harga);
    setLaba((n) => n + produk.laba);
    // Struk penuh setelah 5 baris: mulai struk baru.
    setStruk((lama) => (lama.length >= 5 ? [baris] : [...lama, baris]));
  };

  return (
    <div className="kasir">
      <div className="atas">
        <div><small>Omset hari ini</small><div className="omset">Rp {angka(omsetTampil)}</div></div>
        <div className="laba">Laba Rp {angka(laba)}</div>
      </div>
      <div className="isi">
        <div className="rak">
          <p><Pointer size={16} aria-hidden="true" />Sentuh untuk menjual</p>
          {PRODUK.map((p) => (
            <button key={p.nama} type="button" className="pr" style={{ '--c': p.warna }} onClick={() => jual(p)}>
              <i /><b>{p.nama}</b><span>Rp {angka(p.harga)}</span>
            </button>
          ))}
        </div>
        <div className="struk">
          <h4>KONTER ANDA</h4>
          <hr />
          {struk.map((b) => <div key={b.id} className="br"><span>{b.nama}</span><span>{angka(b.harga)}</span></div>)}
          <hr />
          <div className="br tot"><span>TOTAL</span><span>{angka(struk.reduce((s, b) => s + b.harga, 0))}</span></div>
        </div>
      </div>
      <div className="ket">Ini contoh. Silakan dicoba, angkanya bukan data toko asli.</div>
    </div>
  );
}

function LabelHarga({ judul, normal, harga, promo, tambah, children }) {
  return (
    <div className={tambah ? 'lb kc' : 'lb'}>
      {promo && <div className="pita"><span>Diskon {promo.persen}%</span><span>Hemat {rp(normal - harga)}</span></div>}
      <div className="dl">
        <h3>{judul}</h3>
        {promo && <s><span className="sr-only">Harga normal </span>{rp(normal)}</s>}
        <div className="rp">{tambah && '+'}{rp(harga)}<small> /bulan</small></div>
        <p>{children}</p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const harga = useHarga();
  const { normalPertama, normalTambahan, hargaPertama, hargaTambahan, promo } = harga;
  return (
    <div className="landing-kontera">
      <header className="hero">
        <Kanopi />
        <div className="w">
          <nav>
            <img src="/logo-kontera.png" alt="KonterA" />
            <div className="l">
              <a href="#fitur">Fitur</a>
              <a href="#harga">Harga</a>
              <a href="#tanya">Tanya jawab</a>
              <Link className="m" to="/login">Masuk</Link>
            </div>
            <Link className="tombol k" to="/daftar">Coba gratis</Link>
          </nav>
          <div className="hg">
            <div>
              <h1>Konter ramai, hitungan <em>tetap beres.</em></h1>
              <p className="sub">Jual pulsa, voucher, aksesoris, sampai servis HP. KonterA mencatat stok, saldo, dan laba setiap kali Anda melayani pembeli.</p>
              <div className="cta">
                <Link className="tombol k" to="/daftar">Coba gratis 30 hari</Link>
                <a className="tombol o" href={APK_URL} download><Download size={19} aria-hidden="true" />Unduh untuk Android</a>
              </div>
              <p className="kecil">Setelah itu mulai {promo && <><s>{rp(normalPertama)}</s> </>}{rp(hargaPertama)} sebulan. Tanpa kartu kredit.</p>
            </div>
            <KasirContoh />
          </div>
        </div>
      </header>

      <main>
        <section id="fitur">
          <div className="w">
            <h2>Dibuat untuk cara kerja konter, bukan minimarket</h2>
            <p className="pd">Barang fisik, saldo digital, dan jasa servis tercatat di tempat yang sama.</p>
            <div className="bento">
              <div className="b b3 bi">
                <div className="v">
                  <div className="hp"><span>Oppo A17, ganti LCD</span><span>Rp 350.000</span></div>
                  <div className="langkah"><div className="on">Antrian</div><div className="on">Proses</div><div>Selesai</div><div>Diambil</div></div>
                </div>
                <h3>Servis HP terpantau</h3>
                <p>Tahu HP siapa yang masih dikerjakan dan mana yang siap diambil.</p>
              </div>
              <div className="b b3">
                <div className="v cb">
                  <span>Pusat</span><span className="bar" style={{ '--p': '92%' }} /><span>Rp 2,4 jt</span>
                  <span>Pasar</span><span className="bar" style={{ '--p': '66%' }} /><span>Rp 1,7 jt</span>
                  <span>Terminal</span><span className="bar" style={{ '--p': '43%' }} /><span>Rp 1,1 jt</span>
                </div>
                <h3>Semua cabang dari satu HP</h3>
                <p>Omset, laba, stok, dan absensi tiap toko tanpa harus berkeliling.</p>
              </div>
              <div className="b ku">
                <div className="v"><div className="nol">Rp 0</div><p>selisih kas hari ini</p></div>
                <h3>Tutup kas tanpa pusing</h3>
                <p>Uang di laci dicocokkan dengan catatan penjualan.</p>
              </div>
              <div className="b">
                <div className="v">
                  <div className="st">Voucher Axis 5GB <b>sisa 3</b></div>
                  <div className="st">Kabel data Type-C <b>sisa 2</b></div>
                </div>
                <h3>Stok menipis langsung ketahuan</h3>
                <p>Belanja sebelum pembeli pulang dengan tangan kosong.</p>
              </div>
              <div className="b">
                <div className="v">
                  <div className="st">Bu Rina <b>Rp 25.000</b></div>
                  <div className="st">Mas Dedi <b>Rp 50.000</b></div>
                </div>
                <h3>Hutang pelanggan tercatat</h3>
                <p>Tidak ada lagi buku hutang yang hilang atau sobek.</p>
              </div>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: 0 }}>
          <div className="w">
            <h2>Yang Anda dapat</h2>
            <div className="df">
              {FITUR.map(({ icon: Icon, judul, isi }) => (
                <div key={judul}><Icon aria-hidden="true" /><b>{judul}</b><p>{isi}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section style={{ background: 'var(--muda)' }}>
          <div className="w">
            <h2>Mulai dalam tiga langkah</h2>
            <div className="tl">
              {LANGKAH.map((l, i) => (
                <div key={l.judul}><strong>{i + 1}</strong><b>{l.judul}</b><p>{l.isi}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section id="harga" className="harga">
          <div className="w">
            <h2>{promo ? `${promo.nama}, diskon ${promo.persen}%` : `Tambah cabang, cukup tambah ${rp(hargaTambahan)}`}</h2>
            <p className="pd">{promo && `Daftar sampai ${tglPromo(promo.sampai)}, harganya tetap segini selama Anda rutin berlangganan. `}Semua fitur dan semua karyawan sudah termasuk.</p>
            <div className="label2">
              <LabelHarga judul="Cabang pertama" normal={normalPertama} harga={hargaPertama} promo={promo}>Kasir, stok, saldo, servis HP, absensi, dan laporan laba.</LabelHarga>
              <LabelHarga judul="Tiap tambah cabang" normal={normalTambahan} harga={hargaTambahan} promo={promo} tambah>Satu tagihan untuk semua cabang.</LabelHarga>
            </div>
            <div className="bawah">
              <div>
                <strong>Gratis 30 hari pertama</strong>
                <p>Contoh: 3 cabang {promo && <><s>{rp(normalPertama + 2 * normalTambahan)}</s> </>}{rp(hargaPertama + 2 * hargaTambahan)} sebulan.</p>
              </div>
              <Link className="tombol k" to="/daftar">Coba gratis 30 hari</Link>
            </div>
          </div>
        </section>

        <section id="tanya">
          <div className="w tg">
            <h2>Yang sering ditanyakan</h2>
            <div>
              {tanyaJawab(harga).map((t, i) => (
                <details key={t.q} open={i === 0}><summary>{t.q}</summary><p>{t.a}</p></details>
              ))}
            </div>
          </div>
        </section>

        <section className="akhir">
          <div className="w">
            <h2>Besok buka toko, langsung pakai KonterA</h2>
            <Link className="tombol" to="/daftar">Coba gratis 30 hari</Link>
          </div>
        </section>
      </main>

      <footer>
        <div className="w">
          <b>© 2026 KonterA</b>
          <Link to="/kebijakan-privasi">Kebijakan privasi</Link>
          <Link to="/syarat-ketentuan">Syarat dan ketentuan</Link>
          <Link to="/pengembalian-uang">Pengembalian uang</Link>
          <Link to="/tanya-jawab">Tanya jawab</Link>
          <Link to="/kontak">Kontak</Link>
          <a href="https://wa.me/6288210152625" target="_blank" rel="noreferrer">WhatsApp 0882-1015-2625</a>
          <a href="mailto:konterapos@gmail.com">konterapos@gmail.com</a>
        </div>
      </footer>
    </div>
  );
}

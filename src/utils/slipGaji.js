import { Capacitor } from '@capacitor/core';
import { formatRupiah } from './helpers';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const labelBulan = (b) => (b ? `${BULAN[Number(b.slice(5, 7)) - 1]} ${b.slice(0, 4)}` : '');
// 'YYYY-MM' di WIB. geser -1 = bulan lalu.
export const bulanWIB = (geser = 0) => {
  const d = new Date(Date.now() + 7 * 36e5);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + geser, 1)).toISOString().slice(0, 7);
};
const tanggalPanjang = (d) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(d));

const SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
function kata(n) {
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${kata(n - 10)} belas`;
  if (n < 100) return `${kata(Math.floor(n / 10))} puluh ${kata(n % 10)}`;
  if (n < 200) return `seratus ${kata(n - 100)}`;
  if (n < 1000) return `${kata(Math.floor(n / 100))} ratus ${kata(n % 100)}`;
  if (n < 2000) return `seribu ${kata(n - 1000)}`;
  if (n < 1e6) return `${kata(Math.floor(n / 1000))} ribu ${kata(n % 1000)}`;
  if (n < 1e9) return `${kata(Math.floor(n / 1e6))} juta ${kata(n % 1e6)}`;
  return `${kata(Math.floor(n / 1e9))} miliar ${kata(n % 1e9)}`;
}
export const terbilang = (n) => `${n < 0 ? 'minus ' : ''}${n === 0 ? 'nol' : kata(Math.abs(n))} rupiah`.replace(/\s+/g, ' ');

export const inisialToko = (nama = '') => nama.trim().split(/\s+/).slice(0, 2).map(k => k[0]).join('').toUpperCase() || 'T';

// Isi slip yang sama dipakai di layar dan di PDF, supaya keduanya tidak berbeda.
export function rincianSlip({ isi, nomor, dikirimPada }) {
  const h = isi.hari;
  const sebab = [['izin', h.izin], ['sakit', h.sakit], ['cuti', h.cuti - h.cutiDibayar]].filter(([, n]) => n > 0).map(([k, n]) => `${n} ${k}`);
  return {
    nomor: nomor || 'Draf',
    identitas: [
      ['Nama', isi.nama], ['Jabatan', isi.jabatan],
      ['Mulai kerja', isi.mulaiKerja ? tanggalPanjang(`${isi.mulaiKerja}T00:00:00+07:00`) : '-'],
    ],
    kehadiran: [
      ['Rekening', isi.rekening || '-'], ['Hari masuk', `${h.masuk} dari ${h.wajib} hari`],
      ['Tidak masuk', h.tidakMasuk ? `${h.tidakMasuk} hari${sebab.length ? ` (${sebab.join(', ')})` : ''}` : '-'],
      ...(h.cutiDibayar > 0 ? [['Cuti dibayar', `${h.cutiDibayar} hari`]] : []),
      ...(h.sisaCuti != null ? [['Sisa cuti tahun ini', `${h.sisaCuti} hari`]] : []),
    ],
    // Baris bernilai 0 tidak ditulis, kecuali premi hadir yang hangus supaya jelas sebabnya.
    pendapatan: isi.pendapatan.filter(b => b.nilai > 0 || b.kode === 'gajiPokok' || (b.kode === 'premiHadir' && h.tidakMasuk > 0)),
    potongan: isi.potongan.filter(b => b.nilai > 0),
    disetujui: dikirimPada ? `Disetujui, ${tanggalPanjang(dikirimPada)}` : 'Disetujui',
  };
}

// Menggambar slip di kertas setinggi `tinggi` mm. `akhir` = tinggi yang dibutuhkan isinya.
function gambarSlip(jsPDF, slip, tinggi) {
  const { isi } = slip;
  const r = rincianSlip(slip);
  const doc = new jsPDF({ unit: 'mm', format: [210, tinggi] });
  const K = 15, W = 180, T = K + W / 2; // tepi kiri, lebar, garis tengah
  const huruf = (ukuran, gaya = 'normal', warna = [30, 41, 59]) => { doc.setFont('helvetica', gaya); doc.setFontSize(ukuran); doc.setTextColor(...warna); };
  const abu = [71, 85, 105];
  const kanan = { align: 'right' };

  doc.setFillColor(139, 26, 107); doc.rect(K, 15, W, 2, 'F');
  doc.roundedRect(K, 23, 15, 15, 3, 3, 'F');
  huruf(15, 'bold', [255, 255, 255]); doc.text(inisialToko(isi.toko), K + 7.5, 32.4, { align: 'center' });
  huruf(16, 'bold'); doc.text(doc.splitTextToSize(isi.toko.toUpperCase(), 95)[0], K + 19, 29.5);
  huruf(9, 'normal', abu);
  doc.text(doc.splitTextToSize([isi.cabang, isi.alamat, isi.telepon].filter(Boolean).join(', '), 95).slice(0, 2), K + 19, 34.5);
  huruf(14, 'bold'); doc.text('SLIP GAJI', K + W, 27.5, kanan);
  huruf(9, 'normal', abu); doc.text(`No. ${r.nomor}`, K + W, 33, kanan); doc.text(`Periode ${isi.periode}`, K + W, 37.5, kanan);
  doc.setDrawColor(30, 41, 59); doc.setLineWidth(0.6); doc.line(K, 43, K + W, 43);

  let y = 51;
  const kolomData = (data, x) => data.forEach(([a, b], i) => {
    huruf(10, 'normal', abu); doc.text(a, x, y + i * 6.5);
    huruf(10, 'bold'); doc.text(doc.splitTextToSize(String(b), 52)[0], x + 84, y + i * 6.5, kanan);
  });
  kolomData(r.identitas, K); kolomData(r.kehadiran, K + 96);
  y += Math.max(r.identitas.length, r.kehadiran.length) * 6.5 + 2;

  const atas = y;
  doc.setFillColor(241, 245, 249); doc.rect(K, y, W, 9, 'F');
  huruf(10.5, 'bold'); doc.text('Pendapatan', K + 4, y + 6); doc.text('Potongan', T + 4, y + 6);
  y += 9;
  const kolomUang = (baris, x) => baris.reduce((yy, b) => {
    huruf(10); const nama = doc.splitTextToSize(b.nama, 48); doc.text(nama, x + 4, yy + 6);
    huruf(10, 'bold'); doc.text(formatRupiah(b.nilai), x + 86, yy + 6, kanan);
    let t = yy + 6 + (nama.length - 1) * 4.5;
    if (b.ket) { huruf(8.5, 'normal', abu); const k = doc.splitTextToSize(b.ket, 82); doc.text(k, x + 4, t + 4.3); t += 4.3 + (k.length - 1) * 3.8; }
    return t + 2.5;
  }, y);
  if (!r.potongan.length) { huruf(10, 'normal', abu); doc.text('Tidak ada potongan', T + 4, y + 6); }
  y = Math.max(kolomUang(r.pendapatan, K), kolomUang(r.potongan, T), y + 10) + 2;
  doc.setDrawColor(203, 213, 225); doc.setLineWidth(0.3);
  doc.line(K, y, K + W, y);
  huruf(10, 'bold');
  doc.text('Total pendapatan', K + 4, y + 6.5); doc.text(formatRupiah(isi.totalPendapatan), K + 86, y + 6.5, kanan);
  doc.text('Total potongan', T + 4, y + 6.5); doc.text(formatRupiah(isi.totalPotongan), T + 86, y + 6.5, kanan);
  y += 10;
  doc.rect(K, atas, W, y - atas); doc.line(T, atas, T, y);

  y += 5;
  doc.setFillColor(139, 26, 107); doc.rect(K, y, W, 14, 'F');
  huruf(11, 'normal', [255, 255, 255]); doc.text('Gaji diterima', K + 5, y + 8.8);
  huruf(16, 'bold', [255, 255, 255]); doc.text(formatRupiah(isi.bersih), K + W - 5, y + 9.4, kanan);
  y += 20;
  huruf(9, 'italic', abu); const tb = doc.splitTextToSize(`Terbilang: ${terbilang(isi.bersih)}`, W); doc.text(tb, K, y);
  y += tb.length * 4 + 10;
  huruf(10);
  doc.text('Penerima', K + 45, y, { align: 'center' }); doc.text(r.disetujui, T + 45, y, { align: 'center' });
  huruf(10, 'bold');
  doc.text(isi.nama, K + 45, y + 24, { align: 'center' }); doc.text(isi.penyetuju, T + 45, y + 24, { align: 'center' });
  return { doc, akhir: Math.ceil(y + 24 + 15) };
}

export async function simpanSlipPDF(slip) {
  const { jsPDF } = await import('jspdf');
  const { isi } = slip;
  const A4 = 297;
  let { doc, akhir } = gambarSlip(jsPDF, slip, A4);
  // Baris pendapatan/potongan sangat banyak: kertas dipanjangkan supaya total dan tanda tangan tidak terpotong.
  if (akhir > A4) ({ doc } = gambarSlip(jsPDF, slip, akhir));

  const berkas = `Slip Gaji ${isi.periode} - ${isi.nama}.pdf`.replace(/[\\/:*?"<>|]/g, '');
  if (!Capacitor.isNativePlatform()) { doc.save(berkas); return; }
  // Di APK unduhan browser tidak jalan: simpan sementara, lalu buka pilihan simpan/bagikan HP.
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: berkas, data: doc.output('datauristring').split(',')[1], directory: Directory.Cache });
  try { await Share.share({ title: berkas, files: [uri], dialogTitle: 'Simpan atau bagikan slip' }); }
  catch (err) { if (!/cancel/i.test(err?.message || '')) throw err; }
}

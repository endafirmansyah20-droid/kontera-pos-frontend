import { Capacitor } from '@capacitor/core';
import { rp, tglPanjang } from '../components/TagihanOwner';

export const pukul = (d) => new Date(d).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

async function simpan(kanvas, berkas) {
  const data = kanvas.toDataURL('image/png');
  if (!Capacitor.isNativePlatform()) {
    const a = document.createElement('a');
    a.href = data; a.download = berkas;
    document.body.appendChild(a); a.click(); a.remove();
    return;
  }
  // Di APK unduhan browser tidak jalan: simpan sementara, lalu buka pilihan simpan/bagikan HP.
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: berkas, data: data.split(',')[1], directory: Directory.Cache });
  try { await Share.share({ title: berkas, files: [uri], dialogTitle: 'Simpan atau bagikan gambar' }); }
  catch (err) { if (!/cancel/i.test(err?.message || '')) throw err; }
}

const LEBAR = 720;
function kanvasBaru(tinggi, judul, jumlah) {
  const k = document.createElement('canvas');
  k.width = LEBAR; k.height = tinggi;
  const c = k.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, LEBAR, tinggi);
  c.fillStyle = '#8b1a6b'; c.fillRect(0, 0, LEBAR, 170);
  const tulis = (teks, x, y, { besar = 26, tebal = false, warna = '#1e293b', rata = 'left', maks } = {}) => {
    c.font = `${tebal ? 800 : 400} ${besar}px "Plus Jakarta Sans", system-ui, sans-serif`;
    c.fillStyle = warna; c.textAlign = rata; c.fillText(teks, x, y, maks);
  };
  tulis(judul, 40, 62, { warna: '#fff' });
  tulis(rp(jumlah), 40, 130, { besar: 56, tebal: true, warna: '#fff' });
  return { k, c, tulis };
}

export async function simpanQr(q, habisPada) {
  const img = new Image();
  img.src = q.gambar;
  await img.decode();
  const { k, c, tulis } = kanvasBaru(900, 'Langganan KonterA', q.jumlah);
  c.imageSmoothingEnabled = false;
  c.drawImage(img, 80, 210, 560, 560);
  tulis('Pindai dengan m-banking atau e-wallet apa saja', LEBAR / 2, 820, { rata: 'center' });
  tulis(`Berlaku sampai pukul ${pukul(habisPada)} WIB`, LEBAR / 2, 860, { rata: 'center', warna: '#475569' });
  await simpan(k, `QRIS KonterA ${q.orderId}.png`);
}

export async function simpanBukti(q) {
  const baris = [
    ...q.rincian.map(r => [r.nama, rp(r.jumlah)]),
    ['Dibayar', `${tglPanjang(q.dibayarPada)}, ${pukul(q.dibayarPada)} WIB`],
    ['Cara bayar', 'QRIS'],
    ...(q.berlakuSampai ? [['Aktif sampai', tglPanjang(q.berlakuSampai)]] : []),
    ['Nomor', q.orderId],
  ];
  const { k, c, tulis } = kanvasBaru(230 + baris.length * 58 + 60, 'Bukti bayar langganan KonterA', q.jumlah);
  baris.forEach(([kiri, kanan], i) => {
    const y = 230 + i * 58;
    tulis(kiri, 40, y, { warna: '#475569', maks: 270 });
    tulis(kanan, LEBAR - 40, y, { rata: 'right', tebal: true, maks: 350 });
    c.fillStyle = '#e2e8f0'; c.fillRect(40, y + 20, LEBAR - 80, 1);
  });
  await simpan(k, `Bukti bayar KonterA ${q.orderId}.png`);
}

import { Capacitor } from '@capacitor/core';

// Pustaka Excel besar, jadi baru dimuat saat dipakai.
const muatXLSX = () => import('xlsx');

export const MAKS_BARIS = 2000;
const MAKS_UKURAN = 5 * 1024 * 1024;
const KATEGORI = {
  kartu_perdana: 'Kartu Perdana', voucher_data: 'Voucher Data', aksesoris: 'Aksesoris',
  parfum: 'Parfum', sparepart: 'Sparepart', lainnya: 'Lainnya',
};
// Judul kolom di file KonterA. Sebutan lain yang umum tetap dikenali.
const KOLOM = [
  ['nama', 'Nama', ['nama produk', 'nama barang', 'produk', 'barang']],
  ['jual', 'Harga jual', ['harga ecer', 'ecer', 'jual', 'hrg jual']],
  ['modal', 'Harga modal', ['modal', 'harga beli', 'beli', 'hrg beli']],
  ['stok', 'Stok', ['stok awal', 'jumlah', 'qty', 'sisa']],
  ['kode', 'Kode', ['kode produk', 'kode barang', 'barcode', 'sku']],
  ['kategori', 'Kategori', []],
  ['grosir', 'Harga grosir', ['grosir']],
  ['minStok', 'Stok minimal', ['min', 'stok minimum', 'min stok']],
];
const LEBAR = [34, 13, 13, 8, 18, 16, 13, 13];

export const rapi = (v) => String(v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
const rapiKode = (v) => String(v ?? '').trim().toUpperCase();

// 75000, "75.000", "Rp 75.000", "75,000" jadi 75000. Kosong jadi null, tidak terbaca jadi NaN.
export function bacaAngka(v) {
  if (typeof v === 'number') return Math.round(v * 100) / 100;
  const s = String(v ?? '').replace(/rp\.?/i, '').replace(/\s/g, '');
  if (!s || s === '-') return null;
  if (/^\d{1,3}([.,])\d{3}(\1\d{3})*([.,]0{1,2})?$/.test(s)) return Number(s.replace(/[.,]0{1,2}$/, '').replace(/[.,]/g, ''));
  if (/^\d+([.,]0{1,2})?$/.test(s)) return Number(s.replace(/[.,]0{1,2}$/, ''));
  return NaN;
}

function periksaBaris(b, kategoriSendiri) {
  const nama = String(b.nama ?? '').trim().replace(/\s+/g, ' ');
  const jual = bacaAngka(b.jual), modal = bacaAngka(b.modal), stok = bacaAngka(b.stok);
  const grosir = bacaAngka(b.grosir), minStok = bacaAngka(b.minStok);
  const kode = rapiKode(b.kode);
  const salah = (teks) => ({ nama, alasan: teks });
  if (!nama) return salah('nama kosong');
  if (nama.length > 150) return salah('nama terlalu panjang');
  if (kode.length > 50) return salah('kode terlalu panjang');
  if (jual === null) return salah('harga jual kosong');
  for (const [n, sebutan] of [[jual, 'harga jual'], [modal, 'harga modal'], [grosir, 'harga grosir']]) {
    if (n === null || n === 0) continue;
    if (!Number.isFinite(n) || n < 0 || n > 1e9) return salah(`${sebutan} tidak terbaca`);
    // Excel berbahasa Inggris membaca ketikan 75.000 sebagai 75
    if (n < 100) return salah(`${sebutan} terbaca Rp ${n}. Tulis tanpa titik, misalnya 75000`);
  }
  if (!jual) return salah('harga jual nol');
  for (const [n, sebutan] of [[stok, 'stok'], [minStok, 'stok minimal']]) {
    if (n !== null && (!Number.isInteger(n) || n < 0 || n > 1e5)) return salah(`${sebutan} harus angka bulat`);
  }
  if (stok && !modal) return salah('harga modal kosong, padahal ada stoknya');
  const cariKategori = Object.keys(KATEGORI).find(k => rapi(KATEGORI[k]) === rapi(b.kategori) || k === rapi(b.kategori))
    || kategoriSendiri.find(k => rapi(k) === rapi(b.kategori));
  return {
    kategoriAsing: cariKategori ? '' : String(b.kategori ?? '').trim().replace(/\s+/g, ' '),
    item: {
      nama, kode, kategori: cariKategori || 'lainnya', jual: Math.round(jual), modal: Math.round(modal || 0),
      grosir: Math.round(grosir || 0), stok: stok || 0, minStok: minStok ?? 5,
    },
  };
}

// Membagi isi file: siap dimasukkan, sudah ada di cabang (dilewati), dan yang salah.
// Kategori yang belum ada dikumpulkan di `kategoriAsing` supaya owner memutuskan dibuat atau tidak.
export function pilahBaris(tabel, produkAda, kategoriSendiri = []) {
  const cocok = (judul) => KOLOM.find(([, n, lain]) => rapi(n) === judul || lain.includes(judul))?.[0];
  const barisJudul = tabel.slice(0, 15).findIndex(r => {
    const k = r.map(c => cocok(rapi(c)));
    return k.includes('nama') && k.includes('jual');
  });
  if (barisJudul < 0) throw new Error('Kolom Nama dan Harga jual tidak ditemukan. Pakai file contoh dari KonterA.');
  const letak = {};
  tabel[barisJudul].forEach((c, i) => { const k = cocok(rapi(c)); if (k && letak[k] === undefined) letak[k] = i; });

  const kodeAda = new Set(produkAda.map(p => rapiKode(p.code)));
  const namaAda = new Set(produkAda.map(p => rapi(p.name)));
  const kodeFile = new Map(), namaFile = new Map();
  const hasil = { siap: [], ada: [], salah: [], kategoriAsing: [], jumlah: 0 };
  tabel.slice(barisJudul + 1).forEach((r, i) => {
    if (r.every(c => String(c ?? '').trim() === '')) return;
    const baris = barisJudul + i + 2; // nomor baris seperti yang terlihat di Excel
    hasil.jumlah++;
    const p = periksaBaris(Object.fromEntries(Object.entries(letak).map(([k, x]) => [k, r[x]])), kategoriSendiri);
    if (p.alasan) { hasil.salah.push({ baris, ...p }); return; }
    const { item } = p, n = rapi(item.nama);
    if (item.kode ? kodeAda.has(item.kode) : namaAda.has(n)) { hasil.ada.push({ baris, nama: item.nama }); return; }
    const kembar = item.kode ? kodeFile.get(item.kode) : namaFile.get(n);
    if (kembar) { hasil.salah.push({ baris, nama: item.nama, alasan: `${item.kode ? `kode ${item.kode}` : 'nama'} sama dengan baris ${kembar}` }); return; }
    if (item.kode) kodeFile.set(item.kode, baris);
    if (!namaFile.has(n)) namaFile.set(n, baris);
    if (p.kategoriAsing) {
      let k = hasil.kategoriAsing.find(x => rapi(x.nama) === rapi(p.kategoriAsing));
      if (!k) hasil.kategoriAsing.push(k = { nama: p.kategoriAsing, jumlah: 0 });
      k.jumlah++;
      item.kategoriAsing = k.nama;
    }
    hasil.siap.push(item);
  });
  if (!hasil.jumlah) throw new Error('File ini belum ada isinya.');
  if (hasil.jumlah > MAKS_BARIS) throw new Error(`Paling banyak ${MAKS_BARIS} produk sekali masuk. Bagi menjadi beberapa file.`);
  return hasil;
}

export async function bacaFileProduk(file, produkAda, kategoriSendiri) {
  if (file.size > MAKS_UKURAN) throw new Error('File terlalu besar, paling besar 5 MB.');
  const isi = await file.arrayBuffer();
  const XLSX = await muatXLSX();
  let tabel;
  try {
    // CSV dibaca sebagai teks supaya "75.000" tidak berubah jadi 75
    const wb = XLSX.read(isi, { type: 'array', raw: /\.csv$/i.test(file.name), sheetRows: MAKS_BARIS + 600 });
    const lembar = wb.Sheets.Produk || wb.Sheets[wb.SheetNames[0]];
    tabel = XLSX.utils.sheet_to_json(lembar, { header: 1, raw: true, defval: '', blankrows: true });
  } catch { throw new Error('File tidak bisa dibuka. Pastikan ini file Excel dan tidak dikunci password.'); }
  return pilahBaris(tabel, produkAda, kategoriSendiri);
}

async function simpan(XLSX, wb, berkas) {
  if (!Capacitor.isNativePlatform()) { XLSX.writeFile(wb, berkas); return; }
  // Di APK unduhan browser tidak jalan: simpan sementara, lalu buka pilihan simpan/bagikan HP.
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: berkas, data: XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }), directory: Directory.Cache });
  try { await Share.share({ title: berkas, files: [uri], dialogTitle: 'Simpan atau bagikan file Excel' }); }
  catch (err) { if (!/cancel/i.test(err?.message || '')) throw err; }
}

function lembarProduk(XLSX, baris, barisKosong = 0) {
  const ws = XLSX.utils.aoa_to_sheet([KOLOM.map(k => k[1]), ...baris]);
  // Kolom Kode berformat teks supaya barcode panjang dan angka 0 di depan tidak berubah
  const akhir = baris.length + barisKosong;
  for (let r = 1; r <= akhir; r++) {
    const alamat = XLSX.utils.encode_cell({ r, c: 4 });
    ws[alamat] = { t: 's', v: String(ws[alamat]?.v ?? ''), z: '@' };
  }
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: akhir, c: KOLOM.length - 1 } });
  ws['!cols'] = LEBAR.map(wch => ({ wch }));
  return ws;
}

export async function unduhContoh(kategoriSendiri = []) {
  const XLSX = await muatXLSX();
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, lembarProduk(XLSX, [], 500), 'Produk');
  const cara = XLSX.utils.aoa_to_sheet([
    ['Isi daftar barang di lembar Produk. Lembar ini hanya contoh.'], [],
    KOLOM.map(k => k[1]),
    ['Charger Vivan 20W', 75000, 45000, 12, 'VV20W', 'Aksesoris', 70000, 5],
    ['Perdana Telkomsel 5GB', 35000, 28000, 18, '', 'Kartu Perdana', '', ''], [],
    ['Nama dan Harga jual wajib diisi.'],
    ['Harga modal wajib diisi kalau Stok diisi.'],
    ['Tulis harga tanpa titik, misalnya 75000.'],
    ['Kode boleh kosong, nanti dibuat otomatis.'],
    [`Kategori: ${[...Object.values(KATEGORI), ...kategoriSendiri].join(', ')}.`],
  ]);
  cara['!cols'] = LEBAR.map(wch => ({ wch }));
  XLSX.utils.book_append_sheet(wb, cara, 'Cara mengisi');
  await simpan(XLSX, wb, 'contoh-produk-kontera.xlsx');
}

export async function unduhProduk(produk, namaCabang, { denganStok }) {
  const XLSX = await muatXLSX();
  const wb = XLSX.utils.book_new();
  const baris = produk.map(p => [
    p.name, p.sellPrice, denganStok && p.stock > 0 ? p.currentPurchasePrice || '' : '', denganStok ? p.stock || 0 : '',
    p.code, KATEGORI[p.category] || p.category, p.hargaGrosir || '', p.minStock ?? '',
  ]);
  XLSX.utils.book_append_sheet(wb, lembarProduk(XLSX, baris), 'Produk');
  const d = new Date(), dua = (n) => String(n).padStart(2, '0');
  await simpan(XLSX, wb, `Produk ${namaCabang} ${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}.xlsx`.replace(/[\\/:*?"<>|]/g, ''));
}

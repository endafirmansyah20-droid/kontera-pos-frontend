// Tanggal jadwal berupa 'YYYY-MM-DD' WIB dari server; dihitung sebagai UTC supaya tidak bergeser.
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export const tambahHari = (tgl, n) => new Date(Date.parse(tgl) + n * 86400000).toISOString().slice(0, 10);
export const namaHari = (tgl) => HARI[(new Date(tgl).getUTCDay() + 6) % 7];
export const tanggalPendek = (tgl) => `${Number(tgl.slice(8))} ${BULAN[Number(tgl.slice(5, 7)) - 1]}`;
export function rentangMinggu(senin) {
  const akhir = tambahHari(senin, 6);
  const awal = senin.slice(0, 7) === akhir.slice(0, 7) ? Number(senin.slice(8)) : tanggalPendek(senin);
  return `${awal}–${tanggalPendek(akhir)} ${akhir.slice(0, 4)}`;
}

const titik = (jam) => jam.replace(':', '.');
export const jamShift = (s) => `${titik(s.mulai)}–${titik(s.selesai)}`;
export const mulaiShift = (s) => titik(s.mulai);

// Warna mengikuti urutan shift di cabang. Hurufnya selalu ikut tampil, jadi tidak bergantung pada warna.
const WARNA = [
  { background: '#fef3c7', color: '#78350f' }, { background: '#dbeafe', color: '#1e3a8a' },
  { background: '#dcfce7', color: '#14532d' }, { background: '#ede9fe', color: '#4c1d95' },
  { background: '#ffedd5', color: '#7c2d12' }, { background: '#cffafe', color: '#164e63' },
  { background: '#fce7f3', color: '#831843' }, { background: '#ecfccb', color: '#365314' },
];
export const WARNA_LIBUR = { background: '#e2e8f0', color: '#334155' };
export const warnaShift = (i) => WARNA[i % WARNA.length];

// Singkatan di kotak tabel: satu huruf kalau cukup, dua huruf kalau ada yang sama (Siang/Sore), lalu nomor. L = libur.
export function kodeShift(shift) {
  const potong = (s, n) => s.nama.slice(0, n).toUpperCase();
  const unik = (n) => (s) => shift.filter(x => potong(x, n) === potong(s, n)).length === 1 && potong(s, n) !== 'L';
  return shift.map((s, i) => {
    const n = [1, 2].find(k => unik(k)(s));
    return n ? potong(s, n) : `${potong(s, 1)}${i + 1}`;
  });
}

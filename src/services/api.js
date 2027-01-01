import axios from 'axios';
import { Capacitor } from '@capacitor/core';
import { HEADER_VERSI } from '../utils/versi';

// Di dev browser (npm start): baseURL '/api' → CRA proxy ke localhost:5000.
// Di web production: tetap '/api' → same-origin ke backend (Nginx proxy /api).
// Di APK Android: WebView tidak punya proxy, harus absolute URL ke domain production.
export const API_ORIGIN = Capacitor.isNativePlatform() ? 'https://kontera.id' : '';

const api = axios.create({ baseURL: `${API_ORIGIN}/api`, timeout: 15000 });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['X-Versi'] = HEADER_VERSI; // supaya Owner tahu siapa yang belum memperbarui
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// Build URL absolut untuk media (foto/lampiran) yang di-serve backend.
// Backend biasanya balikin path relatif (mis. /uploads/absensi/xxx.jpg).
// Di web same-origin (nginx proxy) path relatif kebetulan work; di APK
// Android/iOS (Capacitor native) webview served dari capacitor://localhost
// → path relatif gagal load, butuh prefix ke domain backend production.
export function mediaUrl(path) {
  if (!path) return null;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

// ─── Auth ────────────────────────────────
export const authAPI = {
  login: (d) => api.post('/auth/login', d),
  google: (d) => api.post('/auth/google', d),
  googleAplikasi: (credential, tantangan) => api.post('/auth/google/aplikasi', { credential, tantangan }),
  tukarKodeMasuk: (kode, rahasia) => api.post('/auth/google/tukar', { kode, rahasia }),
  lupaPassword: (email) => api.post('/auth/lupa-password', { email }),
  cekKodeReset: (email, kode) => api.post('/auth/lupa-password/cek', { email, kode }),
  passwordBaru: (email, tiket, password) => api.post('/auth/lupa-password/baru', { email, tiket, password }),
  register: (d) => api.post('/auth/register', d),
  getMe: () => api.get('/auth/me'),
  getUsers: () => api.get('/auth/users'),
  updateUser: (id, d) => api.put(`/auth/users/${id}`, d),
  deleteUser: (id) => api.delete(`/auth/users/${id}`),
  resetPassword:    (id, newPassword)          => api.put(`/auth/users/${id}/reset-password`, { newPassword }),
  changeMyPassword: (oldPassword, newPassword) => api.put('/auth/change-my-password', { oldPassword, newPassword }),
  mintaGantiEmail:  (email, password)          => api.post('/auth/ganti-email', { email, password }),
  simpanGantiEmail: (kode)                     => api.post('/auth/ganti-email/simpan', { kode }),
};

// ─── Owner (owner-scoped user management + laporan) ────────
export const ownerAPI = {
  updateUser:        (userId, payload)     => api.put(`/owner/users/${userId}`, payload),
  resetUserPassword: (userId, newPassword) => api.put(`/owner/users/${userId}/reset-password`, { newPassword }),
  // Laporan
  getClosingRiwayat:   (p)  => api.get('/owner/closing-riwayat', { params: p }),
  getClosingDetail:    (id) => api.get(`/owner/closing/${id}`),
  getPembelianRiwayat: (p)  => api.get('/owner/pembelian-riwayat', { params: p }),
  getPembelianDetail:  (id) => api.get(`/owner/pembelian/${id}`),
  getMonthlyReport:    (p)  => api.get('/owner/reports/monthly', { params: p }),
  getMonthlyReportDetail: (p) => api.get('/owner/reports/monthly-detail', { params: p }),
  getMonthlyReportExcel:  (p) => api.get('/owner/reports/monthly-detail/excel', { params: p, responseType: 'blob', timeout: 60000 }),
  // Modal harian: total modal hari ini + riwayat catatan malam
  getModalHarian:      (p)  => api.get('/owner/modal-harian', { params: p }),
  // Absensi (Owner view)
  getAbsensiList:      (p)  => api.get('/owner/absensi', { params: p }),
  getAbsensiDetail:   (id) => api.get(`/owner/absensi/${id}`),
  performaAbsensi:    (userId, bulan) => api.get(`/owner/users/${userId}/performa-absensi`, { params: { bulan } }),
  getAbsensiSummary:   (p)  => api.get('/owner/absensi/summary', { params: p }),
  setLokasiCabang:     (id, d) => api.patch(`/owner/cabang/${id}/lokasi`, d),
  approveAbsensi:      (id, d) => api.patch(`/owner/absensi/${id}/approve`, d),
  approveLembur:       (lemburId, d) => api.patch(`/owner/absensi/lembur/${lemburId}/approve`, d),
  // Target bulanan per cabang (owner-scoped). Backend meng-upsert dokumen
  // MonthlyTarget untuk { cabangId, bulan, tahun } berjalan.
  getCabangTarget:     (id)    => api.get(`/owner/cabang/${id}/target`),
  setCabangTarget:     (id, d) => api.put(`/owner/cabang/${id}/target`, d),
};

// ─── Notifications (owner) ───────────────
export const kritikSaranAPI = {
  milikSaya:    ()      => api.get('/kritik-saran'),
  kirim:        (d)     => api.post('/kritik-saran', d),
  tandaiDibaca: ()      => api.put('/kritik-saran/dibaca'),
  jumlah:       ()      => api.get('/kritik-saran/jumlah'),
  semua:        ()      => api.get('/kritik-saran/semua'),
  tanggapi:     (id, d) => api.put(`/kritik-saran/${id}`, d),
};

export const pengumumanAPI = {
  untukSaya: ()   => api.get('/pengumuman'),
  baca:      (id) => api.put(`/pengumuman/${id}/baca`),
  bacaSemua: ()   => api.put('/pengumuman/baca-semua'),
  terkirim:  ()   => api.get('/pengumuman/terkirim'),
  kirim:     (d)  => api.post('/pengumuman', d),
  hapus:     (id) => api.delete(`/pengumuman/${id}`),
};

export const notificationAPI = {
  getAll: () => api.get('/owner/notifications'),
  daftarPerangkat: (token) => api.post('/owner/perangkat-notif', { token }),
  // tokenLogin dikirim langsung karena saat logout token di localStorage sudah dihapus.
  hapusPerangkat: (token, tokenLogin) => api.delete('/owner/perangkat-notif', {
    data: { token }, headers: { Authorization: `Bearer ${tokenLogin}` }, validateStatus: s => s < 300 || s === 401,
  }),
};

// ─── Products ────────────────────────────
const buatProductAPI = (http) => ({
  getAll:          (p)     => http.get('/products', { params: p }),
  getByCode:       (code)  => http.get(`/products/by-code/${code}`),
  getLowStock:     ()      => http.get('/products/low-stock'),
  getHargaRugi:    ()      => http.get('/products/harga-rugi'),
  create:          (d)     => http.post('/products', d),
  import:          (d)     => http.post('/products/import', d),
  importExcel:     (d)     => http.post('/products/import-excel', d),
  update:          (id, d) => http.put(`/products/${id}`, d),
  delete:          (id)    => http.delete(`/products/${id}`),
  addStock:        (id, d) => http.post(`/products/${id}/add-stock`, d),
  getStockLogs:    (id)    => http.get(`/products/${id}/stock-logs`),
  toggleEarnPoints:(id)    => http.patch(`/products/${id}/earn-points`),
  bulkSetPoints:   (poin)  => http.post('/products/bulk-set-points', { pointValue: poin }),
});
export const productAPI = buatProductAPI(api);

// ─── Transactions ─────────────────────────
const buatTransactionAPI = (http) => ({
  getAll: (p, config) => http.get('/transactions', { params: p, ...config }),
  getById: (id) => http.get(`/transactions/${id}`),
  create: (d) => http.post('/transactions', d),
  void: (id, d) => http.put(`/transactions/${id}/void`, d),
  getTodaySummary: () => http.get('/transactions/today-summary'),
  getPerSumber: (akunId, p) => http.get(`/transactions/per-sumber/${akunId}`, { params: p }),
  editItem: (transactionId, itemId, d) => http.put(`/transactions/${transactionId}/item/${itemId}`, d),
  getHutang: (p) => http.get('/transactions/hutang/list', { params: p }),
  bayarHutang: (id, data) => http.post(`/transactions/${id}/bayar-hutang`, data),
  getVoided: (p) => http.get('/transactions/voided/list', { params: p }),
  getAnomalyCount: () => http.get('/transactions/anomaly/count'),
});
export const transactionAPI = buatTransactionAPI(api);

// ─── Dashboard ───────────────────────────
export const dashboardAPI = {
  get: () => api.get('/dashboard'),
  getChartData:     (range)   => api.get('/dashboard/chart-data', { params: { range } }),
  getKategoriStats: (periode) => api.get('/dashboard/kategori-stats', { params: { periode } }),
};

// ─── Finance ─────────────────────────────
export const financeAPI = {
  getAll: (p) => api.get('/finance', { params: p }),
  getSummary: (p) => api.get('/finance/summary', { params: p }),
  getAllCabang: () => api.get('/finance/all-cabang'),
  create: (d) => api.post('/finance', d),
  update: (id, d) => api.put(`/finance/${id}`, d),
  delete: (id) => api.delete(`/finance/${id}`),
};

// ─── Customers ───────────────────────────
const buatCustomerAPI = (http) => ({
  getAll: (p) => http.get('/customers', { params: p }),
  create: (d) => http.post('/customers', d),
  update: (id, d) => http.put(`/customers/${id}`, d),
  delete: (id) => http.delete(`/customers/${id}`),
  getTransactions: (id) => http.get(`/customers/${id}/transactions`),
});
export const customerAPI = buatCustomerAPI(api);

// ─── Reports ─────────────────────────────
export const reportAPI = {
  getSales:           (p) => api.get('/reports/sales',                { params: p }),
  getMonthly:         (p) => api.get('/reports/monthly',              { params: p }),
  getMonthlyDetail:   (p) => api.get('/reports/monthly-detail',       { params: p }),
  exportExcel:        (p) => api.get('/reports/export/excel',         { params: p, responseType: 'blob' }),
  exportPDF:          (p) => api.get('/reports/export/pdf',           { params: p, responseType: 'blob' }),
  getModalSummary:    ()  => api.get('/reports/modal-summary'),
  exportModalExcel:   ()  => api.get('/reports/export/modal/excel',   { responseType: 'blob' }),
  exportModalPDF:     ()  => api.get('/reports/export/modal/pdf',     { responseType: 'blob' }),
  exportServiceExcel: (p) => api.get('/reports/export/service/excel', { params: p, responseType: 'blob' }),
  exportServicePDF:   (p) => api.get('/reports/export/service/pdf',   { params: p, responseType: 'blob' }),
};

// ─── Backup ──────────────────────────────
// ─── Bayar langganan KonterA (owner) ─────
export const pembayaranAPI = {
  buatQris:  (bulan) => api.post('/pembayaran/qris', { bulan }),
  lihatQris: (nomor) => api.get(`/pembayaran/qris/${encodeURIComponent(nomor)}`),
  kirimTransfer: (fd) => api.post('/pembayaran/transfer', fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
};
export const superadminAPI = {
  dashboard:  () => api.get('/superadmin/dashboard'),
  pelanggan:  () => api.get('/superadmin/pelanggan'),
  langganan:  () => api.get('/superadmin/langganan'),
  konfirmasi: (id, d) => api.put(`/owner/subscriptions/${id}/konfirmasi`, d),
  gratis:     (id) => api.put(`/superadmin/langganan/${id}/gratis`),
  qrisDitangani: (id) => api.put(`/superadmin/qris/${id}/ditangani`),
  fotoTransfer:   (id) => api.get(`/superadmin/transfer/${id}/foto`, { responseType: 'blob' }),
  terimaTransfer: (id) => api.put(`/superadmin/transfer/${id}/terima`),
  tolakTransfer:  (id, alasan) => api.put(`/superadmin/transfer/${id}/tolak`, { alasan }),
  harga:      () => api.get('/superadmin/harga'),
  ubahHarga:  (d) => api.put('/superadmin/harga', d),
  ubahPromo:  (promo) => api.put('/superadmin/promo', { promo }),
  kapasitas:  () => api.get('/superadmin/kapasitas'),
  aktivitas:  () => api.get('/superadmin/aktivitas'),
};
export const backupAPI = {
  status:   () => api.get('/backup/status'),
  cobaLagi: () => api.post('/backup/coba-lagi'),
  unduh:    (tanggal, onDownloadProgress) => api.get(`/backup/unduh/${tanggal}`, { responseType: 'blob', timeout: 0, onDownloadProgress }),
};
export const brankasAPI = {
  get:      (config)      => api.get('/settings/brankas', config),
  update:   (d, config)   => api.put('/settings/brankas', d, config),
  transfer: (d, config)   => api.post('/settings/brankas/transfer', d, config),
};

// ─── Points / Member ──────────────────────
export const rewardAPI = {
  get:    ()       => api.get('/rewards'),
  getAll: ()       => api.get('/rewards/all'),
  create: (d)      => api.post('/rewards', d),
  update: (id, d)  => api.put(`/rewards/${id}`, d),
  delete: (id)     => api.delete(`/rewards/${id}`),
  redeem: (d)      => api.post('/rewards/redeem', d),
};

const buatPointAPI = (http) => ({
  getCustomer:    (id)    => http.get(`/points/${id}`),
  activate:       (id)    => http.post(`/points/${id}/activate`),
  addManual:      (id, d) => http.post(`/points/${id}/add`, d),
  redeem:         (d)     => http.post('/points/redeem', d),
  preview:        (p)     => http.get('/points/preview', { params: p }),
});
export const pointAPI = buatPointAPI(api);

// ─── Cabang ───────────────────────────────
export const cabangAPI = {
  getAll:          ()      => api.get('/cabang'),
  getSummary:      ()      => api.get('/cabang/summary'),
  getEmployeeStats:()      => api.get('/cabang/employee-stats'),
  getOne:          (id)    => api.get(`/cabang/${id}`),
  create:          (d)     => api.post('/cabang', d),
  update:          (id, d) => api.put(`/cabang/${id}`, d),
  deactivate:      (id)    => api.delete(`/cabang/${id}`),
  getUsers:        (id)    => api.get(`/cabang/${id}/users`),
};

// ─── Settings ────────────────────────────
const buatSettingsAPI = (http) => ({
  get: () => http.get('/settings'),
  update: (d) => http.put('/settings', d),
});
export const settingsAPI = buatSettingsAPI(api);

// ─── Saldo ───────────────────────────────────────
const buatSaldoAPI = (http) => ({
  getAll: () => http.get('/saldo', { params: { _t: Date.now() } }),
  getAllAdmin: () => http.get('/saldo/admin/all'),
  getMutasi: (akunId, p) => http.get(`/saldo/${akunId}/mutasi`, { params: p }),
  topUp: (d) => http.post('/saldo/topup', d),
  transfer: (d) => http.post('/saldo/transfer', d),
  koreksi: (d) => http.post('/saldo/koreksi', d),
  tambahAkun: (d) => http.post('/saldo/akun', d),
  updateAkun: (akunId, d) => http.put(`/saldo/akun/${akunId}`, d),
  deleteAkun: (akunId) => http.delete(`/saldo/akun/${akunId}`),
});
export const saldoAPI = buatSaldoAPI(api);

// ─── Closing Kas ─────────────────────────────────
const buatClosingKasAPI = (http) => ({
  getSummary: (tanggal) => http.get('/closing-kas/summary', { params: { tanggal, _t: Date.now() } }),
  getKasSummary: () => http.get('/closing-kas/kas-summary'),
  create: (d) => http.post('/closing-kas', d),
  getRiwayat: (p) => http.get('/closing-kas/riwayat', { params: p }),
  getArsip: (p) => http.get('/closing-kas/arsip', { params: p }),
  getKasSnapshotArsip: () => http.get('/closing-kas/kas-snapshot-arsip'),
  getDetail: (id) => http.get(`/closing-kas/${id}`),
  resetCashMinus: () => http.post('/closing-kas/reset-cash-minus'),
  setorPlus: (jumlah) => http.post('/closing-kas/setor-plus', { jumlah }),
});
export const closingKasAPI = buatClosingKasAPI(api);

const buatPembelianAPI = (http) => ({
  getAll: (p) => http.get('/pembelian', { params: p }),
  create: (d) => http.post('/pembelian', d),
  getDetail: (id) => http.get(`/pembelian/${id}`),
  updateHargaJual: (d) => http.post('/pembelian/update-harga', d),
  batalkan: (id, d) => http.post(`/pembelian/${id}/batalkan`, d),
  edit: (id, d) => http.put(`/pembelian/${id}`, d),
});
export const pembelianAPI = buatPembelianAPI(api);

// ─── Absensi ─────────────────────────────────────
export const absensiAPI = {
  getHariIni:  ()      => api.get('/absensi/hari-ini', { params: { _t: Date.now() } }),
  checkin:     (fd)    => api.post('/absensi/checkin',  fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  checkout:    (fd)    => api.post('/absensi/checkout', fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  izin:        (fd)    => api.post('/absensi/izin',     fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getRiwayat:  (bulan) => api.get('/absensi/riwayat',   { params: { bulan } }),
  lembur:            (d)     => api.post('/absensi/lembur', d),
  getRiwayatLembur:  (bulan) => api.get('/absensi/lembur/riwayat', { params: { bulan } }),
};

// ─── Jadwal karyawan ─────────────────────────────
// cabang hanya diisi Owner; admin selalu cabangnya sendiri.
export const jadwalAPI = {
  baca:        (minggu, cabang) => api.get('/jadwal', { params: { ...(minggu && { minggu }), ...(cabang && { cabang }) } }),
  simpan:      (d, cabang)      => api.put('/jadwal', d, { params: cabang ? { cabang } : {} }),
  simpanShift: (d, cabang)      => api.put('/jadwal/shift', d, { params: cabang ? { cabang } : {} }),
  saya:        ()               => api.get('/jadwal/saya'),
};

// ─── Fitur & Izin (Owner) ────────────────────────
export const fiturAPI = {
  baca:   ()                       => api.get('/fitur'),
  saklar: (fitur, nyala, cabang)   => api.put('/fitur/saklar', { fitur, nyala, ...(cabang && { cabang }) }),
  izin:   (peran, izin, nyala)     => api.put('/fitur/izin', { peran, izin, nyala }),
  teks:       ()                   => api.get('/fitur/teks'),
  simpanTeks: (d)                  => api.put('/fitur/teks', d),
};

// ─── Kategori produk fisik buatan owner ──────────
export const kategoriAPI = {
  semua:  ()         => api.get('/kategori-produk'),
  tambah: (nama)     => api.post('/kategori-produk', { nama }),
  ubah:   (id, nama) => api.put(`/kategori-produk/${id}`, { nama }),
  hapus:  (id)       => api.delete(`/kategori-produk/${id}`),
};

// ─── Transfer antar cabang ───────────────────────
export const transferCabangAPI = {
  cabang:      ()             => api.get('/transfer-cabang/cabang'),
  isi:         (dari, ke)     => api.get('/transfer-cabang/isi', { params: { dari, ke } }),
  riwayat:     (page)         => api.get('/transfer-cabang', { params: { page } }),
  masuk:       ()             => api.get('/transfer-cabang/masuk'),
  kirimBarang: (d)            => api.post('/transfer-cabang/barang', d),
  kirimSaldo:  (d)            => api.post('/transfer-cabang/saldo', d),
  terima:      (id, items)    => api.post(`/transfer-cabang/${id}/terima`, { items }),
  batal:       (id)           => api.post(`/transfer-cabang/${id}/batal`),
  putuskan:    (id, putusan)  => api.post(`/transfer-cabang/${id}/putuskan`, { putusan }),
};

// ─── Kartu SIM konter ────────────────────────────
// daftar: Owner = semua cabangnya, admin/karyawan = cabangnya sendiri.
const buatKartuSimAPI = (http) => ({
  daftar:     ()          => http.get('/kartu-sim'),
  tambah:     (cabang, d) => api.post('/kartu-sim', d, { params: { cabang } }),
  ubah:       (id, d)     => api.put(`/kartu-sim/${id}`, d),
  perpanjang: (id, d)     => api.patch(`/kartu-sim/${id}/perpanjang`, d),
  hapus:      (id)        => api.delete(`/kartu-sim/${id}`),
});
export const kartuSimAPI = buatKartuSimAPI(api);

// ─── Gaji ────────────────────────────────────────
export const gajiAPI = {
  slipSaya:     ()                    => api.get('/gaji/saya'),
  aturan:       ()                    => api.get('/gaji/aturan'),
  simpanAturan: (d)                   => api.put('/gaji/aturan', d),
  daftar:       (params)              => api.get('/gaji', { params }),
  simpanData:   (userId, d)           => api.put(`/gaji/karyawan/${userId}`, d),
  koreksi:      (userId, bulan, koreksi) => api.put(`/gaji/slip/${userId}`, { bulan, koreksi }),
  kirim:        (bulan, slips)        => api.post('/gaji/kirim', { bulan, slips }),
  buka:         (userId, bulan)       => api.post(`/gaji/slip/${userId}/buka`, { bulan }),
};

// ─── Service HP ──────────────────────────────────
// Servis HP lintas cabang untuk Owner
export const ownerServiceAPI = {
  getKeuangan: (params) => api.get('/owner/service-finance', { params }),
};

const buatServiceAPI = (http) => ({
  // Transaksi servis
  getAll:    (p)     => http.get('/service',      { params: p }),
  getOne:    (id)    => http.get(`/service/${id}`),
  create:    (d)     => http.post('/service',     d),
  update:    (id, d) => http.put(`/service/${id}`, d),
  void:      (id)    => http.delete(`/service/${id}`),
  getSummary:(p)     => http.get('/service/summary', { params: p }),
  // Keuangan servis
  getFinance:    (p) => http.get('/service/finance',      { params: p }),
  createFinance: (d) => http.post('/service/finance',     d),
  deleteFinance: (id)=> http.delete(`/service/finance/${id}`),
  updateFinance: (id, d) => http.put(`/service/finance/${id}`, d),
  // Arsip servis
  getArsipList:   ()        => http.get('/service/arsip'),
  getArsipDetail: (b, t)    => http.get(`/service/arsip/${b}/${t}`),
  // Arsip keuangan servis
  getArsipKeuanganList:   ()        => http.get('/service/finance/arsip'),
  getArsipKeuanganDetail: (bulan, tahun) =>
    http.get('/service/finance/arsip/detail', { params: { bulan, tahun } }),
});
export const serviceAPI = buatServiceAPI(api);

// ─── Sparepart (stok service) ────────────────────
const buatSparepartAPI = (http) => ({
  getAll:   (p)         => http.get('/sparepart', { params: p }),
  getOne:   (id)        => http.get(`/sparepart/${id}`),
  create:   (d)         => http.post('/sparepart', d),
  update:   (id, d)     => http.put(`/sparepart/${id}`, d),
  delete:   (id)        => http.delete(`/sparepart/${id}`),
  addStock: (id, payload) => http.post(`/sparepart/${id}/add-stock`, payload),
  getLogs:         (id, params) => http.get(`/sparepart/${id}/log`, { params }),
  getLogPembelian: (params)     => http.get('/sparepart/logs/pembelian', { params }),
});
export const sparepartAPI = buatSparepartAPI(api);

// ─── Service Price (daftar harga servis) ─────────
const buatServicePriceAPI = (http) => ({
  getAll: (params)  => http.get('/service-price', { params }),
  create: (data)    => http.post('/service-price', data),
  update: (id, data) => http.put(`/service-price/${id}`, data),
  simpanMassal: (data) => http.put('/service-price/massal', data),
  delete: (id)      => http.delete(`/service-price/${id}`),
});
export const servicePriceAPI = buatServicePriceAPI(api);

// Tipe HP & kerusakan yang disiapkan developer. Mengubah hanya bisa superadmin.
export const katalogServisAPI = {
  daftar:  ()      => api.get('/katalog-servis'),
  isiAwal: ()      => api.post('/katalog-servis/awal'),
  tambah:  (d)     => api.post('/katalog-servis', d),
  ubah:    (id, d) => api.put(`/katalog-servis/${id}`, d),
  hapus:   (id)    => api.delete(`/katalog-servis/${id}`),
};

// ─── API terkunci ke satu cabang (dipakai Owner) ──
// Setiap permintaan otomatis membawa ?cabang=<id>. Server memeriksa bahwa
// cabang itu milik owner yang login.
export const apiUntukCabang = (cabangId) => {
  const cfg = (c = {}) => ({ ...c, params: { ...(c.params || {}), cabang: cabangId } });
  const http = {
    get:    (url, c)    => api.get(url, cfg(c)),
    delete: (url, c)    => api.delete(url, cfg(c)),
    post:   (url, d, c) => api.post(url, d, cfg(c)),
    put:    (url, d, c) => api.put(url, d, cfg(c)),
    patch:  (url, d, c) => api.patch(url, d, cfg(c)),
  };
  return {
    productAPI:     buatProductAPI(http),
    transactionAPI: buatTransactionAPI(http),
    settingsAPI:    buatSettingsAPI(http),
    kartuSimAPI:    buatKartuSimAPI(http),
    saldoAPI:       buatSaldoAPI(http),
    pembelianAPI:   buatPembelianAPI(http),
    customerAPI:    buatCustomerAPI(http),
    pointAPI:       buatPointAPI(http),
    closingKasAPI:   buatClosingKasAPI(http),
    serviceAPI:      buatServiceAPI(http),
    sparepartAPI:    buatSparepartAPI(http),
    servicePriceAPI: buatServicePriceAPI(http),
    authAPI:         { getUsers: () => http.get('/auth/users') },
    getTargetOmset: () => http.get('/dashboard/target-omset'),
  };
};

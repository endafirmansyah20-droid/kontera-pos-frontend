import React, { useCallback, useEffect, useState } from 'react';
import { Key, Pencil, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { authAPI, cabangAPI, superadminAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ConfirmDialog } from './UI';
import PromoLangganan, { isianPromo } from './PromoLangganan';
import { formatDateTime, formatInputRupiah, formatRupiah } from '../utils/helpers';
import {
  Angka, Cari, DaftarRincian, Halaman, Hero, JudulRincian, Lencana, ModalIsian, Muat, REDUP, Saringan, TEKS, TombolHero,
  kapan, pesanGagal, salahIsi, tgl, usePilihan,
} from './Superadmin';

const PERAN = { owner: 'Owner', admin: 'Admin', karyawan: 'Karyawan', superadmin: 'Super Admin' };
const STAF = ['admin', 'karyawan'];
const cekPassword = (p) => { if (!p || p.length < 6) throw salahIsi('Password minimal 6 karakter'); };
const terakhir = (u) => (u.terakhirAktif > (u.lastLogin || '') ? u.terakhirAktif : u.lastLogin);

export default function PengaturanSuperadmin() {
  const { user: saya } = useAuth();
  const [data, setData] = useState(null); // { users, cabang, harga, aktivitas }
  const [gagal, setGagal] = useState(false);
  const [cari, setCari] = useState('');
  const [peran, setPeran] = useState('');
  const [modal, setModal] = useState(null); // { jenis, user }
  const [matikan, setMatikan] = useState(null);
  const [hapusPromo, setHapusPromo] = useState(null); // nomor promo
  const [proses, setProses] = useState(false);

  const muat = useCallback(async () => {
    setGagal(false);
    try {
      const [u, c, h, a] = await Promise.all([authAPI.getUsers(), cabangAPI.getAll(), superadminAPI.harga(), superadminAPI.aktivitas()]);
      setData({ users: u.data.data, cabang: c.data.data, harga: h.data.data, aktivitas: a.data.data });
    } catch { setGagal(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const kata = cari.trim().toLowerCase();
  const rows = (data?.users || [])
    .filter(u => !peran || u.role === peran)
    .filter(u => !kata || `${u.name} ${u.username} ${u.cabang?.nama || ''}`.toLowerCase().includes(kata))
    .map(u => ({ ...u, id: u._id, judul: u.name, sub: `${PERAN[u.role]}${u.cabang?.nama ? `, ${u.cabang.nama}` : ''}`, kanan: !u.isActive && <Lencana warna="bg-slate-200 text-slate-700">Nonaktif</Lencana> }));
  const pilihan = usePilihan(rows);
  const u = pilihan.terpilih;
  if (!data) return <Muat gagal={gagal} onUlang={muat} />;

  const cabangPilihan = [['', 'Pilih cabang'], ...data.cabang.filter(c => c.isActive || c._id === modal?.user?.cabang?._id).map(c => [c._id, `${c.nama} (${c.kode})`])];
  const isianAkun = (baru) => [
    { k: 'name', label: 'Nama lengkap', maks: 60 },
    ...(baru ? [{ k: 'username', label: 'Username', maks: 40 }, { k: 'password', label: 'Password', tipe: 'password', placeholder: 'Minimal 6 karakter' }] : []),
    { k: 'role', label: 'Peran', pilihan: Object.entries(PERAN), nonaktif: modal?.user?._id === saya?._id },
    { k: 'cabang', label: 'Cabang', pilihan: cabangPilihan, bila: f => STAF.includes(f.role) },
  ];
  const MODAL = {
    tambah: () => ({
      judul: 'Tambah pengguna', isian: isianAkun(true), awal: { name: '', username: '', password: '', role: 'karyawan', cabang: '' },
      onSimpan: async (f) => {
        if (!f.name.trim() || !f.username.trim()) throw salahIsi('Nama dan username wajib diisi');
        cekPassword(f.password);
        if (STAF.includes(f.role) && !f.cabang) throw salahIsi('Pilih cabang untuk pengguna ini');
        await authAPI.register({ ...f, name: f.name.trim(), username: f.username.trim(), cabang: STAF.includes(f.role) ? f.cabang : null });
        return 'Pengguna ditambahkan';
      },
    }),
    ubah: () => ({
      judul: `Ubah ${modal.user.name}`, isian: isianAkun(false), awal: { name: modal.user.name, role: modal.user.role, cabang: modal.user.cabang?._id || '' },
      onSimpan: async (f) => {
        if (!f.name.trim()) throw salahIsi('Nama wajib diisi');
        if (STAF.includes(f.role) && !f.cabang) throw salahIsi('Pilih cabang untuk pengguna ini');
        await authAPI.updateUser(modal.user._id, { name: f.name.trim(), role: f.role, cabang: f.cabang || null });
        return 'Data pengguna disimpan';
      },
    }),
    password: () => ({
      judul: `Ganti password ${modal.user.name}`, awal: { password: '' },
      isian: [{ k: 'password', label: 'Password baru', tipe: 'password', placeholder: 'Minimal 6 karakter', ket: 'Password lama tidak berlaku lagi. Beritahukan password baru ke orangnya.' }],
      onSimpan: async (f) => { cekPassword(f.password); await authAPI.resetPassword(modal.user._id, f.password); return 'Password diganti'; },
    }),
    sendiri: () => ({
      judul: 'Ganti password saya', awal: { lama: '', baru: '', ulang: '' },
      isian: [{ k: 'lama', label: 'Password sekarang', tipe: 'password' }, { k: 'baru', label: 'Password baru', tipe: 'password', placeholder: 'Minimal 6 karakter' }, { k: 'ulang', label: 'Ulangi password baru', tipe: 'password' }],
      onSimpan: async (f) => {
        if (!f.lama) throw salahIsi('Isi password sekarang');
        cekPassword(f.baru);
        if (f.baru !== f.ulang) throw salahIsi('Password baru dan ulangannya tidak sama');
        await authAPI.changeMyPassword(f.lama, f.baru);
        return 'Password berhasil diganti';
      },
    }),
    harga: () => ({
      judul: 'Ubah harga normal', awal: { pertama: formatInputRupiah(data.harga.normalPertama), tambahan: formatInputRupiah(data.harga.normalTambahan), harga: formatInputRupiah(data.harga.hargaPerBulan), durasi: data.harga.durasi.join(', ') },
      isian: [...[['pertama', 'Cabang pertama per bulan (Rp)', 'Harga sebelum diskon promo. Mulai ditagih setelah 30 hari gratis.'], ['tambahan', 'Setiap tambah cabang per bulan (Rp)'], ['harga', 'Langganan lama per bulan (Rp)', 'Untuk cabang yang dibuat sebelum harga baru. Toko yang gratis tetap gratis.']]
        .map(([k, label, ket]) => ({ k, label, ket, angka: true, maks: 12, ubah: v => formatInputRupiah(Number(v.replace(/\D/g, '')) || 0) })),
        { k: 'durasi', label: 'Pilihan lama langganan (bulan)', placeholder: '1, 2, 3, 6', ket: 'Pisahkan dengan koma. Harga baru berlaku untuk pembayaran berikutnya dan halaman depan kontera.id. Pelanggan yang daftar saat promo tidak ikut berubah.' }],
      onSimpan: async (f) => {
        const durasi = f.durasi.split(',').map(s => s.trim()).filter(Boolean).map(Number);
        const angka = (v) => Number(v.replace(/\D/g, ''));
        await superadminAPI.ubahHarga({ hargaPerBulan: angka(f.harga), normalPertama: angka(f.pertama), normalTambahan: angka(f.tambahan), durasi });
        return 'Harga langganan disimpan';
      },
    }),
    promo: () => isianPromo(data.harga, modal.ke, superadminAPI.ubahPromo),
  };
  const isi = modal && MODAL[modal.jenis]();
  const ubahAktif = async (orang, aktif) => {
    setProses(true);
    try { await authAPI.updateUser(orang._id, { isActive: aktif }); toast.success(`Akun ${orang.name} ${aktif ? 'diaktifkan' : 'dinonaktifkan'}`); setMatikan(null); muat(); }
    catch (err) { toast.error(pesanGagal(err)); }
    finally { setProses(false); }
  };

  const buangPromo = async () => {
    setProses(true);
    try { await superadminAPI.ubahPromo(data.harga.promo.filter((_, i) => i !== hapusPromo)); toast.success('Promo dihapus'); setHapusPromo(null); muat(); }
    catch (err) { toast.error(pesanGagal(err)); }
    finally { setProses(false); }
  };

  return (
    <Halaman>
      <div className={pilihan.buka ? 'hidden lg:block' : ''}>
        <Hero label={data.harga.promoAktif ? `Harga sekarang, ${data.harga.promoAktif.nama} ${data.harga.promoAktif.persen}%` : 'Harga langganan'} judul={`${formatRupiah(data.harga.hargaPertama)} / bulan`}
          angka={[[formatRupiah(data.harga.hargaTambahan), 'setiap tambah cabang'], ...(data.harga.promoAktif ? [[formatRupiah(data.harga.normalPertama), 'harga normal']] : []), [formatRupiah(data.harga.hargaPerBulan), 'langganan lama']]}>
          <TombolHero onClick={() => setModal({ jenis: 'harga' })}>Ubah harga normal</TombolHero>
        </Hero>
        <PromoLangganan harga={data.harga} onTambah={() => setModal({ jenis: 'promo', ke: null })} onUbah={ke => setModal({ jenis: 'promo', ke })} onHapus={setHapusPromo} />
        <div className="flex flex-wrap gap-2 mb-4">
          <button type="button" className="btn btn-primary" onClick={() => setModal({ jenis: 'tambah' })}><Plus size={16} /> Tambah pengguna</button>
          <button type="button" className="btn btn-outline bg-white dark:bg-slate-800" onClick={() => setModal({ jenis: 'sendiri' })}><Key size={15} /> Ganti password saya</button>
        </div>
      </div>
      <DaftarRincian rows={rows} pilihan={pilihan} kosong="Tidak ada pengguna yang cocok"
        atas={<><Cari nilai={cari} onUbah={setCari} teks="Cari pengguna" />
          <Saringan nilai={peran} onUbah={setPeran} pilihan={[['', `Semua (${data.users.length})`], ...Object.entries(PERAN)]} /></>}>
        {u && (
          <>
            <JudulRincian judul={u.name} sub={`@${u.username}`} kanan={<Lencana warna={u.isActive ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'}>{u.isActive ? 'Aktif' : 'Nonaktif'}</Lencana>} />
            <Angka data={[['Peran', PERAN[u.role]], ['Cabang', u.cabang?.nama || '-'], ['Terakhir memakai', kapan(terakhir(u))], ['Terdaftar', tgl(u.createdAt)]]} />
            <div className="flex flex-col sm:flex-row flex-wrap gap-2">
              <button type="button" className="btn btn-primary justify-center" onClick={() => setModal({ jenis: 'ubah', user: u })}><Pencil size={15} /> Ubah data</button>
              <button type="button" className="btn btn-outline justify-center" onClick={() => setModal(u._id === saya?._id ? { jenis: 'sendiri' } : { jenis: 'password', user: u })}><Key size={15} /> Ganti password</button>
              {u._id !== saya?._id && (u.isActive
                ? <button type="button" className="btn btn-outline justify-center !text-red-700 dark:!text-red-400" onClick={() => setMatikan(u)}>Nonaktifkan</button>
                : <button type="button" className="btn btn-outline justify-center" disabled={proses} onClick={() => ubahAktif(u, true)}>Aktifkan</button>)}
            </div>
          </>
        )}
      </DaftarRincian>
      <section className={`card mt-4 ${pilihan.buka ? 'hidden lg:block' : ''}`}>
        <h2 className={`font-extrabold ${TEKS}`}>Catatan aktivitas superadmin</h2>
        {data.aktivitas.length === 0 && <p className={`text-sm py-3 ${REDUP}`}>Belum ada catatan. Perubahan harga, pembayaran, password, dan data toko akan tercatat di sini.</p>}
        <ul className="divide-y divide-slate-100 dark:divide-slate-700 mt-1 max-h-96 overflow-y-auto">
          {data.aktivitas.map(a => (
            <li key={a._id} className="py-2.5 sm:flex justify-between gap-4 text-sm">
              <span className={`block min-w-0 break-words ${TEKS}`}>{a.teks}</span>
              <span className={`text-xs whitespace-nowrap ${REDUP}`}>{a.namaOleh}, {formatDateTime(a.createdAt)}</span>
            </li>
          ))}
        </ul>
      </section>
      {isi && <ModalIsian key={modal.jenis} {...isi} onClose={() => setModal(null)} onSimpan={async f => { const p = await isi.onSimpan(f); muat(); return p; }} />}
      <ConfirmDialog open={!!matikan} onClose={() => setMatikan(null)} onConfirm={() => ubahAktif(matikan, false)} loading={proses}
        title={`Nonaktifkan ${matikan?.name}?`} message="Orang ini tidak bisa masuk lagi sampai akunnya diaktifkan." />
      <ConfirmDialog open={hapusPromo !== null} onClose={() => setHapusPromo(null)} onConfirm={buangPromo} loading={proses}
        title={`Hapus ${data.harga.promo[hapusPromo]?.nama}?`} message="Pendaftar baru tidak lagi mendapat diskon ini. Yang sudah daftar tetap memakai harga promonya." />
    </Halaman>
  );
}

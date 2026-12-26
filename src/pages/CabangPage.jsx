import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { cabangAPI, superadminAPI } from '../services/api';
import { ConfirmDialog } from '../components/UI';
import {
  Angka, Cari, DaftarRincian, Halaman, Hero, JudulRincian, Lencana, LencanaKeadaan, ModalIsian, Muat, REDUP, Saringan, TEKS,
  TombolHero, TombolWA, kapan, pesanGagal, salahIsi, selisihHari, tgl, usePilihan,
} from '../components/Superadmin';

const LAMA_HARI = 7;
const lamaTidakBuka = (p) => !p.terakhirDibuka || -selisihHari(p.terakhirDibuka) >= LAMA_HARI;
const ISIAN = (baru) => [
  { k: 'nama', label: 'Nama toko', maks: 60 },
  { k: 'kode', label: 'Kode toko', maks: 5, nonaktif: !baru, ubah: v => v.toUpperCase(), ket: baru ? 'Paling banyak 5 huruf. Tidak bisa diubah setelah dibuat.' : '' },
  { k: 'alamat', label: 'Alamat', maks: 200 },
  { k: 'telepon', label: 'Nomor WhatsApp', maks: 20, angka: true, placeholder: '08...' },
];

// Super Admin: semua toko pelanggan KonterA. Tidak memuat transaksi atau saldo toko.
export default function CabangPage() {
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [cari, setCari] = useState('');
  const [saring, setSaring] = useState('');
  const [isian, setIsian] = useState(null); // { cabang } ; tanpa cabang = tambah
  const [matikan, setMatikan] = useState(null);
  const [proses, setProses] = useState(false);

  const muat = useCallback(async () => {
    setGagal(false);
    try { setData((await superadminAPI.pelanggan()).data.data); } catch { setGagal(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const semua = data?.pelanggan || [];
  const kata = cari.trim().toLowerCase();
  const rows = semua
    .filter(p => !saring || lamaTidakBuka(p))
    .filter(p => !kata || [p.nama, p.pemilik?.nama, p.pemilik?.username, p.alamat, ...p.cabang.flatMap(c => [c.nama, c.kode])].join(' ').toLowerCase().includes(kata))
    .map(p => ({
      ...p, judul: p.nama, sub: `${p.pemilik?.nama || 'Belum ada pemilik'}, dibuka ${kapan(p.terakhirDibuka).toLowerCase()}`,
      kanan: <LencanaKeadaan keadaan={p.keadaan} />,
    }));
  const pilihan = usePilihan(rows);
  const p = pilihan.terpilih;
  if (!data) return <Muat gagal={gagal} onUlang={muat} />;

  const lama = semua.filter(lamaTidakBuka).length;
  const simpan = async (f) => {
    if (!f.nama.trim()) throw salahIsi('Nama toko wajib diisi');
    if (!f.kode.trim()) throw salahIsi('Kode toko wajib diisi');
    if (isian.cabang) await cabangAPI.update(isian.cabang._id, { nama: f.nama.trim(), alamat: f.alamat, telepon: f.telepon });
    else await cabangAPI.create(f);
    muat();
    return isian.cabang ? 'Data toko disimpan' : 'Toko ditambahkan';
  };
  const ubahAktif = async (c, aktif) => {
    setProses(true);
    try {
      if (aktif) await cabangAPI.update(c._id, { isActive: true }); else await cabangAPI.deactivate(c._id);
      toast.success(`${c.nama} ${aktif ? 'diaktifkan' : 'dinonaktifkan'}`);
      setMatikan(null);
      muat();
    } catch (err) { toast.error(pesanGagal(err)); }
    finally { setProses(false); }
  };

  return (
    <Halaman>
      <div className={pilihan.buka ? 'hidden lg:block' : ''}>
        <Hero label="Memakai KonterA" judul={`${semua.length} toko`}
          angka={[[data.jumlahCabang, 'cabang'], [data.jumlahPengguna, 'pengguna'], [lama, 'lama tidak dibuka']]}>
          <TombolHero onClick={() => setIsian({})}><Plus size={16} /> Tambah client</TombolHero>
        </Hero>
      </div>
      <DaftarRincian rows={rows} pilihan={pilihan} kosong={kata || saring ? 'Tidak ada toko yang cocok' : 'Belum ada toko'}
        atas={<><Cari nilai={cari} onUbah={setCari} teks="Cari toko atau pemilik" />
          <Saringan nilai={saring} onUbah={setSaring} pilihan={[['', `Semua (${semua.length})`], ['lama', `Lama tidak dibuka (${lama})`]]} /></>}>
        {p && (
          <>
            <JudulRincian judul={p.nama} kanan={<LencanaKeadaan keadaan={p.keadaan} />}
              sub={p.pemilik ? `Pemilik ${p.pemilik.nama} (@${p.pemilik.username})${p.pemilik.email ? `, ${p.pemilik.email}` : ''}` : 'Belum ada akun pemilik'} />
            <Angka data={[['Cabang', p.cabang.length], ['Pengguna', p.jumlahPengguna], ['Terakhir dibuka', kapan(p.terakhirDibuka)], ['Bergabung', tgl(p.bergabung)],
              ['Nomor WA', p.telepon || '-']]} />
            <TombolWA telepon={p.telepon} pesan={`Halo ${p.pemilik?.nama || p.nama}, saya dari KonterA. `} />
            <h3 className={`font-extrabold mt-5 ${TEKS}`}>Cabang</h3>
            {p.cabang.length === 0 && <p className={`text-sm py-2 ${REDUP}`}>Belum punya cabang.</p>}
            <ul className="divide-y divide-slate-100 dark:divide-slate-700">
              {p.cabang.map(c => (
                <li key={c._id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className={`text-sm break-words ${TEKS}`}>{c.nama}</b>
                    {c.isActive ? <LencanaKeadaan keadaan={c.keadaan} sampai={c.berlakuSampai} /> : <Lencana warna="bg-slate-200 text-slate-700">Nonaktif</Lencana>}
                  </div>
                  <p className={`text-xs mt-0.5 break-words ${REDUP}`}>{c.kode}{c.alamat && `, ${c.alamat}`}{c.berlakuSampai && `, berlaku sampai ${tgl(c.berlakuSampai)}`}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <button type="button" className="btn btn-outline py-2" onClick={() => setIsian({ cabang: c })}><Pencil size={14} /> Ubah data</button>
                    {c.isActive
                      ? <button type="button" className="btn btn-outline py-2 !text-red-700 dark:!text-red-400" onClick={() => setMatikan(c)}>Nonaktifkan</button>
                      : c.keadaan !== 'menunggu' && <button type="button" className="btn btn-outline py-2" disabled={proses} onClick={() => ubahAktif(c, true)}>Aktifkan</button>}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </DaftarRincian>
      {isian && <ModalIsian judul={isian.cabang ? 'Ubah data toko' : 'Tambah client'} isian={ISIAN(!isian.cabang)} onClose={() => setIsian(null)} onSimpan={simpan}
        awal={{ nama: '', kode: '', alamat: '', telepon: '', ...isian.cabang }} />}
      <ConfirmDialog open={!!matikan} onClose={() => setMatikan(null)} onConfirm={() => ubahAktif(matikan, false)} loading={proses}
        title={`Nonaktifkan ${matikan?.nama}?`} message="Toko ini ditandai nonaktif. Datanya tetap tersimpan dan bisa diaktifkan lagi." />
    </Halaman>
  );
}

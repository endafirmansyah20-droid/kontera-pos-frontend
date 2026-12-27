import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { superadminAPI } from '../services/api';
import { ConfirmDialog } from '../components/UI';
import { formatInputRupiah, formatRupiah } from '../utils/helpers';
import {
  Angka, Cari, DaftarRincian, Halaman, Hero, JudulRincian, LencanaKeadaan, ModalIsian, Muat, REDUP, Saringan, TEKS, TombolWA,
  pesanGagal, salahIsi, selisihHari, tgl, usePilihan,
} from '../components/Superadmin';

const PERLU = ['menunggu', 'lewat', 'hampir'];
const angka = (v) => Number(String(v).replace(/\D/g, '')) || 0;

const selamanya = (l) => l.keadaan === 'gratis' && !l.masaCoba;

function pesanWA(l, harga) {
  const halo = `Halo ${l.pemilik || l.nama}, saya dari KonterA. `;
  if (l.keadaan === 'menunggu') return `${halo}Cabang ${l.nama} aktif setelah pembayaran ${formatRupiah(harga)} per bulan. Kalau sudah transfer, mohon kirim buktinya di sini. Terima kasih.`;
  if (!l.berlakuSampai || selamanya(l)) return halo;
  const n = selisihHari(l.berlakuSampai);
  return `${halo}${l.masaCoba ? 'Masa gratis' : 'Langganan'} ${l.nama} ${n < 0 ? 'sudah habis pada' : 'berlaku sampai'} ${tgl(l.berlakuSampai)}. Untuk ${l.masaCoba ? 'lanjut' : 'memperpanjang'}, biayanya ${formatRupiah(harga)} per bulan. Terima kasih.`;
}

export default function SubscriptionPage() {
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [cari, setCari] = useState('');
  const [saring, setSaring] = useState('');
  const [bayar, setBayar] = useState(null);
  const [gratis, setGratis] = useState(null);
  const [proses, setProses] = useState(false);

  const muat = useCallback(async () => {
    setGagal(false);
    try { setData((await superadminAPI.langganan()).data.data); } catch { setGagal(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const semua = data?.langganan || [];
  const kata = cari.trim().toLowerCase();
  const rows = semua
    .filter(l => !saring || (saring === 'perlu' ? PERLU.includes(l.keadaan) : l.keadaan === saring))
    .filter(l => !kata || `${l.nama} ${l.kode} ${l.pemilik}`.toLowerCase().includes(kata))
    .map(l => ({ ...l, id: l._id, judul: l.nama, sub: l.berlakuSampai ? `${l.pemilik}, sampai ${tgl(l.berlakuSampai)}` : l.pemilik || 'Belum ada pemilik', kanan: <LencanaKeadaan keadaan={l.keadaan} sampai={l.berlakuSampai} /> }));
  const pilihan = usePilihan(rows);
  const l = pilihan.terpilih;
  if (!data) return <Muat gagal={gagal} onUlang={muat} />;

  const n = (...k) => semua.filter(x => k.includes(x.keadaan)).length;
  const harga = l?.harga ?? data.hargaPerBulan;
  const riwayat = l ? data.pembayaran.filter(b => b.subscription === l._id) : [];
  const selesai = () => { muat(); window.dispatchEvent(new Event('langganan-berubah')); };
  const konfirmasi = async (f) => {
    if (f.jumlah === '') throw salahIsi('Isi jumlah yang diterima');
    const r = await superadminAPI.konfirmasi(bayar._id, { bulan: Number(f.bulan), jumlah: angka(f.jumlah), sebelum: bayar.berlakuSampai });
    selesai();
    return r.data.message;
  };
  const jadikanGratis = async () => {
    setProses(true);
    try { const r = await superadminAPI.gratis(gratis._id); toast.success(r.data.message); setGratis(null); selesai(); }
    catch (err) { toast.error(pesanGagal(err)); }
    finally { setProses(false); }
  };

  return (
    <Halaman>
      <div className={pilihan.buka ? 'hidden lg:block' : ''}>
        <Hero label="Menunggu konfirmasi Anda" judul={`${n('menunggu')} pembayaran`}
          angka={[[n('aktif', 'hampir'), 'aktif'], [n('hampir'), 'hampir habis'], [n('lewat'), 'masa habis'], [n('gratis'), 'gratis']]} />
      </div>
      <DaftarRincian rows={rows} pilihan={pilihan} kosong={kata || saring ? 'Tidak ada yang cocok' : 'Belum ada langganan'}
        atas={<><Cari nilai={cari} onUbah={setCari} teks="Cari toko" />
          <Saringan nilai={saring} onUbah={setSaring} pilihan={[['', 'Semua'], ['perlu', `Perlu dihubungi (${n(...PERLU)})`], ['aktif', 'Aktif'], ['gratis', 'Gratis']]} /></>}>
        {l && (
          <>
            <JudulRincian judul={l.nama} sub={l.pemilik ? `Pemilik ${l.pemilik}` : ''} kanan={<LencanaKeadaan keadaan={l.keadaan} sampai={l.berlakuSampai} />} />
            <Angka data={[['Harga', selamanya(l) ? 'Gratis' : `${formatRupiah(harga)} / bulan`], ['Berlaku sampai', selamanya(l) ? 'Tanpa batas' : tgl(l.berlakuSampai)], ['Terdaftar', tgl(l.dibuat)]]} />
            <div className="flex flex-col sm:flex-row flex-wrap gap-2">
              <button type="button" className="btn btn-primary justify-center" onClick={() => setBayar(l)}>
                {l.masaCoba ? 'Konfirmasi pembayaran' : ['aktif', 'hampir'].includes(l.keadaan) ? 'Perpanjang' : l.keadaan === 'gratis' ? 'Jadikan berbayar' : 'Konfirmasi pembayaran'}
              </button>
              <TombolWA telepon={l.telepon} pesan={pesanWA(l, harga)} teks={PERLU.includes(l.keadaan) ? 'Ingatkan lewat WA' : 'Hubungi lewat WA'} />
              {!selamanya(l) && <button type="button" className="btn btn-outline justify-center" onClick={() => setGratis(l)}>Jadikan gratis</button>}
            </div>
            <h3 className={`font-extrabold mt-5 ${TEKS}`}>Riwayat pembayaran</h3>
            {riwayat.length === 0 && <p className={`text-sm py-2 ${REDUP}`}>Belum ada pembayaran tercatat.</p>}
            <ul className="divide-y divide-slate-100 dark:divide-slate-700">
              {riwayat.map(b => (
                <li key={b._id} className="py-3 flex justify-between gap-3 text-sm">
                  <span className="min-w-0"><b className={`block ${TEKS}`}>{tgl(b.createdAt)}</b><span className={REDUP}>{b.bulan} bulan, sampai {tgl(b.berlakuSampai)}</span></span>
                  <b className={`whitespace-nowrap ${TEKS}`}>{formatRupiah(b.jumlah)}</b>
                </li>
              ))}
            </ul>
          </>
        )}
      </DaftarRincian>
      {bayar && <ModalBayar toko={bayar} harga={bayar.harga ?? data.hargaPerBulan} durasi={data.durasi} onSimpan={konfirmasi} onClose={() => setBayar(null)} />}
      <ConfirmDialog open={!!gratis} onClose={() => setGratis(null)} onConfirm={jadikanGratis} loading={proses}
        title={`Jadikan ${gratis?.nama} gratis?`} message="Toko ini bisa dipakai tanpa batas waktu dan tanpa pembayaran. Masa berlaku yang tersisa dihapus." />
    </Halaman>
  );
}

function ModalBayar({ toko, harga, durasi, onSimpan, onClose }) {
  return (
    <ModalIsian judul={`Pembayaran ${toko.nama}`} tombol="Pembayaran sudah diterima" onSimpan={onSimpan} onClose={onClose}
      awal={{ bulan: String(durasi[0]), jumlah: formatInputRupiah(harga * durasi[0]) }}
      isian={[
        { k: 'bulan', label: 'Lama langganan', pilihan: durasi.map(b => [String(b), `${b} bulan`]), ikut: v => ({ jumlah: formatInputRupiah(harga * Number(v)) }) },
        { k: 'jumlah', label: 'Jumlah diterima (Rp)', angka: true, maks: 12, ubah: v => formatInputRupiah(angka(v)), ket: 'Ubah kalau ada potongan harga. Periksa dulu uangnya sudah masuk ke rekening.' },
      ]} />
  );
}

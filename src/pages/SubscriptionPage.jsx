import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { superadminAPI } from '../services/api';
import { ConfirmDialog } from '../components/UI';
import TransferMasuk from '../components/TransferMasuk';
import { formatInputRupiah, formatRupiah } from '../utils/helpers';
import {
  Angka, Cari, DaftarRincian, Halaman, Hero, JudulRincian, LencanaKeadaan, ModalIsian, Muat, REDUP, Saringan, TEKS, TombolWA,
  pesanGagal, salahIsi, selisihHari, tgl, usePilihan,
} from '../components/Superadmin';

const PERLU = ['menunggu', 'lewat', 'hampir'];
const angka = (v) => Number(String(v).replace(/\D/g, '')) || 0;

// l = satu pemilik dengan satu tagihan untuk semua cabangnya (backend: utils/tagihan.js).
const adaTagihan = (l) => l.tagihan.jumlahCabang > 0;
const susulan = (t) => t.minBulan === 0;

function pesanWA(l) {
  const t = l.tagihan;
  const halo = `Halo ${l.pemilik || l.nama}, saya dari KonterA. `;
  if (!adaTagihan(l)) return halo;
  const biaya = `${formatRupiah(t.jumlah)}${susulan(t) ? ' untuk susulan cabang' : ` untuk ${t.jumlahCabang > 1 ? `${t.jumlahCabang} cabang` : '1 bulan'}`}`;
  if (l.keadaan === 'menunggu') {
    const nama = t.cabang.filter(c => c.keadaan === 'menunggu').map(c => c.nama).join(', ');
    return `${halo}${nama} aktif setelah pembayaran ${biaya}. Kalau sudah transfer, mohon kirim buktinya di sini. Terima kasih.`;
  }
  const n = selisihHari(t.tanggal);
  return `${halo}${t.coba ? 'Masa gratis' : 'Langganan'} ${l.nama} ${n < 0 ? 'sudah habis pada' : 'berlaku sampai'} ${tgl(t.tanggal)}. Untuk ${t.coba ? 'lanjut' : 'memperpanjang'}, biayanya ${biaya}. Terima kasih.`;
}

export default function SubscriptionPage() {
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [cari, setCari] = useState('');
  const [saring, setSaring] = useState('');
  const [bayar, setBayar] = useState(null);
  const [gratis, setGratis] = useState(null);
  const [tangani, setTangani] = useState(null);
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
    .filter(l => !kata || `${l.nama} ${l.kodeCabang} ${l.pemilik}`.toLowerCase().includes(kata))
    .map(l => ({
      ...l, id: l._id, judul: l.nama,
      sub: [l.pemilik || 'Belum ada pemilik', l.tagihan.cabang.length > 1 && `${l.tagihan.cabang.length} cabang`, adaTagihan(l) && formatRupiah(l.tagihan.jumlah)].filter(Boolean).join(', '),
      kanan: <LencanaKeadaan keadaan={l.keadaan} sampai={l.berlakuSampai} />,
    }));
  const pilihan = usePilihan(rows);
  const l = pilihan.terpilih;
  if (!data) return <Muat gagal={gagal} onUlang={muat} />;

  const n = (...k) => semua.filter(x => k.includes(x.keadaan)).length;
  const t = l?.tagihan;
  const riwayat = l ? data.pembayaran.filter(b => b.owner === l._id || t.cabang.some(c => c.langganan === b.subscription)) : [];
  const selesai = () => { muat(); window.dispatchEvent(new Event('langganan-berubah')); };
  const konfirmasi = async (f) => {
    if (f.jumlah === '') throw salahIsi('Isi jumlah yang diterima');
    const r = await superadminAPI.konfirmasi(bayar.langganan, { bulan: Number(f.bulan), jumlah: angka(f.jumlah), kode: bayar.tagihan.kode });
    selesai();
    return r.data.message;
  };
  const sudahDitangani = async () => {
    setProses(true);
    try { const r = await superadminAPI.qrisDitangani(tangani._id); toast.success(r.data.message); setTangani(null); selesai(); }
    catch (err) { toast.error(pesanGagal(err)); }
    finally { setProses(false); }
  };
  const jadikanGratis = async () => {
    setProses(true);
    try { const r = await superadminAPI.gratis(gratis.langganan); toast.success(r.data.message); setGratis(null); selesai(); }
    catch (err) { toast.error(pesanGagal(err)); }
    finally { setProses(false); }
  };

  return (
    <Halaman>
      <div className={pilihan.buka ? 'hidden lg:block' : ''}>
        <Hero label={data.transfer?.length ? 'Perlu dicek' : 'Menunggu konfirmasi Anda'} judul={data.transfer?.length ? `${data.transfer.length} transfer` : `${n('menunggu')} pembayaran`}
          angka={[[n('aktif', 'hampir'), 'aktif'], [n('hampir'), 'hampir habis'], [n('lewat'), 'masa habis'], [n('gratis'), 'gratis']]} />
        <TransferMasuk daftar={data.transfer} onSelesai={selesai} />
        {data.qrisPeriksa?.length > 0 && (
          <section className="my-4 rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950 dark:border-amber-700 p-4 text-sm text-amber-950 dark:text-amber-100">
            <h2 className="font-extrabold">Uang QRIS masuk, perlu diperiksa</h2>
            <p>Langganannya belum diperpanjang otomatis. Buka tokonya, sesuaikan lewat Konfirmasi pembayaran, lalu tandai di sini.</p>
            <ul className="divide-y divide-amber-200 dark:divide-amber-800">
              {data.qrisPeriksa.map(p => (
                <li key={p._id} className="pt-3 mt-3 first:border-0 flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0"><b className="block break-words">{p.namaOwner}, {formatRupiah(p.jumlah)}</b>{p.alasan}, {tgl(p.dibayarPada)}<span className="block break-all">{p.orderId}</span></span>
                  <button type="button" className="btn btn-outline py-2" onClick={() => setTangani(p)}>Sudah ditangani</button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <DaftarRincian rows={rows} pilihan={pilihan} kosong={kata || saring ? 'Tidak ada yang cocok' : 'Belum ada langganan'}
        atas={<><Cari nilai={cari} onUbah={setCari} teks="Cari toko" />
          <Saringan nilai={saring} onUbah={setSaring} pilihan={[['', 'Semua'], ['perlu', `Perlu dihubungi (${n(...PERLU)})`], ['aktif', 'Aktif'], ['gratis', 'Gratis']]} /></>}>
        {l && (
          <>
            <JudulRincian judul={l.nama} sub={l.pemilik ? `Pemilik ${l.pemilik}` : ''} kanan={<LencanaKeadaan keadaan={l.keadaan} sampai={l.berlakuSampai} />} />
            <Angka data={[
              ['Tagihan berikutnya', adaTagihan(l) ? formatRupiah(t.jumlah) : 'Gratis'],
              ['Jatuh tempo', !adaTagihan(l) ? 'Tanpa batas' : l.keadaan === 'menunggu' ? 'Sekarang' : tgl(t.tanggal)],
              ['Terdaftar', tgl(l.dibuat)],
            ]} />
            <div className="flex flex-col sm:flex-row flex-wrap gap-2">
              {adaTagihan(l) && <button type="button" className="btn btn-primary justify-center" onClick={() => setBayar({ nama: l.nama, langganan: t.cabang.find(c => c.harga > 0).langganan, tagihan: t })}>Konfirmasi pembayaran</button>}
              <TombolWA telepon={l.telepon} pesan={pesanWA(l)} teks={PERLU.includes(l.keadaan) ? 'Ingatkan lewat WA' : 'Hubungi lewat WA'} />
            </div>
            <h3 className={`font-extrabold mt-5 ${TEKS}`}>Cabang</h3>
            <ul className="divide-y divide-slate-100 dark:divide-slate-700">
              {t.cabang.map(c => (
                <li key={c.cabang} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="min-w-0">
                    <b className={`block break-words ${TEKS}`}>{c.nama}</b>
                    <span className={REDUP}>{KET_CABANG[c.keadaan]}{c.harga > 0 && `, ${formatRupiah(c.harga)} per bulan`}{c.bulanKurang > 0 && `, kurang ${c.bulanKurang} bulan`}</span>
                  </span>
                  {c.keadaan === 'gratis'
                    ? <button type="button" className="btn btn-outline py-2" onClick={() => setBayar({ nama: c.nama, langganan: c.langganan, tagihan: t.berbayar[c.langganan] })}>Jadikan berbayar</button>
                    : <button type="button" className="btn btn-outline py-2" onClick={() => setGratis(c)}>Jadikan gratis</button>}
                </li>
              ))}
            </ul>
            <h3 className={`font-extrabold mt-5 ${TEKS}`}>Riwayat pembayaran</h3>
            {riwayat.length === 0 && <p className={`text-sm py-2 ${REDUP}`}>Belum ada pembayaran tercatat.</p>}
            <ul className="divide-y divide-slate-100 dark:divide-slate-700">
              {riwayat.map(b => (
                <li key={b._id} className="py-3 flex justify-between gap-3 text-sm">
                  <span className="min-w-0"><b className={`block ${TEKS}`}>{tgl(b.createdAt)}</b><span className={REDUP}>{b.bulan ? `${b.bulan} bulan` : 'Susulan'}{b.rincian?.length > 1 && `, ${b.rincian.length} cabang`}, sampai {tgl(b.berlakuSampai)}{b.cara === 'qris' && ', QRIS otomatis'}</span></span>
                  <b className={`whitespace-nowrap ${TEKS}`}>{formatRupiah(b.jumlah)}</b>
                </li>
              ))}
            </ul>
          </>
        )}
      </DaftarRincian>
      {bayar && <ModalBayar toko={bayar} durasi={data.durasi} onSimpan={konfirmasi} onClose={() => setBayar(null)} />}
      <ConfirmDialog open={!!tangani} onClose={() => setTangani(null)} onConfirm={sudahDitangani} loading={proses}
        title="Tandai sudah ditangani?" message={`Pembayaran ${tangani?.namaOwner} ${formatRupiah(tangani?.jumlah)} hilang dari daftar ini. Pastikan langganannya sudah diperpanjang atau uangnya sudah dikembalikan.`} />
      <ConfirmDialog open={!!gratis} onClose={() => setGratis(null)} onConfirm={jadikanGratis} loading={proses}
        title={`Jadikan ${gratis?.nama} gratis?`} message="Cabang ini bisa dipakai tanpa batas waktu dan tidak ikut ditagih lagi. Cabang lain milik toko ini tidak berubah." />
    </Halaman>
  );
}

const KET_CABANG = { gratis: 'Gratis selamanya', coba: 'Masa gratis', aktif: 'Aktif', menunggu: 'Menunggu pembayaran', mati: 'Nonaktif, tidak ditagih' };

function ModalBayar({ toko, durasi, onSimpan, onClose }) {
  const t = toko.tagihan;
  const jumlah = (bulan) => formatInputRupiah(t.kurang + t.perBulan * Number(bulan));
  const pilihan = [...(susulan(t) ? [['0', 'Susulan saja']] : []), ...durasi.map(b => [String(b), `${susulan(t) ? 'Susulan + ' : ''}${b} bulan`])];
  return (
    <ModalIsian judul={`Pembayaran ${toko.nama}`} tombol="Pembayaran sudah diterima" onSimpan={onSimpan} onClose={onClose}
      awal={{ bulan: pilihan[0][0], jumlah: jumlah(pilihan[0][0]) }}
      isian={[
        { k: 'bulan', label: `Lama langganan untuk ${t.jumlahCabang} cabang`, pilihan, ikut: v => ({ jumlah: jumlah(v) }) },
        { k: 'jumlah', label: 'Jumlah diterima (Rp)', angka: true, maks: 12, ubah: v => formatInputRupiah(angka(v)), ket: `${susulan(t) ? 'Susulan saja: cabang yang tertinggal aktif sampai tanggal tagihan, cabang lain tidak berubah.' : 'Semua cabang yang ditagih ikut diperpanjang.'} Ubah kalau ada potongan harga. Periksa dulu uangnya sudah masuk ke rekening.` },
      ]} />
  );
}

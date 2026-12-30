import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { superadminAPI } from '../services/api';
import { formatDateTime, formatRupiah } from '../utils/helpers';
import { ConfirmDialog, Modal } from './UI';
import { ModalIsian, REDUP, TEKS, pesanGagal, salahIsi } from './Superadmin';

const ALASAN = ['Uangnya belum masuk ke rekening', 'Jumlah transfernya kurang', 'Foto buktinya tidak jelas', 'Buktinya bukan untuk tagihan ini'];
const LAIN = 'lain';

// Fotonya butuh login, jadi diambil lewat API lalu ditampilkan dari memori.
function useFoto(id) {
  const [url, setUrl] = useState(null); // null = memuat, '' = gagal
  useEffect(() => {
    let hidup = true, jadi;
    superadminAPI.fotoTransfer(id)
      .then(r => { if (!hidup) return; jadi = URL.createObjectURL(r.data); setUrl(jadi); })
      .catch(() => { if (hidup) setUrl(''); });
    return () => { hidup = false; if (jadi) URL.revokeObjectURL(jadi); };
  }, [id]);
  return url;
}

function Kartu({ b, onTerima, onTolak }) {
  const foto = useFoto(b._id);
  const [besar, setBesar] = useState(false);
  return (
    <li className="card">
      <div className="flex gap-4">
        <button type="button" disabled={!foto} onClick={() => setBesar(true)} aria-label={`Perbesar bukti transfer ${b.namaToko}`}
          className="w-24 h-32 shrink-0 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 grid place-items-center text-xs">
          {foto ? <img src={foto} alt="" className="w-full h-full object-cover" /> : foto === '' ? <span className="grid justify-items-center gap-1"><ImageOff size={20} />Gagal dimuat</span> : 'Memuat...'}
        </button>
        <div className="min-w-0 text-sm">
          <h3 className={`font-extrabold break-words ${TEKS}`}>{b.namaToko}</h3>
          <p className={`text-2xl font-black whitespace-nowrap ${TEKS}`}>{formatRupiah(b.jumlah)}</p>
          <p className={`break-words ${REDUP}`}>{b.bank}, dari <b className={TEKS}>{b.pengirim}</b></p>
          <p className={REDUP}>{formatDateTime(b.createdAt)}</p>
          <p className={REDUP}>{b.bulan ? `${b.bulan} bulan` : 'Susulan'}, {b.jumlahCabang} cabang</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-4">
        <button type="button" onClick={onTolak} className="btn btn-outline justify-center !text-red-700 dark:!text-red-300">Tolak</button>
        <button type="button" onClick={onTerima} className="btn btn-primary justify-center">Terima</button>
      </div>
      <Modal open={besar} onClose={() => setBesar(false)} title={`Bukti ${b.namaToko}`} size="md">
        <img src={foto || undefined} alt={`Bukti transfer dari ${b.pengirim}`} className="w-full rounded-xl" />
      </Modal>
    </li>
  );
}

export default function TransferMasuk({ daftar = [], onSelesai }) {
  const [terima, setTerima] = useState(null);
  const [tolak, setTolak] = useState(null);
  const [proses, setProses] = useState(false);
  const jalankanTerima = async () => {
    setProses(true);
    try { toast.success((await superadminAPI.terimaTransfer(terima._id)).data.message); }
    catch (err) { toast.error(pesanGagal(err, 'Gagal menerima. Periksa internet lalu coba lagi.'), { duration: 7000 }); }
    finally { setProses(false); setTerima(null); onSelesai(); }
  };
  const jalankanTolak = async (f) => {
    const alasan = f.pilih === LAIN ? (f.lain || '').trim() : f.pilih;
    if (alasan.length < 3) throw salahIsi('Isi alasan penolakan');
    const r = await superadminAPI.tolakTransfer(tolak._id, alasan);
    onSelesai();
    return r.data.message;
  };
  if (!daftar.length) return null;
  return (
    <section className="my-4">
      <h2 className={`font-extrabold mb-1 ${TEKS}`}>Bukti transfer masuk</h2>
      <p className={`text-sm mb-3 ${REDUP}`}>Cocokkan dengan mutasi rekening dulu. Langganan baru diperpanjang setelah Anda menekan Terima.</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {daftar.map(b => <Kartu key={b._id} b={b} onTerima={() => setTerima(b)} onTolak={() => setTolak(b)} />)}
      </ul>
      <ConfirmDialog open={!!terima} onClose={() => setTerima(null)} onConfirm={jalankanTerima} loading={proses}
        title="Uangnya sudah masuk?" message={`Pastikan ${formatRupiah(terima?.jumlah)} dari ${terima?.pengirim} sudah ada di mutasi ${terima?.bank}. Langganan ${terima?.namaToko} langsung diperpanjang.`} />
      {tolak && (
        <ModalIsian judul={`Tolak bukti ${tolak.namaToko}`} tombol="Tolak dan beri tahu owner" awal={{ pilih: ALASAN[0] }} onSimpan={jalankanTolak} onClose={() => setTolak(null)}
          isian={[
            { k: 'pilih', label: 'Alasan', pilihan: [...ALASAN.map(a => [a, a]), [LAIN, 'Alasan lain']] },
            { k: 'lain', label: 'Tulis alasannya', maks: 200, bila: f => f.pilih === LAIN },
          ]} />
      )}
    </section>
  );
}

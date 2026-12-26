import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { kritikSaranAPI } from '../services/api';
import { JENIS, STATUS, MAKS_ISI, LencanaStatus, kabarkanSaranBerubah } from '../components/KritikSaran';
import { formatDateTime } from '../utils/helpers';
import { DaftarRincian, Halaman, Hero, JudulRincian, Muat, REDUP, Saringan, TEKS, kapan, pesanGagal, usePilihan } from '../components/Superadmin';

function Rincian({ pesan, onUbah }) {
  const [balasan, setBalasan] = useState('');
  const [proses, setProses] = useState(false);
  const simpan = async (isi, sukses) => {
    setProses(true);
    try {
      const { data } = await kritikSaranAPI.tanggapi(pesan._id, isi);
      onUbah(data.data);
      toast.success(sukses);
    } catch (err) { toast.error(pesanGagal(err)); }
    finally { setProses(false); }
  };
  const kirim = () => (balasan.trim() ? simpan({ balasan }, 'Balasan terkirim') : toast.error('Isi balasan dulu'));

  return (
    <>
      <JudulRincian judul={pesan.owner?.name || 'Akun sudah dihapus'} kanan={<LencanaStatus status={pesan.status} />}
        sub={`${pesan.owner?.username ? `@${pesan.owner.username}, ` : ''}${pesan.cabang.join(', ') || 'belum ada cabang'}`} />
      <div className="mt-4 mr-6 sm:mr-16">
        <p className={`text-xs mb-1 ${REDUP}`}>{JENIS[pesan.jenis]}, {formatDateTime(pesan.createdAt)}</p>
        <p className={`text-sm whitespace-pre-wrap break-words rounded-2xl rounded-tl-md px-4 py-3 bg-sky-50 dark:bg-slate-700 ${TEKS}`}>{pesan.isi}</p>
      </div>
      {pesan.balasan ? (
        <div className="mt-4 ml-6 sm:ml-16">
          <p className={`text-xs mb-1 text-right ${REDUP}`}>Balasan Anda, {formatDateTime(pesan.dibalasPada)}</p>
          <p className="text-sm whitespace-pre-wrap break-words rounded-2xl rounded-tr-md px-4 py-3 bg-sky-700 text-white">{pesan.balasan}</p>
        </div>
      ) : (
        <textarea className="input mt-4" rows={3} maxLength={MAKS_ISI} aria-label="Balasan" placeholder="Tulis balasan" value={balasan} onChange={e => setBalasan(e.target.value)} />
      )}
      <div className="flex flex-wrap gap-2 mt-4">
        {!pesan.balasan && <button type="button" className="btn btn-primary" disabled={proses} onClick={kirim}>Kirim balasan</button>}
        {pesan.status === 'baru' && <button type="button" className="btn btn-outline" disabled={proses} onClick={() => simpan({ status: 'diproses' }, 'Ditandai diproses')}>Tandai diproses</button>}
        {pesan.status === 'selesai'
          ? <button type="button" className="btn btn-outline" disabled={proses} onClick={() => simpan({ status: 'diproses' }, 'Dibuka lagi')}>Buka lagi</button>
          : <button type="button" className="btn btn-outline" disabled={proses} onClick={() => simpan({ status: 'selesai' }, 'Ditandai selesai')}>Tandai selesai</button>}
      </div>
    </>
  );
}

// Super Admin: semua kritik & saran dari Owner.
export default function KritikSaranPage() {
  const [pesan, setPesan] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [saring, setSaring] = useState('');

  const muat = useCallback(async () => {
    setGagal(false);
    try { setPesan((await kritikSaranAPI.semua()).data.data); } catch { setGagal(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const semua = pesan || [];
  const rows = semua.filter(p => !saring || p.status === saring).map(p => ({
    ...p, id: p._id, judul: p.owner?.name || 'Akun sudah dihapus', kanan: <LencanaStatus status={p.status} />,
    sub: `${JENIS[p.jenis]}, ${kapan(p.createdAt).toLowerCase()}. ${p.isi.length > 60 ? `${p.isi.slice(0, 60)}...` : p.isi}`,
  }));
  const pilihan = usePilihan(rows);
  if (!pesan) return <Muat gagal={gagal} onUlang={muat} />;

  const ubah = (baru) => {
    // `owner` dan `cabang` dipertahankan: jawaban server hanya berisi pesannya.
    setPesan(d => d.map(p => (p._id === baru._id ? { ...p, ...baru, owner: p.owner } : p)));
    kabarkanSaranBerubah();
  };
  const n = (k) => semua.filter(p => p.status === k).length;

  return (
    <Halaman>
      <div className={pilihan.buka ? 'hidden lg:block' : ''}>
        <Hero label="Belum dibalas" judul={`${semua.filter(p => !p.balasan && p.status !== 'selesai').length} pesan`} angka={[[n('diproses'), 'diproses'], [n('selesai'), 'selesai']]} />
      </div>
      <DaftarRincian rows={rows} pilihan={pilihan} kosong={saring ? 'Tidak ada pesan dengan status ini' : 'Belum ada pesan dari Owner'}
        atas={<Saringan nilai={saring} onUbah={setSaring} pilihan={[['', `Semua (${semua.length})`], ...Object.entries(STATUS).map(([k, t]) => [k, `${t} (${n(k)})`])]} />}>
        {pilihan.terpilih && <Rincian key={pilihan.terpilih.id} pesan={pilihan.terpilih} onUbah={ubah} />}
      </DaftarRincian>
    </Halaman>
  );
}

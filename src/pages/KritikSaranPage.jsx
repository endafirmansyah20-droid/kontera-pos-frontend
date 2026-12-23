import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { kritikSaranAPI } from '../services/api';
import { EmptyState, Loader, PageHeader } from '../components/UI';
import { JENIS, STATUS, MAKS_ISI, LencanaStatus, kabarkanSaranBerubah } from '../components/KritikSaran';
import { formatDateTime } from '../utils/helpers';

function KartuPesan({ pesan, onUbah }) {
  const [balasan, setBalasan] = useState('');
  const [proses, setProses] = useState(false);

  const simpan = async (isi, sukses) => {
    setProses(true);
    try {
      const { data } = await kritikSaranAPI.tanggapi(pesan._id, isi);
      onUbah(data.data);
      toast.success(sukses);
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan'); }
    finally { setProses(false); }
  };
  const kirimBalasan = () => {
    if (!balasan.trim()) return toast.error('Isi balasan dulu');
    simpan({ balasan }, 'Balasan terkirim');
  };

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-slate-800 dark:text-slate-100 break-words">{pesan.owner?.name || 'Akun sudah dihapus'}</p>
          <p className="text-xs text-slate-600 dark:text-slate-300 break-words">
            {pesan.owner?.username && `@${pesan.owner.username} · `}{pesan.cabang.join(', ') || 'Belum ada cabang'}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{JENIS[pesan.jenis]} · {formatDateTime(pesan.createdAt)}</p>
        </div>
        <LencanaStatus status={pesan.status} />
      </div>
      <p className="text-sm text-slate-800 dark:text-slate-100 mt-3 whitespace-pre-wrap break-words">{pesan.isi}</p>

      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-600">
        {pesan.balasan ? (
          <>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Balasan Anda</p>
            <p className="text-xs text-slate-600 dark:text-slate-300">{formatDateTime(pesan.dibalasPada)}</p>
            <p className="text-sm text-slate-800 dark:text-slate-100 mt-1 whitespace-pre-wrap break-words">{pesan.balasan}</p>
          </>
        ) : (
          <textarea className="input" rows={2} maxLength={MAKS_ISI} aria-label="Balasan" placeholder="Tulis balasan"
            value={balasan} onChange={e => setBalasan(e.target.value)} />
        )}
        <div className="flex flex-wrap gap-2 mt-3">
          {!pesan.balasan && <button className="btn btn-primary" disabled={proses} onClick={kirimBalasan}>Kirim balasan</button>}
          {pesan.status === 'baru' && (
            <button className="btn btn-outline" disabled={proses} onClick={() => simpan({ status: 'diproses' }, 'Ditandai diproses')}>Tandai diproses</button>
          )}
          {pesan.status === 'selesai'
            ? <button className="btn btn-outline" disabled={proses} onClick={() => simpan({ status: 'diproses' }, 'Dibuka lagi')}>Buka lagi</button>
            : <button className="btn btn-outline" disabled={proses} onClick={() => simpan({ status: 'selesai' }, 'Ditandai selesai')}>Tandai selesai</button>}
        </div>
      </div>
    </div>
  );
}

// Super Admin: semua kritik & saran dari Owner.
export default function KritikSaranPage() {
  const [pesan, setPesan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gagal, setGagal] = useState(false);
  const [filter, setFilter] = useState('');

  const muat = useCallback(async () => {
    setLoading(true); setGagal(false);
    try { setPesan((await kritikSaranAPI.semua()).data.data); }
    catch { setGagal(true); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const ubah = (baru) => {
    // `owner` dan `cabang` dipertahankan: jawaban server hanya berisi pesannya.
    setPesan(d => d.map(p => (p._id === baru._id ? { ...p, ...baru, owner: p.owner } : p)));
    kabarkanSaranBerubah();
  };
  const tampil = pesan.filter(p => !filter || p.status === filter);
  const belum = pesan.filter(p => !p.balasan && p.status !== 'selesai').length;

  return (
    <div className="animate-fade-in-up pb-24 lg:pb-0">
      <PageHeader title="Kritik & Saran" subtitle={belum ? `${belum} pesan belum dibalas` : 'Pesan dari Owner'}
        actions={<button className="btn btn-outline py-2 px-3" onClick={muat}><RefreshCw size={15} /> Refresh</button>} />
      <div className="flex gap-2 mb-4 flex-wrap">
        {[['', 'Semua'], ...Object.entries(STATUS)].map(([k, label]) => (
          <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}
            className={`btn py-2 text-sm ${filter === k ? 'btn-primary' : 'btn-outline'}`}>
            {label} ({k ? pesan.filter(p => p.status === k).length : pesan.length})
          </button>
        ))}
      </div>
      {loading ? <Loader /> : gagal ? (
        <div className="card text-center py-8">
          <p className="text-sm text-slate-700 dark:text-slate-200 mb-3">Pesan gagal dimuat.</p>
          <button className="btn btn-primary mx-auto" onClick={muat}>Coba lagi</button>
        </div>
      ) : tampil.length === 0 ? (
        <div className="card"><EmptyState message={filter ? 'Tidak ada pesan dengan status ini' : 'Belum ada pesan dari Owner'} /></div>
      ) : (
        <div className="space-y-3">{tampil.map(p => <KartuPesan key={p._id} pesan={p} onUbah={ubah} />)}</div>
      )}
    </div>
  );
}

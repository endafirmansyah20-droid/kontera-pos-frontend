import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { kritikSaranAPI } from '../services/api';
import { formatDateTime } from '../utils/helpers';
import { CARD_BG, PANEL_STYLE } from '../utils/ownerTheme';

export const JENIS  = { saran: 'Saran', kritik: 'Kritik', masalah: 'Laporan Masalah' };
export const STATUS = { baru: 'Baru', diproses: 'Diproses', selesai: 'Selesai' };
const WARNA = {
  baru: 'bg-amber-100 text-amber-800', diproses: 'bg-blue-100 text-blue-800', selesai: 'bg-green-100 text-green-800',
};
export const MAKS_ISI = 2000;

export const LencanaStatus = ({ status }) => (
  <span className={`text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${WARNA[status]}`}>{STATUS[status]}</span>
);

// Memberi tahu Sidebar supaya angka merahnya dihitung ulang.
export const kabarkanSaranBerubah = () => window.dispatchEvent(new Event('saran-berubah'));

// Bagian Kritik & Saran di halaman Bantuan Owner.
export default function KritikSaranOwner() {
  const [jenis, setJenis] = useState('saran');
  const [isi, setIsi] = useState('');
  const [kirim, setKirim] = useState(false);
  const [pesan, setPesan] = useState(null); // null = memuat
  const [gagal, setGagal] = useState(false);

  const muat = useCallback(async () => {
    setGagal(false);
    try {
      const { data } = await kritikSaranAPI.milikSaya();
      setPesan(data.data);
      if (data.data.some(p => !p.balasanDibaca)) {
        await kritikSaranAPI.tandaiDibaca();
        kabarkanSaranBerubah();
      }
    } catch { setGagal(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const handleKirim = async (e) => {
    e.preventDefault();
    if (!isi.trim()) return toast.error('Isi pesan dulu');
    setKirim(true);
    try {
      await kritikSaranAPI.kirim({ jenis, isi });
      toast.success('Pesan terkirim. Terima kasih!');
      setIsi('');
      muat();
    } catch (err) { toast.error(err.response?.data?.message || 'Pesan gagal terkirim'); }
    finally { setKirim(false); }
  };

  return (
    <>
      <form style={PANEL_STYLE} onSubmit={handleKirim}>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-800">
          <MessageSquare size={18} style={{ color: '#8b1a6b' }} /> Kritik & Saran
        </h2>
        <p className="text-sm text-slate-600 mt-0.5 mb-4">Pesan Anda dibaca langsung oleh pengembang KonterA.</p>
        <span className="label" id="label-jenis-saran">Jenis pesan</span>
        <div className="grid grid-cols-3 gap-2 mb-4" role="group" aria-labelledby="label-jenis-saran">
          {Object.entries(JENIS).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={jenis === k} onClick={() => setJenis(k)}
              className={`rounded-xl border px-2 py-3 text-sm font-bold ${jenis === k ? 'bg-pink-50' : 'bg-white border-slate-300 text-slate-700'}`}
              style={jenis === k ? { borderColor: '#8b1a6b', color: '#8b1a6b' } : undefined}>
              {label}
            </button>
          ))}
        </div>
        <label className="label" htmlFor="isi-saran">Isi pesan</label>
        <textarea id="isi-saran" className="input" rows={4} maxLength={MAKS_ISI} value={isi} onChange={e => setIsi(e.target.value)}
          placeholder="Ceritakan yang ingin diperbaiki atau ditambahkan" />
        <button className="btn btn-primary w-full justify-center mt-3" disabled={kirim}>{kirim ? 'Mengirim…' : 'Kirim'}</button>
      </form>

      {(gagal || pesan?.length > 0) && (
        <div style={PANEL_STYLE}>
          <h2 className="text-base font-bold text-slate-800 mb-3">Pesan saya</h2>
          {gagal ? (
            <div className="text-sm text-slate-700">
              Pesan gagal dimuat. <button type="button" className="font-bold text-blue-700 underline" onClick={muat}>Coba lagi</button>
            </div>
          ) : (
            <div className="space-y-3">
              {pesan.map(p => (
                <div key={p._id} className="rounded-xl border border-slate-200 p-4" style={{ background: CARD_BG }}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-800">{JENIS[p.jenis]}</p>
                    <LencanaStatus status={p.status} />
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{formatDateTime(p.createdAt)}</p>
                  <p className="text-sm text-slate-800 mt-2 whitespace-pre-wrap break-words">{p.isi}</p>
                  {p.balasan && (
                    <div className="mt-3 pt-3 border-t border-pink-200">
                      <p className="text-sm font-bold" style={{ color: '#8b1a6b' }}>Balasan KonterA</p>
                      <p className="text-xs text-slate-600">{formatDateTime(p.dibalasPada)}</p>
                      <p className="text-sm text-slate-800 mt-1 whitespace-pre-wrap break-words">{p.balasan}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

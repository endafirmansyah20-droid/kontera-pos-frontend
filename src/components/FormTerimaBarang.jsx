import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { transferCabangAPI } from '../services/api';
import { formatDateTime } from '../utils/helpers';

// Daftar barang kiriman di dalam Modal (selalu terang, juga saat mode gelap).
export default function FormTerimaBarang({ t, onSelesai }) {
  const [diterima, setDiterima] = useState(() => Object.fromEntries(t.items.map(i => [i._id, i.jumlah])));
  const [sibuk, setSibuk] = useState(false);
  const dikirim = t.items.reduce((s, i) => s + i.jumlah, 0);
  const total = t.items.reduce((s, i) => s + diterima[i._id], 0);
  const ubah = (i, n) => setDiterima(d => ({ ...d, [i._id]: Math.max(0, Math.min(i.jumlah, n)) }));
  const tombol = 'w-11 h-11 grid place-items-center text-blue-700 disabled:text-slate-400 disabled:cursor-not-allowed';

  const terima = async () => {
    setSibuk(true);
    try {
      const r = await transferCabangAPI.terima(t._id, t.items.map(i => ({ _id: i._id, diterima: diterima[i._id] })));
      if (r.data.kurang) toast(`Diterima ${total} dari ${dikirim}. Owner diberi tahu.`, { icon: '⚠️' });
      else toast.success(`${total} barang diterima, stok sudah bertambah`);
      window.dispatchEvent(new Event('stok-berubah'));
      onSelesai();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Koneksi terputus, coba lagi');
      if (err.response?.status === 409) onSelesai(); // sudah diterima orang lain atau dibatalkan
      setSibuk(false);
    }
  };

  return (
    <>
      <p className="text-sm text-slate-600 mb-3">Dari {t.dariNama}, {formatDateTime(t.createdAt)}</p>
      <p className="rounded-xl bg-blue-50 text-blue-900 text-sm px-3.5 py-2.5 mb-1">Hitung barangnya dulu. Kalau kurang, ubah angkanya.</p>
      <ul>
        {t.items.map((i, x) => (
          <li key={i._id} className={`flex items-center gap-3 py-3 ${x ? 'border-t border-slate-100' : ''}`}>
            <span className="flex-1 min-w-0">
              <b className="block text-sm text-slate-800 break-words">{i.nama}</b>
              <span className={`block text-xs ${diterima[i._id] < i.jumlah ? 'font-bold text-red-700' : 'text-slate-600'}`}>
                Dikirim {i.jumlah}{diterima[i._id] < i.jumlah && `, kurang ${i.jumlah - diterima[i._id]}`}
              </span>
            </span>
            <span className="flex items-center rounded-xl border border-slate-300 overflow-hidden flex-shrink-0">
              <button type="button" className={tombol} disabled={diterima[i._id] <= 0} onClick={() => ubah(i, diterima[i._id] - 1)} aria-label={`Kurangi ${i.nama}`}><Minus size={16} /></button>
              <input inputMode="numeric" aria-label={`Diterima ${i.nama}`} value={diterima[i._id]} onFocus={e => e.target.select()}
                onChange={e => ubah(i, Number(e.target.value.replace(/\D/g, '').slice(0, 6)) || 0)}
                className="w-10 h-11 text-center font-extrabold text-slate-800 bg-transparent outline-none focus:bg-blue-50" />
              <button type="button" className={tombol} disabled={diterima[i._id] >= i.jumlah} onClick={() => ubah(i, diterima[i._id] + 1)} aria-label={`Tambah ${i.nama}`}><Plus size={16} /></button>
            </span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={terima} disabled={sibuk}
        className="w-full rounded-xl py-3.5 mt-2 text-sm font-bold text-white disabled:opacity-60" style={{ background: total ? '#15803d' : '#b91c1c' }}>
        {sibuk ? 'Menyimpan...' : total ? `Terima ${total} barang` : 'Laporkan tidak ada yang sampai'}
      </button>
    </>
  );
}

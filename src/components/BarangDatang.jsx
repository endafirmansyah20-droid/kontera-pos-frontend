import React, { useCallback, useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { transferCabangAPI } from '../services/api';
import { Modal } from './UI';
import FormTerimaBarang from './FormTerimaBarang';

const JEDA_MS = 60 * 1000;

// Pita di atas layar admin & karyawan selama ada kiriman dari cabang lain.
// Sengaja tidak bisa ditutup: hilang setelah barangnya diterima atau dibatalkan.
export default function BarangDatang() {
  const [daftar, setDaftar] = useState([]);
  const [buka, setBuka] = useState(null);

  const muat = useCallback(async () => {
    try { setDaftar((await transferCabangAPI.masuk()).data.data || []); } catch { /* dicoba lagi nanti */ }
  }, []);
  useEffect(() => {
    const saatTampil = () => { if (!document.hidden) muat(); };
    muat();
    const jeda = setInterval(saatTampil, JEDA_MS);
    document.addEventListener('visibilitychange', saatTampil);
    window.addEventListener('barang-datang', muat);
    return () => {
      clearInterval(jeda);
      document.removeEventListener('visibilitychange', saatTampil);
      window.removeEventListener('barang-datang', muat);
    };
  }, [muat]);

  const t = daftar[0];
  return (
    <>
      {t && (
        <div className="flex items-center gap-3 px-4 py-2.5 text-white" style={{ background: '#8b1a6b' }} role="status">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold break-words">Barang datang dari {t.dariNama}</p>
            <p className="text-sm break-words">
              {t.items.reduce((s, i) => s + i.jumlah, 0)} barang, belum diterima{daftar.length > 1 && `. Ada ${daftar.length - 1} kiriman lain.`}
            </p>
          </div>
          <button type="button" onClick={() => setBuka(t)} className="flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2.5 text-sm font-bold flex-shrink-0" style={{ color: '#8b1a6b' }}>
            <Package size={16} aria-hidden="true" /> Lihat
          </button>
        </div>
      )}
      <Modal open={!!buka} onClose={() => setBuka(null)} title="Barang datang">
        {buka && <FormTerimaBarang key={buka._id} t={buka} onSelesai={() => { setBuka(null); muat(); }} />}
      </Modal>
    </>
  );
}

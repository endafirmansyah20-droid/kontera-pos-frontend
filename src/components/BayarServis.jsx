import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from './UI';
import PilihAkun from './PilihAkun';
import { formatRupiah } from '../utils/helpers';

const METODE = [['cash', 'Tunai'], ['qris', 'QRIS'], ['transfer', 'Transfer']];
export const namaMetode = (k) => METODE.find(m => m[0] === k)?.[1] || 'Tunai';

export const bayarBelumLengkap = ({ metode, akunId }) =>
  (metode !== 'cash' && !akunId ? `Pilih akun tujuan ${namaMetode(metode)}` : '');
export const kirimBayar = ({ metode, akunId }) => ({ paymentMethod: metode, ...(metode !== 'cash' && { akunId }) });

// Cara bayar servis, hanya dipakai saat uang servis digabung ke retail.
export function PilihBayar({ nilai, onUbah, saldoAPI }) {
  const [akun, setAkun] = useState([]);
  useEffect(() => {
    let batal = false;
    saldoAPI.getAll()
      .then(r => { if (!batal) setAkun((r.data.data || []).filter(s => !String(s.akunId).startsWith('tunai'))); })
      .catch(() => toast.error('Daftar akun gagal dimuat'));
    return () => { batal = true; };
  }, [saldoAPI]);

  return (
    <div className="space-y-3">
      <div>
        <span className="label">Dibayar dengan</span>
        <div className="flex gap-2">
          {METODE.map(([k, nama]) => (
            <button key={k} type="button" aria-pressed={nilai.metode === k}
              onClick={() => { if (k !== nilai.metode) onUbah({ metode: k, akunId: '' }); }}
              className={`flex-1 btn justify-center py-2.5 px-2 text-sm ${nilai.metode === k ? 'btn-primary' : 'btn-outline'}`}>{nama}</button>
          ))}
        </div>
      </div>
      {nilai.metode !== 'cash' && (
        <PilihAkun key={nilai.metode} akun={akun} tampilSaldo={false} label={`${namaMetode(nilai.metode)} masuk ke`}
          urutanGrup={['Bank', 'E-Wallet', 'Server Pulsa']} value={nilai.akunId} onChange={akunId => onUbah({ ...nilai, akunId })} />
      )}
    </div>
  );
}

// Muncul saat status servis diubah ke Diambil dari daftar.
export default function BayarServisModal({ servis, onClose, onSimpan, saldoAPI }) {
  const [bayar, setBayar] = useState({ metode: 'cash', akunId: '' });
  const [sibuk, setSibuk] = useState(false);
  useEffect(() => { setBayar({ metode: 'cash', akunId: '' }); }, [servis]);
  if (!servis) return null;

  const simpan = async () => {
    const kurang = bayarBelumLengkap(bayar);
    if (kurang) return toast.error(kurang);
    setSibuk(true);
    const berhasil = await onSimpan(kirimBayar(bayar));
    setSibuk(false);
    if (berhasil) onClose();
    return undefined;
  };

  return (
    <Modal open onClose={onClose} title="HP diambil" size="sm">
      <div className="space-y-4">
        <div>
          <p className="text-sm text-slate-600">{[servis.customerName, servis.deviceBrand, servis.deviceModel].filter(Boolean).join(', ')}</p>
          <p className="text-2xl font-bold text-slate-800">{formatRupiah(servis.serviceFee)}</p>
        </div>
        <PilihBayar nilai={bayar} onUbah={setBayar} saldoAPI={saldoAPI} />
        <div className="flex gap-2">
          <button type="button" className="btn btn-outline flex-1 justify-center" onClick={onClose} disabled={sibuk}>Batal</button>
          <button type="button" className="btn btn-primary flex-1 justify-center" onClick={simpan} disabled={sibuk}>
            {sibuk && <Loader2 size={16} className="animate-spin" />} Simpan
          </button>
        </div>
      </div>
    </Modal>
  );
}

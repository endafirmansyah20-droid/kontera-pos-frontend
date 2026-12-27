import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { formatDate } from '../utils/helpers';

export const perluPerbarui = (u) => u.isActive !== false && (u.versiAplikasi || []).some(v => v.lama);

const NAMA = { apk: 'Aplikasi HP', web: 'Web' };

// Versi aplikasi yang dipakai seorang karyawan, di daftar Karyawan milik Owner.
export default function VersiKaryawan({ daftar = [] }) {
  if (!daftar.length) return <p className="text-xs text-slate-500 mt-2">Versi muncul setelah karyawan ini membuka aplikasi</p>;
  return (
    <div className="mt-2.5 flex flex-wrap gap-1.5">
      {daftar.map(v => (
        <span key={v.jenis} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${v.lama ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-800'}`}>
          {v.lama ? <AlertTriangle size={13} aria-hidden="true" /> : <CheckCircle2 size={13} aria-hidden="true" />}
          <span>
            {NAMA[v.jenis]} {v.nomor ? `versi ${v.nomor}` : 'versi lama'}{v.lama ? ', belum diperbarui' : ''}
            <span className="font-medium"> · {formatDate(v.pada)}</span>
          </span>
        </span>
      ))}
    </div>
  );
}

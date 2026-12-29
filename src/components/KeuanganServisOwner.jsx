import React, { useState, useEffect } from 'react';
import { Wallet, TrendingDown, TrendingUp, Receipt, AlertTriangle } from 'lucide-react';
import { ownerServiceAPI } from '../services/api';
import { formatRupiah, formatDate } from '../utils/helpers';
import { Loader, EmptyState, Pagination } from './UI';
import { PANEL_STYLE, CARD_BG } from '../utils/ownerTheme';

const LIMIT = 20;
const TIPE = [['', 'Semua tipe'], ['pemasukan', 'Pemasukan'], ['pengeluaran', 'Pengeluaran']];

function Kartu({ label, value, sub, icon: Icon, warna, warnaNilai = '#1e293b' }) {
  return (
    <div className="rounded-xl p-4 min-w-0" style={{ background: CARD_BG, border: '1px solid #e2e8f0' }}>
      <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-3"
        style={{ background: `${warna}22`, color: warna }}>
        <Icon size={18} />
      </div>
      <p className="text-xs font-semibold" style={{ color: warna }}>{label}</p>
      <p className="text-xl font-extrabold break-words mt-1" style={{ color: warnaNilai }}>{value}</p>
      <p className="text-xs mt-1" style={{ color: '#475569' }}>{sub}</p>
    </div>
  );
}

const Tipe = ({ tipe }) => (
  <span className={`badge ${tipe === 'pemasukan' ? 'badge-green' : 'badge-red'} flex-shrink-0`}>
    {tipe === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}
  </span>
);

const nominal = c => `${c.type === 'pemasukan' ? '+' : '-'}${formatRupiah(Number(c.amount) || 0)}`;
const warnaNominal = c => (c.type === 'pemasukan' ? 'text-green-700' : 'text-red-600');

// Keuangan servis untuk Owner, hanya melihat. Tambah/edit/hapus catatan tetap di admin.
// Induknya memberi `key` periode+cabang, jadi filter dan halaman kembali ke awal saat itu berganti.
export default function KeuanganServisOwner({ range, cabangId, muatUlang }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [gagal, setGagal]     = useState(false);
  const [type, setType]       = useState('');
  const [page, setPage]       = useState(1);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    const params = { range, page, limit: LIMIT };
    if (cabangId) params.cabang = cabangId;
    if (type)     params.type   = type;
    ownerServiceAPI.getKeuangan(params)
      .then(r => { if (!batal) { setData(r.data.data); setGagal(false); } })
      .catch(() => { if (!batal) setGagal(true); })
      .finally(() => { if (!batal) setLoading(false); });
    return () => { batal = true; };
  }, [range, cabangId, type, page, muatUlang]);

  if (gagal) return (
    <div style={PANEL_STYLE}>
      <p className="text-sm text-red-600 text-center py-8">
        <AlertTriangle size={16} className="inline mr-1.5 -mt-0.5" />
        Keuangan servis gagal dimuat. Tekan tombol muat ulang di atas.
      </p>
    </div>
  );
  if (!data) return <Loader />;

  const { catatan, total } = data;
  return (
    <div className="space-y-4">
      <div style={PANEL_STYLE} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Kartu label="Kas Tunai Servis" value={formatRupiah(data.kasTunai)} icon={Wallet} warna="#2563eb"
          sub={data.digabung ? 'Hanya uang yang masih terpisah' : 'Pemasukan − pengeluaran'} />
        <Kartu label="Total Pengeluaran" value={formatRupiah(data.totalPengeluaran)} icon={TrendingDown} warna="#dc2626"
          sub="Sparepart & operasional" />
        <Kartu label="Laba Bersih" value={formatRupiah(data.labaBersih)} icon={TrendingUp} warna="#047857"
          warnaNilai={data.labaBersih < 0 ? '#dc2626' : '#047857'}
          sub={`Omset ${formatRupiah(data.omset)} − semua pengeluaran`} />
      </div>

      <div style={PANEL_STYLE}>
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <h4 className="flex items-center gap-2 font-bold text-sm text-slate-800">
            <Receipt size={16} style={{ color: '#7c3aed' }} /> Catatan Keuangan Servis
            <span className="font-medium text-slate-500">({total})</span>
          </h4>
          <select value={type} onChange={e => { setType(e.target.value); setPage(1); }}
            aria-label="Tipe catatan"
            className="rounded-lg border border-slate-200 bg-white text-slate-800 px-2.5 py-1.5">
            {TIPE.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>

        <div style={{ opacity: loading ? 0.5 : 1, transition: 'opacity 0.15s' }}>
          {catatan.length === 0 ? <EmptyState message="Belum ada catatan keuangan servis pada periode ini" /> : (
            <>
              <div className="table-wrap hidden sm:block">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Tanggal</th><th>Tipe</th><th>Kategori</th><th>Keterangan</th><th>Cabang</th>
                      <th className="text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {catatan.map(c => (
                      <tr key={c._id}>
                        <td className="text-sm text-slate-600 whitespace-nowrap">{formatDate(c.date)}</td>
                        <td><Tipe tipe={c.type} /></td>
                        <td className="text-sm text-slate-600 capitalize">{c.category}</td>
                        <td className="text-sm text-slate-800">{c.description}{c.digabung && <span className="block text-xs font-semibold text-blue-700">Digabung ke retail</span>}</td>
                        <td className="text-sm text-slate-600">{c.cabang?.nama || '-'}</td>
                        <td className="text-right whitespace-nowrap">
                          <span className={`font-bold text-sm ${warnaNominal(c)}`}>{nominal(c)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="sm:hidden space-y-2">
                {catatan.map(c => (
                  <div key={c._id} className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <Tipe tipe={c.type} />
                      <span className="text-xs text-slate-500">{formatDate(c.date)}</span>
                    </div>
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 break-words">{c.description}</p>
                        <p className="text-xs text-slate-500 capitalize">{c.category} · {c.cabang?.nama || '-'}{c.digabung && ' · Digabung ke retail'}</p>
                      </div>
                      <span className={`font-bold text-sm whitespace-nowrap ${warnaNominal(c)}`}>{nominal(c)}</span>
                    </div>
                  </div>
                ))}
              </div>
              <Pagination page={page} pages={Math.ceil(total / LIMIT)} total={total} limit={LIMIT} onPage={setPage} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

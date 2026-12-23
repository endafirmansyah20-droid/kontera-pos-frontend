import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Landmark, RefreshCw, Building2, ArrowUp, ArrowDown, Minus, CalendarClock,
  Wallet, Package, Smartphone, Lock,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { ownerAPI } from '../services/api';
import useCabangTerpilih from '../hooks/useCabangTerpilih';
import { Loader } from '../components/UI';
import { formatRupiah } from '../utils/helpers';
import { HERO_STYLE, PANEL_STYLE, CARD_BG } from '../utils/ownerTheme';

const PERIODE = [[14, '14 hari'], [30, '30 hari'], [90, '90 hari']];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI  = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

// 'YYYY-MM-DD' → "23 Des" / "Rabu, 23 Des". Tanggal sudah WIB dari server;
// dibaca sebagai UTC supaya tidak bergeser oleh zona waktu HP.
const tglPendek = (s) => { const [, m, d] = s.split('-'); return `${+d} ${BULAN[+m - 1]}`; };
const tglPanjang = (s) => `${HARI[new Date(`${s}T00:00:00Z`).getUTCDay()]}, ${tglPendek(s)}`;
const jt = (v) => `${((v || 0) / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`;

function Selisih({ sekarang, sebelum, terang = false }) {
  if (sebelum == null) return <span className={`text-xs ${terang ? 'text-white/80' : 'text-slate-500'}`}>Belum ada pembanding</span>;
  const d = sekarang - sebelum;
  const Ikon = d > 0 ? ArrowUp : d < 0 ? ArrowDown : Minus;
  const warna = terang ? 'text-white' : d > 0 ? 'text-green-700' : d < 0 ? 'text-red-600' : 'text-slate-500';
  const kata = d > 0 ? 'naik' : d < 0 ? 'turun' : 'sama';
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${warna}`}>
      <Ikon size={12} />{d === 0 ? 'Sama' : `${kata} ${formatRupiah(Math.abs(d))}`}
    </span>
  );
}

function Rincian({ d }) {
  const item = [
    [Wallet, 'Kas', d.kasTunai], [Lock, 'Brankas', d.brankas],
    [Smartphone, 'Digital', d.saldoDigital], [Package, 'Stok', d.nilaiStok],
  ];
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
      {item.map(([Ikon, label, v]) => (
        <span key={label} className="inline-flex items-center gap-1"><Ikon size={11} />{label} {jt(v)}</span>
      ))}
    </div>
  );
}

export default function OwnerModalHarianPage() {
  const [cabangId, pilihCabang] = useCabangTerpilih();
  const [hari, setHari] = useState(14);
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('memuat'); // memuat | siap | gagal

  const muat = useCallback(async () => {
    setStatus('memuat');
    try {
      const r = await ownerAPI.getModalHarian({ hari, ...(cabangId ? { cabang: cabangId } : {}) });
      setData(r.data.data);
      setStatus('siap');
    } catch { setStatus('gagal'); }
  }, [hari, cabangId]);
  useEffect(() => { muat(); }, [muat]);

  // Potong hari-hari sebelum catatan pertama: saat itu fiturnya belum ada,
  // jadi jangan ditandai "tidak tercatat".
  const riwayat = useMemo(() => {
    const semua = data?.riwayat || [];
    let akhir = -1;
    semua.forEach((r, i) => { if (r.tercatat) akhir = i; });
    return semua.slice(0, akhir + 1);
  }, [data]);
  const hariIni = data?.hariIni;
  const kemarin = riwayat[0]?.tercatat ? riwayat[0].total : null;
  const adaCatatan = riwayat.some(r => r.tercatat);

  const grafik = useMemo(() => {
    if (!hariIni) return [];
    return [...riwayat].reverse()
      .map(r => ({ label: tglPendek(r.tanggal), total: r.tercatat ? r.total : null }))
      .concat({ label: 'Hari ini', total: hariIni.total });
  }, [riwayat, hariIni]);

  const namaCabang = cabangId ? (data?.cabangList || []).find(c => c._id === cabangId)?.nama : null;

  return (
    <div className="max-w-5xl mx-auto pb-24 lg:pb-6 lg:pt-6 space-y-4 animate-fade-in-up">
      {/* Pilih cabang + periode */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3" style={PANEL_STYLE}>
        <label htmlFor="modal-cabang" className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <Building2 size={16} style={{ color: '#8b1a6b' }} /> Pilih Cabang
        </label>
        <select id="modal-cabang" className="input w-full sm:w-72" value={cabangId}
          onChange={e => pilihCabang(e.target.value)}>
          <option value="">Semua Cabang</option>
          {(data?.cabangList || []).map(c => (
            <option key={c._id} value={c._id}>{c.nama}{c.isActive === false ? ' (nonaktif)' : ''}</option>
          ))}
        </select>
        <div className="flex gap-1 sm:ml-auto overflow-x-auto">
          {PERIODE.map(([v, label]) => (
            <button key={v} type="button" onClick={() => setHari(v)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors"
              style={hari === v
                ? { background: '#2563eb', color: '#fff' }
                : { background: '#fff', color: '#475569', border: '1px solid #e2e8f0' }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {status === 'memuat' && !data && <Loader />}
      {status === 'gagal' && (
        <div className="text-center" style={{ ...PANEL_STYLE, padding: 40 }}>
          <p className="text-sm text-slate-600 mb-3">Gagal memuat modal harian.</p>
          <button className="btn btn-primary mx-auto" onClick={muat}><RefreshCw size={14} /> Coba lagi</button>
        </div>
      )}

      {data && hariIni && (
        <>
          {/* Banner total hari ini */}
          <div className="rounded-xl text-white" style={{ ...HERO_STYLE, padding: '18px 20px' }}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white/85">
                  Total modal hari ini · {tglPanjang(hariIni.tanggal)}{namaCabang ? ` · ${namaCabang}` : ''}
                </p>
                <p className="text-2xl sm:text-3xl font-black mt-1 break-words">{formatRupiah(hariIni.total)}</p>
                <div className="mt-2 inline-flex items-center rounded-full px-2.5 py-1" style={{ background: 'rgba(255,255,255,0.2)' }}>
                  <Selisih sekarang={hariIni.total} sebelum={kemarin} terang />
                  {kemarin != null && <span className="text-xs text-white/85 ml-1">dari kemarin</span>}
                </div>
              </div>
              <button type="button" onClick={muat} aria-label="Muat ulang"
                className="shrink-0 p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.18)' }}>
                <RefreshCw size={16} className={status === 'memuat' ? 'animate-spin' : ''} />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
              {[['Kas tunai', hariIni.kasTunai], ['Brankas', hariIni.brankas],
                ['Saldo digital', hariIni.saldoDigital], ['Nilai stok', hariIni.nilaiStok]].map(([l, v]) => (
                <div key={l} className="rounded-lg px-3 py-2" style={{ background: 'rgba(255,255,255,0.14)' }}>
                  <p className="text-[11px] text-white/80">{l}</p>
                  <p className="text-sm font-bold break-words">{formatRupiah(v)}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-white/75 mt-3">Angka hari ini dihitung saat halaman dibuka. Catatan resmi disimpan otomatis pukul 23.50 WIB.</p>
          </div>

          {/* Grafik */}
          <div style={PANEL_STYLE}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-100 to-purple-100 flex items-center justify-center">
                <Landmark size={18} className="text-violet-700" />
              </div>
              <div>
                <p className="font-bold text-slate-800">Naik-turun modal</p>
                <p className="text-xs text-slate-500">{hari} hari terakhir sampai hari ini</p>
              </div>
            </div>
            {adaCatatan ? (
              <div style={{ width: '100%', height: 220 }}>
                <ResponsiveContainer>
                  <LineChart data={grafik} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1d5e8" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} width={48}
                      tickFormatter={v => `${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt`} />
                    <Tooltip formatter={v => [formatRupiah(v), 'Total modal']} />
                    <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2.5}
                      dot={{ r: 3 }} activeDot={{ r: 5 }} connectNulls={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="rounded-xl p-6 text-center border border-dashed border-pink-200" style={{ background: CARD_BG }}>
                <CalendarClock size={28} className="mx-auto text-pink-700 mb-2" />
                <p className="font-semibold text-slate-700">Riwayat mulai tercatat malam ini</p>
                <p className="text-xs text-slate-500 mt-1">Setiap pukul 23.50 WIB total modal tiap cabang disimpan. Grafik terisi mulai besok.</p>
              </div>
            )}
          </div>

          {/* Daftar per hari */}
          {adaCatatan && <div style={PANEL_STYLE}>
            <p className="font-bold text-slate-800 mb-2">Rincian per hari</p>
            <div className="space-y-2">
              {riwayat.map((r, i) => {
                const sebelum = riwayat.slice(i + 1).find(x => x.tercatat);
                const persis = riwayat[i + 1]?.tercatat; // pembanding = hari tepat sebelumnya
                return (
                  <div key={r.tanggal} className="rounded-xl border border-slate-200 px-3 py-2.5 flex items-center justify-between gap-3"
                    style={{ background: CARD_BG }}>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800">{tglPanjang(r.tanggal)}</p>
                      {r.tercatat ? <Rincian d={r} /> : <p className="text-[11px] text-amber-700">Tidak tercatat (server tidak berjalan saat jam pencatatan)</p>}
                    </div>
                    {r.tercatat && (
                      <div className="text-right shrink-0">
                        <p className="text-sm font-black text-slate-800">{formatRupiah(r.total)}</p>
                        <Selisih sekarang={r.total} sebelum={sebelum ? sebelum.total : null} />
                        {sebelum && !persis && <p className="text-[10px] text-slate-400">vs {tglPendek(sebelum.tanggal)}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>}
        </>
      )}
    </div>
  );
}

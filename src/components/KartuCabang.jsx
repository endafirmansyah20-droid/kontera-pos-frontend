import React from 'react';
import { ChevronRight, MapPin, Phone, Power, Users } from 'lucide-react';
import { KartuSimCabang } from './KartuSim';
import { rp } from './TagihanOwner';

// Satu cabang tampil sebagai toko: tenda, omset hari ini, grafik 7 hari, dan target bulan ini.

// Keadaan cabang di tagihan, lihat backend utils/tagihan.js.
const KEADAAN = {
  gratis:   ['Gratis', 'bg-green-100 text-green-800'],
  coba:     ['Masa gratis', 'bg-green-100 text-green-800'],
  aktif:    ['Aktif', 'bg-green-100 text-green-800'],
  menunggu: ['Menunggu pembayaran', 'bg-amber-100 text-amber-800'],
  mati:     ['Nonaktif', 'bg-slate-200 text-slate-700'],
};

const hari = (tanggal) => new Date(`${tanggal}T00:00:00Z`).toLocaleDateString('id-ID', { weekday: 'short', timeZone: 'UTC' });

function Grafik({ data }) {
  const puncak = Math.max(...data.map(d => d.omset), 1);
  return (
    <ol className="flex items-end gap-1.5" aria-label="Omset 7 hari terakhir">
      {data.map((d, i) => {
        const kini = i === data.length - 1;
        return (
          <li key={d.tanggal} title={rp(d.omset)} className={`flex-1 min-w-0 text-center text-xs ${kini ? 'font-bold text-slate-800' : 'text-slate-500'}`}>
            <span className={`block rounded-[5px] mb-1 ${kini ? 'bg-blue-600' : 'bg-blue-200'}`} style={{ height: Math.max(3, Math.round(d.omset / puncak * 42)) }} />
            {hari(d.tanggal)}<span className="sr-only">: {rp(d.omset)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Target({ capai, target }) {
  if (!target) return <p className="text-[13px] text-slate-500">Target bulan ini belum diisi. Omset bulan ini {rp(capai)}.</p>;
  const persen = Math.round(capai / target * 100);
  return (
    <div className="text-[13px]">
      <div className="flex justify-between gap-2 text-slate-700"><span>Target bulan ini</span><b>{persen}%</b></div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden my-1.5"><div className="h-full rounded-full bg-green-500" style={{ width: `${Math.min(100, persen)}%` }} /></div>
      <p className="text-slate-500">{rp(capai)} dari {rp(target)}</p>
    </div>
  );
}

export default function KartuCabang({ c, kartuSim, onOpen, onToggle, onBayar, onBatal, proses }) {
  const aktif = c.isActive ?? true;
  const keadaan = c.subscription?.keadaan;
  const [label, warna] = KEADAAN[keadaan] || KEADAAN[aktif ? 'aktif' : 'mati'];
  // Angka hari ini dari data grafik (batas hari WIB), supaya sama dengan batang terakhirnya.
  const kini = c.sparkline?.[c.sparkline.length - 1];
  return (
    <article className="bg-white rounded-2xl overflow-hidden flex flex-col shadow-md">
      <div className={`tenda ${aktif ? '' : 'tenda-tutup'}`} aria-hidden="true" />
      <div className="px-4 pt-3 pb-2 flex flex-col gap-3.5 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-slate-800 leading-snug break-words">{c.nama}</h2>
            <p className="text-[13px] text-slate-500 break-words">{c.alamat ? <><MapPin size={13} className="inline -mt-0.5 mr-1" />{c.alamat}</> : `Kode ${c.kode || '-'}`}</p>
          </div>
          <span className={`shrink-0 max-w-[45%] text-center rounded-lg px-2 py-1 text-xs font-bold ${warna}`}>{label}</span>
        </div>

        {aktif ? (
          <>
            <div>
              <p className="text-[13px] text-slate-500">Omset hari ini</p>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 mb-3">
                <b className="text-[26px] leading-tight font-extrabold tracking-tight text-slate-800 whitespace-nowrap">{rp(kini?.omset)}</b>
                <span className="text-[13px] text-slate-500">{kini?.jumlahTx || 0} transaksi</span>
              </div>
              {c.sparkline?.length > 0 && <Grafik data={c.sparkline} />}
            </div>
            <Target capai={c.bulanan?.omset || 0} target={c.targetOmset} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-slate-600">
              <span className="inline-flex items-center gap-1.5"><Users size={15} /> {c.jumlahKaryawan || 0} karyawan</span>
              {c.telepon && <a href={`tel:${c.telepon}`} className="inline-flex items-center gap-1.5 hover:underline"><Phone size={14} /> {c.telepon}</a>}
              {c.lokasi !== undefined && c.lokasi?.lat == null && (
                <span className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold bg-amber-100 text-amber-800"><MapPin size={13} /> Lokasi absen belum disimpan</span>
              )}
            </div>
            {kartuSim && <KartuSimCabang cabang={c} kartu={kartuSim} />}
            <div className="mt-auto -mx-2 border-t border-slate-100 pt-1.5 flex items-center justify-between">
              <button type="button" onClick={() => onToggle(c, true)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2.5 text-[13px] font-semibold text-slate-600 hover:bg-slate-100"><Power size={15} /> Nonaktifkan</button>
              <button type="button" onClick={onOpen} className="inline-flex items-center gap-1 rounded-lg px-2 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50">Lihat cabang <ChevronRight size={16} /></button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col justify-center gap-3 pb-2">
            <p className="text-sm text-slate-600">{keadaan === 'menunggu'
              ? 'Cabang ini bisa dipakai setelah pembayarannya dikonfirmasi.'
              : 'Cabang ini sedang tutup dan tidak ikut ditagih. Datanya tetap tersimpan.'}</p>
            {keadaan === 'menunggu' ? (
              <>
                <button type="button" className="btn btn-primary justify-center" onClick={onBayar}>Lihat cara bayar</button>
                <button type="button" className="btn btn-outline justify-center" onClick={() => onBatal(c)}>Tidak jadi</button>
              </>
            ) : <button type="button" disabled={proses} className="btn btn-outline justify-center" onClick={() => onToggle(c, false)}><Power size={15} /> Aktifkan lagi</button>}
          </div>
        )}
      </div>
    </article>
  );
}

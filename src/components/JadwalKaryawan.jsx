import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { jadwalAPI } from '../services/api';
import { ConfirmDialog, Loader, Modal } from './UI';
import {
  HARI, WARNA_LIBUR, jamShift, kodeShift, namaHari, rentangMinggu, tambahHari, tanggalPendek, warnaShift,
} from '../utils/jadwal';

const MAKS_SHIFT = 8;
const pesanGagal = (err, cadangan) => err.response?.data?.message || cadangan;

function FormShift({ shift, simpan, onTutup }) {
  const [baris, setBaris] = useState(() => (shift.length ? shift : [{ nama: 'Pagi', mulai: '08:00', selesai: '16:00' }]).map((s, i) => ({ ...s, kunci: i })));
  const [sibuk, setSibuk] = useState(false);
  const ubah = (kunci, isi) => setBaris(b => b.map(s => (s.kunci === kunci ? { ...s, ...isi } : s)));
  const hapusLama = shift.some(s => !baris.some(b => b._id === s._id));

  const kirim = async (e) => {
    e.preventDefault();
    setSibuk(true);
    try { await simpan(baris.map(({ _id, nama, mulai, selesai }) => ({ _id, nama, mulai, selesai }))); onTutup(); }
    catch (err) { toast.error(pesanGagal(err, 'Jam shift gagal disimpan')); setSibuk(false); }
  };
  return (
    <form onSubmit={kirim} className="space-y-3">
      {baris.map((s, i) => (
        <div key={s.kunci} className="rounded-xl border border-slate-200 p-3">
          <div className="flex items-end gap-2">
            <label className="flex-1 min-w-0"><span className="label">Nama shift {i + 1}</span>
              <input className="input" value={s.nama} maxLength={20} required placeholder="Contoh: Pagi" onChange={e => ubah(s.kunci, { nama: e.target.value })} />
            </label>
            <button type="button" aria-label={`Hapus shift ${s.nama || i + 1}`} onClick={() => setBaris(b => b.filter(x => x.kunci !== s.kunci))}
              className="w-11 h-11 flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 flex-shrink-0"><Trash2 size={18} /></button>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <label className="min-w-0"><span className="label">Mulai</span><input type="time" className="input !px-2 !text-sm" required value={s.mulai} onChange={e => ubah(s.kunci, { mulai: e.target.value })} /></label>
            <label className="min-w-0"><span className="label">Selesai</span><input type="time" className="input !px-2 !text-sm" required value={s.selesai} onChange={e => ubah(s.kunci, { selesai: e.target.value })} /></label>
          </div>
          {s.mulai && s.selesai && s.selesai < s.mulai && <p className="text-xs text-slate-600 mt-1.5">Selesai besok harinya.</p>}
        </div>
      ))}
      {!baris.length && <p className="text-sm text-slate-600">Belum ada shift.</p>}
      {baris.length < MAKS_SHIFT && (
        <button type="button" className="btn btn-outline w-full justify-center"
          onClick={() => setBaris(b => [...b, { nama: '', mulai: '', selesai: '', kunci: Math.max(-1, ...b.map(x => x.kunci)) + 1 }])}><Plus size={16} /> Tambah shift</button>
      )}
      {hapusLama && <p className="text-sm rounded-lg p-2.5" style={{ background: '#fef3c7', color: '#78350f' }}>Jadwal yang memakai shift yang dihapus menjadi kosong.</p>}
      <div className="flex gap-3 justify-end pt-1">
        <button type="button" className="btn btn-outline" onClick={onTutup}>Batal</button>
        <button type="submit" className="btn text-white" style={{ background: '#2563eb' }} disabled={sibuk}>{sibuk && <Loader2 size={16} className="animate-spin" />} Simpan jam shift</button>
      </div>
    </form>
  );
}

function PilihShift({ pilih, shift, onPilih }) {
  const [semua, setSemua] = useState(false);
  const daftar = [...shift.map((s, i) => [s._id, s.nama, jamShift(s), warnaShift(i)]), ['libur', 'Libur', '', WARNA_LIBUR]];
  return (
    <div className="space-y-2">
      {daftar.map(([id, nama, jam, warna]) => (
        <button key={id} type="button" aria-pressed={pilih.nilai === id} onClick={() => onPilih(id, semua)}
          className="w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-bold text-left"
          style={{ ...warna, boxShadow: pilih.nilai === id ? '0 0 0 2px #2563eb' : undefined }}>
          <span className="break-words min-w-0">{nama}</span><span className="font-semibold whitespace-nowrap">{jam}</span>
        </button>
      ))}
      {(pilih.nilai || semua) && <button type="button" onClick={() => onPilih('', semua)} className="btn btn-outline w-full justify-center">Kosongkan</button>}
      <label className="flex items-center gap-2.5 py-2 text-sm text-slate-700 cursor-pointer">
        <input type="checkbox" className="w-5 h-5" checked={semua} onChange={e => setSemua(e.target.checked)} /> Pakai untuk Senin sampai Minggu
      </label>
    </div>
  );
}

// Tabel shift satu minggu di satu cabang. cabangId hanya diisi Owner; admin selalu cabangnya sendiri.
export default function JadwalKaryawan({ cabangId, bolehJam = false }) {
  const [minggu, setMinggu] = useState('');
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [ubahan, setUbahan] = useState({}); // { '<user>.<hari>': nilai } yang belum disimpan
  const [pilih, setPilih] = useState(null);
  const [bukaJam, setBukaJam] = useState(false);
  const [tujuan, setTujuan] = useState(''); // minggu yang dituju saat masih ada ubahan
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(async () => {
    setMemuat(true); setGagal('');
    try { setData((await jadwalAPI.baca(minggu, cabangId)).data.data); setUbahan({}); }
    catch (err) { setGagal(pesanGagal(err, 'Jadwal gagal dimuat')); }
    setMemuat(false);
  }, [minggu, cabangId]);
  useEffect(() => { muat(); }, [muat]);

  const adaUbahan = Object.keys(ubahan).length > 0;
  useEffect(() => {
    if (!adaUbahan) return undefined;
    const tahan = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', tahan);
    return () => window.removeEventListener('beforeunload', tahan);
  }, [adaUbahan]);

  if (gagal) return (
    <div className="card p-8 text-center">
      <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">{gagal}</p>
      <button type="button" className="btn btn-outline mx-auto" onClick={muat}><RefreshCw size={14} /> Coba lagi</button>
    </div>
  );
  if (!data) return <div className="card p-4"><Loader /></div>;

  const { shift, karyawan, mingguIni } = data;
  const kode = kodeShift(shift);
  const lewat = data.minggu < mingguIni;
  const nilaiKotak = (u, h) => ubahan[`${u}.${h}`] ?? data.isi[u][h];
  const hariIni = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);

  const pindah = (n) => {
    const ke = tambahHari(data.minggu, n * 7);
    if (adaUbahan) setTujuan(ke); else setMinggu(ke);
  };
  const terapkan = (nilai, semua) => {
    setUbahan(lama => {
      const baru = { ...lama };
      (semua ? [0, 1, 2, 3, 4, 5, 6] : [pilih.hari]).forEach(h => {
        if (data.isi[pilih.user][h] === nilai) delete baru[`${pilih.user}.${h}`]; else baru[`${pilih.user}.${h}`] = nilai;
      });
      return baru;
    });
    setPilih(null);
  };
  const simpan = async () => {
    setSibuk(true);
    try {
      const ubah = Object.entries(ubahan).map(([k, nilai]) => ({ user: k.split('.')[0], hari: Number(k.split('.')[1]), nilai }));
      setData((await jadwalAPI.simpan({ minggu: data.minggu, ubah }, cabangId)).data.data);
      setUbahan({});
      window.dispatchEvent(new Event('jadwal-berubah'));
      toast.success('Jadwal disimpan');
    } catch (err) { toast.error(pesanGagal(err, 'Jadwal gagal disimpan, coba lagi')); }
    setSibuk(false);
  };
  const simpanJam = async (baru) => {
    setData((await jadwalAPI.simpanShift({ shift: baru, minggu: data.minggu }, cabangId)).data.data);
    // Ubahan yang memakai shift yang baru dihapus tidak ikut dikirim.
    setUbahan(u => Object.fromEntries(Object.entries(u).filter(([, v]) => !v || v === 'libur' || baru.some(s => s._id === v))));
    toast.success('Jam shift disimpan');
  };

  return (
    <div className="space-y-3 max-w-3xl">
      <section className="card p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Jam shift</h3>
          {bolehJam && shift.length > 0 && <button type="button" onClick={() => setBukaJam(true)} className="text-sm font-bold px-3 py-2 -my-2 -mr-2" style={{ color: '#1d4ed8' }}>Ubah</button>}
        </div>
        {shift.length ? (
          <div className="flex flex-wrap gap-2">
            {shift.map((s, i) => <span key={s._id} className="rounded-lg px-2.5 py-1.5 text-sm font-semibold" style={warnaShift(i)}><b>{kode[i]}</b> · {s.nama} {jamShift(s)}</span>)}
            <span className="rounded-lg px-2.5 py-1.5 text-sm font-semibold" style={WARNA_LIBUR}><b>L</b> · Libur</span>
          </div>
        ) : (
          <div>
            <p className="text-sm text-slate-600 dark:text-slate-300">{bolehJam ? 'Isi dulu jam shift cabang ini, misalnya Pagi dan Sore.' : 'Jam shift belum diisi Owner. Untuk sekarang hanya hari libur yang bisa diatur.'}</p>
            {bolehJam && <button type="button" onClick={() => setBukaJam(true)} className="btn text-white mt-3" style={{ background: '#2563eb' }}><Plus size={16} /> Isi jam shift</button>}
          </div>
        )}
        {!data.absen && <p className="text-xs text-slate-600 dark:text-slate-300 mt-2.5">Absen sedang dimatikan di cabang ini, jadi peringatan lupa absen tidak dikirim.</p>}
      </section>

      <section className="card p-2.5 sm:p-4" aria-busy={memuat}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <button type="button" aria-label="Minggu sebelumnya" disabled={memuat} onClick={() => pindah(-1)} className="w-11 h-11 flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"><ChevronLeft size={20} /></button>
          <div className="text-center min-w-0">
            <p className="text-sm sm:text-base font-bold text-slate-800 dark:text-white">{rentangMinggu(data.minggu)}</p>
            <p className="text-xs text-slate-600 dark:text-slate-300">{data.minggu === mingguIni ? 'Minggu ini' : lewat ? 'Sudah lewat, hanya bisa dilihat' : data.minggu === tambahHari(mingguIni, 7) ? 'Minggu depan' : ''}</p>
          </div>
          <button type="button" aria-label="Minggu berikutnya" disabled={memuat} onClick={() => pindah(1)} className="w-11 h-11 flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"><ChevronRight size={20} /></button>
        </div>
        {karyawan.length ? (
          <table className={`w-full table-fixed border-separate ${memuat ? 'opacity-50' : ''}`} style={{ borderSpacing: '3px 4px' }}>
            <thead>
              <tr>
                <th scope="col" className="w-[62px] sm:w-32"><span className="sr-only">Karyawan</span></th>
                {HARI.map((h, i) => {
                  const tgl = tambahHari(data.minggu, i);
                  return (
                    <th key={h} scope="col" className={`text-center text-xs font-semibold rounded-md py-1 ${tgl === hariIni ? 'text-white' : 'text-slate-600 dark:text-slate-300'}`} style={tgl === hariIni ? { background: '#8b1a6b' } : undefined}>
                      <span className="block">{h.slice(0, 3)}</span><span className="block font-bold">{Number(tgl.slice(8))}</span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {karyawan.map(u => (
                <tr key={u._id}>
                  <th scope="row" className="text-left text-xs sm:text-sm font-semibold text-slate-800 dark:text-white break-words leading-tight pr-1">{u.name}</th>
                  {HARI.map((h, i) => {
                    const nilai = nilaiKotak(u._id, i);
                    const ke = shift.findIndex(s => s._id === nilai);
                    const nama = nilai === 'libur' ? 'Libur' : ke >= 0 ? shift[ke].nama : 'belum diatur';
                    const warna = nilai === 'libur' ? WARNA_LIBUR : ke >= 0 ? warnaShift(ke) : undefined;
                    const berubah = ubahan[`${u._id}.${i}`] !== undefined;
                    return (
                      <td key={h} className="p-0">
                        <button type="button" disabled={lewat || memuat || sibuk} aria-label={`${u.name}, ${h}: ${nama}${berubah ? ', belum disimpan' : ''}`} title={nama}
                          onClick={() => setPilih({ user: u._id, nama: u.name, hari: i, nilai })}
                          className={`w-full h-11 rounded-lg text-xs sm:text-sm font-bold ${warna ? '' : 'border border-dashed border-slate-400 text-slate-500 dark:text-slate-300'}`}
                          style={{ ...warna, ...(berubah && { boxShadow: 'inset 0 0 0 2px #2563eb' }) }}>
                          {nilai === 'libur' ? 'L' : ke >= 0 ? kode[ke] : lewat ? '' : '+'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="text-sm text-slate-600 dark:text-slate-300 text-center py-6">Belum ada karyawan aktif di cabang ini.</p>}
        {karyawan.length > 0 && !lewat && (
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 px-1">
            {data.dari && data.dari !== data.minggu && `Mengikuti jadwal minggu ${rentangMinggu(data.dari)}. `}
            Ketuk kotak untuk mengganti. Minggu berikutnya ikut sama sampai Anda mengaturnya sendiri.
          </p>
        )}
      </section>

      {karyawan.length > 0 && !lewat && (
        <button type="button" onClick={simpan} disabled={!adaUbahan || sibuk || memuat} className="btn w-full justify-center py-3 text-white disabled:opacity-50" style={{ background: '#2563eb' }}>
          {sibuk && <Loader2 size={16} className="animate-spin" />} Simpan jadwal
        </button>
      )}

      <Modal open={!!pilih} onClose={() => setPilih(null)} size="sm" title={pilih ? `${pilih.nama}, ${namaHari(tambahHari(data.minggu, pilih.hari))} ${tanggalPendek(tambahHari(data.minggu, pilih.hari))}` : ''}>
        {pilih && <PilihShift pilih={pilih} shift={shift} onPilih={terapkan} />}
      </Modal>
      <Modal open={bukaJam} onClose={() => setBukaJam(false)} title="Jam shift">
        {bukaJam && <FormShift shift={shift} simpan={simpanJam} onTutup={() => setBukaJam(false)} />}
      </Modal>
      <ConfirmDialog open={!!tujuan} onClose={() => setTujuan('')} onConfirm={() => { setMinggu(tujuan); setTujuan(''); }}
        title="Pindah minggu tanpa menyimpan?" message="Perubahan jadwal yang belum disimpan akan hilang." />
    </div>
  );
}

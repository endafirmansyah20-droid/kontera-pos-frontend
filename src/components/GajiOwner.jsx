import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ChevronRight, Loader2, Lock, Pencil, Plus, RefreshCw, Send, Trash2, Undo2, UserCog } from 'lucide-react';
import toast from 'react-hot-toast';
import { gajiAPI } from '../services/api';
import { formatDateTime, formatRupiah } from '../utils/helpers';
import { HERO_STYLE, PANEL_STYLE } from '../utils/ownerTheme';
import { bulanWIB, labelBulan } from '../utils/slipGaji';
import { LembarSlip, TombolPDF } from './SlipGaji';
import { ConfirmDialog, EmptyState, Loader, Modal } from './UI';
import InputTanggal from './InputTanggal';
import { BuatanOwner, IsianRp, JENIS_BARIS, KhususBulanIni } from './BarisGaji';

const pesanGagal = (err, cadangan) => toast.error(err.response?.data?.message || cadangan);
const keAngka = (v) => (v === '' || v == null ? 0 : Number(v));

function Isian({ label, ket, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-slate-700 mb-1">{label}</span>
      {children}
      {ket && <span className="block text-xs text-slate-600 mt-1">{ket}</span>}
    </label>
  );
}

const Tanda = ({ children, warna }) => <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap" style={warna}>{children}</span>;
const HIJAU = { background: '#d1fae5', color: '#065f46' };
const KUNING = { background: '#fef3c7', color: '#92400e' };
const BIRU = { background: '#dbeafe', color: '#1e40af' };

const adaKoreksi = (d) => d.isi.pendapatan.concat(d.isi.potongan).some(b => b.diubah);

function FormData({ d, onTutup, onSelesai }) {
  const [f, setF] = useState({ ...d.data, gajiPokok: d.data.gajiPokok || '' });
  const [proses, setProses] = useState(false);
  const isi = (k) => (e) => setF(x => ({ ...x, [k]: e.target.value }));
  const simpan = async (e) => {
    e.preventDefault();
    if (!f.gajiPokok) return toast.error('Isi gaji pokok dulu');
    setProses(true);
    try { await gajiAPI.simpanData(d.user, { ...f, gajiPokok: keAngka(f.gajiPokok) }); toast.success('Data gaji disimpan'); onSelesai(); }
    catch (err) { pesanGagal(err, 'Gagal menyimpan'); setProses(false); }
  };
  return (
    <Modal open onClose={onTutup} title={`Data Gaji ${d.nama}`} size="sm">
      <form onSubmit={simpan} className="space-y-4">
        <Isian label="Gaji pokok sebulan"><IsianRp nilai={f.gajiPokok} onUbah={v => setF(x => ({ ...x, gajiPokok: v }))} /></Isian>
        <Isian label="Jabatan"><input className="input" maxLength={40} placeholder="Misalnya Kasir" value={f.jabatan} onChange={isi('jabatan')} /></Isian>
        <Isian label="Tanggal mulai kerja" ket="Dipakai untuk tunjangan masa kerja dan karyawan yang masuk di tengah bulan."><InputTanggal className="input" value={f.mulaiKerja} onChange={isi('mulaiKerja')} /></Isian>
        <div className="grid grid-cols-2 gap-3">
          <Isian label="Bank"><input className="input" maxLength={30} placeholder="Misalnya BCA" value={f.bank} onChange={isi('bank')} /></Isian>
          <Isian label="Nomor rekening"><input className="input" maxLength={30} inputMode="numeric" value={f.rekening} onChange={isi('rekening')} /></Isian>
        </div>
        <button type="submit" className="btn btn-primary w-full justify-center" disabled={proses}>{proses && <Loader2 size={15} className="animate-spin" />} Simpan</button>
      </form>
    </Modal>
  );
}

function FormKoreksi({ d, bulan, onTutup, onSelesai }) {
  // Bonus dan Potongan lain dari cara lama hanya tampil kalau sudah terisi; yang baru memakai baris bernama.
  const tampil = (b) => !b.tambahan && (!b.manual || d.koreksi[b.kode] > 0);
  const baris = JENIS_BARIS.flatMap(([grup]) => d.isi[grup].filter(tampil).map(b => ({ ...b, grup })));
  const [tambahan, setTambahan] = useState((d.koreksi.tambahan || []).map((b, i) => ({ ...b, kunci: `lama-${i}` })));
  const [f, setF] = useState(d.koreksi);
  const [jam, setJam] = useState(d.koreksi.menitLembur ? String(d.koreksi.menitLembur / 60).replace('.', ',') : '');
  const [proses, setProses] = useState(false);
  const ubah = (k, v) => setF(x => ({ ...x, [k]: v }));
  const simpan = async (e) => {
    e.preventDefault();
    const menitLembur = Math.round(Number(jam.replace(',', '.') || 0) * 60);
    if (!Number.isFinite(menitLembur)) return toast.error('Jam lembur tidak valid');
    const terisi = tambahan.filter(b => b.nama.trim() || b.nilai);
    const kurang = terisi.find(b => !b.nama.trim() || !b.nilai);
    if (kurang) return toast.error(kurang.nama.trim() ? `Isi besar ${kurang.nama.trim()}` : `Tulis keterangan ${kurang.jenis} tambahan`);
    setProses(true);
    const koreksi = Object.fromEntries(Object.entries({ ...f, ...(d.tanpaAbsen && { menitLembur }), tambahan: terisi.map(({ jenis, nama, nilai }) => ({ jenis, nama: nama.trim(), nilai })) }).filter(([, v]) => v !== '' && v != null));
    try { await gajiAPI.koreksi(d.user, bulan, koreksi); toast.success('Koreksi disimpan'); onSelesai(); }
    catch (err) { pesanGagal(err, 'Gagal menyimpan'); setProses(false); }
  };
  return (
    <Modal open onClose={onTutup} title={`Koreksi Gaji ${d.nama}`} size="sm">
      <form onSubmit={simpan} className="space-y-4">
        <p className="text-sm text-slate-600">Kosongkan angka untuk kembali ke hitungan otomatis. Angka yang Anda ubah diberi tanda.</p>
        {d.tanpaAbsen && (
          <div className="grid grid-cols-2 gap-3 rounded-xl p-3" style={BIRU}>
            <Isian label="Hari tidak masuk"><Hari nilai={f.hariTidakMasuk ?? ''} placeholder="0" onUbah={v => ubah('hariTidakMasuk', v)} /></Isian>
            {baris.some(b => b.kode === 'lembur') && (
              <Isian label="Lembur"><span className="flex items-center gap-2 text-sm text-slate-600">
                <input inputMode="decimal" autoComplete="off" className="input text-center font-bold" style={{ width: 76 }} placeholder="0" value={jam} onChange={e => setJam(e.target.value.replace(/[^\d.,]/g, '').slice(0, 5))} />jam
              </span></Isian>
            )}
            <p className="col-span-2 text-xs">Absen dimatikan, jadi dianggap masuk penuh. Uang harian dan premi ikut angka ini.</p>
          </div>
        )}
        {JENIS_BARIS.map(([g, judul]) => (
          <fieldset key={g} className="space-y-3">
            <legend className="text-sm font-bold text-slate-800 mb-2">{judul}</legend>
            {baris.filter(b => b.grup === g).map(b => (
              <div key={b.kode}>
                <Isian label={b.nama} ket={b.manual ? '' : b.buatan ? `Dari Aturan Gaji ${formatRupiah(b.otomatis)}. Isi 0 kalau bulan ini tidak dihitung.` : `Hitungan otomatis ${formatRupiah(b.otomatis)}${b.ketOtomatis ? `, ${b.ketOtomatis}` : ''}`}>
                  <IsianRp nilai={f[b.kode]} onUbah={v => ubah(b.kode, v)} placeholder={b.manual ? '0' : 'Otomatis'} />
                </Isian>
                {b.manual && f[b.kode] > 0 && (
                  <input className="input mt-2" maxLength={80} aria-label={`Keterangan ${b.nama}`} placeholder={b.kode === 'bonus' ? 'Keterangan bonus, boleh kosong' : 'Keterangan, misalnya kasbon'}
                    value={f[`${b.kode}Ket`] || ''} onChange={e => ubah(`${b.kode}Ket`, e.target.value)} />
                )}
              </div>
            ))}
            <KhususBulanIni jenis={g} daftar={tambahan} onUbah={setTambahan} />
          </fieldset>
        ))}
        <button type="submit" className="btn btn-primary w-full justify-center" disabled={proses}>{proses && <Loader2 size={15} className="animate-spin" />} Simpan koreksi</button>
      </form>
    </Modal>
  );
}

const NAMA_AKSI = { koreksi: 'Dikoreksi', kirim: 'Dikirim', buka: 'Dibuka lagi' };

export function GajiOwner({ cabangId, onAturan }) {
  const [bulan, setBulan] = useState(bulanWIB(-1));
  const [hasil, setHasil] = useState(null);
  const [status, setStatus] = useState('memuat'); // memuat | siap | gagal
  const [lihat, setLihat] = useState(null);       // id karyawan yang slipnya dibuka
  const [form, setForm] = useState(null);         // { jenis: 'data' | 'koreksi', d }
  const [tanya, setTanya] = useState(null);       // { jenis: 'kirim', slips } | { jenis: 'buka', d }
  const [proses, setProses] = useState(false);
  const permintaan = useRef(0);

  const muat = useCallback(async (diam = false) => {
    const ke = ++permintaan.current; // jawaban lama tidak menimpa bulan/cabang yang baru dipilih
    if (!diam) setStatus('memuat');
    try {
      const { data } = await gajiAPI.daftar({ bulan, ...(cabangId && { cabang: cabangId }) });
      if (ke === permintaan.current) { setHasil(data); setStatus('siap'); }
    } catch { if (ke === permintaan.current) setStatus('gagal'); }
  }, [bulan, cabangId]);
  useEffect(() => { setLihat(null); muat(); }, [muat]);

  const daftar = status === 'siap' ? hasil.daftar : [];
  const dibuka = daftar.find(d => d.user === lihat);
  const siap = daftar.filter(d => d.status === 'draf' && !d.belumLengkap && d.isi.bersih >= 0);
  const terkirim = daftar.filter(d => d.status === 'terkirim').length;
  const belumIsi = daftar.filter(d => d.belumLengkap && d.status === 'draf').length;
  const bisaKirim = hasil?.selesai && hasil?.sudahDiatur;
  const selesaiForm = () => { setForm(null); muat(true); };

  const jalankan = async () => {
    setProses(true);
    try {
      if (tanya.jenis === 'kirim') {
        await gajiAPI.kirim(bulan, tanya.slips.map(d => ({ user: d.user, bersih: d.isi.bersih })));
        toast.success(tanya.slips.length > 1 ? `${tanya.slips.length} slip dikirim` : 'Slip dikirim');
      } else {
        await gajiAPI.buka(tanya.d.user, bulan);
        toast.success('Slip dibuka lagi');
      }
    } catch (err) { pesanGagal(err, 'Gagal memproses slip'); }
    setProses(false); setTanya(null); muat(true);
  };

  const menungguDi = (slips) => slips.filter(d => d.menunggu > 0).map(d => d.nama);

  return (
    <div>
      <div className="rounded-2xl p-4 sm:p-5 mb-4 text-white flex flex-wrap items-end gap-4" style={HERO_STYLE}>
        <div className="flex-1 min-w-0" style={{ flexBasis: 220 }}>
          <p className="text-sm">Total gaji {labelBulan(bulan)}</p>
          <p className="text-2xl sm:text-3xl font-extrabold break-words">{status === 'siap' ? formatRupiah(daftar.reduce((s, d) => s + (d.belumLengkap && d.status === 'draf' ? 0 : d.isi.bersih), 0)) : '...'}</p>
          <p className="text-sm">{status === 'siap' ? `${daftar.length} karyawan, ${terkirim} slip sudah dikirim${belumIsi ? `, ${belumIsi} belum diisi` : ''}` : 'Menghitung dari absensi'}</p>
        </div>
        <label className="text-sm">Bulan gaji
          <input type="month" className="input mt-1 block" style={{ width: 205 }} max={bulanWIB()} value={bulan}
            onChange={e => /^\d{4}-\d{2}$/.test(e.target.value) && e.target.value <= bulanWIB() && setBulan(e.target.value)} />
        </label>
      </div>

      {status === 'memuat' && <Loader />}
      {status === 'gagal' && (
        <div className="text-center" style={{ ...PANEL_STYLE, padding: 32 }}>
          <p className="text-sm text-slate-600 mb-3">Data gaji gagal dimuat.</p>
          <button type="button" className="btn btn-outline mx-auto" onClick={() => muat()}><RefreshCw size={14} /> Coba lagi</button>
        </div>
      )}
      {status === 'siap' && (
        <div style={PANEL_STYLE}>
          {!hasil.sudahDiatur && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl p-3 mb-3 text-sm" style={KUNING}>
              <AlertTriangle size={17} className="flex-shrink-0" /><span className="flex-1 min-w-0">Aturan Gaji belum diisi. Isi dulu supaya hitungannya sesuai toko Anda.</span>
              <button type="button" className="btn btn-primary" onClick={onAturan}>Isi Aturan Gaji</button>
            </div>
          )}
          {!hasil.selesai && <p className="rounded-xl p-3 mb-3 text-sm" style={BIRU}>Bulan ini masih berjalan, angkanya sementara. Slip bisa dikirim mulai tanggal 1 bulan depan.</p>}
          {!daftar.length && <EmptyState message="Belum ada karyawan di bulan ini" />}
          <ul className="space-y-2">
            {daftar.map(d => (
              <li key={d.user} className="rounded-xl bg-white border border-slate-200">
                <button type="button" className="w-full flex items-center gap-3 p-3.5 text-left" onClick={() => (d.belumLengkap && d.status === 'draf' ? setForm({ jenis: 'data', d }) : setLihat(d.user))}>
                  <span className="flex-1 min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <b className="text-sm text-slate-800 break-words">{d.nama}</b>
                      {d.status === 'terkirim' && <Tanda warna={HIJAU}>Terkirim</Tanda>}
                      {d.belumLengkap && d.status === 'draf' && <Tanda warna={KUNING}>Belum diisi</Tanda>}
                      {adaKoreksi(d) && <Tanda warna={BIRU}>Diubah Owner</Tanda>}
                      {d.status === 'draf' && d.menunggu > 0 && <Tanda warna={KUNING}>{d.menunggu} menunggu</Tanda>}
                    </span>
                    <span className="block text-xs text-slate-600 mt-0.5">{!cabangId && `${d.cabangNama}, `}{d.isi.hari.masuk} hari masuk{d.isi.hari.tidakMasuk > 0 && `, ${d.isi.hari.tidakMasuk} tidak masuk`}</span>
                  </span>
                  <b className="text-sm sm:text-base text-slate-800 whitespace-nowrap">{d.belumLengkap && d.status === 'draf' ? 'Isi data' : formatRupiah(d.isi.bersih)}</b>
                  <ChevronRight size={16} className="text-slate-500 flex-shrink-0" />
                </button>
              </li>
            ))}
          </ul>
          {bisaKirim && siap.length > 1 && (
            <button type="button" className="btn btn-primary w-full justify-center mt-4" onClick={() => setTanya({ jenis: 'kirim', slips: siap })}><Send size={15} /> Kunci dan kirim {siap.length} slip</button>
          )}
        </div>
      )}

      <Modal open={!!dibuka} onClose={() => setLihat(null)} title={`Slip Gaji ${dibuka?.nama || ''}`} size="lg">
        {dibuka && (
          <>
            {dibuka.status === 'draf' && dibuka.menunggu > 0 && <p className="rounded-xl p-3 mb-3 text-sm" style={KUNING}>Ada {dibuka.menunggu} pengajuan izin atau lembur yang belum Anda setujui, jadi belum ikut dihitung.</p>}
            {dibuka.status === 'draf' && dibuka.tanpaAbsen && <p className="rounded-xl p-3 mb-3 text-sm" style={BIRU}>Absen dimatikan di bulan ini, jadi dianggap masuk penuh. Kalau ada hari tidak masuk atau lembur, isi lewat tombol di bawah.</p>}
            <LembarSlip slip={dibuka} />
            <div className="grid grid-cols-2 gap-2 mt-4">
              {dibuka.status === 'draf' && <>
                <button type="button" className="btn btn-outline justify-center" onClick={() => setForm({ jenis: 'koreksi', d: dibuka })}><Pencil size={15} /> {dibuka.tanpaAbsen ? 'Isi kehadiran' : 'Koreksi'}</button>
                <button type="button" className="btn btn-outline justify-center" onClick={() => setForm({ jenis: 'data', d: dibuka })}><UserCog size={15} /> Data gaji</button>
              </>}
              <TombolPDF slip={dibuka} className={dibuka.status === 'draf' ? 'col-span-2' : ''} />
              {dibuka.status === 'terkirim'
                ? <button type="button" className="btn btn-outline justify-center" onClick={() => setTanya({ jenis: 'buka', d: dibuka })}><Undo2 size={15} /> Buka lagi</button>
                : bisaKirim && <button type="button" className="btn btn-primary justify-center col-span-2" onClick={() => setTanya({ jenis: 'kirim', slips: [dibuka] })}><Lock size={15} /> Kunci dan kirim</button>}
            </div>
            {dibuka.riwayat.length > 0 && (
              <details className="mt-4 text-sm text-slate-600">
                <summary className="cursor-pointer font-semibold">Catatan perubahan ({dibuka.riwayat.length})</summary>
                <ul className="mt-2 space-y-1">{[...dibuka.riwayat].reverse().map((r, i) => <li key={i}>{NAMA_AKSI[r.aksi] || r.aksi}, {formatDateTime(r.pada)}</li>)}</ul>
              </details>
            )}
          </>
        )}
      </Modal>
      {form?.jenis === 'data' && <FormData d={form.d} onTutup={() => setForm(null)} onSelesai={selesaiForm} />}
      {form?.jenis === 'koreksi' && <FormKoreksi d={form.d} bulan={bulan} onTutup={() => setForm(null)} onSelesai={selesaiForm} />}
      <ConfirmDialog open={!!tanya} onClose={() => setTanya(null)} onConfirm={jalankan} loading={proses}
        title={tanya?.jenis === 'buka' ? 'Buka lagi slip ini?' : 'Kunci dan kirim slip?'}
        message={!tanya ? '' : tanya.jenis === 'buka'
          ? `${tanya.d.nama} tidak bisa melihat slip ini sampai Anda mengirimnya lagi. Angkanya dihitung ulang dari absensi.`
          : `${tanya.slips.length > 1 ? `${tanya.slips.length} karyawan` : tanya.slips[0].nama} akan menerima slip ${labelBulan(bulan)}, total ${formatRupiah(tanya.slips.reduce((s, d) => s + d.isi.bersih, 0))}. Setelah dikunci, angkanya tidak ikut berubah.${menungguDi(tanya.slips).length ? ` Masih ada pengajuan yang belum disetujui: ${menungguDi(tanya.slips).join(', ')}.` : ''}`} />
    </div>
  );
}

// ── Aturan Gaji ─────────────────────────────────────────────────
function Aturan({ judul, ket, aktif, onAktif, children }) {
  return (
    <div className="py-4 border-t border-slate-200">
      <label className="flex items-start gap-3 cursor-pointer">
        <span className="flex-1 min-w-0"><b className="block text-sm text-slate-800">{judul}</b><span className="block text-xs text-slate-600">{ket}</span></span>
        <input type="checkbox" role="switch" className="w-5 h-5 mt-0.5 flex-shrink-0" checked={aktif} onChange={e => onAktif(e.target.checked)} />
      </label>
      {aktif && children && <div className="mt-3">{children}</div>}
    </div>
  );
}

const Hari = ({ nilai, onUbah, satuan = 'hari', ...rest }) => (
  <span className="flex items-center gap-2 text-sm text-slate-600">
    <input inputMode="numeric" autoComplete="off" className="input text-center font-bold" style={{ width: 76 }} value={nilai} {...rest}
      onChange={e => { const t = e.target.value.replace(/\D/g, '').slice(0, 3); onUbah(t === '' ? '' : Number(t)); }} />{satuan}
  </span>
);

const denganKunci = (a) => ({ ...a, buatan: (a.buatan || []).map(b => ({ ...b, kunci: b._id })) });

export function AturanGajiOwner() {
  const [f, setF] = useState(null);
  const [karyawan, setKaryawan] = useState([]);
  const [gagal, setGagal] = useState(false);
  const [proses, setProses] = useState(false);

  const muat = useCallback(async () => {
    setGagal(false);
    try { const { data } = await gajiAPI.aturan(); setF(denganKunci(data.data)); setKaryawan(data.karyawan || []); } catch { setGagal(true); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const ubah = (k, v) => setF(x => ({ ...x, [k]: v }));
  const bagian = (k, v) => setF(x => ({ ...x, [k]: { ...x[k], ...v } }));
  const tingkat = f?.tunjangan.tingkat || [];
  const ubahTingkat = (i, v) => bagian('tunjangan', { tingkat: tingkat.map((t, n) => (n === i ? { ...t, ...v } : t)) });

  const simpan = async (e) => {
    e.preventDefault();
    if (f.hariKerja === '' || f.liburSebulan === '') return toast.error('Isi hari kerja dan jatah libur dulu');
    const buatan = f.buatan.filter(b => b.nama.trim() || b.nilai);
    const kurang = buatan.find(b => !b.nama.trim() || !b.nilai || (!b.semua && !b.orang.length));
    if (kurang) return toast.error(!kurang.nama.trim() ? `Tulis nama ${kurang.jenis} buatan sendiri` : !kurang.nilai ? `Isi besar ${kurang.nama.trim()}` : `Pilih siapa yang mendapat ${kurang.nama.trim()}`);
    setProses(true);
    const nilai = (k) => ({ aktif: f[k].aktif, nilai: keAngka(f[k].nilai) });
    try {
      const { data } = await gajiAPI.simpanAturan({
        hariKerja: f.hariKerja, liburSebulan: f.liburSebulan, uangHarian: nilai('uangHarian'), premiHadir: nilai('premiHadir'), lembur: nilai('lembur'),
        tunjangan: { aktif: f.tunjangan.aktif, tingkat: tingkat.map(t => ({ tahun: keAngka(t.tahun), nilai: keAngka(t.nilai) })) },
        minus: f.minus, cuti: { aktif: f.cuti.aktif, jatah: keAngka(f.cuti.jatah) },
        buatan: buatan.map(({ _id, jenis, nama, nilai: besar, semua, orang }) => ({ _id, jenis, nama: nama.trim(), nilai: besar, semua, orang })),
      });
      setF(denganKunci(data.data)); toast.success('Aturan Gaji disimpan');
    } catch (err) { pesanGagal(err, 'Gagal menyimpan'); }
    setProses(false);
  };

  if (gagal) return (
    <div className="text-center" style={{ ...PANEL_STYLE, padding: 32 }}>
      <p className="text-sm text-slate-600 mb-3">Aturan Gaji gagal dimuat.</p>
      <button type="button" className="btn btn-outline mx-auto" onClick={muat}><RefreshCw size={14} /> Coba lagi</button>
    </div>
  );
  if (!f) return <Loader />;
  const rp = (k, label) => <IsianRp aria-label={label} className="sm:max-w-xs" nilai={f[k].nilai || ''} onUbah={v => bagian(k, { nilai: v })} />;

  return (
    <form onSubmit={simpan} className="max-w-2xl" style={PANEL_STYLE}>
      <h3 className="text-base font-bold text-slate-800">Aturan Gaji</h3>
      <p className="text-sm text-slate-600 mb-4">Berlaku untuk semua cabang Anda. Yang dimatikan tidak dihitung dan tidak muncul di slip.</p>
      <div className="grid sm:grid-cols-2 gap-4 pb-4">
        <Isian label="Hari kerja sebulan" ket="Pembagi potongan: gaji pokok dibagi angka ini."><Hari nilai={f.hariKerja} onUbah={v => ubah('hariKerja', v)} /></Isian>
        <Isian label="Jatah libur sebulan" ket="Libur sebanyak ini tidak dipotong."><Hari nilai={f.liburSebulan} onUbah={v => ubah('liburSebulan', v)} /></Isian>
      </div>
      <Aturan judul="Uang harian" ket="Dikali jumlah hari masuk." aktif={f.uangHarian.aktif} onAktif={v => bagian('uangHarian', { aktif: v })}>{rp('uangHarian', 'Uang harian per hari')}</Aturan>
      <Aturan judul="Premi hadir" ket="Hangus kalau tidak masuk satu hari saja." aktif={f.premiHadir.aktif} onAktif={v => bagian('premiHadir', { aktif: v })}>{rp('premiHadir', 'Premi hadir sebulan')}</Aturan>
      <Aturan judul="Lembur per jam" ket="Hanya lembur yang sudah Anda setujui." aktif={f.lembur.aktif} onAktif={v => bagian('lembur', { aktif: v })}>{rp('lembur', 'Lembur per jam')}</Aturan>
      <Aturan judul="Tunjangan masa kerja" ket="Dihitung dari tanggal mulai kerja karyawan." aktif={f.tunjangan.aktif}
        onAktif={v => bagian('tunjangan', { aktif: v, ...(v && !tingkat.length && { tingkat: [{ tahun: 1, nilai: '' }] }) })}>
        <div className="space-y-2">
          {tingkat.map((t, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-slate-600">Setelah</span>
              <Hari satuan="tahun" aria-label={`Masa kerja tingkat ${i + 1}`} nilai={t.tahun} onUbah={v => ubahTingkat(i, { tahun: v })} />
              <IsianRp aria-label={`Tunjangan tingkat ${i + 1}`} className="flex-1 min-w-[130px]" nilai={t.nilai} onUbah={v => ubahTingkat(i, { nilai: v })} />
              <button type="button" className="btn btn-outline p-2.5 text-red-600" aria-label={`Hapus tingkat ${i + 1}`} onClick={() => bagian('tunjangan', { tingkat: tingkat.filter((_, n) => n !== i) })}><Trash2 size={14} /></button>
            </div>
          ))}
          <button type="button" className="btn btn-outline" onClick={() => bagian('tunjangan', { tingkat: [...tingkat, { tahun: Math.max(0, ...tingkat.map(t => keAngka(t.tahun))) + 1, nilai: '' }] })}><Plus size={14} /> Tambah tahun</button>
        </div>
      </Aturan>
      <Aturan judul="Bagi rata minus tutup buku" ket="Minus closing cabang sebulan dibagi rata ke karyawan cabang itu." aktif={f.minus.aktif} onAktif={v => bagian('minus', { aktif: v })}>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="w-4 h-4" checked={f.minus.termasukAdmin} onChange={e => bagian('minus', { termasukAdmin: e.target.checked })} /> Admin ikut dibagi</label>
      </Aturan>
      <Aturan judul="Cuti dibayar" ket="Kalau mati, cuti dihitung tidak masuk." aktif={f.cuti.aktif} onAktif={v => bagian('cuti', { aktif: v })}>
        <Hari satuan="hari setahun" aria-label="Jatah cuti setahun" nilai={f.cuti.jatah} onUbah={v => bagian('cuti', { jatah: v })} />
      </Aturan>
      {JENIS_BARIS.map(([jenis]) => <BuatanOwner key={jenis} jenis={jenis} daftar={f.buatan} karyawan={karyawan.filter(k => k.aktif || f.buatan.some(b => b.orang.includes(k._id)))} onUbah={v => ubah('buatan', v)} />)}
      <button type="submit" className="btn btn-primary w-full justify-center mt-2" disabled={proses}>{proses && <Loader2 size={15} className="animate-spin" />} Simpan Aturan Gaji</button>
    </form>
  );
}

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { ChevronRight, Cpu, Pencil, Plus, Trash2 } from 'lucide-react';
import { kartuSimAPI } from '../services/api';
import { kabariKartuSim } from '../hooks/useKartuSim';
import { tanggalLokal } from '../utils/helpers';
import { ConfirmDialog, Modal } from './UI';
import InputTanggal from './InputTanggal';

const OPERATOR = ['Telkomsel', 'Indosat', 'XL', 'Axis', 'Tri', 'Smartfren', 'by.U', 'Lainnya'];
const KOSONG = { operator: 'Telkomsel', nomor: '', kegunaan: '', habis: '' };

export const perluDiingatkan = (kartu) => (kartu || []).filter(k => k.sisa <= 7);
const tgl = (t) => new Date(`${t}T00:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const sisaTeks = (n) => (n < 0 ? `Lewat ${-n} hari` : n === 0 ? 'Hari ini' : `${n} hari lagi`);
const habisTeks = (n) => (n < 0 ? `sudah lewat ${-n} hari` : n === 0 ? 'habis hari ini' : `habis ${n} hari lagi`);
const warna = (n) => (n <= 3 ? 'text-red-700' : n <= 7 ? 'text-amber-700' : 'text-green-700');
const pesanGagal = (err) => err.response?.data?.message || 'Gagal menyimpan, periksa internet lalu coba lagi';

function ModalPerpanjang({ k, onClose }) {
  const [sampai, setSampai] = useState('');
  const [proses, setProses] = useState(false);
  const simpan = async (e) => {
    e.preventDefault();
    setProses(true);
    try {
      await kartuSimAPI.perpanjang(k._id, { dari: k.habis, sampai });
      toast.success(`Kartu ${k.operator} aktif sampai ${tgl(sampai)}`);
      kabariKartuSim();
      onClose();
    } catch (err) {
      toast.error(pesanGagal(err));
      if (err.response?.status === 409) { kabariKartuSim(); onClose(); } else setProses(false);
    }
  };
  return (
    <Modal open onClose={onClose} title="Sudah diperpanjang" size="sm">
      <form onSubmit={simpan} className="space-y-4">
        <p className="text-sm text-slate-700"><b>{k.operator} {k.nomor}</b><br />Masa aktif sekarang sampai {tgl(k.habis)}.</p>
        <label className="block text-sm font-semibold text-slate-700">Masa aktif baru sampai tanggal
          <InputTanggal required className="input font-normal" kotak="mt-1" min={tanggalLokal()} value={sampai} onChange={e => setSampai(e.target.value)} />
        </label>
        <button type="submit" disabled={proses} className="btn btn-primary w-full justify-center">{proses ? 'Menyimpan...' : 'Simpan'}</button>
      </form>
    </Modal>
  );
}

// Peringatan di atas kasir (dan di jendela lonceng admin/karyawan). Hanya muncul mulai 7 hari sebelum habis.
export function PeringatanKartuSim({ kartu, className = '' }) {
  const [pilih, setPilih] = useState(null);
  const daftar = perluDiingatkan(kartu);
  if (!daftar.length && !pilih) return null;
  return (
    <div className={`space-y-2 ${className}`}>
      {daftar.map(k => (
        <div key={k._id} role="status" className="rounded-xl border border-amber-300 bg-amber-50 text-amber-950 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-sm min-w-0 break-words"><b className="block">Kartu SIM/chip {k.operator} {habisTeks(k.sisa)}</b>
            {k.nomor}{k.kegunaan && ` (${k.kegunaan})`}, masa aktif sampai {tgl(k.habis)}</p>
          <button type="button" className="btn btn-primary" onClick={() => setPilih(k)}>Sudah diperpanjang</button>
        </div>
      ))}
      {pilih && <ModalPerpanjang k={pilih} onClose={() => setPilih(null)} />}
    </div>
  );
}

function FormKartu({ cabangId, awal, onSelesai }) {
  const [form, setForm] = useState(awal || KOSONG);
  const [proses, setProses] = useState(false);
  const isi = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const simpan = async (e) => {
    e.preventDefault();
    setProses(true);
    const { operator, nomor, kegunaan, habis } = form;
    try {
      await (awal ? kartuSimAPI.ubah(awal._id, { operator, nomor, kegunaan, habis }) : kartuSimAPI.tambah(cabangId, { operator, nomor, kegunaan, habis }));
      toast.success('Kartu disimpan');
      kabariKartuSim();
      onSelesai();
    } catch (err) { toast.error(pesanGagal(err)); setProses(false); }
  };
  const label = 'block text-sm font-semibold text-slate-700';
  return (
    <form onSubmit={simpan} className="space-y-3">
      <label className={label}>Operator
        <select className="input mt-1 font-normal" value={form.operator} onChange={isi('operator')}>
          {OPERATOR.map(o => <option key={o}>{o}</option>)}
        </select>
      </label>
      <label className={label}>Nomor kartu
        <input className="input mt-1 font-normal" type="tel" required maxLength={20} value={form.nomor} onChange={isi('nomor')} />
      </label>
      <label className={label}>Dipakai untuk apa (boleh kosong)
        <input className="input mt-1 font-normal" maxLength={60} placeholder="Contoh: WhatsApp toko" value={form.kegunaan} onChange={isi('kegunaan')} />
      </label>
      <label className={label}>Masa aktif sampai tanggal
        <InputTanggal className="input font-normal" kotak="mt-1" required value={form.habis} onChange={isi('habis')} />
      </label>
      <div className="flex gap-2 pt-1">
        <button type="button" className="btn btn-outline flex-1 justify-center" onClick={onSelesai}>Batal</button>
        <button type="submit" disabled={proses} className="btn btn-primary flex-1 justify-center">{proses ? 'Menyimpan...' : 'Simpan'}</button>
      </div>
    </form>
  );
}

function ModalAtur({ cabang, kartu, onClose }) {
  const [form, setForm] = useState(kartu.length ? null : 'baru'); // null | 'baru' | kartu yang diubah
  const [panjang, setPanjang] = useState(null);
  const [hapus, setHapus] = useState(null);
  const [proses, setProses] = useState(false);
  const buang = async () => {
    setProses(true);
    try { await kartuSimAPI.hapus(hapus._id); toast.success('Kartu dihapus'); kabariKartuSim(); setHapus(null); }
    catch (err) { toast.error(pesanGagal(err)); }
    setProses(false);
  };
  return (
    <>
      <Modal open onClose={onClose} title={`Masa aktif kartu SIM/chip ${cabang.nama}`}>
        {form ? <FormKartu cabangId={cabang._id} awal={form === 'baru' ? null : form} onSelesai={() => setForm(null)} /> : (
          <div className="space-y-2.5">
            {!kartu.length && <p className="text-sm text-slate-600 text-center py-6">Belum ada kartu yang dicatat.</p>}
            {kartu.map(k => (
              <div key={k._id} className="rounded-xl border border-slate-200 p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm min-w-0 break-words text-slate-600"><b className="block text-slate-800">{k.operator}<br />{k.nomor}</b>{k.kegunaan}</p>
                  <p className="text-right text-xs text-slate-600 shrink-0"><b className={`block text-sm ${warna(k.sisa)}`}>{sisaTeks(k.sisa)}</b>{tgl(k.habis)}</p>
                </div>
                {k.terakhir && <p className="text-xs text-slate-600 mt-1.5">Diperpanjang {k.terakhir.oleh}, {tgl(tanggalLokal(new Date(k.terakhir.pada)))}</p>}
                <div className="flex gap-2 mt-3">
                  <button type="button" className={`btn flex-1 justify-center px-2 ${k.sisa <= 7 ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPanjang(k)}>Sudah diperpanjang</button>
                  <button type="button" className="btn btn-outline px-3" aria-label={`Ubah kartu ${k.nomor}`} onClick={() => setForm(k)}><Pencil size={15} /></button>
                  <button type="button" className="btn btn-outline px-3 text-red-600" aria-label={`Hapus kartu ${k.nomor}`} onClick={() => setHapus(k)}><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-outline w-full justify-center" onClick={() => setForm('baru')}><Plus size={16} /> Tambah kartu</button>
          </div>
        )}
      </Modal>
      {panjang && <ModalPerpanjang k={panjang} onClose={() => setPanjang(null)} />}
      <ConfirmDialog open={!!hapus} onClose={() => setHapus(null)} onConfirm={buang} loading={proses}
        title="Hapus kartu ini?" message={`${hapus?.operator} ${hapus?.nomor} tidak akan diingatkan lagi.`} />
    </>
  );
}

// Tombol di kartu toko halaman Cabang; daftar kartunya baru muncul saat ditekan.
// Kalau ada yang hampir habis, sisa hari yang paling dekat ikut tampil di tombolnya.
export function KartuSimCabang({ cabang, kartu }) {
  const [buka, setBuka] = useState(false);
  const [dekat] = perluDiingatkan(kartu); // urut dari yang paling cepat habis
  return (
    <>
      <button type="button" onClick={() => setBuka(true)} className="w-full flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-left text-[13px] font-bold text-slate-700 hover:bg-slate-50">
        <Cpu size={16} className="shrink-0" />
        <span className="flex-1 min-w-0">Masa aktif kartu SIM/chip</span>
        {dekat && <span className={`shrink-0 rounded-lg px-2 py-0.5 text-xs ${dekat.sisa <= 3 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{sisaTeks(dekat.sisa)}</span>}
        <ChevronRight size={16} className="shrink-0" />
      </button>
      {buka && <ModalAtur cabang={cabang} kartu={kartu} onClose={() => setBuka(false)} />}
    </>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Clock, Copy, Download, Receipt, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { pembayaranAPI } from '../services/api';
import { Loader } from '../components/UI';
import { barisTagihan, rp, tagihanMendesak, tglPanjang } from '../components/TagihanOwner';
import { HERO_STYLE } from '../utils/ownerTheme';
import { pukul, simpanBukti, simpanQr } from '../utils/gambarBayar';

const JEDA_CEK = 4000;
const KARTU = 'rounded-2xl bg-white shadow-md';
const masuk = (q) => ['lunas', 'periksa', 'ditangani'].includes(q?.status);
const tglPendek = (d) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
const hitungMundur = (d) => `${Math.floor(d / 60)}.${String(d % 60).padStart(2, '0')}`;

// Satu pembayaran untuk semua cabang. Nomor pembayaran disimpan di alamat halaman, supaya
// halaman yang dimuat ulang setelah lunas tetap menampilkan buktinya, bukan QR baru.
export default function OwnerBayarPage() {
  const navigate = useNavigate();
  const [cari, setCari] = useSearchParams();
  const orderAwal = useRef(cari.get('nomor'));
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [q, setQ] = useState(null);
  const [proses, setProses] = useState(false);
  const [salah, setSalah] = useState('');
  const [sisa, setSisa] = useState(0);
  const [bulan, setBulan] = useState(null); // lama bayar yang dipilih, kosong = paling sedikit
  const habisPada = useRef(0);

  const terima = useCallback((baru) => {
    // Sisa waktu dihitung server, jadi tetap benar walau jam HP salah.
    habisPada.current = Date.now() + baru.sisaDetik * 1000;
    setSisa(baru.sisaDetik);
    setQ(baru);
  }, []);

  const buat = useCallback(async (lama) => {
    setProses(true); setSalah('');
    try {
      const r = (await pembayaranAPI.buatQris(lama)).data.data;
      terima(r);
      setBulan(r.bulan);
      setCari({ nomor: r.orderId }, { replace: true });
    } catch (err) { setQ(null); setSalah(err.response?.data?.message || 'Tidak tersambung. Periksa internet lalu coba lagi.'); }
    finally { setProses(false); }
  }, [terima, setCari]);

  const muat = useCallback(async () => {
    setGagal(false);
    try {
      let lama = null;
      if (orderAwal.current) {
        try { lama = (await pembayaranAPI.lihatQris(orderAwal.current)).data.data; }
        catch (err) { if (err.response?.status !== 404) throw err; }
      }
      const d = (await api.get('/owner/dashboard')).data.data;
      setData(d);
      if (lama && (masuk(lama) || (lama.status === 'menunggu' && lama.sisaDetik > 0))) { terima(lama); setBulan(lama.bulan); }
      else if (d.qris && d.tagihan?.jumlah > 0 && tagihanMendesak(d.tagihan)) buat(d.tagihan.minBulan);
    } catch { setGagal(true); }
  }, [buat, terima]);

  const mulai = useRef(false);
  useEffect(() => { if (!mulai.current) { mulai.current = true; muat(); } }, [muat]);

  const nomor = q?.orderId;
  const menunggu = q?.status === 'menunggu';
  useEffect(() => {
    if (!menunggu) return undefined;
    let hidup = true, sibuk = false;
    const cek = async () => {
      if (sibuk || document.hidden) return;
      sibuk = true;
      try { const r = (await pembayaranAPI.lihatQris(nomor)).data.data; if (hidup) terima(r); }
      catch { /* dicoba lagi sebentar lagi */ }
      finally { sibuk = false; }
    };
    const a = setInterval(cek, JEDA_CEK);
    const b = setInterval(() => setSisa(Math.max(0, Math.round((habisPada.current - Date.now()) / 1000))), 1000);
    document.addEventListener('visibilitychange', cek); // kembali dari aplikasi bank
    return () => { hidup = false; clearInterval(a); clearInterval(b); document.removeEventListener('visibilitychange', cek); };
  }, [menunggu, nomor, terima]);

  const simpan = async (fn) => {
    try { await fn(); } catch { toast.error('Gambar gagal disimpan'); }
  };

  if (gagal) return (
    <div className="p-10 text-center text-sm text-slate-700">
      <p className="mb-3">Tagihan gagal dimuat.</p>
      <button type="button" onClick={muat} className="btn btn-primary">Coba lagi</button>
    </div>
  );
  if (!data) return <Loader />;

  const pilihan = data.tagihan?.pilihan || [];
  const pilih = pilihan.find(p => p.bulan === bulan) || pilihan[0];
  // Tagihan sesuai lama bayar yang dipilih.
  const t = pilih ? { ...data.tagihan, minBulan: pilih.bulan, jumlah: pilih.jumlah, setelahBayar: pilih.sampai } : data.tagihan;
  const buatLagi = () => buat(t.minBulan);
  const gantiBulan = (b) => {
    if (b === t.minBulan) return;
    setBulan(b);
    if (q || salah) { setQ(null); buat(b); } // QR yang tampil harus selalu sesuai pilihan
  };
  const sudah = masuk(q);
  const adaTagihan = t?.jumlahCabang > 0 && t.jumlah > 0;
  const habis = q && !sudah && (q.status !== 'menunggu' || sisa === 0);

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto pb-24 lg:pb-6">
      <button type="button" onClick={() => navigate('/owner/cabang')} className="flex items-center gap-1.5 py-2 text-sm font-bold text-blue-700"><ArrowLeft size={16} /> Kembali ke Cabang</button>

      {!adaTagihan && !sudah ? (
        <div className={`${KARTU} p-8 text-center mt-2`}>
          <p className="font-bold text-slate-800">Tidak ada yang perlu dibayar</p>
          <p className="text-sm text-slate-600 mt-1">Semua cabang Anda tidak punya tagihan.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 items-start mt-2">
          <div className="space-y-3">
            {!sudah && pilihan.length > 1 && <PilihBulan pilihan={pilihan} nilai={t.minBulan} terkunci={proses} onPilih={gantiBulan} />}
            <Struk t={t} q={q} sudah={sudah} />
          </div>
          <div className="space-y-3">
            {sudah && (
              <section className={`${KARTU} p-5 text-center`} role="status">
                <span className={`w-[76px] h-[76px] rounded-full grid place-items-center mx-auto mb-3 ${q.status === 'periksa' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                  {q.status === 'periksa' ? <Clock size={36} /> : <Check size={38} strokeWidth={3} />}
                </span>
                <h2 className="text-lg font-extrabold text-slate-800">Pembayaran diterima</h2>
                <p className="text-sm text-slate-600 mt-1">QRIS, {tglPanjang(q.dibayarPada)} pukul {pukul(q.dibayarPada)}</p>
                {q.status === 'periksa' && <p className="text-sm text-slate-700 mt-3">Tagihan Anda berubah setelah kode QR dibuat, jadi masa aktifnya kami cocokkan dulu. Uang Anda sudah tercatat, tidak perlu bayar lagi.</p>}
                <button type="button" onClick={() => navigate('/owner/cabang')} className="btn btn-primary w-full justify-center mt-4">Kembali ke Cabang</button>
                <button type="button" onClick={() => simpan(() => simpanBukti(q))} className="btn btn-outline w-full justify-center mt-2"><Download size={16} /> Simpan bukti bayar</button>
              </section>
            )}

            {!sudah && data.qris && (
              <section className={`${KARTU} p-5 text-center`}>
                <h2 className="font-extrabold text-slate-800">Pindai QRIS</h2>
                {proses ? <div className="h-[250px] grid place-items-center"><Loader /></div>
                  : salah ? (
                    <div className="py-6">
                      <p className="text-sm text-slate-700 mb-3" role="alert">{salah}</p>
                      <button type="button" onClick={buatLagi} className="btn btn-primary"><RefreshCw size={16} /> Coba lagi</button>
                    </div>
                  ) : !q ? (
                    <div className="py-6">
                      <p className="text-sm text-slate-700 mb-3">Tagihan ini belum jatuh tempo. Kalau dibayar sekarang, masa aktifnya ditambah dari tanggal terakhir, tidak ada hari yang hilang.</p>
                      <button type="button" onClick={buatLagi} className="btn btn-primary">Bayar lebih awal</button>
                    </div>
                  ) : habis ? (
                    <div className="py-6">
                      <p className="text-sm text-slate-700 mb-3">Waktu kode QR ini sudah habis. Kalau Anda baru saja membayar, tunggu sebentar di halaman ini.</p>
                      <button type="button" onClick={buatLagi} className="btn btn-primary"><RefreshCw size={16} /> Buat kode baru</button>
                    </div>
                  ) : (
                    <>
                      <img src={q.gambar} alt={`Kode QRIS untuk membayar ${rp(q.jumlah)}`} className="block mx-auto my-3 w-[230px] h-[230px] object-contain border border-slate-200 rounded-2xl p-2.5 bg-white" />
                      <p className="text-sm text-slate-600">Bisa dari m-banking atau e-wallet apa saja</p>
                      <p className="inline-flex items-center gap-2 text-sm text-slate-600 mt-2"><span className="w-2.5 h-2.5 rounded-full bg-amber-600 motion-safe:animate-pulse" aria-hidden="true" />Menunggu, berlaku <b className="tabular-nums text-slate-800">{hitungMundur(sisa)}</b></p>
                      <button type="button" onClick={() => simpan(() => simpanQr(q, habisPada.current))} className="btn btn-outline w-full justify-center mt-3"><Download size={16} /> Simpan gambar QR</button>
                      <p className="text-[13px] text-slate-600 mt-2">Bayar dari HP ini? Simpan gambarnya, lalu unggah di menu QRIS aplikasi bank atau e-wallet Anda.</p>
                    </>
                  )}
              </section>
            )}

            {!sudah && <Transfer rekening={data.rekening} terbuka={!data.qris} />}
          </div>
        </div>
      )}
    </div>
  );
}

function PilihBulan({ pilihan, nilai, terkunci, onPilih }) {
  return (
    <section className={`${KARTU} p-4`} role="group" aria-label="Lama bayar">
      <h2 className="text-sm font-extrabold text-slate-800 mb-2.5">Mau bayar berapa bulan?</h2>
      <div className={`grid gap-2 ${pilihan.length > 3 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {pilihan.map(p => {
          const aktif = p.bulan === nilai;
          return (
            <button key={p.bulan} type="button" aria-pressed={aktif} disabled={terkunci} onClick={() => onPilih(p.bulan)}
              className={`min-h-[60px] rounded-xl border-2 px-1.5 py-2 text-center ${aktif ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white hover:border-blue-300'} ${terkunci ? 'opacity-60' : ''}`}>
              <b className={`block text-sm ${aktif ? 'text-blue-700' : 'text-slate-800'}`}>{p.bulan ? `${p.bulan} bulan` : 'Susulan saja'}</b>
              <span className="block text-[13px] font-semibold text-slate-600 whitespace-nowrap">{rp(p.jumlah)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Struk({ t, q, sudah }) {
  const baris = q?.rincian || barisTagihan(t);
  const bulan = q ? q.bulan : t.minBulan;
  const sampai = q?.berlakuSampai || (sudah ? null : t.setelahBayar);
  const awal = t?.jatuhTempo && sampai && new Date(t.jatuhTempo) < new Date(sampai) ? t.jatuhTempo : null;
  return (
    <section className={`${KARTU} overflow-hidden`}>
      <header className="text-white px-5 py-4" style={HERO_STYLE}>
        <p className="text-sm flex items-center gap-2"><Receipt size={16} /> {sudah ? 'Lunas' : 'Tagihan langganan'}</p>
        <p className="text-3xl font-black mt-0.5">{rp(q ? q.jumlah : t.jumlah)}</p>
      </header>
      <div className="px-5 py-3 text-sm">
        <ul className="divide-y divide-slate-100">
          {baris.map((r, i) => (
            <li key={i} className="flex justify-between gap-3 py-2.5 text-slate-700"><span className="min-w-0 break-words">{r.nama}</span><b className="whitespace-nowrap text-slate-800">{rp(r.jumlah)}</b></li>
          ))}
        </ul>
        <p className="flex justify-between gap-3 py-2.5 border-t-2 border-dashed border-slate-300 font-extrabold text-slate-800"><span>{bulan ? `Total ${bulan} bulan` : 'Total susulan'}</span><span className="whitespace-nowrap">{rp(q ? q.jumlah : t.jumlah)}</span></p>
        {sampai && (
          <div className="flex items-center justify-between gap-2 bg-green-50 rounded-xl px-3.5 py-3 mt-1 mb-2">
            {awal && <><p className="text-slate-600">{new Date(awal) < new Date() ? 'Habis pada' : 'Aktif sampai'}<b className="block text-slate-800">{tglPendek(awal)}</b></p><ArrowRight size={18} className="text-green-800 shrink-0" aria-hidden="true" /></>}
            <p className={`text-green-800 ${awal ? 'text-right' : ''}`}>{sudah ? 'Aktif sampai' : 'Setelah bayar'}<b className="block">{tglPendek(sampai)}</b></p>
          </div>
        )}
      </div>
    </section>
  );
}

function Transfer({ rekening, terbuka }) {
  const [buka, setBuka] = useState(terbuka);
  const salin = (no) => navigator.clipboard.writeText(no).then(() => toast.success('Nomor rekening disalin'), () => toast.error('Gagal menyalin'));
  return (
    <section className={KARTU}>
      <button type="button" onClick={() => setBuka(b => !b)} aria-expanded={buka} className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left">
        <span className="text-sm font-bold text-slate-800">Transfer bank<small className="block text-[13px] font-medium text-slate-600">Dikonfirmasi dalam 1x24 jam</small></span>
        <ChevronDown size={18} className={`text-slate-600 transition-transform ${buka ? 'rotate-180' : ''}`} />
      </button>
      {buka && (
        <div className="px-5 pb-5">
          <p className="text-sm text-slate-600 mb-3">Transfer ke salah satu rekening ini, lalu kirim buktinya lewat WhatsApp.</p>
          <div className="space-y-2.5">
            {(rekening || []).map(r => (
              <div key={r.bank} className="flex items-center justify-between gap-3 border border-slate-200 rounded-xl p-3">
                <div className="min-w-0">
                  <p className="font-bold text-slate-700 text-sm">{r.bank}</p>
                  <p className="text-lg font-mono font-black text-blue-700 break-all">{r.no}</p>
                  <p className="text-xs text-slate-600">a.n. {r.nama}</p>
                </div>
                <button type="button" onClick={() => salin(r.no)} aria-label={`Salin nomor ${r.bank}`} className="p-3 bg-slate-100 hover:bg-slate-200 rounded-xl"><Copy size={16} className="text-slate-600" /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

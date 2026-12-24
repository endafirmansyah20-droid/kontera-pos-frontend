import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Loader2, X } from 'lucide-react';
import { penanganKembali } from './KonfirmasiKeluar';
import { adaWajah, muatPemeriksaWajah } from '../utils/wajah';

const JEDA_PERIKSA = 350;
const BATAS_MUAT = 25000;
const MAKS_SISI = 1280;

const PESAN_KAMERA = {
  NotAllowedError: 'Izin kamera ditolak. Nyalakan izin Kamera untuk KonterA di pengaturan HP, lalu coba lagi.',
  NotFoundError: 'Kamera tidak ditemukan di perangkat ini.',
  NotReadableError: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.',
};

function keKanvas(sumber, w, h) {
  const skala = Math.min(1, MAKS_SISI / Math.max(w, h));
  const k = document.createElement('canvas');
  k.width = Math.round(w * skala); k.height = Math.round(h * skala);
  k.getContext('2d').drawImage(sumber, 0, 0, k.width, k.height);
  return k;
}
const keBlob = (k) => new Promise((ok, gagal) => k.toBlob(b => (b ? ok(b) : gagal(new Error('Foto gagal dibuat'))), 'image/jpeg', 0.75));
const bukaGambar = (file) => new Promise((ok, gagal) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { ok(img); URL.revokeObjectURL(url); };
  img.onerror = () => { gagal(new Error('Berkas ini bukan foto')); URL.revokeObjectURL(url); };
  img.src = url;
});

// Kamera depan layar penuh. Tombol foto terkunci sampai wajah terlihat.
// onFoto(blob, diperiksa): diperiksa=false hanya bila pemeriksa wajahnya tidak bisa dimuat.
export default function KameraAbsensi({ judul, onFoto, onTutup }) {
  const video = useRef(null);
  const berkas = useRef(null);
  const [kamera, setKamera] = useState('membuka');     // membuka | siap | <pesan gagal>
  const [pemeriksa, setPemeriksa] = useState('memuat'); // memuat | siap | gagal
  const [wajah, setWajah] = useState(false);
  const [ditolak, setDitolak] = useState('');
  const [proses, setProses] = useState(false);
  const [percobaan, setPercobaan] = useState(0);

  useEffect(() => {
    let batal = false, aliran;
    setKamera('membuka');
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('tidak didukung');
        const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } });
        if (batal) { s.getTracks().forEach(t => t.stop()); return; }
        aliran = s;
        video.current.srcObject = s;
        await video.current.play();
        if (!batal) setKamera('siap');
      } catch (err) {
        if (!batal) setKamera(PESAN_KAMERA[err.name] || 'Kamera tidak bisa dibuka di sini.');
      }
    })();
    return () => { batal = true; aliran?.getTracks().forEach(t => t.stop()); };
  }, [percobaan]);

  useEffect(() => {
    let batal = false;
    const batas = setTimeout(() => !batal && setPemeriksa(p => (p === 'memuat' ? 'gagal' : p)), BATAS_MUAT);
    muatPemeriksaWajah().then(() => !batal && setPemeriksa('siap')).catch(() => !batal && setPemeriksa('gagal'));
    return () => { batal = true; clearTimeout(batas); };
  }, [percobaan]);

  useEffect(() => {
    if (kamera !== 'siap' || pemeriksa !== 'siap' || proses) return undefined;
    let batal = false, jeda;
    const periksa = async () => {
      try {
        const ada = await adaWajah(video.current);
        if (batal) return;
        setWajah(ada);
        if (ada) setDitolak('');
      } catch { if (!batal) { setPemeriksa('gagal'); return; } }
      if (!batal) jeda = setTimeout(periksa, JEDA_PERIKSA);
    };
    periksa();
    return () => { batal = true; clearTimeout(jeda); };
  }, [kamera, pemeriksa, proses]);

  // Tombol kembali HP menutup kamera, bukan menampilkan "Keluar dari aplikasi?".
  const tutup = useRef(onTutup);
  tutup.current = onTutup;
  useEffect(() => {
    penanganKembali.kini = () => tutup.current();
    return () => { penanganKembali.kini = null; };
  }, []);

  // Fotonya sendiri diperiksa lagi: orangnya bisa bergeser tepat saat tombol ditekan.
  const kirim = useCallback(async (kanvas) => {
    let diperiksa = pemeriksa !== 'gagal';
    if (diperiksa) {
      let ada = false;
      try { ada = await adaWajah(kanvas); } catch { diperiksa = false; }
      if (diperiksa && !ada) { setWajah(false); setDitolak('Foto ditolak, wajah tidak terlihat'); setProses(false); return; }
    }
    onFoto(await keBlob(kanvas), diperiksa);
  }, [onFoto, pemeriksa]);

  const potret = async () => {
    setProses(true);
    try { await kirim(keKanvas(video.current, video.current.videoWidth, video.current.videoHeight)); }
    catch { setDitolak('Foto gagal dibuat, coba lagi'); setProses(false); }
  };
  const dariBerkas = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProses(true);
    try { const img = await bukaGambar(file); await kirim(keKanvas(img, img.naturalWidth, img.naturalHeight)); }
    catch { setDitolak('Foto gagal dibuka, coba lagi'); setProses(false); }
  };

  const siap = kamera === 'siap';
  const kameraGagal = !siap && kamera !== 'membuka';
  const boleh = siap && !proses && (pemeriksa === 'gagal' || (pemeriksa === 'siap' && wajah));
  const [status, saran] = kameraGagal ? [ditolak || 'Kamera belum bisa dibuka', kamera]
    : !siap ? ['Membuka kamera depan', 'Izinkan pemakaian kamera kalau diminta']
    : proses ? ['Memeriksa foto', 'Tunggu sebentar']
    : pemeriksa === 'memuat' ? ['Menyiapkan pemeriksa wajah', 'Hanya lama saat pertama kali']
    : pemeriksa === 'gagal' ? ['Pemeriksa wajah tidak bisa dimuat', 'Anda tetap bisa absen. Fotonya diberi tanda untuk Owner.']
    : wajah ? ['Wajah terlihat', 'Tahan sebentar, lalu tekan tombol']
    : [ditolak || 'Wajah belum terlihat', 'Arahkan wajah ke dalam lingkaran, di tempat yang terang'];
  const garis = !siap || pemeriksa !== 'siap' ? '#cbd5e1' : wajah ? '#22c55e' : '#f87171';

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Kamera ${judul}`} className="fixed inset-0 flex flex-col" style={{ zIndex: 99990, background: '#0f172a', color: '#fff' }}>
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <video ref={video} playsInline muted autoPlay className="absolute inset-0 w-full h-full object-cover" style={{ transform: 'scaleX(-1)', opacity: siap ? 1 : 0 }} />
        {!kameraGagal && <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          <div style={{ height: 'min(62%, 420px)', aspectRatio: '25 / 32', borderRadius: '50%', border: `5px solid ${garis}`, boxShadow: '0 0 0 2000px rgba(15,23,42,0.6)', transition: 'border-color .2s' }} />
        </div>}
        {kameraGagal && <div className="absolute inset-0 flex items-center justify-center"><Camera size={64} style={{ color: '#94a3b8' }} /></div>}
        <div className="absolute top-0 inset-x-0 flex items-center justify-between px-4 pb-4 font-bold" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}>
          <span className="text-lg">{judul}</span>
          <button type="button" aria-label="Tutup kamera" onClick={onTutup} className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: '#fff', color: '#1e293b' }}><X size={20} /></button>
        </div>
      </div>
      <div className="px-5 pt-4 text-center" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 22px)' }}>
        <div className="max-w-md mx-auto">
          <p aria-live="polite" className="text-lg font-extrabold">{status}</p>
          <p className="text-sm mt-0.5 mb-4" style={{ color: '#e2e8f0' }}>{saran}</p>
          {kameraGagal ? (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="rounded-xl py-3.5 font-bold" style={{ background: '#16a34a', color: '#fff' }} disabled={proses} onClick={() => { setDitolak(''); setPemeriksa('memuat'); setPercobaan(n => n + 1); }}>Coba lagi</button>
              <button type="button" className="rounded-xl py-3.5 font-bold" style={{ background: '#475569', color: '#fff' }} disabled={proses} onClick={() => berkas.current.click()}>{proses ? 'Memeriksa...' : 'Pakai kamera HP'}</button>
            </div>
          ) : (
            <button type="button" className="w-full rounded-xl py-3.5 font-bold flex items-center justify-center gap-2" disabled={!boleh} onClick={potret}
              style={boleh ? { background: '#16a34a', color: '#fff' } : { background: '#475569', color: '#e2e8f0', cursor: 'not-allowed' }}>
              {proses && <Loader2 size={18} className="animate-spin" />}
              {boleh ? `Ambil foto dan ${judul}` : proses ? 'Memproses' : siap && pemeriksa === 'siap' ? 'Menunggu wajah' : 'Tunggu sebentar'}
            </button>
          )}
          <input ref={berkas} type="file" accept="image/*" capture="user" className="hidden" onChange={dariBerkas} />
        </div>
      </div>
    </div>, document.body);
}

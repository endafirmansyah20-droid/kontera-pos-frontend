import { useCallback, useEffect, useState } from 'react';

const JEDA_MS = 10 * 60 * 1000;
const KABAR = 'kartu-sim-berubah';
export const kabariKartuSim = () => window.dispatchEvent(new Event(KABAR));

// Kartu SIM konter. null = belum/gagal dimuat, supaya tidak tertulis "belum ada kartu" padahal internet putus.
export default function useKartuSim(api, aktif = true) {
  const [kartu, setKartu] = useState(null);
  const muat = useCallback(() => (
    api.daftar().then(r => setKartu(r.data.data || [])).catch(() => { /* dicoba lagi nanti */ })
  ), [api]);
  useEffect(() => {
    if (!aktif) return undefined;
    setKartu(null);
    muat();
    const jeda = setInterval(() => { if (!document.hidden) muat(); }, JEDA_MS);
    window.addEventListener(KABAR, muat);
    return () => { clearInterval(jeda); window.removeEventListener(KABAR, muat); };
  }, [aktif, muat]);
  return kartu;
}

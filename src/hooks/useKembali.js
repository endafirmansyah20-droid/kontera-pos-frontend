import { useEffect, useRef } from 'react';

// Yang sedang terbuka di layar (formulir, laci menu, kamera), urut dari yang paling dulu dibuka.
const tumpukan = [];

// Tombol kembali HP menutup yang paling atas dulu. `aktif` = sedang terbuka.
export default function useKembali(aktif, tutup) {
  const kini = useRef(tutup);
  kini.current = tutup;
  const terbuka = !!aktif;
  useEffect(() => {
    if (!terbuka) return undefined;
    const lapis = () => kini.current?.();
    tumpukan.push(lapis);
    return () => { tumpukan.splice(tumpukan.indexOf(lapis), 1); };
  }, [terbuka]);
}

// true kalau ada yang ditutup.
export const tutupTeratas = () => {
  const lapis = tumpukan[tumpukan.length - 1];
  if (!lapis) return false;
  lapis();
  return true;
};

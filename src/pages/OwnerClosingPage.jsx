import React from 'react';
import OwnerKerjaCabang from '../components/OwnerKerjaCabang';
import ClosingKasPage from './ClosingKasPage';

// Owner menutup kas sendiri. Memakai halaman closing yang sama dengan karyawan.
export default function OwnerClosingPage() {
  return (
    <OwnerKerjaCabang judul="Mau closing cabang mana?" petunjuk="Pilih cabang yang mau di-closing.">
      {(cabang) => <ClosingKasPage cabang={cabang} />}
    </OwnerKerjaCabang>
  );
}

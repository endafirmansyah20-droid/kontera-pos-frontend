import React from 'react';
import OwnerKerjaCabang from '../components/OwnerKerjaCabang';
import TransaksiPage from './TransaksiPage';

// Owner ikut jaga kasir. Memakai halaman kasir yang sama dengan karyawan.
export default function OwnerTransaksiPage() {
  return (
    <OwnerKerjaCabang judul="Mau berjualan di cabang mana?">
      {(cabang) => <TransaksiPage cabang={cabang} />}
    </OwnerKerjaCabang>
  );
}

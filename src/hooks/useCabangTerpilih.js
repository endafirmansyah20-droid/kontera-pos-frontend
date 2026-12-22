import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

// Cabang pilihan di halaman Owner disimpan di alamat (?cabang=<id>), supaya tombol
// pintas dari halaman toko langsung membuka data toko itu. '' = Semua Cabang.
export default function useCabangTerpilih() {
  const [params, setParams] = useSearchParams();
  const cabangId = params.get('cabang') || '';
  const pilih = useCallback((id) => setParams(id ? { cabang: id } : {}, { replace: true }), [setParams]);
  return [cabangId, pilih];
}

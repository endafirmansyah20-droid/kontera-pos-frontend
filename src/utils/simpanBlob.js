import { Capacitor } from '@capacitor/core';

const keBase64 = (blob) => new Promise((ok, gagal) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.split(',')[1]);
  r.onerror = () => gagal(r.error);
  r.readAsDataURL(blob);
});

// Menyimpan berkas dari server: unduhan biasa di browser, pilihan simpan/bagikan di APK.
export async function simpanBlob(blob, nama, judul = 'Simpan atau bagikan file') {
  const berkas = nama.replace(/[\\/:*?"<>|]/g, '');
  if (!Capacitor.isNativePlatform()) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = berkas;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return;
  }
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: berkas, data: await keBase64(blob), directory: Directory.Cache });
  try { await Share.share({ title: berkas, files: [uri], dialogTitle: judul }); }
  catch (err) { if (!/cancel/i.test(err?.message || '')) throw err; }
}

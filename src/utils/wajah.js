// Pemeriksa "ada wajah atau tidak". Berjalan di HP karyawan; foto tidak dikirim ke layanan luar.
// Tidak mengenali wajah siapa. Dimuat hanya saat kamera absensi dibuka karena berkasnya besar.
let siap = null;

export function muatPemeriksaWajah() {
  if (!siap) {
    siap = (async () => {
      const f = await import('@vladmandic/face-api');
      try { await f.tf.setBackend('webgl'); await f.tf.ready(); } catch { await f.tf.setBackend('cpu'); await f.tf.ready(); }
      await f.nets.tinyFaceDetector.loadFromUri(`${process.env.PUBLIC_URL || ''}/models/wajah`);
      return f;
    })();
    siap.catch(() => { siap = null; }); // boleh dicoba lagi
  }
  return siap;
}

// Wajah harus cukup besar, supaya orang yang lewat di belakang tidak ikut dihitung.
export async function adaWajah(gambar) {
  const f = await muatPemeriksaWajah();
  const semua = await f.detectAllFaces(gambar, new f.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.6 }));
  const pendek = Math.min(gambar.videoWidth || gambar.width, gambar.videoHeight || gambar.height);
  return semua.some(d => d.box.width >= pendek * 0.2);
}

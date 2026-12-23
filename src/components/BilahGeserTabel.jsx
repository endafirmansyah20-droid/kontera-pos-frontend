import React, { useEffect, useRef, useState } from 'react';

// Batas bawah area yang terlihat: layar (dikurangi menu bawah di HP), atau tepi
// jendela Modal kalau tabelnya ada di dalam Modal yang bisa digulir.
function batasBawah(el, batasLayar) {
  let batas = window.innerHeight;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowY)) batas = Math.min(batas, p.getBoundingClientRect().bottom);
    if (getComputedStyle(p).position === 'fixed') return batas; // di dalam Modal: menu bawah tertutup
  }
  return Math.min(batas, batasLayar);
}

// Bilah geser mendatar yang menempel di bawah layar selama ujung bawah tabel
// belum terlihat, supaya kolom Aksi bisa dijangkau tanpa menggulir ke bawah
// dulu. Dipasang sekali di Layout, berlaku untuk semua tabel di halaman dan Modal.
export default function BilahGeserTabel() {
  const barRef    = useRef(null);
  const targetRef = useRef(null);
  const [ukuran, setUkuran] = useState(null); // { left, width, isi, bottom }

  useEffect(() => {
    let raf = 0;

    const hitung = () => {
      raf = 0;
      const nav = document.querySelector('.bottom-nav');
      const tinggiNav = nav ? nav.getBoundingClientRect().height : 0; // 0 di layar lebar (disembunyikan)
      const batasLayar = window.innerHeight - tinggiNav;

      // Tabel yang kepotong di bawah layar dan lebih lebar dari tempatnya
      let target = null;
      let batas = batasLayar;
      for (const el of document.querySelectorAll('.table-wrap, .overflow-x-auto')) {
        if (el.scrollWidth <= el.clientWidth + 1 || !el.querySelector('table')) continue;
        const r = el.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= window.innerHeight) continue;
        const b = batasBawah(el, batasLayar);
        if (r.top >= b - 60 || r.bottom <= b) continue;
        // Lewati tabel yang sedang tertutup Modal atau panel lain
        const atas = document.elementFromPoint(r.left + r.width / 2, b - 30);
        if (atas && el.contains(atas)) { target = el; batas = b; break; }
      }
      targetRef.current = target;
      if (!target) { setUkuran(null); return; }

      const r = target.getBoundingClientRect();
      const baru = { left: r.left, width: r.width, isi: target.scrollWidth, bottom: window.innerHeight - batas };
      setUkuran(lama => (lama && Object.keys(baru).every(k => lama[k] === baru[k]) ? lama : baru));
      if (barRef.current) barRef.current.scrollLeft = target.scrollLeft;
    };
    const jadwalkan = () => { if (!raf) raf = requestAnimationFrame(hitung); };
    const onScroll = (e) => { if (e.target !== barRef.current) jadwalkan(); };

    jadwalkan();
    // capture: event scroll tabel tidak naik (bubble) ke document
    document.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', jadwalkan);
    const ro = new ResizeObserver(jadwalkan);
    ro.observe(document.body);
    const mo = new MutationObserver(jadwalkan); // data selesai dimuat, pindah tab, Modal dibuka
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', jadwalkan);
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  // Begitu bilah muncul, samakan posisinya dengan tabel
  useEffect(() => {
    if (ukuran && barRef.current && targetRef.current) barRef.current.scrollLeft = targetRef.current.scrollLeft;
  }, [ukuran]);

  if (!ukuran) return null;
  return (
    <div
      ref={barRef}
      className="bilah-geser-tabel print:hidden"
      aria-hidden="true"
      onScroll={() => { if (targetRef.current) targetRef.current.scrollLeft = barRef.current.scrollLeft; }}
      style={{ left: ukuran.left, width: ukuran.width, bottom: ukuran.bottom }}
    >
      <div style={{ width: ukuran.isi, height: 1 }} />
    </div>
  );
}
